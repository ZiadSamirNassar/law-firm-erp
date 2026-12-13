# Law Firm ERP & Management System (نظام إدارة مكاتب المحاماة المتكامل)

**Version:** 1.0 (Phase 1: Core & Litigation Module - المرحلة الأولى: الأساسيات ونظام القضايا)  
**Architecture:** Modular Monolith (هيكلية موحدة قابلة للتوسع والبيع كـ SaaS مستقبلاً)  
**Tech Stack:** NestJS, Sequelize ORM, MySQL 8, Docker, React, Tailwind CSS  

---

## 1. Project Overview & Architecture (نظرة عامة ومعمارية النظام)

This project aims to build an integrated digital ERP system to automate and manage all administrative, legal, and financial workflows within a law firm
(يهدف المشروع إلى بناء نظام رقمي متكامل لأتمتة وإدارة كافة العمليات الإدارية والقانونية والمالية داخل مكاتب المحاماة).

The system is architected as a **Modular Monolith**, dividing the platform into distinct domains operating over a unified database and shared authentication layer
(تم تصميم النظام بهيكلية موحدة مقسمة لوحدات مستقلة تعمل على قاعدة بيانات موحدة ونظام مستخدمين مشترك):

1. **Core & Shared Services (الخدمات الأساسية المشتركة):** Manages staff accounts, role-based permissions, GPS location-based daily attendance, unified client registry, and centralized document attachments (تتضمن إدارة الموظفين، الصلاحيات، الحضور اليومي باللوكيشن، سجل العملاء الموحد، ونظام المرفقات المركزي).

2. **Litigation / Case Management System - CMS (نظام إدارة القضايا - المرحلة الأولى):** Dedicated to managing court cases, hearing sessions, powers of attorney, and case-related financial fees (يختص بإدارة ملفات القضايا، الجلسات، التوكيلات القانونية، والرسوم القضائية).

3. **Corporate Management System (نظام إدارة الشركات - المرحلة الثانية):** Dedicated to company incorporation, corporate contracts, and general assemblies *(Scheduled for Phase 2)* (يختص بتأسيس الشركات، العقود، والجمعيات العمومية - مخطط للمرحلة الثانية).

> **Architectural Scalability Note (ملاحظة حول قابلية التوسع):**  
> Decoupling shared entities (`Users`, `Attendance`, `Clients`, `Attachments`) from domain-specific modules (`Cases`) prevents data duplication and allows seamless integration of the Corporate module in Phase 2, as well as enabling module-based licensing for future law firm clients
> (فصل الكيانات المشتركة عن وحدات القضايا يمنع تكرار البيانات، ويسهل دمج نظام الشركات مستقبلاً، كما يتيح تفعيل أو إيقاف أي نظام لأي مكتب آخر بسهولة).

---

## 2. Global Database Conventions (قواعد عامة لقاعدة البيانات)

* **Primary Keys:** every table uses `INTEGER AUTO_INCREMENT` as its primary key (`id`) (كل الجداول تستخدم رقماً تلقائي الزيادة كمعرف أساسي).
* **Timestamps:** every table has `created_at` and `updated_at` (كل الجداول تحتوي على تاريخ الإنشاء وتاريخ آخر تحديث).
* **Database Engine:** MySQL 8.0 (`mysql:8.0` via Docker).
* **Application-Level Rules:** rules that MySQL cannot enforce natively (e.g. "at least one client per case", "`client_id` OR `guest_client_name`") are enforced in DTO validation and the service layer (القواعد التي لا تفرضها MySQL تُفرض في الـ DTOs والـ Services).
* **Environment Variables:** secrets (DB credentials, JWT secret) will be moved to `.env` files in an upcoming setup step (سيتم نقل البيانات الحساسة إلى ملفات `.env` في خطوة قادمة).

---

## 3. System Modules & Database Schema (وصف الوحدات وقواعد البيانات)

> The full column-level schema lives in `DATABASE.md`. This section summarizes the business rules.

### Module A: Users & Access Control (المستخدمون والصلاحيات)
Manages accounts for lawyers and administrative staff, enforcing role-based access control across the firm
(إدارة حسابات المحامين والسكرتارية وتحديد صلاحيات الوصول لكل مستخدم داخل المكتب).

| Field Name         | Data Type  | Constraint                 | Description                                   |
| :----------------- | :--------- | :------------------------- | :-------------------------------------------- |
| `id`               | Integer    | PK, Auto-Increment         | Unique user identifier (المعرف الفريد للمستخدم) |
| `name`             | String     | Required                   | Full name of lawyer or staff member (اسم المحامي أو الموظف) |
| `user_name`        | String     | Required                   | Username for login (اسم المستخدم لتسجيل الدخول) |
| `password`         | String     | Required                   | Bcrypt hashed password (كلمة المرور المشفرة)   |
| `role`             | Enum       | Required                   | `ADMIN`, `LAWYER`, `SECRETARY` (الدور الوظيفي) |
| `is_active`        | Boolean    | Default: `true`            | Account status: active or suspended (حالة الحساب) |
| `telegram_chat_id` | String     | Optional, Nullable, Unique | Telegram chat ID for notifications (معرف الدردشة في تيليجرام للإشعارات) |
| `created_at` / `updated_at` | DateTime | Required          | Record timestamps (تواريخ الإنشاء والتحديث)    |

> **Note:** `telegram_chat_id` uses a regular `UNIQUE` index; MySQL allows multiple `NULL` values in a unique index, so no filtered index is needed
> (فهرس Unique عادي يكفي لأن MySQL يسمح بأكثر من قيمة `NULL`).

---

### Module B: Location-Based Attendance (نظام الحضور والانصراف والغياب باللوكيشن)
A shared daily system capturing exact server timestamps and GPS coordinates on arrival, an optional check-out, and daily absence marking
(نظام مشترك لتسجيل الحضور اليومي مع توثيق التوقيت والموقع الجغرافي، وتسجيل الانصراف، وتسجيل الغياب).
 
| Field Name      | Data Type     | Constraint         | Description |
| :-------------- | :------------ | :----------------- | :---------- |
| `id`            | Integer       | PK, Auto-Increment | Unique attendance record ID (المعرف الفريد لسجل اليوم) |
| `user_id`       | Foreign Key   | Required           | Reference to `Users` (معرف الموظف) |
| `date`          | Date          | Required           | Record date captured from server (تاريخ اليوم من السيرفر) |
| `status`        | Enum          | Required, Default `PRESENT` | `PRESENT` or `ABSENT` (حالة اليوم) |
| `check_in_time` | Time          | Nullable           | Check-in time from server; `NULL` when absent (توقيت الحضور) |
| `check_out_time`| Time          | Nullable           | Check-out time from server; `NULL` until check-out or when absent (توقيت الانصراف) |
| `latitude`      | Decimal(10,8) | Nullable           | GPS Latitude; `NULL` when absent (خط العرض) |
| `longitude`     | Decimal(11,8) | Nullable           | GPS Longitude; `NULL` when absent (خط الطول) |
| `created_at` / `updated_at` | DateTime | Required | Record timestamps |
 
> **Business Rules (قواعد العمل):**
> * **One Record Per Day:** a composite unique index on `(user_id, date)` allows either one `PRESENT` record or one `ABSENT` record per employee per day (سجل واحد فقط لكل موظف في اليوم: حضور أو غياب).
> * **Check-out is optional and once only:** allowed only after a check-in on the same server date, never twice (الانصراف اختياري ومرة واحدة، ولا يتم إلا بعد تسجيل الحضور في نفس اليوم).
> * **Absence vs. Check-in:** an employee who marked absence cannot check in or check out that day, and an employee who checked in cannot mark absence (تسجيل الغياب والحضور لا يجتمعان في نفس اليوم).
> * **Tamper-Proof Timing:** date and times are generated strictly by the backend server in `APP_TIMEZONE`, not by the client device (الاعتماد على توقيت السيرفر لمنع التلاعب).
> * **Roles:** `LAWYER` and `SECRETARY` record their own attendance; `ADMIN` only views it (المحامي والسكرتارية يسجلون حضورهم، والأدمن للمتابعة فقط).
> * **Location Verification:** management can open the check-in coordinates on a map; absent records have no location (استعراض موقع التسجيل على الخريطة).
 
---

### Module C: Unified Clients Registry (السجل الموحد للعملاء / الموكلين)
A centralized client repository serving both the Litigation and Corporate systems
(قاعدة بيانات مركزية للعملاء تخدم نظام القضايا ونظام الشركات معاً).

| Field Name       | Data Type   | Constraint             | Description |
| :--------------- | :---------- | :--------------------- | :---------- |
| `id`             | Integer     | PK, Auto-Increment     | Unique client identifier (المعرف الفريد للعميل) |
| `client_name`    | String      | Required               | Full legal name (الاسم الكامل للعميل) |
| `client_phone`   | String      | Required               | Contact phone number (رقم هاتف التواصل) |
| `client_address` | Text        | Optional               | Residential or business address (عنوان العميل) |
| `national_id`    | String      | Conditional*, Unique   | National ID number (الرقم القومي) |
| `passport`       | String      | Conditional*, Unique   | Passport number (رقم جواز السفر) |
| `deleted_at`     | DateTime    | Nullable               | Soft-delete timestamp (تاريخ الأرشفة) |
| `created_at` / `updated_at` | DateTime | Required     | Record timestamps |

> **Business Rules (قواعد العمل):**
> * **\*Identity Validation:** At least one of `national_id` OR `passport` must be provided for every registered client (يجب إدخال الرقم القومي أو جواز السفر على الأقل).
> * **Data Retention (Soft Delete):** Deleting a client only archives the record (`deleted_at`); their data remains visible inside all historical cases and powers of attorney (الحذف أرشفة فقط، وتبقى البيانات ظاهرة في القضايا والتوكيلات السابقة).
> * **Archived Client Restoration (استرجاع العميل المؤرشف):** When registering a client whose `national_id` or `passport` matches an archived (soft-deleted) client, the system notifies the user that an archived client with the same data exists and **restores** that client instead of creating a new one.

---

### Module D: Case Management System - CMS (نظام إدارة القضايا)

#### 1. Cases (ملفات القضايا)
| Field Name     | Data Type | Constraint         | Description |
| :------------- | :-------- | :----------------- | :---------- |
| `id`           | Integer   | PK, Auto-Increment | Unique case identifier (المعرف الفريد للقضية) |
| `case_number`  | String    | Required           | Official court case number (رقم القضية) |
| `case_date`    | String    | Required           | Case year supporting alphanumeric formats like `'2025/م'` (سنة القضية وتقبل الحروف) |
| `case_type`    | String    | Required           | Case category: Civil, Criminal, Labor, etc. (نوع القضية) |
| `court`        | String    | Required           | Competent court or circuit (المحكمة أو الدائرة المختصة) |
| `case_subject` | Text      | Optional           | Detailed multi-line summary (موضوع القضية بالتفصيل) |
| `created_at` / `updated_at` | DateTime | Required | Record timestamps |

* **Uniqueness Rule:** Composite unique index on `(case_number, case_date, court)` (منع تكرار نفس رقم القضية في نفس السنة ونفس المحكمة).
* **Deferred Field:** `responsible_lawyer_id` (FK to `Users`, optional) is **not part of the current schema**; it will be added later during development (سيتم إضافة حقل المحامي المسؤول لاحقاً أثناء العمل على النظام).

#### 2. Case Clients & Opponents (أطراف القضية: الموكلون والخصوم)
* **Case Clients (`CaseClients` - Flexible Many-to-Many):**
  * At least one client must be linked to each case (يجب ربط موكل واحد على الأقل بالقضية).
  * Supports linking **registered clients** (`client_id`) AND/OR **unregistered co-clients** entered as plain text names (`guest_client_name`).
  * Requires specifying `client_state` (e.g., Plaintiff, Appellant) for each individual client (إلزامية تحديد صفة كل موكل).
* **Case Opponents (`CaseOpponents` - One-to-Many):**
  * Opponents are entered strictly as text names (`opponent_name`) without registering them in the `Clients` table (الخصوم أسماء نصية فقط).
  * `opponent_state` is **optional**: the state is stored if provided and left empty (`NULL`) otherwise (صفة الخصم اختيارية؛ تُحفظ إن وُجدت وتُترك فارغة إن لم توجد).

#### 3. Cases Sessions (جلسات القضايا)
* **Relationship:** One-to-Many (`1:N`) with `Cases`; each session belongs to a single case (كل قضية لها عدة جلسات، والجلسة تتبع قضية واحدة).
* **Fields:** `id`, `case_id` (FK), `session_date` (تاريخ الجلسة), `session_time` (وقت الجلسة), `session_status` (حالة الجلسة - نص), `session_requirements` (متطلبات الجلسة - نص متعدد الأسطر), `session_decision` (قرار الجلسة - نص متعدد الأسطر), `session_notes` (ملاحظات إضافية - نص متعدد الأسطر), `created_at`, `updated_at`.

#### 4. Power of Attorney (التوكيلات)
* **Relationship:** Linked directly to **Clients** (`Many-to-Many` via `PoaClients`), NOT to specific cases, supporting both registered clients (`client_id`) and unregistered guest names (`guest_client_name`) in the same document (التوكيل يرتبط بالموكلين وليس بقضية محددة).
* **Fields:** `id`, `power_number` (رقم التوكيل - إجباري), `power_letter` (حرف التوكيل - إجباري), `power_date` (تاريخ التوكيل), `created_at`, `updated_at`.

#### 5. Cases Fees (الرسوم والمطالبات المالية)
* **Relationship:** Linked directly to **Cases** (`1:N`), NOT to Clients (ترتبط الفواتير بالقضية مباشرة).
* **Fields:** `id`, `case_id` (FK), `fees_amount` (مبلغ الفاتورة), `fees_date` (تاريخ الفاتورة), `fees_description` (بيان الفاتورة - نص متعدد الأسطر), `created_at`, `updated_at`.

---

### Module E: Unified Attachments System (نظام المرفقات الموحد)
A centralized `Attachments` table implementing a **Polymorphic Association** (`attachable_type` + `attachable_id`) to support unlimited file uploads (each with `document_name` and `file_path`) across **Cases**, **Case Fees**, and **Power of Attorney** records
(جدول مركزي للمرفقات يتيح رفع عدد غير محدود من المستندات مع تسمية كل مستند).

> **Application-Level Rules (قواعد على مستوى التطبيق):**
> * The polymorphic link has no real database foreign key, so the service layer must verify that `attachable_id` exists for the given `attachable_type` before saving.
> * Attachments are **deleted manually** in service code (records and physical files) when their parent case, fee, or POA is deleted (حذف المرفقات يدوياً من الكود عند حذف القضية أو الرسم أو التوكيل).

---

## 4. Development Environment (بيئة التشغيل)

Services are defined in `docker-compose.yml`:

* **`db`**: MySQL 8.0 (`law_firm_db`) on port `3306`, data persisted in the `db_data` volume.
* **`backend`**: NestJS app (`law_firm_backend`) on port `3000`, source mounted from `./backend`.

> Current credentials in `docker-compose.yml` are for local development only and will be moved to environment variables (`.env`) in an upcoming step.

---

## 5. Project Directory Structure (هيكل المشروع المقترح - NestJS)

```text
src/
├── config/
│   └── database.config.ts       # Database & Sequelize setup (إعدادات الاتصال بقاعدة البيانات)
├── common/
│   ├── decorators/              # Custom Decorators: @CurrentUser, @Roles (محددات الصلاحيات)
│   └── guards/                  # RolesGuard & JwtAuthGuard (حماية المسارات)
├── modules/
│   ├── auth/                    # Authentication & JWT issuance (تسجيل الدخول والتوكنز)
│   ├── users/                   # Lawyers & staff management (إدارة المحامين والموظفين)
│   ├── attendance/              # GPS Location daily check-in (تسجيل الحضور اليومي باللوكيشن)
│   ├── clients/                 # Unified client registry with Soft Delete (السجل الموحد للعملاء)
│   ├── attachments/             # Polymorphic file uploads (إدارة رفع وربط الملفات)
│   ├── cases/                   # Litigation module: Cases, Sessions, Fees, POA, Opponents (نظام القضايا)
│   └── corporate/               # [Phase 2] Corporate management module (نظام الشركات - المرحلة الثانية)
└── app.module.ts