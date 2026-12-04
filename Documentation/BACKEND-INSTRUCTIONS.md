# Backend Changes Required by Frontend Updates (ESS-WEB)

You are working on the .NET Web API (C#, EF Core) used by the ESS-WEB React frontend.
The frontend was updated in the areas below. Make the backend match these contracts.

## General rules

- Follow the existing patterns in the codebase: service methods returning `HttpSuccessDto`,
  EF Core with transactions for multi-step writes, soft delete with `ActiveStatus = "DR"`,
  `DateCreated` / `DateModified` / `DateUpdated` set with `DateTime.Now`.
- Find the real entity and table names in the code (for example the section-student table).
  Do not invent new tables unless a section below says so.
- Success responses: HTTP 200 with `{ "message": "...", "data": ... }`.
- Error responses: a non-2xx status with `{ "message": "..." }`. The frontend shows `message`
  for any non-2xx response, so do not return 200 for failures.
- JSON is read in camelCase by the Super Admin pages and in PascalCase by the SRU pages
  (for example `SectionId`, `StudentNumber`). Keep whatever casing each endpoint returns today.
- Role IDs used by the frontend routes: SRU = 5, Academics = 6, Super Admin = 20.
- When an endpoint records who did something (`CreatedByUserId`, `UpdatedByUserId`,
  `AssignedByUserId`), take the user ID from the JWT claims in the controller. The frontend
  also sends it in the body, but the body value must not be trusted.

---

## 1. SRU – Update students in a section (NEW endpoint, highest priority)

SRU can now add and remove students in a section. There is no endpoint that removes students,
so the frontend calls a new endpoint that replaces a section's full student list.

**Endpoint:** `POST /sru/update-student-section`
**Allowed roles:** 5, 20

**Request body:**
```json
{
  "SectionId": 12,
  "UpdatedByUserId": 5,
  "SectionListChildDtos": [
    { "StudentId": 101, "StudentNumber": "2026-0001" },
    { "StudentId": 102, "StudentNumber": "2026-0002" }
  ]
}
```
`SectionListChildDtos` is the complete list of students that must be in the section after saving.
It can be empty (meaning: remove everyone).

**Logic (one transaction):**
1. Return 404 with a message if the section doesn't exist or isn't active.
2. Load the section's current active student rows (same table `insert-student-section` writes to).
3. Students currently in the section but not in the request: set `ActiveStatus = "DR"`
   and `DateModified = DateTime.Now`.
4. Students in the request that have a previous `"DR"` row for this section: reactivate it
   (`ActiveStatus = "Y"`, update `DateModified` and the "modified by" user).
5. Students in the request with no row for this section: insert a new active row,
   the same way `insert-student-section` does.
6. Leave unchanged students alone.
7. Optional but recommended: reject (HTTP 409) any student who is already active in a different
   section for the same school year, and list them in the message.
8. Save, commit, return `{ "message": "Students saved for section <SectionName>", "data": null }`.

Model this on the existing `UpdateUserRoles` method (deactivate removed, reactivate, add new).

## 2. SRU – Data needed by the student assignment screen

The assignment screen loads students by the section's level. Check these existing endpoints:

| Endpoint | Required in the response |
|---|---|
| `GET /sru/get-section-name` (sections created by Academics) | each row: `SectionId`, `SectionName`, `LevelId`, `LevelName`, `CampusName`, `SchoolYear` |
| `GET /sru/get-student-section-list` (sections with assigned students) | each row must also include **`LevelId`** (add it if missing), plus `SectionId`, `SectionName`, `LevelName`, `CampusName`, `SchoolYear`, `StudentCount` |
| `GET /sru/get-students-in-section?sectionId=` | `{ "data": [ { StudentId, StudentNumber, Fname, Mname, Lname, Gender } ] }` |
| `GET /sru/get-enrolled-student-list?levelId=&page=&pageSize=&search=` | `{ "data": [ { StudentId, StudentNumber, Fname, Mname, Lname, Gender } ], "totalRecords": n }`. Must accept `pageSize` up to 1000. |

- `Gender` must be filled in. The frontend splits lists by values starting with "m" (male) or "f" (female).
- Optional: in `get-enrolled-student-list`, exclude students already active in another section
  for the same school year.

## 3. Section creation moved from SRU to Academics

Section creation (create section, delete inactive section, add students) is now on the
Academics page `/academic/sectionentry`. It still calls the existing `/sru/...` endpoints.
SRU no longer creates or deletes sections; it only views them and assigns students (section 1).

Update authorization on these endpoints:

| Endpoint | Allowed roles |
|---|---|
| `POST /sru/insert-section-name` | 6, 20 (remove SRU) |
| `POST /sru/delete-inactive-section` | 6, 20 (remove SRU) |
| `POST /sru/delete-section` | 6, 20 (remove SRU) |
| `GET /sru/get-section-name` | 5, 6, 20 |
| `GET /sru/get-student-section-list` | 5, 6, 20 |
| `GET /sru/get-enrolled-student-list` | 5, 6, 20 |
| `GET /sru/get-students-in-section` | 5, 6, 20 |
| `POST /sru/insert-student-section` | 5, 6, 20 |
| `POST /sru/update-student-section` (new) | 5, 20 |
| `GET /sru/get-section-list-by-level-id` | 5, 6, 20 |

If you prefer to move the section endpoints to an Academics controller, keep the old routes
working until the frontend is switched, and list the new routes in your summary.

## 4. SRU – Summary Sheet uses calendarId

The Summary Sheet form now uses the school calendar dropdown, which returns a `CalendarId`.

**Endpoint:** `POST /sru/generate-summary-sheet`

**New request body:**
```json
{
  "calendarId": 3,
  "divId": 1,
  "levelId": 0,
  "term": "",
  "sectionId": 0,
  "filterByGrades": "",
  "gradeFormat": ""
}
```
- `schoolYear` (e.g. `"2026-2027"`) is **no longer sent**. Replace it with `calendarId` and
  look up the school year from the school calendar table.
- `0` / `""` means "no filter" for `levelId`, `sectionId`, `filterByGrades`, `gradeFormat`.
- Response is unchanged: `data.PdfBase64` with the PDF as base64.
- The frontend no longer lists or reopens old summary sheets (`reportId` requests and the
  summary sheet table endpoint are unused now). Keep them; don't delete.

## 5. SRU – Honor List Report (NEW endpoint)

The Honor List Report page has a filter form but no backend yet.

**Endpoint:** `POST /sru/generate-honor-list`
**Allowed roles:** 5, 20

**Request body:**
```json
{ "calendarId": 3, "divId": 1, "levelId": 0, "sectionId": 0 }
```
- `calendarId` and `divId` are required. `0` means "all" for `levelId` and `sectionId`.
- Return the same shape as the Summary Sheet: `{ "message": "...", "data": { "PdfBase64": "..." } }`.
- Ask me (the frontend owner) for the honor list rules (grade cut-offs, honor titles,
  which term) if they are not already defined in the backend. Do not guess them.

---

## 5b. Shared – Profile page and Ticketing (moved)

The Profile endpoints (`get-account-details`, `change-password`) and all Ticketing endpoints
(`get-tickets`, `get-ticket/{id}`, `create-ticket` with an optional file,
`update-ticket` and `get-ticket-assignees` for the Super Admin, `download-ticket-attachment/{id}`), including the SQL tables, are described in
**`BACKEND-INSTRUCTIONS-PROFILE-TICKETING.md`**. Use that file; it is the only up-to-date copy.

---

## 6. Super Admin – User Maintenance

### 6a. Create user – `POST /super-admin/users`
The frontend now sends fields that match `CreateSuperAdminUserDto`:
```json
{
  "fname": "Juan", "mname": "", "lname": "Dela Cruz",
  "email": "juan@setonedu.ph", "password": "secret1",
  "campusId": 1,
  "userRoleIds": [3, 7], "primaryRoleId": 3,
  "createdByUserId": 1
}
```
Changes:
- Duplicate email: return **HTTP 409** with `{ "message": "User with this email already exists" }`
  instead of 200.
- Set `CreatedByUserId` from the JWT, not the body.

### 6b. Update user – `PUT /super-admin/users/{userId}`
The frontend sends:
```json
{
  "userId": 15,
  "userRoleIds": [3, 7], "primaryRoleId": 3,
  "updatedByUserId": 1,
  "fname": "Juan", "mname": "", "lname": "Dela Cruz",
  "email": "juan@setonedu.ph", "campusId": 1, "activeStatus": "Y"
}
```
Changes:
- `UpdateUserRoles` only saves roles. Also save `Fname`, `Mname`, `Lname`, `Email`, `CampusId`
  on `UsersTable` (either extend the DTO and method, or add an update-profile step in the same
  transaction). Check that the new email isn't used by another user (409 if it is).
- "User not found": return **HTTP 404**, not 200.
- Set `UpdatedByUserId` / `AssignedByUserId` from the JWT.
- Use `userId` from the route; ignore a mismatching body value.
- `activeStatus` is sent but status changes go through the toggle endpoint. Ignore it here
  unless you decide otherwise.

### 6c. List users – `GET /super-admin/users`
- Response shape expected by the frontend: `{ users, totalRecords, currentPage, pageSize }`
  (wrapped in `{ data: ... }` is also fine).
- The status filter sends `status=Y` (active) or `status=N` (inactive). Confirm these are the
  values stored in `UsersTable.ActiveStatus`; tell me if they are different.

### 6d. Data repair (report only, do not run without approval)
Before the frontend fix, two bugs affected data:
- Editing a user sent no role IDs, so `UpdateUserRoles` set **all** of that user's role
  assignments to `"DR"`.
- Creating a user sent no role IDs, so new users were created **without** role assignments.

Write a read-only SQL query that lists affected users (users with no active role assignment,
and users whose role assignments were all set to `"DR"` recently). Show me the results.
Do not change any data without my confirmation.

### 6e. Small improvements (optional)
- `GetUserById` / `GetUsers` / `CreateUser` / `UpdateUserRoles`: replace
  `throw new Exception($"...{ex.Message}")` with `throw new Exception("...", ex)` (or let it bubble)
  so the stack trace is kept.
- `GetUserById`: load the campus name in the main query instead of a second query.

---

## Deliverables

1. Code changes for sections 1–6 (6e optional).
2. A short summary listing every endpoint added or changed, with its route, roles,
   request and response.
3. Any assumption you made, and anything you could not do.
