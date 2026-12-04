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
- `components/` — Reusable UI primitives (`Button`, `Input`, `Modal`, `Badge`, `Spinner`) & Layout wrappers (`PortalLayout`, `DashboardLayout`)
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
- **Layout Wrapper:** `PortalLayout` (Topbar: brand, user name, role badge, logout)
- **Connected Endpoints:** None (reads user from `AuthContext`).
- **UI Sections & Components:** Welcome heading, responsive card grid: سيستم القضايا, سيستم الشركات, تسجيل الحضور والانصراف (LAWYER/SECRETARY), الملف الشخصي, إدارة الموظفين والمتابعة (ADMIN), مراقبة السيرفر والأداء (ADMIN). Cards for unfinished modules carry a "قريباً" `Badge`. Visibility is driven by the optional `roles` field of each entry in the `CARDS` array.
- **User Actions & State Flow:** Click a card → navigate to its route. Logout in the Topbar clears `sessionStorage` and navigates to `/login`.
- **Future Extension Hooks:** Add a card by appending to the `CARDS` array; module-based licensing can filter cards per firm.

### 6.3 Litigation System (Placeholder)
- **Page Name & Route:** `Litigation System` — `/litigation`
- **Access Control:** Any authenticated user.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet.
- **UI Sections & Components:** `ComingSoon` shell: icon, title, "قريباً - جاري التطوير" badge, back-to-portal button.
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Cases, Sessions, Power of Attorney, Fees and Attachments pages will live under `/litigation/*`.

### 6.4 Corporate System (Placeholder)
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
  - Telegram section: none yet (placeholder).
- **UI Sections & Components:** "بياناتي" card (`name`, `user_name` read-only, role `Badge`); "تغيير كلمة المرور" form with 3 password inputs, `Alert` for error/success; full-width "إشعارات تيليجرام" card (`TelegramSection`) with a static "غير مرتبط" `Badge`, a note that linking is done once to receive notifications, and a disabled "ربط حساب تيليجرام — قريباً" button.
- **User Actions & State Flow:** Client-side checks (all required, 8–72 chars, confirm matches, new ≠ old) → submit with spinner → success message and fields cleared; failure shows the Arabic message. A `401` here means a wrong current password and does NOT log the user out. The Telegram card is read-only for now: no actions.
- **Future Extension Hooks:** Telegram link action: status badge driven by `telegram_chat_id` (`"مرتبط"` when set) and the button wired to the backend linking flow (`telegram_chat_id` is not part of the login response, so it must be read from a profile endpoint or added to the login payload); profile name edit.
### 6.6 Users Management
- **Page Name & Route:** `Users Management` — `/admin/users`
- **Access Control:** `ADMIN` only (`RoleGuard`); other roles see a permission-denied state without logout.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:**
  - `GET /users` — Response `200`: `User[]` (no passwords).
  - `POST /users` — `{ name, user_name, password, role, is_active? }` → `201` user. (`telegram_chat_id` is never sent.) Errors: `409` duplicate `user_name`, `400` validation.
  - `PATCH /users/:id` — `{ name?, role?, is_active? }` → `200` user. Errors: `404`, `400` (admin cannot suspend/demote self).
  - `PATCH /users/:id/reset-password` — `{ new_password }` → `200 { message }`.
- **UI Sections & Components:** Header (back button, "إضافة موظف"); tabs "الموظفون" (active) and "سجل الحضور والانصراف" (disabled, "قريباً"); users table (name, user_name, role badge, status badge, created date, actions); `UserFormModal` (create/edit); `ResetPasswordModal`.
- **User Actions & State Flow:** Page load → spinner → table (or Arabic error). Add/Edit/Reset open modals; submit shows a spinner and blocks closing; success closes the modal, shows a success `Alert` and re-fetches the list; failure shows the Arabic error inside the modal. In edit mode for the logged-in admin, `role` and `is_active` are locked.
- **Future Extension Hooks:** Attendance tab (`Attendances` + map of check-in coordinates), Telegram link action per user.

### 6.7 Server Health (Placeholder)
- **Page Name & Route:** `Server Health` — `/admin/server-health`
- **Access Control:** `ADMIN` only (`RoleGuard`).
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet.
- **UI Sections & Components:** `ComingSoon` shell plus four reserved dashed metric cards (CPU, memory, database status, response time).
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Live metrics from a future `/health` / observability endpoint.



### 6.8 Attendance (Placeholder)
- **Page Name & Route:** `Attendance` — `/attendance`
- **Access Control:** `LAWYER` and `SECRETARY` only (`ProtectedRoute` + `RoleGuard roles={['LAWYER','SECRETARY']}`); `ADMIN` sees the permission-denied state without logout. The Portal card is hidden from `ADMIN`.
- **Layout Wrapper:** `PortalLayout`
- **Connected Endpoints:** None yet (future: GPS check-in backed by the `Attendances` table, one check-in per user per day, server-generated time).
- **UI Sections & Components:** `ComingSoon` shell: `Clock` icon, title "تسجيل الحضور والانصراف", description, gold badge "قريباً - جاري تفعيل تسجيل الحضور والانصراف", back-to-portal button.
- **User Actions & State Flow:** Back button → `/portal`.
- **Future Extension Hooks:** Check-in button capturing browser geolocation (`latitude`/`longitude`), today's status, personal attendance history; the ADMIN "سجل الحضور والانصراف" tab in `/admin/users` will read the same data.