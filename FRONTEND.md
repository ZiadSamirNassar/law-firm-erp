# Frontend Architecture & Design System (`law-firm-erp`)

## 1. Tech Stack & Core Rules
- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (RTL-first: `dir="rtl"`, `lang="ar"`)
- **Icons:** `lucide-react`
- **HTTP Client:** Axios (`src/api/axios.ts`) reading `import.meta.env.VITE_API_URL`
- **Font:** `IBM Plex Sans Arabic` / `Cairo` (loaded in `index.html`)

## 2. Design System & Color Palette (Strict Adherence)
Use a calm, authoritative legal aesthetic across all pages:
- **Primary Brand (Deep Navy):** `#0F172A` (`slate-900`) / `#1E293B` (`slate-800`) for headers, primary buttons, and active navigation.
- **Accent Color (Legal Gold/Amber):** `#B45309` (`amber-700`) / `#D97706` (`amber-600`) for highlights, badges, and subtle borders.
- **Background Surface:** `#F8FAFC` (`slate-50`) for page canvas; `#FFFFFF` (`white`) for cards and modals.
- **Text Hierarchy:** `#0F172A` (`slate-900`) primary text, `#475569` (`slate-600`) secondary text.
- **Semantic Status Colors:**
  - Success / Active: `emerald-600` (`bg-emerald-50 text-emerald-700 border-emerald-200`)
  - Warning / Pending: `amber-600` (`bg-amber-50 text-amber-700 border-amber-200`)
  - Danger / Inactive / Error: `rose-600` (`bg-rose-50 text-rose-700 border-rose-200`)
- **UI Consistency:** Rounded corners `rounded-xl` for cards, `rounded-lg` for inputs/buttons, subtle `border-slate-200`, consistent spacing (`p-6`, `gap-6`).

## 3. Authentication & Security Rules
- **Storage:** Store `access_token` and serialized `user` object ONLY in **`sessionStorage`** (NEVER `localStorage`).
- **Request Interceptor:** Automatically attach `Authorization: Bearer <token>` if token exists in `sessionStorage`.
- **Response Interceptor:**
  - On `401 Unauthorized`: Clear `sessionStorage` and redirect to `/login` (unless already on `/login`).
  - On `403 Forbidden`: Show an Arabic permission-denied notification/state without logging the user out.

## 4. Folder Structure (`frontend/src/`)
- `api/` — Axios instance & typed API service modules (`auth.api.ts`, `users.api.ts`, etc.)
- `context/` — `AuthContext.tsx` managing session state, login, logout, and role helpers
- `components/` — Reusable UI primitives (`Button`, `Input`, `Select`, `Modal`, `Badge`, `Alert`, `Spinner`, `ComingSoon`, `BackToPortal`, ...) & Layouts: `PortalLayout`, `PublicLayout`, `LawFirmLayout` (sidebar workspace nested inside `PortalLayout`). Shared extras: `Pagination`, `ConfirmModal`. Hooks in `utils/`: `useLoad`, `usePagedSearch`. Law Firm pages live in `pages/law-firm/`.
- `utils/` — Helpers: `session.ts` (sessionStorage), `format.ts` (Arabic dates/times), `list.ts` (`mergeById`)
- `guards/` — `ProtectedRoute.tsx` and `RoleGuard.tsx`
- `pages/` — Feature pages organized by domain (`auth/`, `portal/`, `profile/`, `admin/`, `litigation/`, `corporate/`)
- `types/` — Shared TypeScript interfaces matching backend DTOs

## 5. Standard Page Documentation Schema (Template)
Every new page added to the system must be documented using this exact schema:
- **Page Name & Route:** (e.g., `Users Management` — `/admin/users`)
- **Access Control:** (Allowed Roles & Guard behavior)
- **Layout Wrapper:** (`PublicLayout` | `PortalLayout` | `DashboardLayout`)
- **Connected Endpoints:** (`METHOD /path` — Request payload & Response shape)
- **UI Sections & Components:** (Header, Filters, Main Table/Cards, Modals)
- **User Actions & State Flow:** (Step-by-step interactions, loading states, error handling)
- **Future Extension Hooks:** (Reserved slots/tabs for upcoming slices)
- **Responsive Behavior:** (Mobile `< sm`/`< md` vs desktop layout, per Section 7)


---

## 6. Documented Pages (Slice 1: Auth, Portal, Profile, Admin)

### 6.1 Login
- **Page Name & Route:** `Login` — `/login`
- **Access Control:** Public. If already authenticated, redirects to `/portal`.
- **Layout Wrapper:** `PublicLayout`
- **Connected Endpoints:**
  - `POST /auth/login` — Request: `{ user_name, password }` — Response `200`: `{ access_token, user: { id, name, user_name, role } }`. Errors: `401` wrong credentials, `403` account suspended.
- **UI Sections & Components:** Brand header, `Input` ×2, error `Alert`, submit `Button`.
- **User Actions & State Flow:** Fill form → client check for empty fields → submit (button shows spinner, inputs submit once) → success: `{ token, user }` saved to `sessionStorage` via `AuthContext` and redirect to `/portal`; failure: Arabic error message (`401` wrong credentials / `403` suspended account / network error). A `401` here never triggers the global logout redirect.
- **Future Extension Hooks:** Forgot-password link, Telegram-linked 2FA.

### 6.2 Portal Hub
- **Page Name & Route:** `Portal` — `/portal`
- **Access Control:** Any authenticated user (`ProtectedRoute`). Cards are filtered by role: users + server-health cards for `ADMIN` only; the attendance card for `LAWYER` and `SECRETARY` only (hidden from `ADMIN`).
- **Layout Wrapper:** `PortalLayout` (Topbar: brand + compact logout on mobile; user name and role badge appear from `sm`)
- **Connected Endpoints:** None (reads user from `AuthContext`).
- **UI Sections & Components:** Welcome heading, card grid: إدارة مكاتب المحاماة (`/law-firm`, everyone), تسجيل الحضور والانصراف (LAWYER/SECRETARY), الملف الشخصي, إدارة الموظفين والمتابعة (ADMIN), مراقبة السيرفر والأداء (ADMIN, "قريباً").
- **Implemented:** the old cases/corporate cards were replaced by ONE "إدارة مكاتب المحاماة" card. `/litigation` and `/corporate` redirect to `/law-firm/cases` and `/law-firm/companies`. Future apps (Gym, Grocery, Pharmacy) get their own card and database.
- **User Actions & State Flow:** Click a card → navigate to its route. Logout in the Topbar clears `sessionStorage` and navigates to `/login`.
- **Future Extension Hooks:** Add a card by appending to the `CARDS` array; module-based licensing can filter cards per firm.
- **Portal card:** one card "نظام إدارة مكاتب المحاماة" → `/law-firm`. `/litigation` and `/corporate` redirect into the workspace.

### 6.3 Litigation System (Placeholder) — Planned
> Superseded: now the **القضايا** / **الشركات** sidebar placeholders (6.13). The old routes redirect.
- **Page Name & Route:** `Litigation System` — `/litigation`
- **Access Control:** Any authenticated user.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet.
- **UI Sections & Components:** `ComingSoon` shell: icon, title, "قريباً - جاري التطوير" badge, back-to-portal button.
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Cases, Sessions, Expenses and Attachments pages will live under `/law-firm/cases`.

### 6.4 Corporate System (Placeholder) — Planned (Phase 2)
> Superseded: now the **القضايا** / **الشركات** sidebar placeholders (6.13). The old routes redirect.
- **Page Name & Route:** `Corporate System` — `/corporate`
- **Access Control:** Any authenticated user.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet (Phase 2).
- **UI Sections & Components:** `ComingSoon` shell: icon, title, "قريباً - جاري التطوير" badge, back-to-portal button.
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Company incorporation, contracts and general assemblies under `/corporate/*`.

### 6.5 Profile
- **Page Name & Route:** `Profile` — `/profile`
- **Access Control:** Any authenticated user.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:**
  - `PATCH /auth/change-password` — Request: `{ old_password, new_password, confirm_password }` — Response `200`: `{ message }`. Errors: `400` mismatch / same as old / validation, `401` wrong `old_password`.
  - `GET /telegram/status` — Response `200`: `{ telegram_linked: boolean }` (the chat ID is never returned).
  - `POST /telegram/link-token` — No body — Response `200`: `{ link_url, expires_at }` (`link_url` = `https://t.me/<bot>?start=<token>`, single-use, expires after the backend TTL). Errors: `401` invalid token, `503` Telegram bot not configured.
  - API module: `frontend/src/api/telegram.api.ts` (`telegramApi.getStatus()`, `telegramApi.createLinkToken()`); types `TelegramStatusResponse` and `TelegramLinkTokenResponse` in `frontend/src/types/index.ts`.
- **UI Sections & Components:** "بياناتي" card (`name`, `user_name` read-only, role `Badge`); "تغيير كلمة المرور" form with 3 password inputs, `Alert` for error/success; full-width "إشعارات تيليجرام" card (`TelegramSection`, `frontend/src/pages/profile/components/TelegramSection.tsx`) with:
  - status `Badge`: "جاري التحقق..." (neutral) / "مرتبط" (success) / "غير مرتبط" (warning) / "تعذر التحقق" (danger);
  - primary action button: "ربط حساب تيليجرام" (unlinked), "توليد رابط جديد" (a link is already shown), "إعادة ربط / توليد رابط جديد" (linked, secondary variant);
  - link panel (shown after generating): numbered Arabic instructions (open Telegram → press Start → come back), expiry time, the `link_url` in an LTR `<bdi>` box, and three actions: "فتح تيليجرام" (`target="_blank"` + `rel="noopener noreferrer"`), "نسخ الرابط", "تحديث الحالة";
  - "إعادة المحاولة" button when the initial status load failed;
  - feedback `Alert` (error / warning / success) inside the card.
- **User Actions & State Flow:** On mount → `GET /telegram/status` (badge shows loading, action button disabled) → badge reflects `telegram_linked`; a failed load shows the "تعذر التحقق" badge + Arabic error + retry. Click connect → `POST /telegram/link-token` (spinner on the button) → the link is accepted only if it is `https://t.me/...`, then the instructions panel appears. After pressing Start in Telegram, "تحديث الحالة" re-calls `GET /telegram/status`: linked → panel hidden, badge "مرتبط", success `Alert`; not yet linked → warning `Alert` asking the user to press Start. Generating a new link invalidates the previous one on the server. Copy uses `navigator.clipboard`, with a warning if unavailable. A `401` here follows the global interceptor (expired token → `/login`); `403`/`503` never log the user out. Password form behavior is unchanged (client checks: all required, 8–72 chars, confirm matches, new ≠ old; a `401` there means wrong current password and does NOT log the user out).
- **Future Extension Hooks:** Unlink action (needs a backend endpoint); auto-polling of the status while the link panel is open; showing `telegram_chat_id` presence per user in the Users admin page; profile name edit.
- **Responsive Behavior:** Mobile (`< sm`): action buttons stack full-width at ≥ 44px, the link wraps with `break-all` inside an LTR `<bdi>` (no horizontal scroll); from `sm`: buttons sit in a row and wrap; the Telegram card spans both columns from `lg` (`lg:col-span-2`).

### 6.6 Users Management
- **Page Name & Route:** `Users Management` — `/admin/users`
- **Access Control:** `ADMIN` only (`RoleGuard`); other roles see a permission-denied state without logout.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:**
  - `GET /users` — Response `200`: `User[]` (no passwords).
  - `POST /users` — `{ name, user_name, password, role, is_active? }` → `201` user. Errors: `409` duplicate `user_name`, `400` validation.
  - `PATCH /users/:id` — `{ name?, role?, is_active? }` → `200` user. Errors: `404`, `400` (admin cannot suspend/demote self).
  - `PATCH /users/:id/reset-password` — `{ new_password }` → `200 { message }`.
  - `GET /attendance/daily?date=YYYY-MM-DD` (attendance tab) — Response `200`: `{ date, total, items: AdminAttendanceRecord[] }`; each item carries `status` (`PRESENT` | `ABSENT`), `check_in_time`, `check_out_time`, `map_url` (the last three are `null` when absent / not checked out) and `user`. Errors: `400` invalid date.
  - `GET /attendance/users/:userId?page&limit` (history modal) — Response `200`: `{ user, items: AttendanceRecord[], pagination }`. Errors: `404` user not found.
  - API module: `frontend/src/api/attendance.api.ts`.
- **UI Sections & Components:** Header (back button; "إضافة موظف" only on the users tab); tabs "الموظفون" and "سجل الحضور والانصراف" (both enabled, `role="tablist"`).
  - **Users tab:** mobile (`< md`) card list and desktop (`md+`) table; actions Edit / Toggle active / Reset password / "سجل الحضور" (hidden for `ADMIN` rows); `UserFormModal`, `ResetPasswordModal`, `ToggleActiveModal`.
  - **Attendance tab (`DailyAttendance`, `pages/admin/components/DailyAttendance.tsx`):** date `Input` (default = server today), "العودة إلى اليوم" button, total `Badge`. One list shows present AND absent employees together: mobile cards (name, user_name, role badge, status badge "حاضر"/"غائب", 12h check-in and check-out times, `MapLink` when present, "السجل" button) and desktop table (name, user_name, role, status, check-in time, check-out time, location, actions). `—` replaces missing times and the missing map for absent employees or employees who have not checked out yet.
  - **`UserAttendanceModal`** (`pages/admin/components/UserAttendanceModal.tsx`, shared `Modal size="lg"`): user info + total badge + `AttendanceRecordsList`.
- **User Actions & State Flow:** Tab switch is local state. Attendance tab load → spinner → list (or empty state "لا توجد تسجيلات حضور في ..." / Arabic error). Changing the date refetches (`loading` set in the handler). Clicking "السجل" (daily list) or "سجل الحضور" (users tab) opens `UserAttendanceModal`: loads page 1 (limit 15), further batches via infinite scroll or "تحميل المزيد", ids already shown are skipped. Users-tab behavior is unchanged.
- **Future Extension Hooks:** Date-range filter, month summary per employee, export.
- **Responsive Behavior:** Cards `< md`, tables `md+` (per 7.4). The history modal is `w-[95%]`, max-w-3xl from `sm`, body scrolls inside the viewport. All buttons/links ≥ 44px.


### 6.7 Server Health (Placeholder)
- **Page Name & Route:** `Server Health` — `/admin/server-health`
- **Access Control:** `ADMIN` only (`RoleGuard`).
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet.
- **UI Sections & Components:** `ComingSoon` shell plus four reserved dashed metric cards (CPU, memory, database status, response time).
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Live metrics from a future `/health` / observability endpoint.

### 6.8 Attendance
- **Page Name & Route:** `Attendance` — `/attendance`
- **Access Control:** `LAWYER` and `SECRETARY` only (`ProtectedRoute` + `RoleGuard roles={['LAWYER','SECRETARY']}`); `ADMIN` sees the permission-denied state. The Portal card is hidden from `ADMIN`.
- **Layout Wrapper:** `PortalLayout` (+ `BackToPortal`)
- **Connected Endpoints:**
  - `GET /attendance/me?page&limit` — Response `200`: `{ today: { date, checked_in, checked_out, absent, record }, items, pagination }` (default limit 15, newest first; `items` include both `PRESENT` and `ABSENT` days).
  - `POST /attendance/check-in` — `{ latitude, longitude }` → `201 { message, attendance }`. Errors: `400` invalid coordinates, `403` role, `409` already checked in / already marked absent.
  - `POST /attendance/check-out` — no body (server time) → `200 { message, attendance }`. Errors: `403` role, `409` no check-in today / marked absent / already checked out.
  - `POST /attendance/absent` — no body → `201 { message, attendance }`. Errors: `403` role, `409` already absent / already checked in.
  - For the three action endpoints, `axios.ts` passes the server's Arabic `409` message through (`isAttendanceAction` in `RequestContext`); any other `409` keeps the duplicate-username text.
  - API module: `frontend/src/api/attendance.api.ts` (`checkIn`, `checkOut`, `markAbsent`, `getMine`, `getDaily`, `getUserHistory`); types in `frontend/src/types/index.ts` (`AttendanceStatus`, `AttendanceRecord` with nullable times/coordinates/`map_url`, `TodayAttendance`, `AttendanceActionResponse`).
- **UI Sections & Components:**
  - `CheckInCard` (`pages/attendance/components/CheckInCard.tsx`): "حضور اليوم" with the Arabic date, a status `Badge`, and four states driven by `today`:

    | State | Badge | Content | Actions |
    | :-- | :-- | :-- | :-- |
    | Not recorded (`!checked_in && !absent`) | "لم يتم تسجيل الحضور" (warning) | Location notice | "تسجيل الحضور الآن" (GPS) + "تسجيل غياب اليوم" (secondary, opens a confirmation `Modal`) |
    | Checked in (`checked_in && !checked_out`) | "تم تسجيل الحضور" (success) | 12h check-in time + `MapLink` | "تسجيل الانصراف" (no GPS) |
    | Checked in and out | "تم تسجيل الحضور والانصراف" (success) | 12h check-in and check-out times + `MapLink` | Locked (disabled button) |
    | Absent (`absent`) | "تم تسجيل الغياب اليوم" (danger) | Rose notice box | Locked (disabled button) |

  - Personal history section "سجل حضوري" (total `Badge`) rendering the shared `AttendanceRecordsList`.
  - `components/AttendanceRecordsList.tsx`: columns/fields = date, status `Badge` ("حاضر" success / "غائب" danger), 12h check-in time, 12h check-out time, `MapLink`; `—` replaces a missing time or map (absent day, or not checked out yet). Cards `< md`, table `md+`, `IntersectionObserver` infinite scroll + "تحميل المزيد".
  - `components/MapLink.tsx` (accepts only https `google.com/maps` links, opens in a new tab with `rel="noopener noreferrer"`).
  - Utils: `utils/format.ts` (`formatDay`, `formatTime12h`), `utils/list.ts` (`mergeById`).
- **User Actions & State Flow:**
  - Mount → `GET /attendance/me` (card shows a spinner, buttons hidden until loaded).
  - Check-in: `navigator.geolocation.getCurrentPosition` (high accuracy, 15 s timeout, text "جاري تحديد موقعك...") → `POST /attendance/check-in` ("جاري تسجيل الحضور...").
  - Check-out: `POST /attendance/check-out` directly, no geolocation ("جاري تسجيل الانصراف...").
  - Absent: "تسجيل غياب اليوم" → confirmation `Modal` ("تأكيد تسجيل الغياب", cancel / "تأكيد الغياب" in danger variant, dismissal blocked while the request runs) → `POST /attendance/absent`.
  - After success, `handleChanged` in `AttendancePage` rebuilds `today` from the returned record and inserts the record at the top of the history, or REPLACES the existing row (a check-out updates today's row and does not add a new one).
  - `409` on any action: warning `Alert` with the server's Arabic message and a refetch of `GET /attendance/me` so the card matches the server.
  - Arabic geolocation errors: permission denied, position unavailable, timeout, unsupported browser. Failed initial load shows an `Alert` with "إعادة المحاولة". "Load more" failures show an inline retry.
- **Future Extension Hooks:** Working-hours summary, late marking, date-range filter and export of the personal history.
- **Responsive Behavior:** Mobile (`< sm`): stacked full-width buttons ≥ 44px (check-in and absent stack vertically), confirmation modal footer stacks (`flex-col-reverse`), history as cards (`block md:hidden`); `md+`: table (`hidden md:block`). No horizontal scroll.

---

### 6.9 Law Firm Workspace Layout
- **Route:** `/law-firm` (index → `/law-firm/clients`). **Access:** any authenticated user. **Layout Wrapper:** `LawFirmLayout` inside `PortalLayout`.
- **UI:** sidebar items العملاء, التوكيلات, القضايا (قريباً), الشركات (قريباً), plus "العودة إلى البوابة". Below `md` the sidebar collapses into a full-width "قائمة مكتب المحاماة" button (header stays minimal per 7.1); from `md` it is a sticky 14rem column.
- **Responsive Behavior:** tap targets ≥ 44px, `min-w-0` content column, no horizontal scroll.
- **App shell:** the header (all pages) and the workspace sidebar stay fixed; only the content area scrolls (`overflow-y-auto min-w-0`). Below `md` the menu button stays above the scrolling content.

---

### 6.10 Clients List
- **Route:** `/law-firm/clients`. **Access:** any authenticated user.
- **Connected Endpoints:** `GET /clients?q&page&limit` → `{ items, pagination }`; `POST /clients` → `{ message, restored, matched_by, restored_attachments, client }`.
- **UI:** title + "إضافة عميل", search input (400ms debounce, resets to page 1), cards `< md` / table `md+`, `Pagination`, `ClientFormModal`.
- **Flow:** after create/edit/archive, stay on the list, refetch (search resets to page 1) and show a banner. A restored client gets a warning banner that mentions restored attachments.
- **Row actions:** Clients: View, Edit, Archive (ADMIN, confirm). POAs: View, Archive (ADMIN, confirm).
- **Column "آخر تعديل بواسطة":** name + date, with creator/editor details. Expects `created_by_user` / `updated_by_user: { id, name } | null` (backend join, not yet provided); falls back to `مستخدم #id` or `—`.

---

### 6.11 Client Detail
- **Route:** `/law-firm/clients/:id`. **Access:** any authenticated user; archive button ADMIN only.
- **Connected Endpoints:** `GET /clients/:id` → `{ client, attachments, poas }`; `PATCH /clients/:id` (empty optional fields sent as `null`); `DELETE /clients/:id` (ADMIN).
- **UI:** info card, POAs list (links to `/law-firm/poas/:id`), `AttachmentsSection type="CLIENT"`, edit modal, archive `ConfirmModal`.

---

### 6.12 POAs (List, Create, Detail)
- **Routes:** `/law-firm/poas`, `/law-firm/poas/:id`. **Access:** any authenticated user; archive ADMIN only.
- **Connected Endpoints:** `GET /poas?q&page&limit`, `POST /poas`, `GET /poas/:id`, `DELETE /poas/:id`.
- **Create rules (client-side, mirrors the API):** number, letter, date required; ≥ 1 party; each party is exactly one of a registered client (picked with `ClientPicker`, search by name/national_id/passport) or a guest name; the same `client_id` cannot repeat (already-used clients are disabled in the picker). `409` → "يوجد توكيل بنفس الرقم والحرف والتاريخ" (archived POAs count).
- **Detail:** info card, parties (registered → link to the client page), `AttachmentsSection type="POA"`, archive.
- **Flow:** after create/edit/archive, stay on the list, refetch (search resets to page 1) and show a banner. A restored client gets a warning banner that mentions restored attachments.
- **Row actions:** Clients: View, Edit, Archive (ADMIN, confirm). POAs: View, Archive (ADMIN, confirm).
- **Column "آخر تعديل بواسطة":** name + date, with creator/editor details. Expects `created_by_user` / `updated_by_user: { id, name } | null` (backend join, not yet provided); falls back to `مستخدم #id` or `—`.
- **Types:** `Poa` and `Client` extend `AuditFields`; the `*_user` objects are optional until the backend provides them.

---

### 6.13 Attachments (component) and Placeholders
- **Component:** `pages/law-firm/components/AttachmentsSection.tsx`, used by client and POA detail pages. **Endpoints:** `GET /attachments?attachable_type&attachable_id`, `POST /attachments` (multipart, **one file per request**), `GET /attachments/:id` (temporary `url`, 10 min), `DELETE /attachments/:id` (ADMIN).
- **Upload flow:** pick one or many files → client checks (pdf/jpeg/png/webp, ≤ 4MB) → each file gets an editable `document_name` → "رفع" sends **one request per file sequentially** (front/back of an ID = two files); failed files stay in the list with their error and can be retried; button locked while uploading.
- **View:** opens the signed URL in a new tab (`noopener`, https only); popup-blocked fallback shows an "فتح الملف" link. **Delete:** ADMIN only, confirmation modal.
- **Errors (`axios.ts`):** `413` "حجم الملف أكبر من 4MB"; `502` storage unreachable; `503` storage not configured (on `/attachments` and `/clients`); `409` on `/clients` and `/poas` have dedicated Arabic messages.
- **Placeholders:** `/law-firm/cases` (القضايا) and `/law-firm/companies` (الشركات, Phase 2) use `ComingSoon` Expenses (`مصروفات`) have no page yet; they will appear inside the case detail page, and later the company page.
> Backend ready for the case detail page: `/cases/:caseId/sessions` and `/cases/:caseId/expenses` (see API 6.9 and 6.10).

---

## 7. Mobile-First & Responsive Standards (MANDATORY for every slice)

Lawyers use this system on phones in court and on laptops in the office. Every page and component is designed for mobile first, then enhanced with `sm:` / `md:` / `lg:` utilities. Breakpoints: `sm` = 640px, `md` = 768px, `lg` = 1024px.

### 7.1 Minimal mobile header (strict)
- Header height: `h-14` on mobile, `sm:h-16`.
- Below `sm` (`< 640px`) the header shows ONLY the project title/logo on one side and a compact Logout button (icon + short label "خروج") on the other.
- User name, `user_name` and the role badge are hidden on mobile (`hidden sm:flex`); that info lives in `/profile`.
- Zero text wrapping and zero horizontal overflow in the header: the title uses `truncate` inside a `min-w-0` container.

### 7.2 Page layout and spacing
- Page content padding: `px-4 py-5 sm:px-6` (set once in `PortalLayout`). Page root: `flex flex-col gap-4 sm:gap-6`.
- Card padding: `p-4 sm:p-6`. Page titles: `text-xl sm:text-2xl`.
- Grids start as one column: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`.
- Layout roots and `html/body` use `overflow-x-hidden`; no page may scroll horizontally.

### 7.3 Touch targets and forms
- Every button, link-button, card link and icon button has a minimum height of 44px (`min-h-11`; the shared `Button` already does this). Icon-only buttons are at least `size-11`.
- Inputs/selects use `text-base` (16px) to prevent iOS auto-zoom, `w-full` and `min-h-11` (the shared `Input` / `Select` already do this).
- Checkboxes/radios are `size-5` inside a `min-h-11` label.
- Form action buttons stack on mobile (`flex-col` / `flex-col-reverse` for modal footers) and sit in a row from `sm` (`sm:flex-row`). "Back to portal" uses the shared `BackToPortal` (full width on mobile).

### 7.4 Card-vs-table pattern
- Do NOT rely on horizontally scrolling tables on mobile.
- Data lists render two views: a mobile card list in `<div className="block md:hidden">` and the full table in `<div className="hidden md:block">`. Each card shows the key fields, status badges and ALL row actions as 44px buttons (2-column grid for actions, the longest action spanning both columns).
- Reference implementation: `pages/admin/UsersPage.tsx`.

### 7.5 Modals
- Width `w-[95%] sm:w-full sm:max-w-md`, `max-h-[90dvh]`, flex column with a fixed title row and a scrollable body (`overflow-y-auto`). Use the shared `Modal`; never build a custom overlay.
- Close button is 44px; Esc/overlay close is blocked while a request is running.
- The shared `Modal` accepts `size="lg"` (`sm:max-w-3xl`) for lists/tables (e.g. attendance history); the default `md` is for forms.

### 7.6 Layout rules
- Use logical utilities for RTL (`ms-*`, `me-*`, `ps-*`, `text-start`); wrap LTR values (usernames, codes) in `<bdi dir="ltr">`.
- Long text uses `truncate` (single line) or wraps; never fixed widths wider than the viewport.

### 7.7 Viewport testing checklist (before any slice is done)
- Test in browser DevTools device mode at **360px, 390px, 430px** (phones), **768px** (tablet) and **1024px+** (laptop).
- At 360–430px verify: no horizontal scrollbar, header fits on one line, all tap targets ≥ 44px, no iOS zoom on input focus, modals scroll inside the viewport, stacked action buttons.
- Verify the keyboard-open state of long forms (modal body scrolls, submit button reachable).
- Run `docker compose exec frontend npx tsc -b` with zero errors.

---

## 8. Installable App (PWA manifest & icons)

The app can be installed from the browser to a phone home screen or a desktop (Add to Home Screen / Install app).

- **Manifest:** `frontend/public/manifest.webmanifest` (name, short name, `dir: rtl`, `lang: ar`, `display`, `start_url`, theme/background colors from the design palette in Section 2, and the icon list).
- **Icons:** `frontend/public/icons/` — `icon-192x192.png`, `icon-512x512.png`, `apple-touch-icon.png`, `favicon-16x16.png`, `favicon-32x32.png`, `icon.svg`, plus a `README.txt` describing the files.
- **`frontend/index.html`:** links the manifest, the favicons, the Apple touch icon and sets the browser `theme-color`.
- **Scope:** installability only. No service worker or offline mode is part of this slice; the app still requires a network connection.
- **Rule:** if an icon or the app name changes, update the manifest and `index.html` together and keep the 192px and 512px PNG icons.

---
## 9. Law Firm Workspace (Implemented: Clients, POA, Attachments; Placeholders: Cases, Companies)

See 6.9–6.13. Route table: `/law-firm/clients`, `/law-firm/clients/:id`, `/law-firm/poas`, `/law-firm/poas/:id`, `/law-firm/cases` (placeholder), `/law-firm/companies` (placeholder, Phase 2). File upload controls are **enabled** (backend storage is live on Supabase). Cases and Companies stay `ComingSoon` until their backend slices exist.