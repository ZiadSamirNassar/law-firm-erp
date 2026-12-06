## 6. API Documentation (توثيق الـ API)

**Base URL (dev):** `http://localhost:3000`
**Content-Type:** `application/json`

### 6.1 Conventions (قواعد عامة)

* **Authentication:** every endpoint except `POST /auth/login` needs the header `Authorization: Bearer <access_token>`.
* **Roles:** `ADMIN`, `LAWYER`, `SECRETARY`. A role that is not allowed gets `403`.
* **Validation:** unknown properties in the body are rejected (`400`), and types are auto-transformed.
* **Passwords** are never returned by any endpoint. Min 8 / max 72 characters.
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
| `401` | Missing, invalid or expired token; wrong credentials |
| `403` | Role not allowed, or account suspended (login) |
| `404` | Record not found |
| `409` | Duplicate `user_name` |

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
`telegram_chat_id` is **not accepted** here (sending it returns `400`): Telegram is linked later through a separate link action, so new users always start with `telegram_chat_id: null`.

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

**Errors:** `409` username already used · `400` validation (including unknown fields such as `telegram_chat_id`) · `403` not ADMIN.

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