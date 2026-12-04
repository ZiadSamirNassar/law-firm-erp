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