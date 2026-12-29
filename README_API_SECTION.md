## 6. API Documentation (توثيق الـ API)

**Base URL (dev):** `http://localhost:3000`
**Content-Type:** `application/json`

### 6.1 Conventions (قواعد عامة)

* **Authentication:** every endpoint needs `Authorization: Bearer <access_token>` **except** `POST /auth/login`, `POST /telegram/webhook` (public, protected by the optional webhook secret) and `GET /` (public "Hello World" health route).
* **Roles:** `ADMIN`, `LAWYER`, `SECRETARY`. A role that is not allowed gets `403`. The role is re-read from the database on every request, so role changes take effect immediately.
* **Validation:** unknown properties in the body are **silently removed** (`whitelist: true`), not rejected; types are auto-transformed. Invalid or missing required fields return `400`.
* **Passwords** are never returned by any endpoint. Min 8 / max 72 characters.
* **Implemented endpoints:** Auth, Users, Telegram, Attendance, Clients, Power of Attorney, Attachments. **Cases** and **Expenses** endpoints are **Planned**.
* **Standard error body:**

```json
{ "statusCode": 401, "message": "Invalid username or password", "error": "Unauthorized" }
```

Validation errors return `message` as an array of strings:

```json
{ "statusCode": 400, "message": ["new_password must be longer than or equal to 8 characters"], "error": "Bad Request" }
```

| Status | Meaning |
| :-- | :-- |
| `400` | Validation failed / business rule violated |
| `401` | Missing, invalid or expired token; wrong credentials; or the token's account no longer exists / is suspended |
| `403` | Role not allowed, or account suspended (login), or wrong webhook secret |
| `404` | Record not found |
| `409` | Conflict: duplicate `user_name`, or an attendance rule violation (message returned in Arabic) |
| `502` | Telegram rejected the webhook setup request |
| `503` | Telegram bot is not configured |

> **Default admin:** on first start (empty `users` table) an ADMIN is created and its credentials are printed in the backend logs. Defaults: `admin` / `Admin@123456` (override with `DEFAULT_ADMIN_USER_NAME` / `DEFAULT_ADMIN_PASSWORD`). Change the password right after the first login.

---

### 6.2 Auth

#### `POST /auth/login` — Public

**Request body**
```json
{ "user_name": "admin", "password": "Admin@123456" }
```

**Response `200`**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": 1, "name": "System Administrator", "user_name": "admin", "role": "ADMIN" }
}
```

**Errors:** `401` invalid username or password · `403` account suspended (`is_active = false`).

---

#### `PATCH /auth/change-password` — Any logged-in user

**Headers:** `Authorization: Bearer <access_token>`

**Request body**
```json
{
  "old_password": "Admin@123456",
  "new_password": "NewStrongPass#2026",
  "confirm_password": "NewStrongPass#2026"
}
```
All three fields are required. `confirm_password` must equal `new_password`.

**Response `200`**
```json
{ "message": "Password changed successfully" }
```

**Errors:**

| Status | Reason |
| :-- | :-- |
| `400` | `confirm_password` does not match `new_password` · new password equals old password · validation failed |
| `401` | Wrong `old_password` or missing/invalid token |

```json
{ "statusCode": 400, "message": "confirm_password does not match new_password", "error": "Bad Request" }
```

---

### 6.3 Users — `ADMIN` only

**Headers (all endpoints):** `Authorization: Bearer <access_token>` (token of an ADMIN)

#### `POST /users` — Create a user

**Request body**
```json
{
  "name": "أحمد محمود",
  "user_name": "ahmed.lawyer",
  "password": "Lawyer@12345",
  "role": "LAWYER",
  "is_active": true
}
```
`is_active` is optional (defaults to `true`). `role` is one of `ADMIN | LAWYER | SECRETARY`.
`telegram_chat_id` is **not part of this request**: if sent it is silently ignored (removed by validation). Telegram is linked later through a separate link action, so new users always start with `telegram_chat_id: null`.

**Response `201`**
```json
{
  "id": 2,
  "name": "أحمد محمود",
  "user_name": "ahmed.lawyer",
  "role": "LAWYER",
  "is_active": true,
  "telegram_chat_id": null,
  "created_at": "2026-12-04T10:15:00.000Z",
  "updated_at": "2026-12-04T10:15:00.000Z"
}
```

**Errors:** `409` username already used · `400` validation · `403` not ADMIN.

---

#### `GET /users` — List all users

**Response `200`**
```json
[
  {
    "id": 1,
    "name": "System Administrator",
    "user_name": "admin",
    "role": "ADMIN",
    "is_active": true,
    "telegram_chat_id": null,
    "created_at": "2026-12-04T09:00:00.000Z",
    "updated_at": "2026-12-04T09:00:00.000Z"
  }
]
```

---

#### `PATCH /users/:id` — Update name / role / is_active

**Request body** (send any of the three fields)
```json
{ "name": "أحمد محمود علي", "role": "SECRETARY", "is_active": false }
```

**Response `200`** — the updated user (same shape as `POST /users`).

**Errors:** `404` user not found · `400` an admin cannot suspend or demote **their own** account · `403` not ADMIN.

---

#### `PATCH /users/:id/reset-password` — Admin resets a user's password

**Request body**
```json
{ "new_password": "TempPass@2026" }
```

**Response `200`**
```json
{ "message": "Password reset successfully" }
```

**Errors:** `404` user not found · `400` validation · `403` not ADMIN.

---

### 6.4 Telegram

#### Environment variables

| Variable | Required | Description |
| :-- | :-- | :-- |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from @BotFather |
| `TELEGRAM_BOT_USERNAME` | Yes | Bot username (without `@`), used to build the link |
| `TELEGRAM_WEBHOOK_SECRET` | No | If set, every `POST /telegram/webhook` must carry the same value in `X-Telegram-Bot-Api-Secret-Token` (allowed chars: `A-Z a-z 0-9 _ -`) |
| `TELEGRAM_LINK_TOKEN_TTL_MINUTES` | No | Link token lifetime in minutes (default `10`) |

**Database:** new table `telegram_link_tokens` (`id`, `user_id` FK→users CASCADE, `token_hash` unique SHA-256, `expires_at`, `used_at`, `created_at`, `updated_at`). Raw tokens are never stored. Created automatically by `synchronize`.

#### `POST /telegram/link-token` — Any logged-in user

**Headers:** `Authorization: Bearer <access_token>` · **Body:** none

**Response `200`**
```json
{
  "link_url": "https://t.me/MyFirmBot?start=Qm9...kXw",
  "expires_at": "2026-12-06T10:25:00.000Z"
}
```
Each call invalidates the user's previous token. The token is single-use and expires after the TTL.

**Errors:** `401` missing/invalid token · `503` bot username not configured.

---

#### `GET /telegram/status` — Any logged-in user

**Response `200`**
```json
{ "telegram_linked": true }
```
The `telegram_chat_id` itself is never returned.

---

#### `POST /telegram/webhook` — Public (called by Telegram)

Secret verified via `X-Telegram-Bot-Api-Secret-Token` when `TELEGRAM_WEBHOOK_SECRET` is set.

**Response `200`** (always, even if processing failed internally)
```json
{ "ok": true }
```

**Bot behavior** (private chats only):

| Message | Result |
| :-- | :-- |
| `/start <valid token>` | Saves `telegram_chat_id` on the user, consumes the token, replies with success |
| `/start <valid token>` from a chat linked to another user | Replies that the Telegram account is already linked to another user |
| `/start` (no token) / invalid / expired / used token | Replies asking the user to generate a new link from the profile page |

**Errors:** `403` wrong or missing secret header.

---

#### `POST /telegram/webhook/setup` — `ADMIN` only

**Request body**
```json
{ "base_url": "https://law-firm-backend.vercel.app" }
```
Registers `<base_url>/telegram/webhook` with Telegram (with the secret token when configured, `allowed_updates: ["message"]`). `base_url` must be HTTPS.

**Response `200`**
```json
{
  "message": "Webhook registered successfully",
  "webhook_url": "https://law-firm-backend.vercel.app/telegram/webhook",
  "secret_token_enabled": true
}
```

**Errors:** `400` invalid `base_url` · `403` not ADMIN · `502` Telegram rejected the request · `503` bot token not configured.

---

#### `TelegramNotificationService` (for other modules)

Exported by `TelegramModule`; import `TelegramModule` and inject the service. All methods are fail-safe (never throw; failures are logged as warnings).

| Method | Returns | Description |
| :-- | :-- | :-- |
| `sendToChatId(chatId, text, options?)` | `Promise<boolean>` | Send to a raw chat ID |
| `sendToUser(userId, text, options?)` | `Promise<boolean>` | Send to an active user with a linked Telegram |
| `sendToAdmins(text, options?)` | `Promise<number>` | Send to all active ADMINs with a linked Telegram; returns delivered count |

`options`: `{ parse_mode?: 'HTML' | 'MarkdownV2'; disable_notification?: boolean }`.

#### Setup steps
1. Create a bot with @BotFather and set the env variables.
2. Deploy, then (as ADMIN) call `POST /telegram/webhook/setup` once with the backend's public HTTPS URL.
3. In the app, the user requests `POST /telegram/link-token`, opens `link_url`, and presses **Start** in Telegram.

---

### 6.5 Attendance (Location-Based Daily Check-in, Check-out & Absence)
 
One record per user per day, either `PRESENT` (check-in, with an optional check-out) or `ABSENT`. `date`, `check_in_time` and `check_out_time` are generated by the **server** in the timezone given by `APP_TIMEZONE` (IANA name, e.g. `Africa/Cairo`; falls back to the server's own timezone if unset or invalid). Values sent by the client are ignored. The one-record-per-day rule is enforced by the composite unique index `(user_id, date)`.
 
**Headers (all endpoints):** `Authorization: Bearer <access_token>`
 
| Variable | Required | Description |
| :-- | :-- | :-- |
| `APP_TIMEZONE` | Recommended | Timezone used for attendance dates, e.g. `Africa/Cairo`. Vercel runs in UTC, so set it explicitly. |
 
> **Database migration:** existing databases must run `backend/sql/2026-12-attendance-checkout-absent.sql` once (adds `status`, `check_out_time`, and makes `check_in_time`, `latitude`, `longitude` nullable).
 
**Record shape** (`AttendanceRecord`):
 
| Field | Type | Notes |
| :-- | :-- | :-- |
| `id`, `user_id` | number | |
| `date` | `YYYY-MM-DD` | Server timezone |
| `status` | `"PRESENT"` \| `"ABSENT"` | |
| `check_in_time` | `HH:mm:ss` \| `null` | `null` when `ABSENT` |
| `check_out_time` | `HH:mm:ss` \| `null` | `null` until check-out, and always `null` when `ABSENT` |
| `latitude`, `longitude` | number \| `null` | `null` when `ABSENT` |
| `map_url` | string \| `null` | `https://www.google.com/maps?q=<lat>,<lng>`; `null` when there are no coordinates |
| `created_at` | ISO date | |
 
**Pagination shape:**
```json
{ "page": 1, "limit": 15, "total": 42, "total_pages": 3, "has_more": true }
```
Query params for paginated endpoints: `page` (integer ≥ 1, default `1`), `limit` (integer 1–100, default `15`).
 
**Role summary:**
 
| Endpoint | Allowed roles |
| :-- | :-- |
| `POST /attendance/check-in` | `LAWYER`, `SECRETARY` |
| `POST /attendance/check-out` | `LAWYER`, `SECRETARY` |
| `POST /attendance/absent` | `LAWYER`, `SECRETARY` |
| `GET /attendance/me` | `LAWYER`, `SECRETARY` |
| `GET /attendance/daily` | `ADMIN` |
| `GET /attendance/users/:userId` | `ADMIN` |
 
A role that is not allowed gets `403`.
 
---
 
#### `POST /attendance/check-in` — `LAWYER`, `SECRETARY` only
 
**Request body**
```json
{ "latitude": 30.0444196, "longitude": 31.2357116 }
```
`latitude` ∈ [-90, 90], `longitude` ∈ [-180, 180]. Extra decimals are rounded to 8 places.
 
**Response `201`**
```json
{
  "message": "تم تسجيل الحضور بنجاح",
  "attendance": {
    "id": 12,
    "user_id": 2,
    "date": "2026-12-08",
    "status": "PRESENT",
    "check_in_time": "09:15:30",
    "check_out_time": null,
    "latitude": 30.0444196,
    "longitude": 31.2357116,
    "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
    "created_at": "2026-12-08T07:15:30.000Z"
  }
}
```
 
**Errors**
 
| Status | Reason |
| :-- | :-- |
| `400` | Missing / non-numeric / out-of-range `latitude` or `longitude` |
| `401` | Missing, invalid or expired token |
| `403` | Role not allowed (e.g. `ADMIN`) |
| `409` | Already checked in today: `"لقد قمت بتسجيل الحضور اليوم بالفعل"` |
| `409` | Already marked absent today: `"لا يمكن تسجيل الحضور لأنك سجّلت الغياب اليوم"` |
 
```json
{ "statusCode": 409, "message": "لا يمكن تسجيل الحضور لأنك سجّلت الغياب اليوم", "error": "Conflict" }
```
 
---
 
#### `POST /attendance/check-out` — `LAWYER`, `SECRETARY` only
 
**Body:** none. The server stores its current time as `check_out_time` on today's `PRESENT` record.
 
**Response `200`**
```json
{
  "message": "تم تسجيل الانصراف بنجاح",
  "attendance": {
    "id": 12,
    "user_id": 2,
    "date": "2026-12-08",
    "status": "PRESENT",
    "check_in_time": "09:15:30",
    "check_out_time": "17:02:10",
    "latitude": 30.0444196,
    "longitude": 31.2357116,
    "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
    "created_at": "2026-12-08T07:15:30.000Z"
  }
}
```
 
**Errors**
 
| Status | Reason |
| :-- | :-- |
| `401` | Missing, invalid or expired token |
| `403` | Role not allowed (e.g. `ADMIN`) |
| `409` | No check-in today: `"لا يمكن تسجيل الانصراف قبل تسجيل الحضور اليوم"` |
| `409` | Marked absent today: `"لا يمكن تسجيل الانصراف لأنك سجّلت الغياب اليوم"` |
| `409` | Already checked out today: `"لقد قمت بتسجيل الانصراف اليوم بالفعل"` |
 
---
 
#### `POST /attendance/absent` — `LAWYER`, `SECRETARY` only
 
**Body:** none. Creates today's `ABSENT` record (`check_in_time`, `check_out_time`, `latitude`, `longitude`, `map_url` are all `null`). Allowed only if the user has **no** record today.
 
**Response `201`**
```json
{
  "message": "تم تسجيل الغياب بنجاح",
  "attendance": {
    "id": 13,
    "user_id": 2,
    "date": "2026-12-09",
    "status": "ABSENT",
    "check_in_time": null,
    "check_out_time": null,
    "latitude": null,
    "longitude": null,
    "map_url": null,
    "created_at": "2026-12-09T06:00:00.000Z"
  }
}
```
 
**Errors**
 
| Status | Reason |
| :-- | :-- |
| `401` | Missing, invalid or expired token |
| `403` | Role not allowed (e.g. `ADMIN`) |
| `409` | Already marked absent today: `"لقد قمت بتسجيل الغياب اليوم بالفعل"` |
| `409` | Already checked in today: `"لا يمكن تسجيل الغياب لأنك سجّلت حضورك اليوم بالفعل"` |
 
---
 
#### `GET /attendance/me` — `LAWYER`, `SECRETARY` only
 
**Example:** `GET /attendance/me?page=1&limit=15`
 
**Response `200`**
```json
{
  "today": {
    "date": "2026-12-08",
    "checked_in": true,
    "checked_out": false,
    "absent": false,
    "record": {
      "id": 12, "user_id": 2, "date": "2026-12-08", "status": "PRESENT",
      "check_in_time": "09:15:30", "check_out_time": null,
      "latitude": 30.0444196, "longitude": 31.2357116,
      "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
      "created_at": "2026-12-08T07:15:30.000Z"
    }
  },
  "items": [
    {
      "id": 12, "user_id": 2, "date": "2026-12-08", "status": "PRESENT",
      "check_in_time": "09:15:30", "check_out_time": null,
      "latitude": 30.0444196, "longitude": 31.2357116,
      "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
      "created_at": "2026-12-08T07:15:30.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 15, "total": 1, "total_pages": 1, "has_more": false }
}
```
 
`today` flags:
 
| State today | `checked_in` | `checked_out` | `absent` | `record` |
| :-- | :-- | :-- | :-- | :-- |
| No record | `false` | `false` | `false` | `null` |
| Checked in | `true` | `false` | `false` | the record |
| Checked in and out | `true` | `true` | `false` | the record |
| Marked absent | `false` | `false` | `true` | the `ABSENT` record |
 
`items` are ordered by newest `date` first (they include both `PRESENT` and `ABSENT` days); request `page=2`, `page=3`... for the next batches of 15.
 
**Errors:** `400` invalid `page`/`limit` · `401` · `403` role not allowed.
 
---
 
#### `GET /attendance/daily` — `ADMIN` only
 
All records of one day (`PRESENT` and `ABSENT`). `?date=YYYY-MM-DD` is optional (defaults to today's server date). Ordering: `PRESENT` records first by `check_in_time` ascending, then `ABSENT` records.
 
**Response `200`**
```json
{
  "date": "2026-12-08",
  "total": 2,
  "items": [
    {
      "id": 12, "user_id": 2, "date": "2026-12-08", "status": "PRESENT",
      "check_in_time": "09:15:30", "check_out_time": "17:02:10",
      "latitude": 30.0444196, "longitude": 31.2357116,
      "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
      "created_at": "2026-12-08T07:15:30.000Z",
      "user": { "id": 2, "name": "أحمد محمود", "user_name": "ahmed.lawyer", "role": "LAWYER" }
    },
    {
      "id": 14, "user_id": 3, "date": "2026-12-08", "status": "ABSENT",
      "check_in_time": null, "check_out_time": null,
      "latitude": null, "longitude": null, "map_url": null,
      "created_at": "2026-12-08T06:00:00.000Z",
      "user": { "id": 3, "name": "منى علي", "user_name": "mona.sec", "role": "SECRETARY" }
    }
  ]
}
```
 
**Errors:** `400` malformed or impossible date (e.g. `2026-02-30`) · `401` · `403` not ADMIN.
 
---
 
#### `GET /attendance/users/:userId` — `ADMIN` only
 
Paginated attendance history of one employee (`PRESENT` and `ABSENT` days), newest first. `?page=` and `?limit=` (default `15`).
 
**Response `200`**
```json
{
  "user": { "id": 2, "name": "أحمد محمود", "user_name": "ahmed.lawyer", "role": "LAWYER" },
  "items": [
    {
      "id": 12, "user_id": 2, "date": "2026-12-08", "status": "PRESENT",
      "check_in_time": "09:15:30", "check_out_time": "17:02:10",
      "latitude": 30.0444196, "longitude": 31.2357116,
      "map_url": "https://www.google.com/maps?q=30.0444196,31.2357116",
      "created_at": "2026-12-08T07:15:30.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 15, "total": 1, "total_pages": 1, "has_more": false }
}
```
 
**Errors:** `400` non-numeric `userId` or invalid pagination · `401` · `403` not ADMIN · `404` user not found.
 
---
 
#### Telegram notifications (check-in, check-out, absence)
 
After each successful action, the **same plain-text message** is sent to (1) every active `ADMIN` with a linked Telegram account, and (2) the employee, if their own Telegram is linked. Both sends run in parallel. Times are shown in 12-hour format with an Arabic period (`صباحًا` before 12:00, `مساءً` from 12:00) in the server timezone (`APP_TIMEZONE`). Raw coordinates are **not** included; the Google Maps link carries them.
 
Check-in:
```text
✅ تسجيل حضور جديد
👤 الاسم: أحمد محمود
💼 الصفة: محامي (LAWYER)
📅 التاريخ: 2026-12-08
🕐 الوقت: 9:15 صباحًا
🗺️ الخريطة: https://www.google.com/maps?q=30.0444196,31.2357116
```
 
Check-out:
```text
🏁 تسجيل انصراف جديد
👤 الاسم: أحمد محمود
💼 الصفة: محامي (LAWYER)
📅 التاريخ: 2026-12-08
🕐 وقت الحضور: 9:15 صباحًا
🕔 وقت الانصراف: 5:02 مساءً
```
 
Absence:
```text
⚠️ تسجيل غياب
👤 الاسم: منى علي
💼 الصفة: سكرتارية (SECRETARY)
📅 التاريخ: 2026-12-08
📌 الحالة: غائب
```
 
Delivery is fail-safe: if no admin has a linked Telegram, the employee has not linked theirs, or Telegram fails, a warning is logged and the API response is unchanged. The API fields `check_in_time` and `check_out_time` stay `HH:mm:ss` 24-hour.
 
---

### 6.6 Clients
All roles: create / search / view / update. ADMIN only: archive.

| Endpoint | Roles | Notes |
| :-- | :-- | :-- |
| `POST /clients` | all | JSON or `multipart/form-data` (`files` ≤ 10, 4MB each, pdf/jpeg/png/webp; `document_names` by index) |
| `GET /clients?q&page&limit` | all | `q` matches `client_name`, `national_id`, `passport`; active clients only |
| `GET /clients/:id` | all | `{ client, attachments, poas }` |
| `GET /clients/:id/poas` | all | POAs where the client is a party |
| `PATCH /clients/:id` | all | any subset of fields; `null` clears optional fields |
| `DELETE /clients/:id` | ADMIN | archives client + attachments |

`GET /clients` returns `{ items, pagination }` (same pagination shape as attendance). The frontend also tolerates a bare array.

`POST /clients` body: `client_name`, `client_phone` (required), `client_address`, `national_id`, `passport` (**at least one of the last two**).

**Response `201`** (new client)
```json
{ "message": "Client created successfully", "restored": false, "matched_by": null, "restored_attachments": 0, "client": { "id": 5, "client_name": "..." } }
```
**Response `201`** (archived client restored)
```json
{ "message": "An archived client with the same data was found and has been restored", "restored": true, "matched_by": "national_id", "restored_attachments": 2, "client": { "id": 3 } }
```
Restore rules: one archived match → submitted fields that are non-empty overwrite the old ones, the client and its attachments archived with it are restored.
**Errors:** `400` validation / neither ID nor passport · `409` active duplicate, or `national_id` and `passport` match two different registered clients · `403` (DELETE) not ADMIN · `404` · `503` files sent but storage not configured · `413` file > 4MB.

### 6.7 Powers of Attorney
| Endpoint | Roles |
| :-- | :-- |
| `POST /poas` | all |
| `GET /poas?q&page&limit` | all (`q` matches number/letter) |
| `GET /poas/:id` | all |
| `DELETE /poas/:id` | ADMIN (archive) |

Body: `{ "power_number": "123", "power_letter": "أ", "power_date": "2026-12-01", "parties": [ { "client_id": 5 }, { "guest_client_name": "محمد علي" } ] }`
Rules: ≥ 1 party; each party has **exactly one** of `client_id` / `guest_client_name`; no repeated `client_id`; clients must be active.
**Errors:** `400` party rules / unknown client · `409` same `(power_letter, power_number, power_date)` exists (active or archived).

### 6.8 Attachments
| Endpoint | Roles | Notes |
| :-- | :-- | :-- |
| `POST /attachments` | all | multipart: `file`, `attachable_type` (`CLIENT`/`POA`), `attachable_id`, `document_name?` |
| `GET /attachments?attachable_type&attachable_id` | all | list, no URLs |
| `GET /attachments/:id` | all | record + temporary `url` (10 min) |
| `DELETE /attachments/:id` | ADMIN | soft delete (file kept) |

> `CASE` and `EXPENSE` parents are planned. `FEE` is deprecated and not accepted for uploads.
> **One file per request.** `POST /attachments` accepts a single `file` field. To attach several documents (e.g. ID front and back) send one request per file, each with its own `document_name`. Max 4MB per file; types: pdf, jpeg, png, webp (`413` otherwise). `GET /attachments/:id` returns a temporary signed `url` valid for 10 minutes. `DELETE` is ADMIN only.

Environment: `STORAGE_DRIVER` (default `supabase`), `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` (private bucket). Uploaded files are deleted from storage when the database write fails.
**Errors:** `400` bad type / missing file · `404` parent or attachment not found · `502` storage failure · `503` storage not configured.

---
### Cases: shared rules (6.9 to 6.12)

**Headers (all endpoints):** `Authorization: Bearer <access_token>`, `Content-Type: application/json`

**Error body**
```json
{ "statusCode": 409, "message": "This case is not archived", "error": "Conflict" }
```
Validation errors (`400`) return `message` as an array:
```json
{ "statusCode": 400, "message": ["clients.0.client_state should not be empty"], "error": "Bad Request" }
```

Errors common to every endpoint below:

| Status | `message` |
| :-- | :-- |
| `400` | `Validation failed (numeric string is expected)` (non-numeric ID in the URL) |
| `401` | `Unauthorized` (missing / expired token) or `Account does not exist or is suspended` |
| `403` | `You do not have permission to perform this action` (ADMIN-only endpoints) |

Unknown body properties are silently removed. Strings in bodies are trimmed for case and party fields; empty optional text becomes `null`.

### 6.9 Case Sessions

**Session object**
```json
{
  "id": 7,
  "case_id": 12,
  "session_date": "2027-01-15",
  "session_time": "10:00:00",
  "session_status": "مؤجلة",
  "session_requirements": "إعلان الخصم",
  "session_decision": null,
  "session_notes": null,
  "created_by": 2,
  "updated_by": 2,
  "deleted_by": null,
  "created_at": "2026-12-29T09:00:00.000Z",
  "updated_at": "2026-12-29T09:00:00.000Z",
  "deleted_at": null
}
```
In `POST` responses, fields that are `null` may be absent; treat absent as `null`.

#### `POST /cases/:caseId/sessions` — all roles

**Request body**
```json
{
  "session_date": "2027-01-15",
  "session_time": "10:00",
  "session_status": "مؤجلة",
  "session_requirements": "إعلان الخصم",
  "session_decision": null,
  "session_notes": null
}
```
| Field | Required | Rule |
| :-- | :-- | :-- |
| `session_date` | yes | real date, `YYYY-MM-DD` |
| `session_time` | yes | `HH:mm` or `HH:mm:ss` (24h) |
| `session_status` | no | max 255 |
| `session_requirements`, `session_decision`, `session_notes` | no | max 10000 |

**Response `201`**
```json
{ "message": "Session created successfully", "session": { "id": 7, "case_id": 12, "session_date": "2027-01-15", "session_time": "10:00:00" } }
```
(`session` is the Session object above.)

**Errors**
| Status | `message` |
| :-- | :-- |
| `400` | validation array |
| `404` | `Case #12 not found` |
| `409` | `Case #12 is archived` |
| `409` | `A session already exists for this case at the same date and time` |
| `409` | `A session already exists for this case at the same date and time (archived session #5, restore it instead)` |

#### `GET /cases/:caseId/sessions` — all roles
No body, no pagination. **Response `200`:** array of Session objects (not wrapped), oldest first. Archived sessions are not listed.
```json
[ { "id": 7, "case_id": 12, "session_date": "2027-01-15", "session_time": "10:00:00", "session_status": "مؤجلة" } ]
```
**Errors:** `404` `Case #12 not found` · `409` `Case #12 is archived`

#### `GET /cases/:caseId/sessions/:id` — all roles
**Response `200`:** one Session object (not wrapped).
**Errors:** `404` `Case #12 not found` / `Session #7 not found` · `409` `Case #12 is archived`

#### `PATCH /cases/:caseId/sessions/:id` — all roles
**Request body:** any subset of the `POST` fields. `null` clears a text field; date and time cannot be `null`.
```json
{ "session_decision": "حجز للحكم", "session_status": "تمت" }
```
**Response `200`**
```json
{ "message": "Session updated successfully", "session": { "id": 7, "session_decision": "حجز للحكم" } }
```
(`session` is the full Session object.)

**Errors:** `400` validation · `404` case / session not found · `409` case archived, or the new date and time are taken

#### `DELETE /cases/:caseId/sessions/:id` — ADMIN
**Response `200`**
```json
{ "message": "Session archived successfully" }
```
**Errors:** `403` · `404` case / session not found · `409` case archived

#### `PATCH /cases/:caseId/sessions/:id/restore` — ADMIN
No body. **Response `200`**
```json
{ "message": "Session restored successfully", "session": { "id": 7, "deleted_at": null } }
```
**Errors:** `403` · `404` case / session not found · `409` `Session #7 is not archived` / `Case #12 is archived`

> No endpoint lists archived sessions. The only place the API reveals an archived session ID is the `409` message on create/update.

---

### 6.10 Case Expenses

**Expense object**
```json
{
  "id": 3,
  "entity_type": "CASE",
  "entity_id": 12,
  "amount": "150.50",
  "expense_date": "2027-01-10",
  "category": "رسوم",
  "description": "رسم قيد الدعوى",
  "created_by": 2,
  "updated_by": 2,
  "deleted_by": null,
  "created_at": "2026-12-29T09:00:00.000Z",
  "updated_at": "2026-12-29T09:00:00.000Z",
  "deleted_at": null
}
```
`amount` is a string when read from the database, but `POST` / `PATCH` responses may return a number: always use `Number(amount)`.

#### `POST /cases/:caseId/expenses` — all roles
**Request body**
```json
{ "amount": 150.5, "expense_date": "2027-01-10", "category": "رسوم", "description": "رسم قيد الدعوى" }
```
| Field | Required | Rule |
| :-- | :-- | :-- |
| `amount` | yes | 0.01 to 9999999999.99, max 2 decimals |
| `expense_date` | yes | `YYYY-MM-DD` |
| `category` | no | max 255 |
| `description` | no | max 10000 |

`entity_type` / `entity_id` come from the URL; if sent they are ignored.

**Response `201`**
```json
{ "message": "Expense created successfully", "expense": { "id": 3, "entity_type": "CASE", "entity_id": 12, "amount": 150.5, "expense_date": "2027-01-10" } }
```
**Errors:** `400` validation · `404` `Case #12 not found` · `409` `Case #12 is archived`

#### `GET /cases/:caseId/expenses?page=1&limit=15` — all roles
`page` ≥ 1 (default 1), `limit` 1–100 (default 15). Newest `expense_date` first.

**Response `200`**
```json
{
  "items": [ { "id": 3, "amount": "150.50", "expense_date": "2027-01-10", "category": "رسوم" } ],
  "pagination": { "page": 1, "limit": 15, "total": 1, "total_pages": 1, "has_more": false }
}
```
`items` are full Expense objects. There is no total-amount field.

**Errors:** `400` invalid `page` / `limit` · `404` case not found · `409` case archived

#### `GET /cases/:caseId/expenses/:id` — all roles
**Response `200`:** one Expense object (not wrapped).
**Errors:** `404` `Case #12 not found` / `Expense #3 not found` · `409` case archived

#### `PATCH /cases/:caseId/expenses/:id` — all roles
**Request body:** any subset of the `POST` fields. `amount` and `expense_date` cannot be `null`.
```json
{ "amount": 200, "description": null }
```
**Response `200`**
```json
{ "message": "Expense updated successfully", "expense": { "id": 3, "amount": 200, "description": null } }
```
**Errors:** `400` validation · `404` case / expense not found · `409` case archived

#### `DELETE /cases/:caseId/expenses/:id` — ADMIN
Archives the expense and its attachments. **Response `200`**
```json
{ "message": "Expense archived successfully" }
```
**Errors:** `403` · `404` case / expense not found · `409` case archived

---

### 6.11 Cases

**Case object** (returned by create, list, get, update, restore and the party endpoints)
```json
{
  "id": 12,
  "case_number": "1540",
  "case_date": "2026/م",
  "case_type": "مدني",
  "court": "محكمة شمال القاهرة",
  "case_subject": "مطالبة مالية",
  "created_by": 2,
  "updated_by": 2,
  "deleted_by": null,
  "created_at": "2026-12-29T09:00:00.000Z",
  "updated_at": "2026-12-29T09:00:00.000Z",
  "deleted_at": null,
  "clients": [
    {
      "id": 31,
      "client_id": 5,
      "guest_client_name": null,
      "client_state": "مدعي",
      "display_name": "أحمد محمود",
      "client": { "id": 5, "client_name": "أحمد محمود", "client_phone": "01000000000" }
    },
    { "id": 32, "client_id": null, "guest_client_name": "منى علي", "client_state": "مدعي", "display_name": "منى علي", "client": null }
  ],
  "opponents": [ { "id": 9, "opponent_name": "شركة النور", "opponent_state": "مدعى عليه" } ]
}
```
`clients[].id` is the party row ID, not the client ID. Sessions and expenses are **not** included: call 6.9 and 6.10.

#### `POST /cases` — all roles
**Request body**
```json
{
  "case_number": "1540",
  "case_date": "2026/م",
  "case_type": "مدني",
  "court": "محكمة شمال القاهرة",
  "case_subject": "مطالبة مالية",
  "clients": [
    { "client_id": 5, "client_state": "مدعي" },
    { "guest_client_name": "منى علي", "client_state": "مدعي" }
  ],
  "opponents": [ { "opponent_name": "شركة النور", "opponent_state": "مدعى عليه" } ]
}
```
| Field | Required | Rule |
| :-- | :-- | :-- |
| `case_number`, `case_date`, `case_type`, `court` | yes | text, max 255 |
| `case_subject` | no | max 10000 |
| `clients` | yes | 1–100; each has exactly one of `client_id` / `guest_client_name`, plus `client_state` |
| `opponents` | no | 0–100; `opponent_name` required, `opponent_state` optional |

**Response `201`:** `{ "message": "Case created successfully", "case": Case }`

**Errors**
| Status | `message` |
| :-- | :-- |
| `400` | validation array |
| `400` | `Each client must have exactly one of client_id or guest_client_name` |
| `400` | `The same client cannot appear twice in one case` |
| `400` | `One or more client_id values are unknown or archived` |
| `409` | `A case with the same number, date and court already exists` |
| `409` | `An archived case (#8) has the same number, date and court. Restore it instead` |

#### `GET /cases` — all roles
| Query | Match |
| :-- | :-- |
| `q` | partial: case number, subject, court, client or opponent name |
| `court`, `case_type`, `case_date` | exact |
| `client_id` | cases of this registered client |
| `archived=true` | archived cases only (ADMIN) |
| `page`, `limit` | default 1 / 15, limit max 100 |

Example: `GET /cases?q=النور&case_type=مدني&page=1&limit=15`

**Response `200`** (newest created first)
```json
{ "items": [], "pagination": { "page": 1, "limit": 15, "total": 0, "total_pages": 0, "has_more": false } }
```
`items` are Case objects.

**Errors:** `400` invalid query · `403` `Only an admin can list archived cases`

#### `GET /cases/:id` — all roles
**Response `200`:** the Case object (not wrapped). **Errors:** `404` `Case #12 not found` (also for archived cases)

#### `PATCH /cases/:id` — all roles
**Request body:** any subset of `case_number`, `case_date`, `case_type`, `court`, `case_subject`. Only `case_subject` accepts `null`. Parties are changed through 6.12.
```json
{ "court": "محكمة جنوب القاهرة", "case_subject": null }
```
**Response `200`:** `{ "message": "Case updated successfully", "case": Case }`

**Errors:** `400` validation · `404` case not found · `409` same duplicate messages as `POST`

#### `DELETE /cases/:id` — ADMIN
Archives the case with its parties, sessions, expenses and attachments.
**Response `200`:** `{ "message": "Case archived successfully" }`
**Errors:** `403` · `404` not found or already archived

#### `POST /cases/:id/restore` — ADMIN
No body. **Response `200`:** `{ "message": "Case restored successfully", "case": Case }`
**Errors:** `403` · `404` not found · `409` `This case is not archived`

---

### 6.12 Case Parties — all roles

Every success response is `{ "message": "Case parties updated successfully", "case": Case }`.
An unknown or archived case returns `404` `Case #12 not found`.

#### `PUT /cases/:caseId/parties`
Each list sent is the **final** state of that side: a row with `id` is updated, without `id` is added, a current row not sent is archived. An omitted list is untouched.

**Request body**
```json
{
  "clients": [
    { "id": 31, "client_id": 5, "client_state": "مستأنف" },
    { "guest_client_name": "سعيد حسن", "client_state": "مدعي" }
  ],
  "opponents": [ { "id": 9, "opponent_name": "شركة النور", "opponent_state": null } ]
}
```
`clients` needs at least one row and every row is sent complete. `opponents: []` removes all opponents.

**Response `200`**

**Errors (`400`):** validation array · `Each client must have exactly one of client_id or guest_client_name` · `The same client cannot appear twice in one case` · `The same client row id was sent twice` · `Client row #31 is not in this case` · `Unknown or archived client id: 5` · `Opponent row ids must be unique and belong to this case`

#### `POST /cases/:caseId/clients`
```json
{ "client_id": 6, "client_state": "مدعي" }
```
or `{ "guest_client_name": "سعيد حسن", "client_state": "مدعي" }`
**Response `201`**
**Errors (`400`):** validation · exactly-one rule · duplicate client · `Unknown or archived client id: 6`

#### `DELETE /cases/:caseId/clients/:partyId`
No body. `partyId` = `clients[].id`. **Response `200`**
**Errors:** `404` `Client row #31 not found in this case` · `400` `A case must keep at least one client`

#### `POST /cases/:caseId/opponents`
```json
{ "opponent_name": "شركة النور", "opponent_state": "مدعى عليه" }
```
**Response `201`** · **Errors:** `400` validation

#### `DELETE /cases/:caseId/opponents/:partyId`
No body. `partyId` = `opponents[].id`. **Response `200`**
**Errors:** `404` `Opponent row #9 not found in this case`
