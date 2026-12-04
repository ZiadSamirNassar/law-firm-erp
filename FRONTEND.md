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