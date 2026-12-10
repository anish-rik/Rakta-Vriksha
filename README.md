# Rakta Vriksha

**Rakta Vriksha** is a multi-network blood donor platform connecting **82 licensed Bengaluru blood banks**, direct patient-donor matching, and disease-specific donor groups (Thalassemia, Sickle Cell), with end-to-end closed-loop request tracking from generation to closure. Supports **SDG 3** (Good Health and Well-being) and **SDG 10** (Reduced Inequalities).

---

## Repository Structure
- `frontend/` — React (Vite) + Tailwind CSS + React Router + Axios (with `VITE_USE_LOCAL_MOCK` offline fallback)
- `backend/` — Node.js + Express + Prisma (SQLite for local dev, swappable to PostgreSQL)
- `Local_Test/` — Local sandbox JSON datasets (including 82 Bengaluru blood banks), database seeder, and `.http` API test suite
- `docs/` — [API Contract](docs/API_CONTRACT.md) and [System Architecture](docs/ARCHITECTURE.md)

---

## Implemented Features (Phases 1–5)
- **Authentication & Roles:** JWT-based auth (`PATIENT`, `DONOR`, `BANK_ADMIN`, `SUPER_ADMIN`) with automatic `DonorProfile` creation for donors.
- **Donor Matching Engine:** ABO/Rh compatibility matrix, 90-day donation cooldown eligibility check, area filtering, and privacy-preserving phone/name masking.
- **Closed-Loop Request Lifecycle:** Strict state machine (`GENERATED` $\rightarrow$ `DONOR_FOUND` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `FULFILLED` $\rightarrow$ `CLOSED`), contact unmasking upon `DONOR_FOUND`, `DonationRecord` creation, and automatic 90-day cooldown reset on closure.
- **Auto-Escalation Worker:** 60-second background job (`escalationJob.js`) that flags unresponded `GENERATED` requests older than 15 minutes as escalated and expires past-due requests.
- **Blood Bank Network:** Stock search by blood group and area across 82 Bengaluru blood banks, stock updates (`BANK_ADMIN`), and direct bank requests.
- **Admin, Disease Networks & Analytics:** Pending donor/bank verification (`SUPER_ADMIN`), Thalassemia/Sickle Cell recurring requests, and SDG impact summary metrics.

---

## Quick Start (Local)

1. **Install Dependencies & Initialize Database:**
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   cd backend
   npx prisma db push
   cd ..
   npm run seed:local
   ```

2. **Start Backend** (`http://localhost:5000`):
   ```bash
   npm run dev:backend
   ```

3. **Start Frontend** (`http://localhost:5173`):
   ```bash
   npm run dev:frontend
   ```

> **Offline / Mock Mode:** Set `VITE_USE_LOCAL_MOCK=true` in `frontend/.env` to run the frontend directly against `Local_Test/data/*.json` without a running backend.
