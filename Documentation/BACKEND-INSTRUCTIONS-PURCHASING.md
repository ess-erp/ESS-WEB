# Backend instructions: Purchasing (Requisition Form and Supplier)

Controller: `PurchasingApiController` (`api/purchasing`). All endpoints need `[Authorize]`.
Every response uses the envelope `{ "success": true, "message": "...", "data": ... }`. On failure return a non-2xx status with `{ "message": "..." }`. The frontend shows that message in a modal.

## Tables used

| Purpose | Table |
|---|---|
| Requisition header | `RequisitionMasterTable` |
| Requisition items | `RequisitionChildTable` |
| Suggested suppliers per requisition | `RequisitionSupplierTable` |
| Approvals | `RequisitionHistoryTable` |
| Supplier | `SupplierMasterTable` |
| Supplier price list | `SupplierItemChildTable` |

The database also has `RequisitionFormMasterTable`, `RequisitionFormChildTable` and the `RequisitionApprovalLog*` tables. They are not used here. `RequisitionMasterTable` is the one that has `UnitHeadId`, `BudgetOfficerId`, `ApproverId` and `RequisitionSupplierTable`, which the form needs.

### Column notes to check

- `RequisitionChildTable.UnitCost` is `decimal(18,0)`, so centavos are rounded off. Change it to `decimal(18,2)`.
- `RequisitionChildTable.Amount` is `nvarchar(50)`. Change it to `decimal(18,2)`. If you keep it, store `Amount.ToString("F2")`.
- `RequisitionChildTable.Quantity` is `int`. The form sends whole numbers.
- `RequisitionSupplierTable.SupplierId` is `bigint` but `SupplierMasterTable.SupplierId` is `int`. A join works, but the types differ.
- `RequisitionMasterTable` has no total column. Compute `TotalAmount` as the sum of child amounts when listing.

---

## 1. Create requisition

`POST /api/purchasing/create-request-form`

```json
{
  "RequestDate": "2026-10-14",
  "RequestorId": 12,
  "CampusId": 1,
  "TransactionType": "Job Order",
  "Remarks": "Replenishment",
  "UnitHeadId": 5,
  "BudgetOfficerId": 8,
  "ApproverId": 3,
  "CreatedByUserId": 17,
  "Items": [
    { "Quantity": 3, "Unit": "roll", "Description": "THHN wire #12", "UnitCost": 1250.5, "Amount": 3751.5 }
  ],
  "Suppliers": [ { "SupplierId": 4 } ]
}
```

| Field | Goes to | Notes |
|---|---|---|
| `RequestDate` | `RequisitionMasterTable.DateRequest` | |
| `RequestorId` | `.RequestorId` | The employee id picked in "Requested By" (from `get-all-employees-simple`). |
| `CampusId` | `.CampusId` | |
| `TransactionType` | `.TransactionType` | The transaction type name picked from the Accounts Payable list (see section 3). Max 50 chars. |
| `Remarks` | `.Remarks` | This is the "Used For" text. |
| `UnitHeadId`, `BudgetOfficerId`, `ApproverId` | same names | Employee ids. Each can be null. |
| `CreatedByUserId` | `.CreatedByUserId` | |
| `Items[]` | `RequisitionChildTable` | One row each. `Quantity`, `Unit`, `Description`, `UnitCost`, `Amount`. |
| `Suppliers[]` | `RequisitionSupplierTable` | One row each, `SupplierId` only. |

Server rules:
- Save the master, items and suppliers in one transaction.
- Set `DateCreated = now` and `ActiveStatus = "Pending"` on every row.
- Add a `RequisitionHistoryTable` row for the creation if you want an audit trail.
- Recompute `Amount = Quantity * UnitCost` on the server. Do not trust the client value.
- Reject with 400 if `Items` is empty, if any `Quantity <= 0`, or if `CampusId` or `RequestorId` is missing.
- Return `{ "success": true, "message": "Requisition submitted.", "data": { "RequisitionMasterId": 101 } }`.

## 2. List requisitions

`GET /api/purchasing/get-request-forms?page=1&pageSize=10&search=&status=`

Return `{ "data": [...], "totalRecords": 25 }`. Each row:

```json
{
  "RequisitionMasterId": 101,
  "DateRequest": "2026-10-14T00:00:00",
  "RequestorName": "Victor Montero",
  "CampusName": "Main Campus",
  "TransactionType": "Job Order",
  "Remarks": "Replenishment",
  "TotalAmount": 3751.50,
  "ActiveStatus": "Pending",
  "UnitHeadName": "...",
  "BudgetOfficerName": "...",
  "ApproverName": "...",
  "Items": [ { "Quantity": 3, "Unit": "roll", "Description": "THHN wire #12", "UnitCost": 1250.50, "Amount": 3751.50 } ],
  "Suppliers": [ { "SupplierId": 4, "CompanyName": "ABC Trading", "BillingAddress": "...", "ContactPhone": "..." } ]
}
```

`search` matches requestor name, transaction type and remarks. `status` filters `ActiveStatus`. `Items` and `Suppliers` are nested so the view dialog needs no second call.

## 3. Transaction type dropdown list

`GET /api/purchasing/get-transaction-type-list?search=`

Returns the transaction types that Accounts Payable created, for the requisition form dropdown. The existing `accounting/get-transaction-types` cannot be used here because it requires `schoolYear` and paging. Read the same source (`FeesChildTable` rows, as in `GetTransactionTypesResponseDto`), return only `ActiveStatus = 'Active'` rows, no paging, ordered by `TransactionType`. `search` matches `TransactionType` or `TransactionCode`.

```json
{ "success": true, "data": [
  { "FeesChildId": 21, "TransactionCode": "JO", "TransactionType": "Job Order", "TransactionGroup": "Purchasing" }
] }
```

If one transaction type appears under several school years, return it once (distinct by `TransactionType`). The requisition stores the name only, because `RequisitionMasterTable.TransactionType` is `nvarchar(50)` and has no id column. Add a `TransactionTypeId` column if you want to link back to `FeesChildTable`.

## 3b. Supplier dropdown list

`GET /api/purchasing/get-supplier-list?search=`

No paging. Return only `ActiveStatus = 'Active'` rows, ordered by `CompanyName`:

```json
{ "success": true, "data": [
  { "SupplierId": 4, "CompanyName": "ABC Trading", "TradeName": "ABC", "BillingAddress": "...",
    "ShippingWarehouseAddress": "...", "ContactPhone": "0917...", "CorporatePhone": "..." }
] }
```

## 4. Supplier list (table)

`GET /api/purchasing/get-suppliers?page=1&pageSize=10&search=&status=`

Return `{ "data": [...], "totalRecords": n }`. Each row has every `SupplierMasterTable` column under its own name. The frontend reads `SupplierId`, `CompanyName`, `TradeName`, `SupplierCategory`, `PrimaryContactPerson`, `JobTitle`, `ContactPhone`, `ContactEmail`, `CorporatePhone`, `CorporateEmail`, `Website`, `BillingAddress`, `ShippingWarehouseAddress`, `PaymentTerms`, `DefaultCurrency`, `CreditLimit`, `BankName`, `AccountHolderName`, `AccountNumber`, `SwiftRoutingCode`, `TIN`, `TaxRate`, `IsVatRegistered`, `ComplianceNotes` and `ActiveStatus`. Add `Items[]` from `SupplierItemChildTable` if you want the price list shown.

## 5. Create supplier

`POST /api/purchasing/create-supplier`

```json
{
  "CompanyName": "ABC Trading",
  "TradeName": "ABC",
  "SupplierCategory": "Electrical",
  "PrimaryContactPerson": "Juan Dela Cruz",
  "JobTitle": "Sales Manager",
  "ContactPhone": "09171234567",
  "ContactEmail": "juan@abc.com",
  "CorporatePhone": "028123456",
  "CorporateEmail": "info@abc.com",
  "Website": "https://abc.com",
  "BillingAddress": "123 Main St, Manila",
  "ShippingWarehouseAddress": "Warehouse 2, Pasig",
  "PaymentTerms": "30 days",
  "DefaultCurrency": "PHP",
  "CreditLimit": 100000,
  "BankName": "BDO",
  "AccountHolderName": "ABC Trading Inc.",
  "AccountNumber": "0012345678",
  "SwiftRoutingCode": "BNORPHMM",
  "TIN": "123-456-789-000",
  "TaxRate": 12,
  "IsVatRegistered": true,
  "ComplianceNotes": "",
  "ActiveStatus": "Active",
  "CreatedByUserId": 17,
  "Items": [
    { "ItemCode": "WR-12", "ItemName": "THHN wire #12", "Description": "", "ItemCategory": "Electrical",
      "UnitId": null, "UnitOfMeasure": "roll", "UnitPrice": 1250.50, "Currency": "PHP",
      "MinimumOrderQty": 1, "LeadTimeDays": 3, "IsAvailable": true, "Remarks": "" }
  ]
}
```

Required (not null in the table): `CompanyName`, `SupplierCategory`, `PrimaryContactPerson`, `BillingAddress`. The form also requires `ContactEmail` and `TIN`.

- `Items` is optional. When present, insert one `SupplierItemChildTable` row each with `SupplierId` from the new master row. `ItemName`, `UnitOfMeasure` and `UnitPrice` are required for each item.
- Set `DateCreated = now` on every row. Default `ActiveStatus` to `Active`.
- The frontend does not send `Items` yet. The supplier modal has no price-list section.
- Reject a duplicate `CompanyName` or `TIN` with 400 and a clear message.
- Return `{ "success": true, "message": "Supplier created.", "data": { "SupplierId": 9 } }`.

## 6. Update supplier

`POST /api/purchasing/update-supplier`

Same body as create, plus `SupplierId` and `ModifiedByUserId` instead of `CreatedByUserId`. Update the master row and set `DateModified = now`. If `Items` is sent, replace the supplier's items. Items missing from the list get `ActiveStatus = 'Inactive'` instead of being deleted.

The frontend now calls update with `POST`, not `PUT`, to match the other controllers.
