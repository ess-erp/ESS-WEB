---
inclusion: fileMatch
fileMatchPattern: "{**/*Notification*.{js,jsx},**/*SignalR*.jsx,**/GlobalToastHandler.jsx,**/NotificationState/*.js}"
---
# Notifications: Toast, Panel and Click-to-Open

How to create a notification in ESS-WEB so that **clicking it opens the right page**, both from the
live toast and from the Notification panel. There are two patterns:

- **Pattern A: opens one record** (reference: **`StudentOnlineApp`**). The notification carries an ID
  and the click opens `/page?Id=<id>`.
- **Pattern B: opens a list page, per role** (reference: **`TICKET_CREATED`**). There is no record ID.
  The page comes from the registry `src/GlobalFunction/notificationTypes.js`.

Reference this file manually with `#notifications` when you are not editing one of the notification files.

## 1. How the pieces fit

```
Backend event
  ├─ saves a row in the notification table  (type, title, message, SenderId, ActiveStatus 'P')
  └─ pushes SignalR "ReceiveNotification" with a payload
        │
        ▼
SignalRListener.jsx   dispatch(receiveSignalRNotification(data))   → Redux unread count (+1)
                      dispatch(showToast(...))                     → Redux toastData
        │
        ▼
GlobalToastHandler.jsx  plays the sound, renders <NotificationToast toastData={...} />
        │   click
        ▼
NotificationToast.jsx   mark read (fetchUpdateNotificationStatusData) + navigate(...)

Later, the same notification is read from the database:
  /notification page → NotificationPanel.jsx  (get-notification-list)  → click → mark read + navigate(...)
  Sidebar bell        → NotificationBell.jsx  (get-notification-count)  → unread number
```

| File | Role |
|---|---|
| `src/GlobalFunction/notificationTypes.js` | **Registry for Pattern B**: type → toast style and the page each role opens. Also `isUnreadStatus` |
| `src/GlobalFunction/SignalRListener.jsx` | One SignalR connection per session; turns events into Redux actions and toasts |
| `src/GlobalFunction/GlobalToastHandler.jsx` | Mounted once in `AppRoutes.jsx`; plays the sound and shows the toast |
| `src/components/SharedComponents/NotificationToast.jsx` | The toast UI and the **toast click handler** |
| `src/components/SharedComponents/NotificationPanel.jsx` | The list on `/notification` and the **panel click handler** (takes `userId` and `userRole`) |
| `src/components/SharedComponents/NotificationBell.jsx` | Unread count in the sidebar |
| `src/states/NotificationState/` | `showToast`, `receiveSignalRNotification`, list, count and `fetchUpdateNotificationStatusData` |

## 2. The two data shapes (they are different, do not mix them up)

**Live payload** (SignalR, read by the toast):

| Field | Used for |
|---|---|
| `TypeOfNotification` | Which handler runs on click (also read as `typeOfNotification`) |
| `Title`, `Message` | Text. The toast shows `Message` |
| `NotificationId` | Marks the stored notification as read |
| `SenderId` | Who/what sent it |
| `AppId` / `JournalId` / `OrNumber` / your new ID | **Pattern A only**: the record to open |

**Stored row** (database, read by the panel from `get-notification-list`):

| Field | Used for |
|---|---|
| `NotificationId` | Marks it as read |
| `TypeOfNotification` | Which handler runs on click |
| `NotificationTitle`, `NotificationMessage`, `DateCreated` | Text and time |
| `SenderId` | **Pattern A**: the target ID (for `StudentOnlineApp` it is the `AppId`) |
| `ActiveStatus` | `"P"` = unread, `"Y"` = read. Old Test Permit rows were saved as `"Unread"`, so use `isUnreadStatus(...)` |

Pattern A: the backend must write the **same target ID** twice, into the row's `SenderId` and into the
payload's ID field. If either is missing, only one of the two places will open the record.
Pattern B needs no ID, only the correct `TypeOfNotification`.

## 3. Pattern A reference: `StudentOnlineApp`

**Toast** (`NotificationToast.jsx`): read the ID, make the toast clickable, handle the click.

```jsx
const appId = toastData?.AppId || toastData?.appId;
const typeOfNotification = toastData?.TypeOfNotification || toastData?.typeOfNotification;

// in handleToastClick, after the generic Pattern B check
switch (typeOfNotification) {
  case "StudentOnlineApp":
    dispatch(fetchUpdateNotificationStatusData(toastData?.notificationId));
    navigate(`/admission/studentappform?AppId=${appId}`);
    break;
  // ...
  default:
    return;
}

// the toast only looks clickable (pointer, hover, "Click to View" tag) when:
const isClickable = appId || journalId || orNumber || CLICKABLE_TYPES.includes(typeOfNotification) || hasActionLink;
```

**Panel** (`NotificationPanel.jsx`): any unread notification is marked read first, then the type decides
the page. For `StudentOnlineApp` the ID comes from the stored row's `SenderId`.

```jsx
if (isUnreadStatus(data?.ActiveStatus) && data?.NotificationId) {
  dispatch(fetchUpdateNotificationStatusData(data.NotificationId));
  setNotifications(prev => prev.map(n => n.NotificationId === data.NotificationId ? { ...n, ActiveStatus: READ_STATUS } : n));
}
if (data?.TypeOfNotification === "StudentOnlineApp") {
  navigate(`/admission/studentappform?AppId=${data?.SenderId}`);
  return;
}
const route = getNotificationRoute(data?.TypeOfNotification, userRole);   // Pattern B
if (route) navigate(route);
```

**Listener** (`SignalRListener.jsx`): `StudentOnlineApp` has no special branch. It falls to the default
`else`, which passes the **raw payload** to the toast:

```jsx
dispatch(showToast(data));   // raw payload, so the toast can read TypeOfNotification + the ID
```

**Destination page** (`StudentAppFormComponent.jsx`): reads the ID from the query string.

```jsx
const { search } = useLocation();
const appId = new URLSearchParams(search).get("AppId");
useEffect(() => { dispatch(fetchStudentByIdData(appId)); }, [dispatch, appId]);
```

## 4. Pattern B reference: types registered in `notificationTypes.js`

```js
// notificationTypes.js
TICKET_CREATED: { toastType: "info", routes: { "*": "/ticketing" } },                 // any role
ASSESSMENT_PLAN_PAID: { toastType: "success", routes: { 5: "/sru/studentlist" } },    // SRU only
```

- `routes` maps a role ID to a page (`"*"` = every role). A role that is not listed has **no page**:
  the toast still shows, it just is not clickable.
- `SignalRListener` has one generic branch for every registered type. It spreads the payload so the toast
  keeps `TypeOfNotification` and `NotificationId`, and adds the link for this user's role:

  ```jsx
  else if (NOTIFICATION_TYPES[notificationType]) {
      const route = getNotificationRoute(notificationType, userRole);
      dispatch(showToast({
          ...data,                                   // keep TypeOfNotification + NotificationId
          title: data.Title || data.title,
          message: data.Message || data.message,
          type: NOTIFICATION_TYPES[notificationType].toastType,
          action: route ? { label: "View", url: route } : undefined,
      }));
  }
  ```
- `NotificationToast` is clickable for a registered type **only when `action.url` exists**
  (`hasActionLink`). On click it marks the notification read (`NotificationId`, either casing) and
  navigates to `action.url`. No `case` is needed in the toast.
- `NotificationPanel` calls `getNotificationRoute(type, userRole)` and navigates to it.

## 5. Steps to add a new notification type

1. **Choose the pattern.** Opens one record → A. Opens a list or fixed page per role → B.
2. **Name it.** `TypeOfNotification` in `UPPER_SNAKE_CASE` (for example `NEW_ITEM`). Keep
   `StudentOnlineApp` as it is, do not rename it. Pattern A also needs an ID field `<Thing>Id`
   and a URL `/module/page?<Thing>Id=<id>` (query string).
3. **Backend** (describe this to the backend, it is not in this repo):
   - Insert the notification row with `TypeOfNotification`, `NotificationTitle`, `NotificationMessage`,
     `SenderId` (Pattern A: the target ID), the receiver and `ActiveStatus = 'P'`.
   - Push SignalR `ReceiveNotification` with `{ NotificationId, TypeOfNotification, Title, Message }`
     plus the ID field for Pattern A.
   - Use the existing `ReceiveNotification` event. Only add a new event name if you really need one.
4. **Pattern B:** add the type to `NOTIFICATION_TYPES` with its `toastType` and `routes`. That is all
   for the toast and the panel. Nothing else to edit.
5. **Pattern A:** in `NotificationToast.jsx` read the ID (`toastData?.ItemId || toastData?.itemId`), include
   it in the guard at the top of `handleToastClick` and in `isClickable`, and add the `case` (mark read,
   then navigate). In `NotificationPanel.jsx` add the check that reads `data?.SenderId`. If the type has
   no ID but must always be clickable, add it to `CLICKABLE_TYPES` (one list, at the top of the toast file).
6. **`SignalRListener.jsx`:** usually nothing. Add a branch only when different roles need different text,
   and keep the payload (`...data`) in what you pass to `showToast`.
7. **Destination page:** Pattern A reads the ID with `URLSearchParams` (see section 3), fetches with Redux,
   and handles a missing or invalid ID without crashing.
8. **Route guard** (`AppRoutes.jsx`): `allowedRoles` of the destination route must include every role that
   gets the notification and has a page for it. Otherwise the click lands on Access Denied.
9. **New SignalR event name only:** add it to `ROLE_EVENT_MAP` for the roles that should hear it and add a
   `connection.on("<EventName>", ...)` block that dispatches `receiveSignalRNotification` and `showToast`.

## 6. Rules

- **A toast is clickable only if the toast data still has `TypeOfNotification`.** Building
  `showToast({ title, message, type, action })` from scratch drops it, and the toast shows only the
  message with no click. Always spread the payload (`...data`) first, as in section 4.
- `action.url` is read **only for types registered in `NOTIFICATION_TYPES`**. Do not invent URLs in
  the listener. Add the page to the registry so the toast and the panel stay in sync.
- Only link to routes that exist in `AppRoutes.jsx`. Check the real path and its `allowedRoles` first
  (for example the cashier pages are `/cashier/cashierpayment` and `/cashier/transactionhistory`).
- `showToast` takes **one object**. `toastData` is `[]` when empty, and a new toast replaces the
  previous one. Never pass an array.
- Mark read with `fetchUpdateNotificationStatusData(notificationId)` **before** `navigate(...)`, and only
  when the ID exists. In the panel, only for a notification that is still unread, otherwise the unread
  count goes down for something already read.
- The toast and the panel are separate code paths. For Pattern A add the click to **both**, or the
  notification opens from one place and does nothing from the other. Pattern B uses one registry for both.
- Unknown types do nothing. Do not add a fallback navigation.
- Read both casings for IDs from the payload (`AppId || appId`, `NotificationId ?? notificationId`).
- Do not put secrets, passwords or full personal records in a notification message.

## 7. Known quirks (report them, do not silently change them)

- The older Pattern A `case`s in the toast (`StudentOnlineApp`, `NEW_JOURNAL_ENTRY`, cancellation types)
  mark read with `toastData?.notificationId` (camelCase only). A payload that sends `NotificationId`
  calls the update with `undefined`. The Pattern B path already reads both casings.
- The toast never auto-hides (the timer in `GlobalToastHandler` is commented out) and a click does not
  dismiss it. `hideToast()` exists but nothing dispatches it.
- `NotificationState/Reducer.js` has `FETCH_UPDATE_NOTIFICATION_STATUS_SUCCESS` twice. The first one
  (which lowers `unreadCount`) runs, the second is unreachable. `MARK_ALL_READ` sets `"R"`, while the
  backend uses `"Y"` for read. Only `isUnreadStatus` matters for the unread count.
- `ROLE_EVENT_MAP` is keyed by the user's single primary role (`UserRoleId`). A role missing from it falls
  back to `['ReceiveNotification']`. A user with several roles gets the page for the primary role only.
- Some existing toasts (Test Permit for Admission and Parent, cancellation) build `{ title, message, type }`
  without the payload, so they show but are not clickable.

## 8. Quick check before you finish

- [ ] The toast looks clickable ("Click to View") for a role that has a page, and is plain for a role that does not.
- [ ] The same notification opens the same page from `/notification`.
- [ ] The unread count drops by one and the stored row stops being unread.
- [ ] Pattern A: the destination page loads the right record from the query string.
- [ ] A user whose role is not allowed on the destination route is not sent there.
- [ ] `npx vite build` passes.
