# Rakta Vriksha — Project Status

**Last Updated:** December 12, 2026  
**Scope:** Backend API (`backend/`), Local Sandbox (`Local_Test/`), and Frontend Skeleton (`frontend/`)

---

## 1. Backend Progress (Phases 1–5 Complete)

### Phase 1: Foundation, Schema & Core Utilities — Done
- **Database Schema (`backend/prisma/schema.prisma`):** Configured SQLite for local dev with 7 Prisma models: `User`, `DonorProfile`, `BloodRequest`, `RequestResponse`, `DonationRecord`, `BloodBank`, and `StockEntry`.
- **Local Seeding (`Local_Test/seed_database.js`):** Wipes dev tables in dependency order and seeds `6` users, `3` donor profiles, `3` requests, and **82 licensed Bengaluru blood banks** (`13` Government, `25` Voluntary/NGO, `4` Private Standalone, `40` Private Hospital) via `npm run seed:local`.
- **Core Domain Utilities (`backend/src/utils/`):**
  - `compatibility.js`: ABO/Rh compatibility matrix (`getCompatibleDonors`, `isCompatible`).
  - `eligibility.js`: 90-day donation cooldown calculator (`checkEligibility`).
  - `privacy.js`: Phone/name masking (`maskPhone`, `maskName`, `shouldRevealContact`).

### Phase 2: Authentication & Donor Management APIs — Done
- **Auth (`backend/src/routes/auth.routes.js`):** `POST /api/auth/register`, `POST /api/auth/login` (phone or email), and `GET /api/auth/me`, backed by `verifyToken`, `optionalAuth`, and `requireRole` middleware (`backend/src/middleware/auth.js`).
- **Donors (`backend/src/routes/donor.routes.js`):** `GET /api/donors/me`, `PATCH /api/donors/availability`, `PATCH /api/donors/profile`, `GET /api/donors/search` (compatibility + availability + 90-day eligibility + area filter + masked output), `GET /api/donors/:id`, and `PATCH /api/donors/:id/availability`.

### Phase 3: Closed-Loop Request Lifecycle Engine — Done
- **Requests (`backend/src/routes/request.routes.js`):**
  - `POST /api/requests`: Creates `GENERATED` request with urgency-based `expiresAt` and `matched_donors_count`.
  - `GET /api/requests` & `GET /api/requests/:id`: Request listing, detail view, response timeline, and contact unmasking when `status` reaches `DONOR_FOUND` or later.
  - `POST /api/requests/:id/respond`: Logs `ACCEPTED`/`DECLINED` in `RequestResponse` and transitions `GENERATED` $\rightarrow$ `DONOR_FOUND`.
  - `PATCH /api/requests/:id/status`: Enforces strict state machine transitions (rejects invalid jumps like `GENERATED` $\rightarrow$ `CLOSED` with `400`).
  - `POST /api/requests/:id/close`: Transitions `FULFILLED` $\rightarrow$ `CLOSED`, creates `DonationRecord`, and resets donor `lastDonationDate` + `available = false`.

### Phase 4 & 5: Escalation, Blood Banks, Admin, Networks & Analytics — Done
- **Auto-Escalation (`backend/src/jobs/escalationJob.js`):** 60-second background interval flagging unresponded `GENERATED` requests older than 15 minutes as `escalated = true` and expiring past-due requests.
- **Blood Banks (`backend/src/routes/bank.routes.js`):** `GET /api/banks`, `GET /api/banks/stock`, `PATCH /api/banks/:id/stock` (`BANK_ADMIN`/`SUPER_ADMIN`), and `POST /api/banks/:id/request`.
- **Admin (`backend/src/routes/admin.routes.js`):** `GET /api/admin/pending` and `PATCH /api/admin/verify/:userId` (`SUPER_ADMIN`).
- **Disease Networks & Analytics (`backend/src/routes/network.routes.js`, `analytics.routes.js`):** `GET /api/networks/:group/donors`, `POST /api/requests/recurring` (and `/api/networks/recurring`), and `GET /api/analytics/summary`.

---

## 2. Pending Tasks

### Deployment & Hosting
- [ ] **Vercel Login & Frontend Deploy:** Authenticate Vercel CLI (`vercel login`) and run `vercel --prod` (currently configured with `VITE_USE_LOCAL_MOCK=true` in `frontend/.env.production` for standalone demo).
- [ ] **Backend Production Hosting:** Deploy `backend/` to a persistent Node host (e.g., Render, Railway, or Cloud Run) so `escalationJob.js` and API routes run continuously.
- [ ] **Production Database Migration:** Switch `backend/prisma/schema.prisma` datasource from SQLite (`dev.db`) to managed PostgreSQL (e.g., Neon, Supabase, or Railway Postgres) and run migrations.
- [ ] **Connect Frontend to Live Backend:** Set `VITE_API_BASE_URL` to the hosted backend URL and set `VITE_USE_LOCAL_MOCK=false` in production environment variables.

### Backend Hardening & Testing
- [ ] **Automated Test Suite:** Add Jest/Vitest + Supertest unit and integration tests for `compatibility.js`, `eligibility.js`, `privacy.js`, `escalationJob.js`, and all API routes.
- [ ] **Notification Integration (Optional P1/P2):** Connect SMS/WhatsApp/push alerts when a request is created, accepted, or escalated.
- [ ] **Input Validation & Rate Limiting:** Add schema validation (e.g., Zod) and rate limiting on `/api/auth/*` and `/api/requests`.
- [ ] **External Data Sync (Optional):** Integrate live stock polling/import from e-RaktKosh / Jeeva Sanjeevini where available.

### Frontend & UI/UX
- [ ] **UI/UX Overhaul (Dhriti):** Replace minimal skeleton components in `frontend/src/components/` and `frontend/src/pages/` with final Figma designs.
- [ ] **Frontend Views for P1/P2 APIs:** Add UI pages for Blood Bank Stock Search (`/api/banks/stock`), Admin Verification (`/api/admin/pending`), and Impact Analytics (`/api/analytics/summary`).
