# Database Schema & Entity-Relationship Architecture (`DATABASE.md`)
## Law Firm ERP & Management System - Phase 1 (Core & Litigation)

**ORM:** Sequelize (SQL Dialect)  
**Architecture Pattern:** Modular Monolith with Shared Core Entities  

---

## 0. Conventions & Status
* **Timestamps & Audit:** every table has `created_at` and `updated_at` (`DATETIME`); litigation tables (`cases`, `case_clients`, `case_opponents`, `case_sessions`) and `expenses` also include `created_by`, `updated_by`, `deleted_by` (`INT NULL`, FK -> `users.id`, `ON DELETE SET NULL`) and `deleted_at` (paranoid soft delete).
* **Cascade Archive & Restore:** archiving a case soft-deletes `case_clients`, `case_opponents`, `case_sessions`, its `expenses` (`entity_type = 'CASE'`) and the related attachments (`CASE`, `EXPENSE`); restoring the case restores only the rows archived with it. `expenses` has no FK to its parent, so the application performs this cascade. Archived clients remain visible in historical cases/POAs while hidden from active client lists.
* **Scope:** one MySQL database (`law_firm_erp`) for the whole Law Firm app. Future apps (Gym, Grocery, Pharmacy) will use separate databases and are out of scope here.
* **Physical names:** `snake_case`, plural (`users`, `attendances`, `clients`, `attachments`, `telegram_link_tokens`). Headings below use readable names.
* **Primary keys:** `INTEGER AUTO_INCREMENT` everywhere (no UUID).
* **Status legend:** **Implemented** = Sequelize model exists. **Planned** = documented design, no model yet.

| Table | Status |
| :-- | :-- |
| `users`, `attendances`, `telegram_link_tokens` | Implemented (API + UI) |
| `clients`, `power_of_attorneys`, `poa_clients`, `attachments` | Implemented (API + UI) |
| `cases`, `case_clients`, `case_opponents`, `case_sessions` | DB layer implemented (API + UI planned) |
| `expenses` | SQL migration ready; model, API and UI **Planned** |

---

## 1. Core & Shared Tables (الجداول الأساسية المشتركة)

### 1.1 `users` (المستخدمون والمحامون) — Implemented
Stores lawyers, secretaries, and system administrators across the firm (يخزن بيانات المحامين والسكرتارية ومديري النظام).

| Column Name       | Data Type          | Constraints           | Description |
| :---------------- | :----------------- | :-------------------- | :---------- |
| `id`              | `INTEGER`          | `PK, AUTO_INCREMENT`  | Unique user identifier (المعرف الفريد للمستخدم) |
| `name`            | `STRING`           | `NOT NULL`            | Full name of staff member (الاسم الكامل للموظف) |
| `user_name`       | `STRING`           | `NOT NULL, UNIQUE`    | Username for login (اسم المستخدم لتسجيل الدخول) |
| `password`        | `STRING`           | `NOT NULL`            | Bcrypt hashed password (كلمة المرور المشفرة) |
| `role`            | `ENUM`             | `NOT NULL`            | `'ADMIN'`, `'LAWYER'`, `'SECRETARY'` (الصلاحية) |
| `is_active`       | `BOOLEAN`          | `NOT NULL, DEFAULT: true` | Account status (حالة تفعيل الحساب) |
| `telegram_chat_id`| `STRING`           | `NULLABLE, UNIQUE`    | Telegram chat ID for automated alerts (معرف تليجرام للتنبيهات) |
| `created_at`      | `DATETIME`         | `NOT NULL`            | Record creation timestamp (تاريخ الإنشاء) |
| `updated_at`      | `DATETIME`         | `NOT NULL`            | Record last update timestamp (تاريخ آخر تحديث) |

> **Unique index:** `telegram_chat_id` uses a plain `UNIQUE` index; MySQL allows multiple `NULL` values, so no filtered index is needed (فهرس Unique عادي يكفي لأن MySQL يسمح بأكثر من قيمة `NULL`).

---

### 1.2 `attendances` (سجل الحضور والانصراف والغياب اليومي) — Implemented
One row per employee per day. The row is either a **PRESENT** day (GPS check-in, optional check-out) or an **ABSENT** day (يخزن سجلاً واحداً لكل موظف في اليوم: إما يوم حضور أو يوم غياب).
 
| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique attendance record ID (المعرف الفريد للسجل) |
| `user_id` | `INTEGER` | `FK -> Users.id, NOT NULL` | Reference to staff member (معرف الموظف) |
| `date` | `DATEONLY` | `NOT NULL` | Server date of the record (تاريخ اليوم من السيرفر) |
| `status` | `ENUM('PRESENT','ABSENT')` | `NOT NULL, DEFAULT 'PRESENT'` | Day status (حالة اليوم: حضور أو غياب) |
| `check_in_time` | `TIME` | `NULLABLE` | Server time of check-in; `NULL` when `ABSENT` (وقت الحضور من السيرفر) |
| `check_out_time` | `TIME` | `NULLABLE` | Server time of check-out; `NULL` until the employee checks out, and always `NULL` when `ABSENT` (وقت الانصراف من السيرفر) |
| `latitude` | `DECIMAL(10, 8)` | `NULLABLE` | GPS Latitude; `NULL` when `ABSENT` (خط العرض) |
| `longitude` | `DECIMAL(11, 8)` | `NULLABLE` | GPS Longitude; `NULL` when `ABSENT` (خط الطول) |
| `created_at` | `DATETIME` | `NOT NULL` | Row creation timestamp (تاريخ الإنشاء) |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp; changes on check-out (تاريخ آخر تحديث) |
 
> **Index:** Composite Unique Index `attendances_user_id_date_unique` on `(user_id, date)`: at most ONE record per employee per day, either `PRESENT` or `ABSENT`. `user_id` is a FK to `users.id` with `ON DELETE CASCADE` (سجل واحد فقط لكل موظف في اليوم).
 
> **Business Rules (قواعد العمل):**
> * **Check-in:** creates a `PRESENT` row with `check_in_time`, `latitude`, `longitude`. Rejected if a row already exists today (already checked in, or marked `ABSENT`).
> * **Check-out:** allowed only on today's `PRESENT` row, only once (`check_out_time IS NULL`). Cannot check out without a check-in, after an absence, or twice.
> * **Absence:** creates an `ABSENT` row with `check_in_time`, `check_out_time`, `latitude`, `longitude` all `NULL`. Rejected if a row already exists today (already `ABSENT`, or already checked in).
> * **Server-generated values:** `date`, `check_in_time` and `check_out_time` come from the backend clock using `APP_TIMEZONE` (never from the client).
> * **Check-out is atomic:** stored with a conditional update (`status = 'PRESENT' AND check_out_time IS NULL`), so two simultaneous requests cannot both succeed.
 
> **Migration for existing databases (ترحيل قاعدة البيانات الحالية):** the project uses `synchronize`, which does **not** alter an existing table. Run `backend/sql/2026-12-attendance-checkout-absent.sql` once on every existing database (local and production). Old rows become `status = 'PRESENT'` automatically. Optionally the same file adds a `CHECK` constraint (MySQL 8.0.16+) so the database itself rejects inconsistent rows:
> * `PRESENT` → `check_in_time`, `latitude`, `longitude` are NOT NULL.
> * `ABSENT` → `check_in_time`, `check_out_time`, `latitude`, `longitude` are all NULL.
 
---

### 1.3 `clients` (السجل الموحد للعملاء / الموكلين) — Implemented (API + UI)
Centralized registry of registered clients shared between Litigation and Companies (سجل مركزي للعملاء المسجلين).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique client identifier (المعرف الفريد للعميل) |
| `client_name` | `STRING` | `NOT NULL` | Full legal name (الاسم الكامل للعميل) |
| `client_phone` | `STRING` | `NOT NULL` | Primary phone number (رقم الهاتف) |
| `client_address`| `TEXT` | `NULLABLE` | Physical address (العنوان) |
| `national_id` | `STRING` | `NULLABLE, UNIQUE` | National ID number (الرقم القومي) |
| `passport` | `STRING` | `NULLABLE, UNIQUE` | Passport number (رقم جواز السفر) |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |
| `deleted_at` | `DATETIME` | `NULLABLE` | Sequelize `paranoid` soft-delete column (تاريخ الأرشفة) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who created the record (منشئ السجل) |
| `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who last edited it (آخر معدّل) |

> **Validation & Rules:**
> **Identity rule:** enforced by model validation, the service and the DB `CHECK clients_identity_check` (`national_id IS NOT NULL OR passport IS NOT NULL`). Empty strings are converted to `NULL`.
> **Archived clients keep their unique values**: `national_id` / `passport` of an archived client still occupy the UNIQUE index (this is what the restore flow relies on).
> * **Unique indexes:** plain `UNIQUE` (MySQL allows multiple `NULL`).
> * **Soft Delete (`paranoid: true`):** deleted clients are hidden from active lists via `deleted_at` but stay intact inside historical cases (أرشفة العميل عند حذفه).
> `created_by` / `updated_by`, the `clients_identity_check` CHECK and the archived-client restore flow are implemented (`POST /clients` returns `restored`, `matched_by`, `restored_attachments`).

---

### 1.4 `attachments` (جدول المرفقات الموحد - Polymorphic) — Implemented (API + UI)
Single table storing documents for Clients, Cases, Expenses and Powers of Attorney (جدول موحد لحفظ المستندات المرفقة).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique attachment ID (المعرف الفريد للمرفق) |
| `document_name` | `STRING` | `NOT NULL` | User-defined document title (اسم المستند) |
| `file_path` | `STRING` | `NOT NULL` | Storage key (مسار الملف) |
| `attachable_type` | `ENUM('CASE','FEE','POA','CLIENT','EXPENSE')` | `NOT NULL` | Parent type. The API supports `CLIENT` and `POA` today; `CASE` and `EXPENSE` are planned |
| `attachable_id` | `INTEGER` | `NOT NULL` | ID of the parent record (no real FK; the service layer must verify it) |
| `created_at` | `DATETIME` | `NOT NULL` | Upload timestamp (تاريخ الرفع) |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |
| `created_by` / `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Audit |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft delete (`paranoid`). Archiving a parent soft-deletes its attachments; restoring it restores only those archived with it. Physical files are never deleted on soft delete. |

> **`FEE` is deprecated:** it stays in the DB enum for backward compatibility only. Do not write new `FEE` rows; use `EXPENSE`. The migration repoints existing `FEE` rows that belong to a `case_fees` record.
> `file_path` stores the **storage key** (not a URL). Download links are signed and temporary.
> `POST /attachments` stores **one file per request** (`attachable_type` = `CLIENT` | `POA`). Multi-document uploads are separate requests, each with its own row.

> **Index:** Composite Index `attachments_attachable_idx` on `(attachable_type, attachable_id)`.

---

### 1.5 `telegram_link_tokens` (ربط حسابات التيليجرام بالمستخدمين) — Implemented
Short-lived, single-use tokens that link a Telegram chat to a user. Only the SHA-256 hash is stored.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique token identifier |
| `user_id` | `INTEGER` | `FK -> users.id, NOT NULL, ON DELETE CASCADE` | Owner of the token |
| `token_hash` | `STRING(64)` | `NOT NULL, UNIQUE` | SHA-256 hex digest of the raw token |
| `expires_at` | `DATETIME` | `NOT NULL` | Expiration timestamp (default TTL 10 minutes) |
| `used_at` | `DATETIME` | `NULLABLE` | When the token was consumed |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |

> **Rules:** a user has at most one valid link at a time (old tokens are deleted when a new one is generated). Expiry and single-use are checked at consumption time (`used_at IS NULL AND expires_at > now`, atomic update).

---

## 2. Litigation / Case Management Tables (جداول نظام القضايا) — Planned

> **Status:** `cases`, `case_clients`, `case_opponents`, `case_sessions` have models and repositories; API and UI are **Planned**. `expenses` (2.5) replaces the former `case_fees` table. `power_of_attorneys` and `poa_clients` (2.6, 2.7) are **Implemented**. All IDs are `INTEGER AUTO_INCREMENT`; every table has `created_at` / `updated_at`.
> **Constraints:** `uq_cases_number_date_court`, `uq_case_sessions_slot` (both include archived rows), `case_clients_xor_check`, `case_fees_amount_check`.
> **Archive / restore:** archiving a case stamps the same `deleted_at` / `deleted_by` on its parties, sessions, fees and their `CASE` / `FEE` attachments; restore brings back only the rows archived with it.

### 2.1 `Cases` (القضايا)
Core table holding lawsuit details (الجدول الرئيسي لتفاصيل القضايا).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique case identifier (المعرف الفريد للقضية) |
| `case_number` | `STRING` | `NOT NULL` | Official court case number (رقم القضية) |
| `case_date` | `STRING` | `NOT NULL` | Case year supporting text like `'2025/م'` (سنة القضية) |
| `case_type` | `STRING` | `NOT NULL` | Type of lawsuit (نوع القضية) |
| `court` | `STRING` | `NOT NULL` | Court or judicial circuit (المحكمة أو الدائرة) |
| `case_subject` | `TEXT` | `NULLABLE` | Multi-line case description (موضوع القضية) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Creator user ID |
| `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Last updater user ID |
| `deleted_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who archived the record |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft-delete timestamp (`paranoid`) |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |

> **Index:** Composite Unique Index on `(case_number, case_date, court)` (منع تكرار نفس القضية في نفس المحكمة والسنة).

---

### 2.2 `CaseClients` (الجدول الوسيط للموكلين في القضية - Hybrid Junction)
Resolves the Many-to-Many relationship between `Cases` and `Clients`, supporting both registered clients and unregistered co-clients (جدول وسيط يربط القضايا بالموكلين، ويدعم العملاء المسجلين وغير المسجلين مع تحديد صفة كل موكل).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique row ID (المعرف الفريد) |
| `case_id` | `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `client_id` | `INTEGER` | `FK -> Clients.id, NULLABLE` | Populated if client is registered (معرف العميل المسجل) |
| `guest_client_name`| `STRING` | `NULLABLE` | Populated if client is unregistered (اسم الموكل غير المسجل) |
| `client_state` | `STRING` | `NOT NULL` | Legal capacity in case, e.g., Plaintiff (صفة/حالة الموكل) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Creator user ID |
| `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Last updater user ID |
| `deleted_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who archived the record |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft-delete timestamp (`paranoid`) |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |

> **Indexes & Validation:** Indexes on `case_id` and `client_id`; XOR validation requiring `client_id` or `guest_client_name`.
---

### 2.3 `CaseOpponents` (الخصوم في القضية)
Stores one or more opponents per case as plain text names with their legal capacities (يخزن بيانات الخصوم في كل قضية كأسماء نصية مع تحديد صفة كل خصم).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique opponent row ID (المعرف الفريد) |
| `case_id` | `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `opponent_name` | `STRING` | `NOT NULL` | Full name of opponent (اسم الخصم) |
| `opponent_state`| `STRING` | `NULLABLE` | Legal capacity of opponent (صفة/حالة الخصم) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Creator user ID |
| `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Last updater user ID |
| `deleted_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who archived the record |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft-delete timestamp (`paranoid`) |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |

> **Indexes:** Index on `case_id` only; **no** unique index on `opponent_name`.
---

### 2.4 `CaseSessions` (جلسات القضايا)
Chronological log of court hearings and decisions per case (سجل الجلسات والقرارات الخاصة بكل قضية).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique session ID (المعرف الفريد للجلسة) |
| `case_id` | `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `session_date` | `DATEONLY` | `NOT NULL` | Hearing date (تاريخ الجلسة) |
| `session_time` | `TIME` | `NOT NULL` | Hearing time (وقت الجلسة) |
| `session_status`| `STRING` | `NULLABLE` | Current status of session (حالة الجلسة) |
| `session_requirements`| `TEXT` | `NULLABLE` | Required actions/documents (متطلبات الجلسة) |
| `session_decision`| `TEXT` | `NULLABLE` | Court ruling/decision (قرار الجلسة) |
| `session_notes` | `TEXT` | `NULLABLE` | Lawyer's internal notes (ملاحظات الجلسة) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Creator user ID |
| `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Last updater user ID |
| `deleted_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | User who archived the record |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft-delete timestamp (`paranoid`) |
| `created_at` | `DATETIME` | `NOT NULL` | Creation timestamp |
| `updated_at` | `DATETIME` | `NOT NULL` | Last update timestamp |

> **Indexes:** Composite unique index on `(case_id, session_date, session_time)` (accounting for soft-deleted rows in service/migration logic).
---

### 2.5 `expenses` (المصروفات) — Planned
Unified polymorphic expenses for Litigation (`CASE`) and Corporate (`COMPANY`, Phase 2). Replaces `case_fees` (جدول موحد لمصروفات القضايا والشركات).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique expense ID |
| `entity_type` | `ENUM('CASE','COMPANY')` | `NOT NULL` | Parent type (نوع الجهة) |
| `entity_id` | `INTEGER` | `NULLABLE` | Parent ID (no DB FK); required by the service for `CASE` and `COMPANY` |
| `amount` | `DECIMAL(12,2)` | `NOT NULL, CHECK (amount > 0)` | Expense amount (المبلغ) |
| `expense_date` | `DATEONLY` | `NOT NULL` | Date of the expense (تاريخ المصروف) |
| `category` | `STRING` | `NULLABLE` | Category (التصنيف) |
| `description` | `TEXT` | `NULLABLE` | Details (البيان) |
| `created_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Who recorded the expense |
| `updated_by` / `deleted_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Audit |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft delete (`paranoid`) |
| `created_at` / `updated_at` | `DATETIME` | `NOT NULL` | Timestamps |

> **Indexes:** `(entity_type, entity_id)`, `expense_date`, `deleted_at`.
> **Service rules:** the parent must exist and not be archived; `COMPANY` is rejected until Phase 2; attachments (`EXPENSE`) are archived by application code.
> No `paid_by`, reimbursement or collection status columns.

---

### 2.6 `power_of_attorneys` (التوكيلات القانونية) - Implemented
Official powers of attorney issued by clients to the law firm (سجل التوكيلات الصادرة للمكتب من الموكلين).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique POA identifier (المعرف الفريد للتوكيل) |
| `power_number` | `STRING` | `NOT NULL` | Official POA number (رقم التوكيل) |
| `power_letter` | `STRING` | `NOT NULL` | Official POA letter/code (حرف التوكيل) |
| `power_date` | `DATEONLY` | `NOT NULL` | Date of issuance (تاريخ التوكيل) |
| `created_by` / `updated_by` | `INTEGER` | `FK -> users.id, NULLABLE, ON DELETE SET NULL` | Audit |
| `deleted_at` | `DATETIME` | `NULLABLE` | Soft delete (`paranoid`). |

**Unique index** `uq_poa_letter_number_date (power_letter, power_number, power_date)`.

---

### 2.7 `poa_clients` (الجدول الوسيط للتوكيلات والموكلين - Hybrid Junction) - Implemented
Resolves the Many-to-Many relationship between `PowerOfAttorneys` and `Clients`, supporting both registered and unregistered grantors (جدول وسيط يربط التوكيلات بالموكلين، ويدعم الموكلين المسجلين وغير المسجلين).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique row ID (المعرف الفريد) |
| `poa_id` | `INTEGER` | `FK -> PowerOfAttorneys.id, NOT NULL` | Reference to POA (معرف التوكيل) |
| `client_id` | `INTEGER` | `FK -> Clients.id, NULLABLE` | Populated if client is registered (معرف العميل المسجل) |
| `guest_client_name`| `STRING` | `NULLABLE` | Populated if grantor is unregistered (اسم الموكل غير المسجل) |
| `created_at`/`updated_at` | `DATETIME` | `NOT NULL` | Audit |

**UNIQUE (poa_id, client_id)**; **CHECK** `poa_clients_xor_check`: exactly one of `client_id` / `guest_client_name`; `client_id` FK has no cascade (clients are only soft-deleted).
> **Validation:** Either `client_id` OR `guest_client_name` MUST be provided (`NOT NULL`) (يجب وجود معرف عميل مسجل أو اسم موكل نصي).

---

## 3. Entity Relationships Matrix (ملخص العلاقات بين الجداول)

| Source Table | Target Table | Cardinality | Foreign Key & Behavior | Status |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `attendances` | `1 : N` | `attendances.user_id` -> `users.id` (Cascade Delete) | Implemented |
| `users` | `telegram_link_tokens` | `1 : N` | `telegram_link_tokens.user_id` -> `users.id` (Cascade Delete) | Implemented |
| `users` | `clients`, `attachments`, `power_of_attorneys` | `1 : N` | `created_by` / `updated_by` (SET NULL) | Implemented |
| `users` | `cases`, `case_clients`, `case_opponents`, `case_sessions` | `1 : N` | `created_by` / `updated_by` / `deleted_by` (SET NULL) | Implemented (DB layer) |
| `users` | `expenses` | `1 : N` | `created_by` / `updated_by` / `deleted_by` (SET NULL) | Planned |
| `cases` | `case_clients` | `1 : N` | `case_clients.case_id` -> `cases.id` (Cascade Delete) | Implemented (DB layer) |
| `clients` | `case_clients` | `1 : N` | `case_clients.client_id` -> `clients.id` (Preserved via Soft Delete) | Implemented (DB layer) |
| `cases` | `case_opponents` | `1 : N` | `case_opponents.case_id` -> `cases.id` (Cascade Delete) | Implemented (DB layer) |
| `cases` | `case_sessions` | `1 : N` | `case_sessions.case_id` -> `cases.id` (Cascade Delete) | Implemented (DB layer) |
| `cases` / companies (Phase 2) | `expenses` | `1 : N` (Polymorphic) | `entity_type` + `entity_id` (no DB FK) | Planned |
| `power_of_attorneys` | `poa_clients` | `1 : N` | `poa_clients.poa_id` -> `power_of_attorneys.id` (Cascade Delete) | Implemented |
| `clients` | `poa_clients` | `1 : N` | `poa_clients.client_id` -> `clients.id` (Preserved via Soft Delete) | Implemented |
| `clients` / `power_of_attorneys` | `attachments` | `1 : N` (Polymorphic) | `attachable_*` (no FK) | Implemented (`CLIENT`, `POA`) |
| `cases` / `expenses` | `attachments` | `1 : N` (Polymorphic) | `attachable_*` (no FK) | Planned (`CASE`, `EXPENSE`) |