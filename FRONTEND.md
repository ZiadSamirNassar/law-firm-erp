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
  - `POST /users` — `{ name, user_name, password, role, is_active? }` → `201` user. (`telegram_chat_id` is never sent.) Errors: `409` duplicate `user_name`, `400` validation.
  - `PATCH /users/:id` — `{ name?, role?, is_active? }` → `200` user. Errors: `404`, `400` (admin cannot suspend/demote self).
  - `PATCH /users/:id/reset-password` — `{ new_password }` → `200 { message }`.
- **UI Sections & Components:** Header (back button, "إضافة موظف"; stacked on mobile); tabs "الموظفون" (active) and "سجل الحضور والانصراف" (disabled, "قريباً"); **mobile (`< md`) card list** (name, user_name, role + status badges, created date, actions Edit / Toggle active / Reset password) and **desktop (`md+`) full table**; `UserFormModal` (create/edit), `ResetPasswordModal`, `ToggleActiveModal` (confirm).
- **User Actions & State Flow:** Page load → spinner → cards/table (or Arabic error). Add/Edit/Reset/Toggle open modals; submit shows a spinner and blocks closing; success closes the modal, shows a success `Alert` and re-fetches the list; failure shows the Arabic error inside the modal. Toggle active = `PATCH /users/:id { is_active }` after confirmation. For the logged-in admin's own row, the toggle is disabled and `role`/`is_active` are locked in the edit modal (the API rejects self-suspend/demote).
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

### 7.6 Layout rules
- Use logical utilities for RTL (`ms-*`, `me-*`, `ps-*`, `text-start`); wrap LTR values (usernames, codes) in `<bdi dir="ltr">`.
- Long text uses `truncate` (single line) or wraps; never fixed widths wider than the viewport.

### 7.7 Viewport testing checklist (before any slice is done)
- Test in browser DevTools device mode at **360px, 390px, 430px** (phones), **768px** (tablet) and **1024px+** (laptop).
- At 360–430px verify: no horizontal scrollbar, header fits on one line, all tap targets ≥ 44px, no iOS zoom on input focus, modals scroll inside the viewport, stacked action buttons.
- Verify the keyboard-open state of long forms (modal body scrolls, submit button reachable).
- Run `docker compose exec frontend npx tsc -b` with zero errors.