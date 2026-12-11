# Backend instructions: Requisition Approval (Department Head)

A newly created requisition is routed to the **Department Head assigned to the creator's department**. That person approves or rejects it from Purchasing → Requisition Approval.

Related: `Documentation/BACKEND-INSTRUCTIONS-PURCHASING.md` covers the base requisition and supplier endpoints. This file only adds the approval workflow on top of them.

Conventions that already exist in `ess-api` and must be followed:
- Controllers: `HrApiController` (`api/hr`) and `PurchasingApiController` (`api/purchasing`), `[Authorize]`, services behind `IHrServices` / `IPurchasingServices`.
- Current user: `User.FindFirst("UserId")` (see `AcademicApiController.CurrentUserId`). Never trust a user id sent in the body.
- Role constants live in `AppRoles` (`HrOrAdmin`, `SuperAdmin`, ...).
- CORS is `AllowAnyMethod()` (`Startup.cs`), so `PATCH` works. No controller uses `HttpPatch` yet.
- Error shape: non-2xx with `{ "message": "..." }`. The frontend shows that text in a modal.
- Success shape: `{ "success": true, "message": "...", "data": ... }` (lists: `{ "data": [...], "totalRecords": n }`).

---

## 1. How identities connect

| Concept | Stored as | Source |
|---|---|---|
| Department | `HrDepTempChildTable.DepChildId` | Employee's active row in `EmployeePositionsTable.DepChildId` |
| Department Head (assignment) | `HrDepTempChildTable.DepartmentHeadId` = **`EmployeeTable.EmployeeId`** | HR picks from the employee dropdown |
| Approver (on a requisition) | `RequisitionMasterTable.ApproverId` = **`UsersTable.UserId`** of that head | Looked up server-side |
| Creator | JWT claim `UserId` | `UsersTable.EmployeeId` links them to an employee |

Why two ids: HR assigns an *employee*, but the logged-in approver is identified by `UserId`. Convert once at creation time (`UsersTable.EmployeeId == DepartmentHeadId`) so the approval queue is a plain `ApproverId == JWT UserId` filter.

Resolve the creator's department like this (one place, reused by both resolve and create):

```
UserId (JWT)
  -> UsersTable.EmployeeId
  -> EmployeePositionsTable  WHERE EmployeeId = ? AND ActiveStatus = 'Y' AND DepChildId IS NOT NULL
                             ORDER BY DateCreated DESC, take 1
  -> HrDepTempChildTable.DepChildId  -> DepartmentHeadId (employee)
  -> UsersTable WHERE EmployeeId = DepartmentHeadId AND ActiveStatus = 'Y'  -> ApproverUserId
```

If the creator **is** the Department Head, do not auto-approve. Route to the head as normal (decide separately if self-approval is allowed; default: allowed but logged).

---

## 2. Database changes

```sql
-- 2.1 Department Head assignment
ALTER TABLE dbo.HrDepTempChildTable ADD DepartmentHeadId BIGINT NULL;
ALTER TABLE dbo.HrDepTempChildTable
  ADD CONSTRAINT FK_HrDepTempChild_DepartmentHead
  FOREIGN KEY (DepartmentHeadId) REFERENCES dbo.EmployeeTable(EmployeeId);
CREATE INDEX IX_HrDepTempChild_DepartmentHeadId ON dbo.HrDepTempChildTable(DepartmentHeadId);

-- 2.2 Approval columns on the requisition (ApproverId already exists)
ALTER TABLE dbo.RequisitionMasterTable ADD
    HrDepTempChildId INT NULL,
    ApprovalStatus   NVARCHAR(30) NOT NULL
        CONSTRAINT DF_RequisitionMaster_ApprovalStatus DEFAULT ('Pending'),
    ApprovalRemarks  NVARCHAR(MAX) NULL,
    ApprovedAt       DATETIME2 NULL;
ALTER TABLE dbo.RequisitionMasterTable
  ADD CONSTRAINT CK_RequisitionMaster_ApprovalStatus
  CHECK (ApprovalStatus IN ('Pending','Approved','Rejected'));
ALTER TABLE dbo.RequisitionMasterTable
  ADD CONSTRAINT FK_RequisitionMaster_Dep
  FOREIGN KEY (HrDepTempChildId) REFERENCES dbo.HrDepTempChildTable(DepChildId);
ALTER TABLE dbo.RequisitionMasterTable
  ADD CONSTRAINT FK_RequisitionMaster_Approver
  FOREIGN KEY (ApproverId) REFERENCES dbo.UsersTable(UserId);
CREATE INDEX IX_RequisitionMaster_Approver_Status
  ON dbo.RequisitionMasterTable(ApproverId, ApprovalStatus);

-- 2.3 Audit trail (RequisitionHistoryTable already has ApprovedByUserId, DateCreated)
ALTER TABLE dbo.RequisitionHistoryTable ADD
    PreviousStatus NVARCHAR(30) NULL,
    NewStatus      NVARCHAR(30) NULL,
    Remarks        NVARCHAR(MAX) NULL;
```

Notes:
- `RequisitionMasterTable.ActiveStatus` stays the record flag (`Y`/`N`). **Approval state lives only in `ApprovalStatus`.** The frontend list reads `ApprovalStatus`.
- Existing rows: backfill `ApprovalStatus = 'Approved'` for old requisitions if they should not appear as pending; otherwise they default to `Pending` with `ApproverId` possibly null and will never show in anyone's queue.
- Update the EF classes (`HrDepTempChildTable`, `RequisitionMasterTable`, `RequisitionHistoryTable`) and the `OnModelCreating` mappings in `EssErpDbContext`.

---

## 3. HR endpoints (Department Head assignment)

### 3.1 Set the head on an existing department
`PATCH /api/hr/department-template-child/{depChildId}` — `[Authorize(Roles = AppRoles.HrOrAdmin)]`

```json
{ "DepartmentHeadId": 27, "ModifiedByUserId": 5 }
```
- `DepartmentHeadId` is an `EmployeeId`, or `null` to clear.
- Ignore `ModifiedByUserId` from the body; use the JWT user.
- Validate the employee exists and `EmployeeTable.ActiveStatus = 'Y'` -> otherwise 422.
- 404 if the department child does not exist.

```json
{ "success": true, "message": "Department Head updated.",
  "data": { "DepChildId": 4, "DepartmentHeadId": 27, "DepartmentHeadName": "Maria Santos" } }
```

### 3.2 Set the head when creating a department template
`POST /api/hr/insert-department-table` (existing)

Add to `DepartmentChildDto` (and copy it in `HrServices.InsertDepartmentTemplate`, which currently ignores it):

```csharp
public long? DepartmentHeadId { get; set; }
```
The frontend already sends it per row:
```json
{ "TempName": "Departments 2026", "TempId": 2, "CreatedByUserId": 5,
  "DepartmentChildDtos": [
    { "DepartmentCode": "FIN", "DepartmentName": "Finance", "DepartmentHeadId": 27, "Remarks": "" } ] }
```
Same employee validation as 3.1. `null` is allowed.

### 3.3 Return the head when reading departments
Extend `GET /api/hr/get-department-template` (`DepartmentDropdownDto`) with `DepartmentHeadId` and `DepartmentHeadName` (`Fname Mname Lname` from `EmployeeTable`).

### 3.4 Employee dropdown (prerequisite)
The HR modal and the requisition form call `GET /api/hr/get-all-employees-simple` and read `data[]` with `EmployeeId` and `Fullname`. **I could not find this route in `ess-api`.** Confirm it exists and returns active employees as:
```json
{ "data": [ { "EmployeeId": 27, "Fullname": "Maria Santos" } ] }
```

---

## 4. Purchasing endpoints

### 4.1 Resolve the approver
`GET /api/purchasing/resolve-requisition-approver` — `[Authorize]`

Query (all optional hints; the server derives the department from the JWT user using the chain in section 1):
`?userId=17&hrDepTempChildId=4&departmentId=12`

- Ignore `userId` if it differs from the JWT user (unless Super Admin).
- Use `hrDepTempChildId` only when the JWT user has no active position.

```json
{ "success": true, "data": {
    "HrDepTempChildId": 4,
    "DepartmentName": "Finance",
    "DepartmentHeadId": 27,
    "DepartmentHeadName": "Maria Santos",
    "ApproverUserId": 31 } }
```
**Frontend contract:** it uses `ApproverUserId` as the `ApproverId` and `DepartmentHeadName` as the label.

Failures (never return a 200 with a null approver):
| Case | Status | message |
|---|---|---|
| User has no employee link or no active department | 422 | "Your account has no department assigned." |
| Department has `DepartmentHeadId = NULL` | 422 | "A Department Head has not been assigned to this department." |
| Head has no active user account | 422 | "The assigned Department Head has no active user account." |

### 4.2 Create the requisition
`POST /api/purchasing/create-request-form` (existing; add the approval behaviour)

Request (what the frontend sends now):
```json
{
  "RequestDate": "2026-12-10",
  "RequestorId": 17,
  "HrDepTempChildId": null,
  "CampusId": 1,
  "TransactionType": "Job Order",
  "Remarks": "Replenishment",
  "UnitHeadId": null,
  "BudgetOfficerId": null,
  "ApproverId": 31,
  "ApprovalStatus": "Pending",
  "CreatedByUserId": 17,
  "Items": [ { "Quantity": 3, "Unit": "roll", "Description": "THHN wire #12", "UnitCost": 1250.5, "Amount": 3751.5 } ],
  "Suppliers": [ { "SupplierId": 4 } ]
}
```
Server rules:
1. **Ignore** `ApproverId`, `ApprovalStatus`, `HrDepTempChildId` and `CreatedByUserId` from the body. Re-run the section 1 resolution for the JWT user and set:
   `ApproverId = ApproverUserId`, `HrDepTempChildId = DepChildId`, `ApprovalStatus = 'Pending'`, `ApprovalRemarks = NULL`, `ApprovedAt = NULL`, `CreatedByUserId = JWT UserId`.
2. If resolution fails, return the same 422 as 4.1 and save nothing.
3. One transaction for master + `RequisitionChildTable` + `RequisitionSupplierTable` + a `RequisitionHistoryTable` row (`PreviousStatus = NULL`, `NewStatus = 'Pending'`).
4. Recompute `Amount = Quantity * UnitCost` and the total on the server. Reject empty `Items` or any `Quantity <= 0` (400).
5. `RequestorId` is an `EmployeeId` (the "Requested By" dropdown), not a `UserId`.

```json
{ "success": true, "message": "Requisition submitted for Department Head approval.",
  "data": { "RequisitionMasterId": 101, "ApproverId": 31, "ApprovalStatus": "Pending" } }
```

### 4.3 Requisition list (existing page)
`GET /api/purchasing/get-request-forms?page&pageSize&search&status`

Return `ApprovalStatus`, `ApprovalRemarks`, `ApprovedAt`, `ApproverId` and `ApproverName` on each row, and make `status` filter on `ApprovalStatus`. The list screen shows `ApprovalStatus` as its badge.

### 4.4 Approval queue
`GET /api/purchasing/requisition-approval-queue?approverId=31&page=1&pageSize=10&search=&status=Pending`

- `WHERE ApproverId = <JWT UserId> AND ApprovalStatus = @status`. If `approverId` is sent and differs from the JWT user -> 403 (Super Admin may view any queue).
- `search` matches requisition id, requestor name, department, campus, transaction type.
- Newest first.

```json
{ "data": [ {
    "RequisitionMasterId": 101,
    "DateRequest": "2026-12-10T00:00:00",
    "RequestorName": "Victor Montero",
    "DepartmentName": "Finance",
    "CampusName": "Main Campus",
    "TransactionType": "Job Order",
    "Remarks": "Replenishment",
    "TotalAmount": 3751.50,
    "ApproverId": 31,
    "ApprovalStatus": "Pending",
    "ApprovalRemarks": null,
    "ApprovedAt": null,
    "Items": [ { "Quantity": 3, "Unit": "roll", "Description": "THHN wire #12", "UnitCost": 1250.50, "Amount": 3751.50 } ],
    "Suppliers": [ { "SupplierId": 4, "CompanyName": "ABC Trading", "BillingAddress": "…", "ContactPhone": "…" } ]
  } ], "totalRecords": 1 }
```
Items and suppliers are nested so the detail modal needs no second call.

### 4.5 Approve or reject
`PATCH /api/purchasing/requisition-approval/{requisitionMasterId}`

```json
{ "approverId": 31, "approvalStatus": "Approved", "approvalRemarks": "OK for replenishment." }
```
`approvalStatus` must be exactly `Approved` or `Rejected` (the frontend sends these two values).

Rules, in this order:
| Check | Status |
|---|---|
| Requisition not found | 404 |
| JWT `UserId` != `ApproverId` on the requisition (Super Admin excluded) | 403 "Only the assigned Department Head can approve or reject this requisition." |
| `ApprovalStatus` is not `Pending` | 409 "This requisition has already been approved/rejected." |
| `approvalStatus` not `Approved`/`Rejected` | 422 |
| `Rejected` with empty `approvalRemarks` | 422 "Remarks are required when rejecting." |

On success, in one transaction:
- Set `ApprovalStatus`, `ApprovalRemarks`, `ApprovedAt = UTC now` (both outcomes), `ModifiedByUserId = JWT`, `DateModified = now`.
- Insert a `RequisitionHistoryTable` row: `PreviousStatus = 'Pending'`, `NewStatus`, `Remarks`, `ApprovedByUserId = JWT`.
- Guard against double submit: `UPDATE ... WHERE RequisitionMasterId = @id AND ApprovalStatus = 'Pending'` and check rows affected; 0 rows -> 409.

```json
{ "success": true, "message": "Requisition approved.",
  "data": { "RequisitionMasterId": 101, "ApprovalStatus": "Approved",
            "ApprovalRemarks": "OK for replenishment.", "ApprovedAt": "2026-12-10T08:30:00Z" } }
```

---

## 5. Security checklist
- Every endpoint is `[Authorize]`. 3.1 additionally needs `AppRoles.HrOrAdmin`.
- Authorize approval by **ownership** (`ApproverId == JWT UserId`), not by role. A Department Head can hold any role.
- Never accept approver, status, department or creator ids from the client as truth; recompute them.
- Use UTC timestamps; return ISO 8601.
- Log every decision (who, old/new status, remarks, time) via the history row.
- Do not leak other approvers' requisitions through `search` or paging.

## 6. Test cases
1. Assign a head in HR, create a requisition as an employee of that department -> `ApproverId` is the head's `UserId`, status `Pending`.
2. Department with no head -> create returns 422 and saves nothing.
3. Head has no active user -> 422.
4. Head sees the item in the queue; another user's queue is empty; requesting another user's queue -> 403.
5. Approve -> status `Approved`, history row written; second approve -> 409.
6. Reject without remarks -> 422; with remarks -> `Rejected`.
7. A user who is not the approver calls the PATCH directly -> 403.
8. Change the department head after creation -> old requisitions keep their original `ApproverId`.

## 7. Open decisions for the team
- **Whose department?** This spec routes by the *logged-in creator*. The form also has a separate "Requested By" employee. If purchasing staff create requisitions on behalf of others, route by `RequestorId`'s department instead (same chain, start at `EmployeePositionsTable.EmployeeId = RequestorId`). Pick one before building.
- **Who may open the approval page?** The frontend route allows roles 10, 19 and 20 only. Department Heads in other roles cannot open it until the route and menu allow them.
- **Self-approval:** allowed by default when the creator is the head.
