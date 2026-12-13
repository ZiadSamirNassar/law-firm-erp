# Database Schema & Entity-Relationship Architecture (`DATABASE.md`)
## Law Firm ERP & Management System - Phase 1 (Core & Litigation)

**ORM:** Sequelize (SQL Dialect)  
**Architecture Pattern:** Modular Monolith with Shared Core Entities  

---

## 1. Core & Shared Tables (الجداول الأساسية المشتركة)

### 1.1 `Users` (المستخدمون والمحامون)
Stores lawyers, secretaries, and system administrators across the firm (يخزن بيانات المحامين والسكرتارية ومديري النظام).

| Column Name       | Data Type          | Constraints           | Description |
| :---------------- | :----------------- | :-------------------- | :---------- |
| `id`              | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT`  | Unique user identifier (المعرف الفريد للمستخدم) |
| `name`            | `STRING`           | `NOT NULL`            | Full name of staff member (الاسم الكامل للموظف) |
| `user_name`       | `String`           | `Required`            | Username for login (اسم المستخدم لتسجيل الدخول) |
| `password`        | `STRING`           | `NOT NULL`            | Bcrypt hashed password (كلمة المرور المشفرة) |
| `role`            | `ENUM`             | `NOT NULL`            | `'ADMIN'`, `'LAWYER'`, `'SECRETARY'` (الصلاحية) |
| `telegram_chat_id`| `STRING`           | `NULLABLE, UNIQUE*`   | Telegram ID for automated alerts (معرف تليجرام للتنبيهات) |
| `is_active`       | `BOOLEAN`          | `DEFAULT: true`       | Account status (حالة تفعيل الحساب) |
| `created_at`      | `DATE`             | `NOT NULL`            | Record creation timestamp (تاريخ الإنشاء) |
| `updated_at`      | `DATE`             | `NOT NULL` | Record last update timestamp (تاريخ آخر تحديث) |

> **\*Filtered Unique Index:** `UNIQUE` constraint on `telegram_chat_id` applies only `WHERE telegram_chat_id IS NOT NULL` (تطبيق شرط عدم التكرار فقط في حالة وجود قيمة).

---

### 1.2 `Attendances` (سجل الحضور والانصراف والغياب اليومي)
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
| `created_at` | `DATE` | `NOT NULL` | Row creation timestamp (تاريخ الإنشاء) |
| `updated_at` | `DATE` | `NOT NULL` | Last update timestamp; changes on check-out (تاريخ آخر تحديث) |
 
> **Index:** Composite Unique Index on `(user_id, date)`: at most ONE record per employee per day, either `PRESENT` or `ABSENT` (سجل واحد فقط لكل موظف في اليوم).
 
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

### 1.3 `Clients` (السجل الموحد للعملاء / الموكلين)
Centralized registry of registered clients shared between Litigation and Corporate modules (سجل مركزي للعملاء المسجلين يخدم نظام القضايا ونظام الشركات).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique client identifier (المعرف الفريد للعميل) |
| `client_name` | `STRING` | `NOT NULL` | Full legal name (الاسم الكامل للعميل) |
| `client_phone` | `STRING` | `NOT NULL` | Primary phone number (رقم الهاتف) |
| `client_address`| `TEXT` | `NULLABLE` | Physical address (العنوان) |
| `national_id` | `STRING` | `NULLABLE, UNIQUE*` | National ID number (الرقم القومي) |
| `passport` | `STRING` | `NULLABLE, UNIQUE*` | Passport number (رقم جواز السفر) |
| `deleted_at` | `DATE` | `NULLABLE` | Sequelize `paranoid` soft-delete column (تاريخ الأرشفة) |

> **Validation & Rules:**
> * **Check Constraint:** `national_id IS NOT NULL OR passport IS NOT NULL` (إجبارية إدخال الرقم القومي أو جواز السفر).
> * **Soft Delete (`paranoid: true`):** Deleted clients are hidden from active lists via `deleted_at` while remaining intact inside historical cases (أرشفة العميل عند حذفه للحفاظ على بياناته في القضايا السابقة).

---

### 1.4 `Attachments` (جدول المرفقات الموحد - Polymorphic)
Single unified table storing documents for Cases, Case Fees, and Power of Attorneys (جدول موحد لحفظ المستندات المرفقة للقضايا والفواتير والتوكيلات).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique attachment ID (المعرف الفريد للمرفق) |
| `document_name` | `STRING` | `NOT NULL` | User-defined document title (اسم المستند) |
| `file_path` | `STRING` | `NOT NULL` | Storage path or URL (مسار الملف على السيرفر) |
| `attachable_type`| `ENUM` | `NOT NULL` | `'CASE'`, `'FEE'`, `'POA'` (نوع الكيان التابع له الملف) |
| `attachable_id` | `UUID` / `INTEGER` | `NOT NULL` | ID of the parent record (معرف القضية أو الفاتورة أو التوكيل) |
| `created_at` | `DATE` | `NOT NULL` | Upload timestamp (تاريخ الرفع) |

> **Index:** Composite Index on `(attachable_type, attachable_id)` for fast document retrieval (فهرس مركب لتسريع جلب مرفقات أي سجل).

---

## 2. Litigation / Case Management Tables (جداول نظام القضايا)

### 2.1 `Cases` (القضايا)
Core table holding lawsuit details (الجدول الرئيسي لتفاصيل القضايا).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique case identifier (المعرف الفريد للقضية) |
| `case_number` | `STRING` | `NOT NULL` | Official court case number (رقم القضية) |
| `case_date` | `STRING` | `NOT NULL` | Case year supporting text like `'2025/م'` (سنة القضية) |
| `case_type` | `STRING` | `NOT NULL` | Type of lawsuit (نوع القضية) |
| `court` | `STRING` | `NOT NULL` | Court or judicial circuit (المحكمة أو الدائرة) |
| `case_subject` | `TEXT` | `NULLABLE` | Multi-line case description (موضوع القضية) |
| `created_at` | `DATE` | `NOT NULL` | Creation timestamp (تاريخ الإضافة) |

> **Index:** Composite Unique Index on `(case_number, case_date, court)` (منع تكرار نفس القضية في نفس المحكمة والسنة).

---

### 2.2 `CaseClients` (الجدول الوسيط للموكلين في القضية - Hybrid Junction)
Resolves the Many-to-Many relationship between `Cases` and `Clients`, supporting both registered clients and unregistered co-clients (جدول وسيط يربط القضايا بالموكلين، ويدعم العملاء المسجلين وغير المسجلين مع تحديد صفة كل موكل).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique row ID (المعرف الفريد) |
| `case_id` | `UUID` / `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `client_id` | `UUID` / `INTEGER` | `FK -> Clients.id, NULLABLE` | Populated if client is registered (معرف العميل المسجل) |
| `guest_client_name`| `STRING` | `NULLABLE` | Populated if client is unregistered (اسم الموكل غير المسجل) |
| `client_state` | `STRING` | `NOT NULL` | Legal capacity in case, e.g., Plaintiff (صفة/حالة الموكل) |

> **Validation:** Either `client_id` OR `guest_client_name` MUST be provided (`NOT NULL`) (يجب وجود معرف عميل مسجل أو اسم موكل نصي).

---

### 2.3 `CaseOpponents` (الخصوم في القضية)
Stores one or more opponents per case as plain text names with their legal capacities (يخزن بيانات الخصوم في كل قضية كأسماء نصية مع تحديد صفة كل خصم).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique opponent row ID (المعرف الفريد) |
| `case_id` | `UUID` / `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `opponent_name` | `STRING` | `NOT NULL` | Full name of opponent (اسم الخصم) |
| `opponent_state`| `STRING` | `NULLABLE` | Legal capacity of opponent (صفة/حالة الخصم) |

---

### 2.4 `CaseSessions` (جلسات القضايا)
Chronological log of court hearings and decisions per case (سجل الجلسات والقرارات الخاصة بكل قضية).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique session ID (المعرف الفريد للجلسة) |
| `case_id` | `UUID` / `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `session_date` | `DATEONLY` | `NOT NULL` | Hearing date (تاريخ الجلسة) |
| `session_time` | `TIME` | `NOT NULL` | Hearing time (وقت الجلسة) |
| `session_status`| `STRING` | `NULLABLE` | Current status of session (حالة الجلسة) |
| `session_requirements`| `TEXT` | `NULLABLE` | Required actions/documents (متطلبات الجلسة) |
| `session_decision`| `TEXT` | `NULLABLE` | Court ruling/decision (قرار الجلسة) |
| `session_notes` | `TEXT` | `NULLABLE` | Lawyer's internal notes (ملاحظات الجلسة) |

---

### 2.5 `CaseFees` (رسوم وفواتير القضايا)
Financial invoices linked directly to cases (الفواتير والمطالبات المالية المرتبطة بالقضايا).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique invoice ID (المعرف الفريد للفاتورة) |
| `case_id` | `UUID` / `INTEGER` | `FK -> Cases.id, NOT NULL` | Reference to Case (معرف القضية) |
| `fees_amount` | `DECIMAL(10, 2)`| `NOT NULL` | Invoice monetary amount (قيمة الفاتورة) |
| `fees_date` | `DATEONLY` | `NOT NULL` | Invoice issue date (تاريخ الفاتورة) |
| `fees_description`| `TEXT` | `NULLABLE` | Multi-line billing details (بيان الفاتورة) |

---

### 2.6 `PowerOfAttorneys` (التوكيلات القانونية)
Official powers of attorney issued by clients to the law firm (سجل التوكيلات الصادرة للمكتب من الموكلين).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique POA identifier (المعرف الفريد للتوكيل) |
| `power_number` | `STRING` | `NOT NULL` | Official POA number (رقم التوكيل) |
| `power_letter` | `STRING` | `NOT NULL` | Official POA letter/code (حرف التوكيل) |
| `power_date` | `DATEONLY` | `NOT NULL` | Date of issuance (تاريخ التوكيل) |

---

### 2.7 `PoaClients` (الجدول الوسيط للتوكيلات والموكلين - Hybrid Junction)
Resolves the Many-to-Many relationship between `PowerOfAttorneys` and `Clients`, supporting both registered and unregistered grantors (جدول وسيط يربط التوكيلات بالموكلين، ويدعم الموكلين المسجلين وغير المسجلين).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `INTEGER` | `PK, AUTO_INCREMENT` | Unique row ID (المعرف الفريد) |
| `poa_id` | `UUID` / `INTEGER` | `FK -> PowerOfAttorneys.id, NOT NULL` | Reference to POA (معرف التوكيل) |
| `client_id` | `UUID` / `INTEGER` | `FK -> Clients.id, NULLABLE` | Populated if client is registered (معرف العميل المسجل) |
| `guest_client_name`| `STRING` | `NULLABLE` | Populated if grantor is unregistered (اسم الموكل غير المسجل) |

> **Validation:** Either `client_id` OR `guest_client_name` MUST be provided (`NOT NULL`) (يجب وجود معرف عميل مسجل أو اسم موكل نصي).

---
### 2.7.1 `TelegramLinkToken` (جدول ربط حسابات التيليجرام بالمستخدمين)

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTO_INCREMENT` | Unique token identifier (المعرف الفريد للتوكين) |
| `user_id` | `INTEGER` | `FK -> Users.id, NOT NULL` | Reference to the user (معرف المستخدم) |
| `token_hash` | `STRING` | `NOT NULL` | SHA-256 hash of the token |
| `expires_at` | `TIMESTAMP` | `NOT NULL` | Expiration timestamp (تاريخ انتهاء الصلاحية) |
| `used_at` | `TIMESTAMP` | `NULLABLE` | When the token was used (تاريخ استخدام التوكن) |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Creation timestamp (تاريخ الإنشاء) |
| `updated_at` | `TIMESTAMP` | `NOT NULL` | Last update timestamp (تاريخ آخر تحديث) |

> **Validation:** `expires_at` MUST be in the future (يجب أن يكون تاريخ الانتهاء في المستقبل).

---

## 3. Entity Relationships Matrix (ملخص العلاقات بين الجداول)

| Source Table | Target Table | Cardinality | Foreign Key & Behavior |
| :--- | :--- | :--- | :--- |
| `Users` | `Attendances` | `1 : N` | `Attendances.user_id` -> `Users.id` (Cascade Delete) |
| `Cases` | `CaseClients` | `1 : N` | `CaseClients.case_id` -> `Cases.id` (Cascade Delete) |
| `Clients` | `CaseClients` | `1 : N` | `CaseClients.client_id` -> `Clients.id` (Preserved via Soft Delete) |
| `Cases` | `CaseOpponents` | `1 : N` | `CaseOpponents.case_id` -> `Cases.id` (Cascade Delete) |
| `Cases` | `CaseSessions` | `1 : N` | `CaseSessions.case_id` -> `Cases.id` (Cascade Delete) |
| `Cases` | `CaseFees` | `1 : N` | `CaseFees.case_id` -> `Cases.id` (Cascade Delete) |
| `PowerOfAttorneys` | `PoaClients` | `1 : N` | `PoaClients.poa_id` -> `PowerOfAttorneys.id` (Cascade Delete) |
| `Clients` | `PoaClients` | `1 : N` | `PoaClients.client_id` -> `Clients.id` (Preserved via Soft Delete) |
| `Cases / CaseFees / POA` | `Attachments` | `1 : N` (Polymorphic) | `Attachments.attachable_id` + `attachable_type` |