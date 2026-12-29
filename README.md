# Law Firm ERP & Management System (نظام إدارة مكاتب المحاماة المتكامل)

**Version:** 1.0 (Phase 1: Core & Litigation Module - المرحلة الأولى: الأساسيات ونظام القضايا)  
**Architecture:** Modular Monolith (هيكلية موحدة قابلة للتوسع)  
**Tech Stack:** NestJS, Sequelize ORM (sequelize-typescript), MySQL 8, Docker, React 19 + Vite, Tailwind CSS 4; deployed on Vercel (backend serverless + frontend)

### Documentation Map

| File | Content |
| :-- | :-- |
| `README.md` | Overview, business rules, implementation status, environment, project structure |
| `DATABASE.md` | Tables, columns, indexes, enums, relationships |
| `README_API_SECTION.md` | REST API reference (Section 6) |
| `FRONTEND.md` | Frontend architecture, design system, page specs |

### Implementation Status

| Area | DB (model + repository) | API | UI | Status |
| :-- | :-- | :-- | :-- | :-- |
| Users & Auth | `users` | `/auth/*`, `/users/*` | `/login`, `/profile`, `/admin/users` | Implemented |
| Attendance | `attendances` | `/attendance/*` | `/attendance`, admin attendance tab | Implemented |
| Telegram | `telegram_link_tokens` | `/telegram/*` | `/profile` Telegram card | Implemented |
| Clients | `clients` | `/clients/*` | `/law-firm/clients`, `/law-firm/clients/:id` | Implemented |
| Power of Attorney (POA) | `power_of_attorneys`, `poa_clients` | `/poas/*` | `/law-firm/poas`, `/law-firm/poas/:id` | Implemented |
| Attachments | `attachments` | `/attachments/*` | Upload / view / delete inside client and POA detail pages | Implemented (Supabase Storage) |
| Litigation / Cases | `cases`, `case_clients`, `case_opponents`, `case_sessions` | `/cases/:caseId/sessions/*` (case CRUD and parties pending) | `/law-firm/cases` placeholder | **Sessions API done**, UI planned |
| Expenses | `expenses` | `/cases/:caseId/expenses/*` | - | **API done** (CASE), UI planned |
| Companies (Corporate) | - | - | `/law-firm/companies` placeholder | **Planned** (Phase 2) |

> `CasesModule` exposes sessions and case expenses. The shared logic lives in `modules/expenses/` so Companies can reuse it in Phase 2.

### Databases & Applications

The Law Firm application uses **one MySQL database** (`law_firm_erp`) shared by all its modules (Core, Litigation, Companies). Future, unrelated applications (e.g. Gym, Grocery, Pharmacy) will each use their **own separate database** and get their own card in the portal later. They are not part of this schema.

### Law Firm Navigation

The portal shows **one card "إدارة مكاتب المحاماة"** (`/law-firm`). It opens a **sidebar workspace** (العملاء, التوكيلات, القضايا, الشركات). Clients and POAs open a **searchable, paginated table**; each row opens a **detail page**. Cases and Companies are `ComingSoon` placeholders. Attendance, profile and admin cards stay on the portal. See `FRONTEND.md` Sections 6.9–6.13 and 9.

---

## 1. Project Overview & Architecture (نظرة عامة ومعمارية النظام)

This project aims to build an integrated digital ERP system to automate and manage all administrative, legal, and financial workflows within a law firm
(يهدف المشروع إلى بناء نظام رقمي متكامل لأتمتة وإدارة كافة العمليات الإدارية والقانونية والمالية داخل مكاتب المحاماة).

The system is architected as a **Modular Monolith**, dividing the platform into distinct domains operating over a unified database and shared authentication layer
(تم تصميم النظام بهيكلية موحدة مقسمة لوحدات مستقلة تعمل على قاعدة بيانات موحدة ونظام مستخدمين مشترك):

1. **Core & Shared Services (الخدمات الأساسية المشتركة):** Manages staff accounts, role-based permissions, GPS location-based daily attendance, unified client registry, and centralized document attachments (تتضمن إدارة الموظفين، الصلاحيات، الحضور اليومي باللوكيشن، سجل العملاء الموحد، ونظام المرفقات المركزي).

2. **Litigation / Case Management System - CMS (نظام إدارة القضايا - المرحلة الأولى):** Dedicated to managing court cases, hearing sessions, powers of attorney, and case-related expenses (يختص بإدارة ملفات القضايا، الجلسات، التوكيلات القانونية، والرسوم القضائية).

3. **Companies / Corporate Management (نظام إدارة الشركات - المرحلة الثانية) — Planned:** company incorporation, corporate contracts, and general assemblies. It appears as the **"Companies"** item inside the Law Firm sidebar and is not a separate application *(Scheduled for Phase 2)*.

> **Architectural Scalability Note (ملاحظة حول قابلية التوسع):**  
> Decoupling shared entities (`Users`, `Attendance`, `Clients`, `Attachments`) from domain-specific modules (`Cases`) prevents data duplication and allows seamless integration of the Corporate module in Phase 2, as well as enabling module-based licensing for future law firm clients
> (فصل الكيانات المشتركة عن وحدات القضايا يمنع تكرار البيانات، ويسهل دمج نظام الشركات مستقبلاً، كما يتيح تفعيل أو إيقاف أي نظام لأي مكتب آخر بسهولة).

---

## 2. Global Database Conventions (قواعد عامة لقاعدة البيانات)

* **Table names:** lowercase `snake_case`, plural (`users`, `attendances`, `telegram_link_tokens`); columns are `snake_case` (`underscored: true`).
* **Primary Keys:** every table uses `INTEGER AUTO_INCREMENT` as its primary key (`id`) (no UUIDs).
* **Timestamps:** every table has `created_at` and `updated_at` (Sequelize `DATE` = MySQL `DATETIME`). `clients` also has `deleted_at` (soft delete).
* **Database Engine:** MySQL 8.0, charset `utf8mb4` / `utf8mb4_unicode_ci` (required for Arabic text).
* **Schema sync:** `app.module.ts` runs with `synchronize: false`. Changes are applied ONLY through `backend/sql/` (latest: `2026-12-24-expenses-replace-case-fees.sql`).
**not** alter existing ones. Changes to existing tables need a manual SQL migration under `backend/sql/`.
* **Application-Level Rules:** rules MySQL cannot enforce natively (e.g. "at least one client per case", `client_id` OR `guest_client_name`, `national_id` OR `passport`) are enforced in DTO validation, Sequelize model validation, and the service layer.
* **Environment Variables:** secrets and settings are read from environment variables (see Section 4.1); they are no longer hard-coded for the backend.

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
| `user_name`        | String     | Required, Unique           | Username for login (اسم المستخدم لتسجيل الدخول) |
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
> **Status: Implemented** — model, repository, API (`/clients/*`) and UI (`/law-firm/clients`).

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
> **Status:** database layer and core + parties API implemented. Sessions, expenses API, attachments and UI are planned.
> * A case keeps at least one client. Archive and restore are ADMIN only.
> * An archived case still reserves its `(case_number, case_date, court)`: restore it instead of creating it again.
> * Restore brings back only the records archived together with the case.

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

#### 5. Expenses (المصروفات)
* **Relationship:** polymorphic (`entity_type` + `entity_id`), for Cases now and Companies in Phase 2.
* **Fields:** `id`, `entity_type`, `entity_id`, `amount` (> 0), `expense_date`, `category`, `description`, audit and soft-delete columns. The recorder is `created_by`.

---

### Module E: Unified Attachments System (نظام المرفقات الموحد)
> **Status: Implemented** for `CLIENT` and `POA`; `CASE` and `EXPENSE` are planned. `FEE` is deprecated.

A centralized `Attachments` table implementing a **Polymorphic Association** (`attachable_type` + `attachable_id`) to support unlimited file uploads (each with `document_name` and `file_path`) across **Cases**, **Case Fees**, and **Power of Attorney** records
(جدول مركزي للمرفقات يتيح رفع عدد غير محدود من المستندات مع تسمية كل مستند).

> **Application-Level Rules (قواعد على مستوى التطبيق):**
> * The polymorphic link has no real database foreign key, so the service layer must verify that `attachable_id` exists for the given `attachable_type` before saving.
> * Attachments are **deleted manually** in service code (records and physical files) when their parent case, fee, or POA is deleted (حذف المرفقات يدوياً من الكود عند حذف القضية أو الرسم أو التوكيل).

---

## 4. Development Environment (بيئة التشغيل)

Services are defined in `docker-compose.yml`; all backend modules use the single database `law_firm_erp`:

* **`db`**: MySQL 8.0 (`law_firm_db`), container port `3306` published on host port **`3307`**, utf8mb4, healthcheck, data persisted in the `db_data` volume.
* **`backend`**: NestJS (`law_firm_backend`) on port `3000`, source mounted from `./backend`, runs `npm run start:dev`; starts after `db` is healthy. Settings come from environment variables (Section 4.1) interpolated by Docker Compose.
* **`frontend`**: Vite dev server (`law_firm_frontend`) on port `5173`, source mounted from `./frontend`, API base URL from `VITE_API_URL`.

**Production:** backend and frontend are deployed separately on Vercel (`backend/vercel.json` routes all requests to the serverless handler exported by `backend/src/main.ts`; `frontend/vercel.json` rewrites all paths to `index.html`). CORS origins are set in `backend/src/main.ts`.

> `VITE_API_URL` in `docker-compose.yml` currently points to the deployed Vercel backend, so the dockerized frontend talks to production unless changed to `http://localhost:3000`. The `db` service root password is a development-only value.
> Storage: backend is live on Vercel with MySQL/TiDB and Supabase Storage enabled; `STORAGE_DRIVER=local` remains planned for the firm's own server.

### 4.1 Environment Variables

| Variable | Used by | Required | Description |
| :-- | :-- | :-- | :-- |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | backend | Yes | MySQL connection (`DB_PORT` defaults to 3306) |
| `DB_SSL` | backend | No | `true` enables TLS with certificate verification |
| `JWT_SECRET` | backend | Yes | JWT signing secret (the app fails to start without it) |
| `JWT_EXPIRES_IN_SECONDS` | backend | Yes | Access-token lifetime (set in `docker-compose.yml`) |
| `APP_TIMEZONE` | backend | Recommended | IANA timezone for attendance (e.g. `Africa/Cairo`) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_LINK_TOKEN_TTL_MINUTES` | backend | See API 6.4 | Telegram integration |
| `DEFAULT_ADMIN_USER_NAME`, `DEFAULT_ADMIN_PASSWORD` | backend | No | Override the seeded admin (`admin` / `Admin@123456`) |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | backend | No | `@nestjs/observe` telemetry keys (placeholders are used if unset) |
| `PORT` | backend | No | Local listen port (default `3000`) |
| `VERCEL` | backend | Auto | `1` on Vercel: serverless handler is used instead of `listen()` |
| `VITE_API_URL` | frontend | No | API base URL (default `http://localhost:3000`) |
| `STORAGE_DRIVER` | backend | No | `supabase` (default); `local` is planned for the own server |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` | backend | For uploads | Private Supabase Storage bucket; without them uploads return 503 |

---

## 5. Project Directory Structure (هيكل المشروع الفعلي)

```text
backend/
├── sql/                                # Manual SQL migrations for existing databases
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── common/
    ├── database/
    │   ├── models/
    │   │   ├── case.model.ts
    │   │   ├── case-client.model.ts
    │   │   ├── case-opponent.model.ts
    │   │   ├── case-session.model.ts
    │   │   └── case-fee.model.ts
    │   ├── repositories/
    │   │   ├── case.repository.ts
    │   │   ├── case-client.repository.ts
    │   │   ├── case-opponent.repository.ts
    │   │   ├── case-session.repository.ts
    │   │   └── case-fee.repository.ts
    │   ├── database.module.ts
    │   └── index.ts
    ├── modules/
    │   ├── auth/
    │   ├── users/
    │   ├── attendance/
    │   ├── telegram/
    │   ├── clients/
    │   ├── poas/
    │   ├── attachments/
    │   ├── corporate/
    │   └── cases/                      # Bounded module for Litigation / CMS
    │       ├── cases.module.ts
    │       ├── core/                   # ملف القضية الأساسي
    │       │   ├── cases.controller.ts
    │       │   ├── cases.service.ts
    │       │   └── dto/
    │       ├── parties/                # الموكلون والخصوم في القضية
    │       │   ├── case-parties.controller.ts
    │       │   ├── case-parties.service.ts
    │       │   └── dto/
    │       ├── sessions/               # الجلسات والقرارات
    │       │   ├── case-sessions.controller.ts
    │       │   ├── case-sessions.service.ts
    │       │   └── dto/
    │       └── fees/                   # الأتعاب / المصاريف المرتبطة بالقضية
    │           ├── case-fees.controller.ts
    │           ├── case-fees.service.ts
    │           └── dto/
    └── utils/

frontend/src/                    # api/, components/, context/, guards/, pages/, types/, utils/
```