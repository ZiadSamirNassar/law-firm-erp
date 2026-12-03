# Law Firm ERP & Management System (نظام إدارة مكاتب المحاماة المتكامل)

**Version:** 1.0 (Phase 1: Core & Litigation Module - المرحلة الأولى: الأساسيات ونظام القضايا)  
**Architecture:** Modular Monolith (هيكلية موحدة قابلة للتوسع والبيع كـ SaaS مستقبلاً)  
**Tech Stack:** NestJS, Sequelize ORM, SQL Database, React, Tailwind CSS  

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
(فصل الكيانات المشتركة عن وحدات القضايا يمنع تكرار البيانات، ويسهل دمج نظام الشركات مستقبلاً، كما يتيح تفعيل أو إيقاف أي نظام لأي مكتب آخر بسهولة).

---

## 2. System Modules & Database Schema (وصف الوحدات وقواعد البيانات)

### Module A: Users & Access Control (المستخدمون والصلاحيات)
Manages accounts for lawyers and administrative staff, enforcing role-based access control across the firm 
(إدارة حسابات المحامين والسكرتارية وتحديد صلاحيات الوصول لكل مستخدم داخل المكتب).

| Field Name        | Data Type       | Constraint         | Description                          |
| :---------------- | :-------------- | :----------------- | :----------------------------------- |
| `user_id`         | UUID / Auto-Inc | Primary Key        | Unique user identifier (المعرف الفريد للمستخدم) |
| `name`            | String          | Required           | Full name of lawyer or staff member (اسم المحامي أو الموظف) |
| `user_name`       | String          | Required           | Username for login (اسم المستخدم لتسجيل الدخول) |
| `password`        | String          | Required           | Hashed password (كلمة المرور المشفرة) |
| `role`            | Enum            | Required           | System role: `ADMIN`, `LAWYER`, `SECRETARY` (الدور الوظيفي) |
| `is_active`       | Boolean         | Default: `true`    | Account status: active or suspended (حالة الحساب: نشط أو موقوف) |
| `telegram_chat_id`| String          | Optional, Nullable, Unique | Telegram chat ID for notifications (معرف الدردشة في تيليجرام للإشعارات) |

---

### Module B: Location-Based Attendance (نظام الحضور باللوكيشن)
A shared daily check-in system capturing exact server timestamps and GPS coordinates upon arrival 
(نظام مشترك لتسجيل الحضور اليومي للموظفين مع توثيق التوقيت الفعلي والموقع الجغرافي لحظة التسجيل).

| Field Name      | Data Type       | Constraint       | Description |
| :---            | :---            | :---             | :---        |
| `attendance_id` | UUID / Auto-Inc | Primary Key      | Unique attendance record ID (المعرف الفريد لسجل الحضور) |
| `user_id`       | Foreign Key     | Required         | Reference to `Users` table (معرف الموظف) |
| `date`          | Date            | Required         | Check-in date captured from server (تاريخ اليوم من السيرفر) |
| `check_in_time` | Time / DateTime | Required         | Exact check-in time captured from server (توقيت الحضور الفعلي من السيرفر) |
| `latitude`      | Decimal(10,8)   | Required         | GPS Latitude coordinate (خط العرض الجغرافي لموقع التسجيل) |
| `longitude`     | Decimal(11,8)   | Required         | GPS Longitude coordinate (خط الطول الجغرافي لموقع التسجيل) |

> **Business Rules (قواعد العمل):**
> * **One Check-in Per Day:** Enforced via a composite unique index on `(user_id, date)` (يُسمح بتسجيل حضور واحد فقط لكل موظف في اليوم الواحد).
> * **Tamper-Proof Timing:** Timestamps are generated strictly by the backend server, not the client device (يتم الاعتماد على توقيت السيرفر لمنع التلاعب بساعة الجهاز).
> * **Location Verification:** Management can view check-in coordinates on a map to verify office vs. courthouse attendance (يمكن للإدارة استعراض موقع التسجيل على الخريطة لمعرفة ما إذا كان من المكتب أو المحكمة).

---

### Module C: Unified Clients Registry (السجل الموحد للعملاء / الموكلين)
A centralized client repository serving both the Litigation and Corporate systems 
(قاعدة بيانات مركزية للعملاء تخدم نظام القضايا ونظام الشركات معاً).

| Field Name      | Data Type       | Constraint           | Description |
| :-------------- | :-------------- | :------------------- | :---------- |
| `client_id`     | UUID / Auto-Inc | Primary Key          | Unique client identifier (المعرف الفريد للعميل) |
| `client_name`   | String          | Required             | Full legal name of the client (الاسم الكامل للعميل) |
| `client_phone`  | String          | Required             | Contact phone number (رقم هاتف التواصل) |
| `client_address`| Text            | Optional             | Residential or business address (عنوان العميل) |
| `national_id`   | String          | Conditional*, Unique | National ID number (الرقم القومي) |
| `passport`      | String          | Conditional*, Unique | Passport number (رقم جواز السفر) |
| `deleted_at`    | DateTime        | Nullable             | Soft-delete timestamp for archiving (تاريخ الأرشفة عند الحذف) |

> **Business Rules (قواعد العمل):**
> * **\*Identity Validation:** At least one of `national_id` OR `passport` must be provided for every registered client 
> (يجب إدخال الرقم القومي أو جواز السفر على الأقل لكل عميل مسجل).
> * **Data Retention (Soft Delete):** Deleting a client only archives their record (`deleted_at`); their data remains permanently visible inside all historical cases and powers of attorney 
> (عند حذف عميل، يتم أرشفته فقط ولا يُحذف فعلياً لضمان بقاء بياناته ظاهرة في كافة القضايا والتوكيلات السابقة).

---

### Module D: Case Management System - CMS (نظام إدارة القضايا)

#### 1. Cases (ملفات القضايا)
| Field Name             | Data Type       | Constraint  | Description                                   |
| :--------------------- | :-------------- | :---------- | :-------------------------------------------- |
| `case_id`              | UUID / Auto-Inc | Primary Key | Unique case identifier (المعرف الفريد للقضية) |
| `case_number`          | String          | Required    | Official court case number (رقم القضية)       |
| `case_date`            | String          | Required    | Case year supporting alphanumeric formats like `'2025/م'` (سنة القضية وتقبل الحروف) |
| `case_type`            | String          | Required    | Case category: Civil, Criminal, Labor, etc. (نوع القضية) |
| `court`                | String          | Required    | Competent court or circuit (المحكمة أو الدائرة المختصة) |
| `responsible_lawyer_id`| Foreign Key     | Optional    | Assigned lawyer from `Users` (المحامي المسؤول عن القضية) |
| `case_subject`         | Text            | Optional    | Detailed multi-line summary of the case (موضوع القضية بالتفصيل) |

* **Uniqueness Rule:** Composite unique index on `(case_number, case_date, court)` to prevent duplicate entries in the same court and year (منع تكرار نفس رقم القضية في نفس السنة ونفس المحكمة).

#### 2. Case Clients & Opponents (أطراف القضية: الموكلون والخصوم)
* **Case Clients (`CaseClients` - Flexible Many-to-Many):**
  * At least one client must be linked to each case (يجب ربط موكل واحد على الأقل بالقضية).
  * Supports linking **registered clients** (`client_id`) AND/OR **unregistered co-clients** entered as plain text names (`guest_client_name`) (يدعم إضافة عملاء مسجلين وموكلين غير مسجلين كأطراف مشاركة بالاسم فقط).
  * Requires specifying `client_state` (e.g., Plaintiff, Appellant) for each individual client (إلزامية تحديد صفة/حالة كل موكل على حدة).
* **Case Opponents (`CaseOpponents` - One-to-Many):**
  * Opponents are entered strictly as text names (`opponent_name`) without registering them in the `Clients` table (يتم إدخال بيانات الخصوم كأسماء نصية فقط دون تسجيلهم كعملاء).
  * Requires specifying `opponent_state` for each individual opponent (إلزامية تحديد صفة/حالة كل خصم على حدة).

#### 3. Cases Sessions (جلسات القضايا)
* **Relationship:** One-to-Many (`1:N`) with `Cases`; a case has multiple sessions, while each session belongs to a single case (كل قضية تحتوي على عدة جلسات، والجلسة تتبع قضية واحدة فقط).
* **Fields:** `session_id`, `case_id` (FK), `session_date` (تاريخ الجلسة), `session_time` (وقت الجلسة), `session_status` (حالة الجلسة - نص), `session_requirements` (متطلبات الجلسة - نص متعدد الأسطر), `session_decision` (قرار الجلسة - نص متعدد الأسطر), `session_notes` (ملاحظات إضافية - نص متعدد الأسطر).

#### 4. Power of Attorney (التوكيلات)
* **Relationship:** Linked directly to **Clients** (`Many-to-Many`), NOT to specific cases, supporting both registered clients (`client_id`) and unregistered guest names (`guest_client_name`) within the same document (التوكيل يرتبط بالموكلين وليس بقضية محددة، ويدعم وجود موكلين مسجلين وغير مسجلين في نفس التوكيل).
* **Fields:** `power_id`, `power_number` (رقم التوكيل - إجباري), `power_letter` (حرف التوكيل - إجباري), `power_date` (تاريخ التوكيل).

#### 5. Cases Fees (الرسوم والمطالبات المالية)
* **Relationship:** Linked directly to **Cases** (`1:N`), NOT to Clients (ترتبط الفواتير بالقضية مباشرة وليس بالعميل).
* **Fields:** `fees_id`, `case_id` (FK), `fees_amount` (مبلغ الفاتورة), `fees_date` (تاريخ الفاتورة), `fees_description` (بيان وتفاصيل الفاتورة - نص متعدد الأسطر).

---

### Module E: Unified Attachments System (نظام المرفقات الموحد)
A centralized `Attachments` table implementing a **Polymorphic Association** to support unlimited file uploads (each with `document_name` and `file_path`) across **Cases**, **Case Fees**, and **Power of Attorney** records (جدول مركزي للمرفقات يتيح رفع عدد غير محدود من المستندات مع تسمية كل مستند في القضايا والفواتير والتوكيلات).

---

## 3. Project Directory Structure (هيكل المشروع المقترح - NestJS)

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