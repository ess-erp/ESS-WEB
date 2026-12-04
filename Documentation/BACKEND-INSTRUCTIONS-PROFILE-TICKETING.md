# Backend Instructions: Profile and Ticketing

You are working on the .NET Web API (C#, EF Core, SQL Server) used by the ESS-WEB React frontend.
Implement the endpoints below. The frontend is already finished and calls them exactly as written,
so keep the routes, the JSON field names and the status codes unchanged.

Before you start, read how the existing code does these things and copy it:
a service method that returns `HttpSuccessDto`, EF Core `db.XxxTables`, `BCrypt.Net.BCrypt`
for passwords, soft delete with `ActiveStatus = "DR"`, and `DateTime.Now` for dates
(see `CreateUser`, `UpdateUserRoles`, `GetUserById`).

## Rules for every endpoint in this file

1. **Authorization:** `[Authorize]` for any logged-in user (all roles).
2. **Identify the user from the JWT only.** Read the user ID from the token claims in the
   controller. Never accept a user ID, created-by ID or status from the request body or query.
3. **Success:** HTTP 200 with `{ "message": "...", "data": ... }`.
4. **Failure:** a real non-2xx status with `{ "message": "..." }`. The frontend shows `message`
   to the user for any non-2xx response. Use 400 for invalid input, 404 for not found.
   Do not use 401 or 403 for "wrong password" or "not your ticket", because those may be treated
   as an expired session.
5. **JSON:** use camelCase property names, exactly as shown in the examples.
6. **Database access:** parameterized queries through EF Core only. For search use
   `EF.Functions.Like` or `Contains`, never string-built SQL.
7. **Error handling:** do not swallow exceptions. If you wrap one, keep the inner exception
   (`throw new Exception("...", ex)`).
8. **Secrets:** never return password hashes or tokens, and never log passwords.
9. Soft delete only. Read queries must filter `ActiveStatus == "Y"` on every table that has it.

---

# Part 1: Profile page

The Profile page shows the logged-in user's account and lets them change their password.

## 1.1 Get account details

`GET /shared/get-account-details` (no parameters)

Return the logged-in user's profile:

```json
{
  "data": {
    "userId": 15,
    "fname": "Admission",
    "mname": "",
    "lname": "Admin",
    "email": "admission@ess.edu.ph",
    "mobileNo": "+63 912 345 6789",
    "campusName": "Main-Campus",
    "departmentName": "Registrar & Admissions",
    "dateHired": "2021-08-01T00:00:00",
    "roles": [
      { "userRoleId": 3, "userRoleName": "Admissions Officer", "isPrimaryRole": true }
    ],
    "avatar": null
  }
}
```

How to fill it:
- `fname`, `mname`, `lname`, `email`, `campusId` come from `UsersTable`; `campusName` from `CampusTable`.
- `roles` are the user's active assignments: `UserRoleAssignmentTable.ActiveStatus == "Y"` joined to
  `UserRoleTable.ActiveStatus == "Y"`, with `isPrimaryRole` from the assignment (same as `GetUserById`).
- `mobileNo`, `departmentName`, `dateHired` and `avatar`: find the real column or table in the
  database (employee, HR or profile tables). If a value has no source, or the user is a parent or
  student without one, return `null`. Do not invent columns. List in your summary which fields you
  could not source.
- The frontend falls back to `dateCreated` for the join date, so also return `"dateCreated"` from
  `UsersTable.DateCreated`.
- Return 404 `{ "message": "Account not found." }` if the token's user doesn't exist or is inactive.

## 1.2 Change password

`POST /shared/change-password`

```json
{ "currentPassword": "old-secret", "newPassword": "new-secret", "confirmPassword": "new-secret" }
```

Steps:
1. Read the user ID from the JWT. 404 `{ "message": "Account not found." }` if missing or inactive.
2. Validate input, each failure is HTTP 400 with its own message:
   - any field empty: `"Please fill in all fields."`
   - `newPassword` shorter than 6 characters: `"New password must be at least 6 characters."`
   - `newPassword == currentPassword`: `"New password must be different from the current password."`
   - `newPassword != confirmPassword`: `"New password and confirmation do not match."`
3. Verify `currentPassword` against the stored hash with `BCrypt.Net.BCrypt.Verify`.
   If wrong: HTTP 400 `{ "message": "Current password is incorrect." }`.
4. Save `BCrypt.Net.BCrypt.HashPassword(newPassword)` and set `DateUpdated = DateTime.Now`.
5. Return `{ "message": "Your password was changed successfully." }`.

Also:
- Slow down brute force: if the project already has a login lockout or attempt-limit pattern,
  reuse it for wrong current passwords. If not, say so in your summary instead of building a new system.
- Do not change the JWT. Existing tokens stay valid until they expire (tell me if the project
  has a token-revocation mechanism that should be triggered here).

---

# Part 2: Ticketing

The Ticketing page (`/ticketing`) lists the user's support tickets, opens one ticket's details,
and creates tickets.

## 2.1 Database tables

Run this script (it is safe to run twice). It assumes `UsersTable.UserId` is `BIGINT` and
`CampusTable.CampusId` is `INT`; change those two types if they are different in this database.
Add matching EF Core entities and `DbSet`s (`TicketTable`, `TicketCommentTable`,
`TicketAttachmentTable`, `TicketHistoryTable`), following the existing scaffolding style.
`TicketNo` is a computed column: map it as read-only (`ValueGeneratedOnAddOrUpdate`) and never
set it from code.

There is **no ticket category table**. A ticket belongs to the **department of the user who
creates it** (`DepartmentId`, see 2.5). Use the department source the project already has: the
same one used for `departmentName` in `GET /shared/get-account-details`. In the script below
`DepartmentId` is a plain nullable `INT`. Before running it, find that department table, set the
column's type to match its key, and add the foreign key
(`CONSTRAINT FK_TicketTable_Department FOREIGN KEY (DepartmentId) REFERENCES dbo.<DepartmentTable> (<key>)`).
If departments are not stored in a table (for example only a text column on the user or employee
record), replace `DepartmentId` with `DepartmentName NVARCHAR(100) NULL` and say so in your summary.

```sql
-- 1. Tickets
IF OBJECT_ID('dbo.TicketTable', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketTable (
        TicketId          BIGINT IDENTITY(1,1) NOT NULL
            CONSTRAINT PK_TicketTable PRIMARY KEY,
        TicketNo          AS ('TKT-' + RIGHT('00000' + CAST(TicketId AS VARCHAR(20)), 5)) PERSISTED,
        Subject           NVARCHAR(200) NOT NULL,
        Description       NVARCHAR(MAX) NOT NULL,
        DepartmentId      INT           NULL,   -- the creator's department; add the FK as explained above
        Priority          VARCHAR(10)   NOT NULL
            CONSTRAINT DF_TicketTable_Priority DEFAULT 'MEDIUM'
            CONSTRAINT CK_TicketTable_Priority CHECK (Priority IN ('LOW','MEDIUM','HIGH','URGENT')),
        Status            VARCHAR(15)   NOT NULL
            CONSTRAINT DF_TicketTable_Status DEFAULT 'OPEN'
            CONSTRAINT CK_TicketTable_Status CHECK (Status IN ('OPEN','IN_PROGRESS','RESOLVED','CLOSED')),
        CreatedByUserId   BIGINT        NOT NULL
            CONSTRAINT FK_TicketTable_CreatedBy
            REFERENCES dbo.UsersTable (UserId),
        CampusId          INT           NULL
            CONSTRAINT FK_TicketTable_Campus
            REFERENCES dbo.CampusTable (CampusId),
        AssignedToUserId  BIGINT        NULL
            CONSTRAINT FK_TicketTable_AssignedTo
            REFERENCES dbo.UsersTable (UserId),
        DateCreated       DATETIME      NOT NULL
            CONSTRAINT DF_TicketTable_DateCreated DEFAULT GETDATE(),
        DateModified      DATETIME      NULL,
        DateResolved      DATETIME      NULL,
        DateClosed        DATETIME      NULL,
        ActiveStatus      VARCHAR(2)    NOT NULL
            CONSTRAINT DF_TicketTable_ActiveStatus DEFAULT 'Y'
    );

    CREATE UNIQUE INDEX UX_TicketTable_TicketNo      ON dbo.TicketTable (TicketNo);
    CREATE INDEX IX_TicketTable_Status_Priority      ON dbo.TicketTable (Status, Priority) INCLUDE (DateCreated);
    CREATE INDEX IX_TicketTable_CreatedByUserId      ON dbo.TicketTable (CreatedByUserId);
    CREATE INDEX IX_TicketTable_AssignedToUserId     ON dbo.TicketTable (AssignedToUserId);
    CREATE INDEX IX_TicketTable_DepartmentId         ON dbo.TicketTable (DepartmentId);
    CREATE INDEX IX_TicketTable_DateCreated          ON dbo.TicketTable (DateCreated DESC);
END
GO

-- 3. Comments / replies (not used by the UI yet)
IF OBJECT_ID('dbo.TicketCommentTable', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketCommentTable (
        CommentId     BIGINT IDENTITY(1,1) NOT NULL
            CONSTRAINT PK_TicketCommentTable PRIMARY KEY,
        TicketId      BIGINT        NOT NULL
            CONSTRAINT FK_TicketCommentTable_Ticket
            REFERENCES dbo.TicketTable (TicketId),
        UserId        BIGINT        NOT NULL
            CONSTRAINT FK_TicketCommentTable_User
            REFERENCES dbo.UsersTable (UserId),
        Comment       NVARCHAR(MAX) NOT NULL,
        IsInternal    BIT           NOT NULL
            CONSTRAINT DF_TicketCommentTable_IsInternal DEFAULT 0,
        DateCreated   DATETIME      NOT NULL
            CONSTRAINT DF_TicketCommentTable_DateCreated DEFAULT GETDATE(),
        ActiveStatus  VARCHAR(2)    NOT NULL
            CONSTRAINT DF_TicketCommentTable_ActiveStatus DEFAULT 'Y'
    );

    CREATE INDEX IX_TicketCommentTable_TicketId ON dbo.TicketCommentTable (TicketId, DateCreated);
END
GO

-- 4. Attachments (not used by the UI yet)
IF OBJECT_ID('dbo.TicketAttachmentTable', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketAttachmentTable (
        AttachmentId     BIGINT IDENTITY(1,1) NOT NULL
            CONSTRAINT PK_TicketAttachmentTable PRIMARY KEY,
        TicketId         BIGINT        NOT NULL
            CONSTRAINT FK_TicketAttachmentTable_Ticket
            REFERENCES dbo.TicketTable (TicketId),
        CommentId        BIGINT        NULL
            CONSTRAINT FK_TicketAttachmentTable_Comment
            REFERENCES dbo.TicketCommentTable (CommentId),
        FileName         NVARCHAR(255) NOT NULL,
        FilePath         NVARCHAR(500) NOT NULL,
        ContentType      VARCHAR(100)  NULL,
        FileSize         BIGINT        NOT NULL
            CONSTRAINT CK_TicketAttachmentTable_FileSize CHECK (FileSize > 0 AND FileSize <= 10485760),
        UploadedByUserId BIGINT        NOT NULL
            CONSTRAINT FK_TicketAttachmentTable_User
            REFERENCES dbo.UsersTable (UserId),
        DateCreated      DATETIME      NOT NULL
            CONSTRAINT DF_TicketAttachmentTable_DateCreated DEFAULT GETDATE(),
        ActiveStatus     VARCHAR(2)    NOT NULL
            CONSTRAINT DF_TicketAttachmentTable_ActiveStatus DEFAULT 'Y'
    );

    CREATE INDEX IX_TicketAttachmentTable_TicketId ON dbo.TicketAttachmentTable (TicketId);
END
GO

-- 5. History / audit log
IF OBJECT_ID('dbo.TicketHistoryTable', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketHistoryTable (
        HistoryId        BIGINT IDENTITY(1,1) NOT NULL
            CONSTRAINT PK_TicketHistoryTable PRIMARY KEY,
        TicketId         BIGINT        NOT NULL
            CONSTRAINT FK_TicketHistoryTable_Ticket
            REFERENCES dbo.TicketTable (TicketId),
        ChangedByUserId  BIGINT        NOT NULL
            CONSTRAINT FK_TicketHistoryTable_User
            REFERENCES dbo.UsersTable (UserId),
        FieldName        VARCHAR(50)   NOT NULL,
        OldValue         NVARCHAR(200) NULL,
        NewValue         NVARCHAR(200) NULL,
        DateChanged      DATETIME      NOT NULL
            CONSTRAINT DF_TicketHistoryTable_DateChanged DEFAULT GETDATE()
    );

    CREATE INDEX IX_TicketHistoryTable_TicketId ON dbo.TicketHistoryTable (TicketId, DateChanged);
END
GO

```

## 2.2 Who can see which tickets (applies to 2.3, 2.4 and the `summary`)

- **Every user** (any role) sees and opens **only the tickets they filed themselves**
  (`CreatedByUserId` = the user in the JWT).
- **Only the Super Admin** sees **all** tickets filed by every user, and is the only one who may
  edit or assign tickets (2.7, 2.8). Keep the allowed role IDs in one place, a constant or setting
  named `TicketAdminRoleIds`, with the default `[20]` (Super Admin). Use it for every admin check
  in this part. Tell me in your summary where it lives.
- Do the check on the server from the roles in the JWT. The frontend only hides the controls; it
  is not security.
- Opening a ticket the user may not see returns HTTP 404 `{ "message": "Ticket not found." }`
  (404, not 403, so ticket IDs can't be guessed).
- Admin-only endpoints (2.7, 2.8) called by anyone else return HTTP 403
  `{ "message": "Only a Super Admin can do this." }`.

## 2.3 List tickets

`GET /shared/get-tickets?page=1&pageSize=10&search=&status=&priority=`

- `page` starts at 1 (default 1). `pageSize` default 10, maximum 100 (clamp it).
- `search` matches `TicketNo`, `Subject` or the department name (contains, case-insensitive). Empty = no filter.
- `status` is `OPEN`, `IN_PROGRESS`, `RESOLVED` or `CLOSED`; `priority` is `LOW`, `MEDIUM`, `HIGH` or
  `URGENT`. Empty = no filter. An unknown value returns HTTP 400.
- Only `ActiveStatus == "Y"` tickets, newest first (`DateCreated DESC`), paged with Skip/Take.

Response:

```json
{
  "data": [
    {
      "ticketId": 12,
      "ticketNo": "TKT-00012",
      "subject": "Cannot access payroll module",
      "departmentName": "Registrar & Admissions",
      "priority": "HIGH",
      "status": "OPEN",
      "createdDate": "2026-01-15T10:30:00",
      "lastUpdated": "2026-01-15T10:30:00",
      "assignedTo": "Juan Dela Cruz",
      "assignedToUserId": 7,
      "filedByName": "Maria Santos",
      "filedByUserId": 21
    }
  ],
  "totalRecords": 37,
  "page": 1,
  "pageSize": 10,
  "summary": { "open": 5, "inProgress": 3, "resolved": 9 }
}
```

- `lastUpdated` = `DateModified`, or `DateCreated` when `DateModified` is null.
- `assignedTo` = the assignee's full name (`Fname Lname`), or `null` when unassigned;
  `assignedToUserId` = their user ID, or `null`.
- `filedByName` / `filedByUserId` = the user who filed the ticket (`CreatedByUserId`, full name).
  Return them for every row (a normal user only ever gets themselves).
- The Super Admin's list contains every active ticket from every user; for everyone else it is
  limited to their own tickets (2.2). The `search` text also matches `filedByName` (the filer's name).
- `totalRecords` = count **after** search and filters (used for the pager).
- `summary` is computed for the tickets this user may see and **ignores** search, status and
  priority filters:
  - `open`: tickets with status `OPEN`.
  - `inProgress`: status `IN_PROGRESS`.
  - `resolved`: tickets resolved in the current calendar month (`DateResolved` in this month).
  - There is no average response time any more. Do not compute it.

## 2.4 One ticket (details of a row)

`GET /shared/get-ticket/{ticketId}`

Returns the same fields as a list row, plus the description and the change history:

```json
{
  "data": {
    "ticketId": 12,
    "ticketNo": "TKT-00012",
    "subject": "Cannot access payroll module",
    "departmentName": "Registrar & Admissions",
    "priority": "HIGH",
    "status": "IN_PROGRESS",
    "description": "Full text entered by the user...",
    "createdDate": "2026-01-15T10:30:00",
    "lastUpdated": "2026-01-15T11:00:00",
    "assignedTo": "Juan Dela Cruz",
    "assignedToUserId": 7,
    "filedByName": "Maria Santos",
    "filedByUserId": 21,
    "history": [
      {
        "historyId": 1,
        "fieldName": "Status",
        "oldValue": "OPEN",
        "newValue": "IN_PROGRESS",
        "changedByName": "Juan Dela Cruz",
        "dateChanged": "2026-01-15T11:00:00"
      }
    ],
    "attachments": [
      { "attachmentId": 4, "fileName": "screenshot.png", "fileSize": 182340, "contentType": "image/png" }
    ]
  }
}
```

- `history` comes from `TicketHistoryTable`, oldest first, with `changedByName` = the full name of
  `ChangedByUserId`.
- `attachments` are the ticket's active `TicketAttachmentTable` rows (`ActiveStatus == "Y"`),
  oldest first. Return only the fields shown. Never return `FilePath`.
- Do not include comments yet.
- Apply rule 2.2. 404 `{ "message": "Ticket not found." }` when missing, inactive or not visible.

## 2.5 Create a ticket

`POST /shared/create-ticket` with `Content-Type: multipart/form-data` (bind with `[FromForm]`).
The frontend always sends it as a form so that one optional file can be attached.

Form fields:

| Field | Type | Required |
|---|---|---|
| `subject` | text | yes |
| `priority` | text | yes |
| `description` | text | yes |
| `file` | file (`IFormFile`) | **no, optional (nullable)**, at most one |

**The file must be nullable.** The form often arrives with no `file` part at all. Declare it as
`public IFormFile? File { get; set; }` (or `IFormFile? file` as a parameter) with no `[Required]`.
If the project has `<Nullable>enable</Nullable>`, a non-nullable `IFormFile` is treated as required
by model validation and the request fails with `"The File field is required."` before your code
runs. Treat a missing file, or an empty one (`Length == 0` with no file name), as "no attachment":
create the ticket and write **no** `TicketAttachmentTable` row. Only reject an empty file when a
file name was actually sent.

Validation (HTTP 400 with a clear `message` for each):
- `subject`: required after trimming, at most 200 characters.
- `description`: required after trimming, at most 5000 characters.
- `priority`: one of `LOW`, `MEDIUM`, `HIGH`, `URGENT`.
- `file` (only when present):
  - Allowed extensions: `.png`, `.jpg`, `.jpeg`, `.pdf`, `.docx`. Anything else:
    `"Only PNG, JPG, PDF or DOCX files are allowed."`
  - At most 10 MB (10485760 bytes) and not empty: `"The file is larger than 10 MB."`
  - Check more than the extension: confirm the file's leading bytes (magic numbers) match its
    type (PNG, JPEG, PDF, ZIP/OOXML for docx). Reject a mismatch with
    `"The file content does not match its type."`
  - Also enforce the 10 MB limit at the framework level (`RequestSizeLimit` /
    `RequestFormLimits`) for this action.

Insert one `TicketTable` row:
- `Status = 'OPEN'`, `CreatedByUserId` from the JWT, `CampusId` = the creator's campus
  (`UsersTable.CampusId`), `AssignedToUserId = null`, `DateCreated = DateTime.Now`.
- `DepartmentId` = the **creator's own department**, looked up on the server from the same
  source as `departmentName` in `get-account-details`. The client does not send a department or
  category. If the user has no department, store `NULL` and still create the ticket (do not fail).
- Ignore any `status`, `assignedTo`, `createdByUserId`, `departmentId`, `categoryId` or `ticketNo`
  sent by the client.
- Do not add a history row for the creation (the page shows "Ticket Created" itself).

When a `file` is sent, save it and insert one `TicketAttachmentTable` row in the **same
transaction** as the ticket (`TicketId`, `FileName`, `FilePath`, `ContentType`, `FileSize`,
`UploadedByUserId` = the JWT user, `CommentId = null`):
- Store the file in the folder the project already uses for uploads (follow
  `upload-student-document`), or a new `uploads/tickets/` folder **outside any publicly served
  path**. Name the stored file with a generated GUID plus the validated extension. Never use the
  client's file name in a path; keep the original name only in `FileName` (strip any directory
  parts and invalid characters).
- If the database insert fails, delete the stored file so no orphan is left. If saving the file
  fails, roll back the ticket and return HTTP 500 with a `message`.

Response (the frontend shows `message` and reads `data.ticketNo`):

```json
{ "message": "Ticket TKT-00012 was created.", "data": { "ticketId": 12, "ticketNo": "TKT-00012" } }
```

Re-read the row after `SaveChangesAsync` so `TicketNo` (computed by the database) is filled in.

## 2.6 Department on tickets (replaces the old category dropdown)

There is no category dropdown and no `get-ticket-categories` endpoint. Do not build them. The
ticket list and details return the creator's department as `departmentName` (a text value, or
`null` when the ticket has none), from the `DepartmentId` saved when the ticket was created.
Support staff may later filter by department; that is not needed now.

## 2.7 Update / assign a ticket (Super Admin only)

`POST /shared/update-ticket` with a JSON body:

```json
{ "ticketId": 12, "status": "IN_PROGRESS", "priority": "HIGH", "assignedToUserId": 7 }
```

`assignedToUserId` is `null` to leave the ticket unassigned. The frontend always sends all three
values (the current ones when unchanged).

Rules:
1. The caller's roles (from the JWT) must include one of `TicketAdminRoleIds`, otherwise HTTP 403
   (see 2.2). Check this before touching the database.
2. Find the ticket (`ActiveStatus == "Y"`), otherwise 404 `{ "message": "Ticket not found." }`.
3. Validate (HTTP 400 with a clear `message`): `status` in `OPEN|IN_PROGRESS|RESOLVED|CLOSED`,
   `priority` in `LOW|MEDIUM|HIGH|URGENT`, and, when `assignedToUserId` is not null, that user
   exists, is active, and is one of the people returned by 2.8. Reject anything else with
   `"That person can't be assigned to tickets."`.
4. Do everything in **one transaction**. For each of the three fields that actually changed:
   - update `TicketTable`;
   - insert a `TicketHistoryTable` row (`TicketId`, `ChangedByUserId` = the JWT user,
     `FieldName` = `Status`, `Priority` or `AssignedTo`, `OldValue`, `NewValue`).
     For `AssignedTo` store the people's **full names** in `OldValue`/`NewValue` (use `Unassigned`
     for null), because the page prints these values as text.
   - If nothing changed, do not write history; still return success.
5. Set `DateModified = DateTime.Now` when anything changed. Keep the dates consistent with the status:
   - becoming `RESOLVED`: set `DateResolved = DateTime.Now` (if it was not already resolved);
   - becoming `CLOSED`: set `DateClosed = DateTime.Now`; if `DateResolved` is null, set it too;
   - moving back to `OPEN` or `IN_PROGRESS`: set `DateResolved` and `DateClosed` to `NULL`.
6. Use `ChangedByUserId` from the JWT. Never read the editing user from the body.

Response:

```json
{
  "message": "Ticket TKT-00012 was updated.",
  "data": { "ticketId": 12, "status": "IN_PROGRESS", "priority": "HIGH",
            "assignedToUserId": 7, "assignedTo": "Juan Dela Cruz", "lastUpdated": "2026-01-15T11:00:00" }
}
```

## 2.8 People a ticket can be assigned to (Super Admin only)

`GET /shared/get-ticket-assignees`

- Super Admin only (403 for everyone else, see 2.2).
- Return active users (`UsersTable.ActiveStatus == "Y"`) who have at least one active role
  assignment, **excluding** users whose only roles are Student (16) or Parent (17). Keep the
  excluded role IDs in one constant named `TicketAssigneeExcludedRoleIds`, default `[16, 17]`, and
  say in your summary where it lives.
- Order by full name.

```json
{ "data": [ { "userId": 7, "fullName": "Juan Dela Cruz", "primaryRoleName": "Academic Staff" } ] }
```

## 2.9 Download an attachment

`GET /shared/download-ticket-attachment/{attachmentId}`

- Find the active attachment, then apply rule 2.2 to **its ticket**: a normal user can download
  only files of their own tickets. 404 `{ "message": "File not found." }` when missing, inactive
  or not visible.
- Return the file bytes (`File(...)`) with the stored `ContentType` and `FileName` as the download
  name, and the header `X-Content-Type-Options: nosniff`. Use `Content-Disposition: attachment`
  (never inline), so uploaded files are not rendered by the browser.
- The frontend fetches it with the `Authorization` header and saves the blob, so the response
  must be the raw file, not JSON.

## 2.10 Out of scope (do not build yet)

Comments and replies have no UI yet. Editing a ticket's subject or description is not allowed,
only status, priority and assignee (2.7). Leave `TicketCommentTable` ready for later.

---

# Deliverables

1. The code for Part 1 and Part 2: controller actions, service methods, DTOs, EF entities.
2. The SQL script run result (or the migration, if the project uses EF migrations).
3. A summary listing each endpoint (route, method, roles) and where `TicketAdminRoleIds` and
   `TicketAssigneeExcludedRoleIds` live.
4. The profile fields you could not source (`mobileNo`, `departmentName`, `dateHired`, `avatar`).
5. Every assumption you made, and anything you could not do.

## Quick test checklist (run these before you report)

- Profile: GET returns the current user only; change password with a wrong current password gives
  400 "Current password is incorrect."; with a valid one, the user can log in with the new password
  and not the old one.
- Tickets: user A cannot see or open user B's ticket (404); the Super Admin sees both, with
  `filedByName` set correctly; search, status and priority filters and paging return the right
  counts; `summary` ignores the filters.
- Admin only: a non-Super-Admin calling `update-ticket` or `get-ticket-assignees` gets 403 and
  nothing changes; the Super Admin can change status, priority and assignee, each change writes one
  history row with the right old/new values, `RESOLVED` sets `DateResolved`, moving back to `OPEN`
  clears it, an inactive or Parent/Student user can't be assigned (400), and a request that changes
  nothing writes no history.
- Create: an invalid priority gives 400, and a `categoryId` or `departmentId` sent by the client is
  ignored (the ticket gets the creator's department); a valid request returns `ticketNo` like
  `TKT-00012` and the ticket appears at the top of the user's list with status `OPEN`.
- Attachments are optional: a create request with **no `file` part** succeeds, returns a `ticketNo`,
  and creates no `TicketAttachmentTable` row.
- Attachments: a `.png` under 10 MB is saved and listed in the ticket details; a `.exe`, a file over
  10 MB, and a text file renamed to `.png` are each rejected with 400 and leave no ticket or file
  behind; user A cannot download user B's attachment (404); downloading returns the exact bytes.