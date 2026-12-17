# Crystal Group — Performance Check-In App

An internal monthly performance check-in web application built for **Crystal Group** (1 manager, 20 employees). It provides role-based dashboards for managers and employees, structured 1–5 scoring with written feedback, and an evidence-based **AI Growth Coach** powered by the Google Gemini API.

---

## Features

- **Role-Based Authentication:** Secure `httpOnly` signed session cookies separating `manager` and `employee` access. Employee IDs are always derived server-side from the session cookie—never trusted from URL parameters or request bodies.
- **Manager Dashboard (`/manager` & `/manager/[employeeId]`):**
  - Team overview showing reviewed vs. pending status for the current month.
  - Searchable list of employees with latest average scores.
  - Monthly review form scoring **Output Quality**, **Attendance**, and **Teamwork** (1–5) plus written feedback (min 20 characters).
  - View each employee's AI Growth Plan and full review history, with one-click AI plan retry.
- **Employee Dashboard (`/employee`):**
  - Personal timeline of monthly reviews, scores, and manager comments.
  - AI-generated **Growth Plan** with toggleable status (`Pending` / `Done`).
- **AI Growth Coach (Gemini API):**
  - Parses actual manager feedback history into actionable focus areas.
  - Every focus area quotes verbatim manager feedback (`evidence`) and provides a concrete next step (`action`).
  - **Graceful failure handling:** If the Gemini API fails or times out, review submission still succeeds and the plan can be retried later.

---

## Demo Credentials

- **Manager:** `manager` / `Crystalglobal`
- **Employee (example):** `aarav` / `Crystalglobal` (any employee's lowercase first name in the `users` table)

---

## Tech Stack & Architecture

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (`/api/auth`, `/api/reviews`, `/api/growth`)
- **Database:** Supabase (PostgreSQL with Row Level Security enabled; accessed strictly server-side using the secret/service role key)
- **AI:** Google Gemini API (`gemini-3.5-flash-lite`)
- **Validation:** Zod runtime validation for request bodies and environment variables
- **Design Principles:** Clean OOP/SOLID separation (`interfaces.ts`, `repositories.ts`, `services.ts`, `ai.ts`, `session.ts`, `http.ts`, `config.ts`)

### Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/route.ts       # Login (POST) & Logout (DELETE)
│   │   ├── reviews/route.ts    # Submit monthly review (POST)
│   │   └── growth/route.ts     # Retry AI plan (POST) & toggle status (PATCH)
│   ├── employee/page.tsx       # Employee dashboard
│   ├── login/page.tsx          # Login page
│   ├── manager/
│   │   ├── page.tsx            # Manager team overview
│   │   └── [employeeId]/page.tsx # Review form + employee history
│   ├── global.css              # Tailwind & theme tokens
│   ├── layout.tsx              # Fonts & root layout
│   └── page.tsx                # Role-based redirect
├── components/
│   ├── ui.tsx                  # Base UI components & score picker
│   ├── manager.tsx             # TeamList, ReviewForm, LogoutButton
│   └── employee.tsx            # Timeline, GrowthPlan
└── server/
    ├── ai.ts                   # GeminiProvider implementation
    ├── config.ts               # Zod env validation & Supabase client
    ├── http.ts                 # HttpError, readJson, handle() + failure logging
    ├── interfaces.ts           # Strict TypeScript domain & repository interfaces
    ├── repositories.ts         # Supabase repositories
    ├── services.ts             # AuthService, ReviewService, GrowthCoachService
    ├── session.ts              # Signed httpOnly session cookies & role guards
    └── validation.ts           # Zod request schemas
supabase/
└── database.sql                # Schema, RLS setup, and seed data
```

---

## Local Setup

1. **Install dependencies** (Node.js v22 LTS+ recommended):
   ```bash
   npm install
   ```

2. **Configure Supabase:**
   - Create a Supabase project and run the contents of `supabase/database.sql` in the **SQL Editor**.
   - Ensure `focus_areas` includes `created_at timestamptz not null default now()`.
   - RLS is enabled on all tables with no public policies; the backend uses the **secret/service role key** strictly on the server.

3. **Create `.env.local` in the project root:**
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SECRET_KEY=your-supabase-secret-or-service-role-key
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-3.5-flash-lite
   SESSION_SECRET=replace-with-a-random-string-at-least-32-chars-long
   DEMO_PASSWORD=Crystalglobal
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## Future Improvements

- Replace shared demo password with per-user salted password hashes (`scrypt`/`argon2`) or SSO.
- Add rate limiting and structured request logging for production observability.
- Add manager-level analytics (score trends over time across the team).
- Add automated unit and integration tests for `ReviewService` and `GrowthCoachService`.