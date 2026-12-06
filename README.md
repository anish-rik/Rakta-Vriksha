# Rakta Vriksha

**Rakta Vriksha** is a multi-network blood donor platform connecting blood banks, direct patient-donor matching, and disease-specific donor groups (thalassemia, sickle cell), with end-to-end request tracking from generation to closure. Supports **SDG 3** (Good Health and Well-being) and **SDG 10** (Reduced Inequalities).

## Repository Structure
- `frontend/` — React (Vite) + Tailwind CSS + React Router + Axios (with `Local_Test` offline fallback)
- `backend/` — Node.js + Express + Prisma (SQLite for local dev)
- `Local_Test/` — Local sandbox JSON datasets, database seeding script, and `.http` API test suite
- `docs/` — API contracts and system architecture

## Quick Start (Local)

1. **Setup Backend & Seed Database:**
   ```bash
   cd backend
   npm install
   npx prisma db push
   cd ..
   npm run seed:local
   ```

2. **Start Backend:**
   ```bash
   npm run dev:backend
   ```

3. **Start Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

> **Offline / Mock Mode:** Set `VITE_USE_LOCAL_MOCK=true` in `frontend/.env` to run the frontend directly against `Local_Test/data/*.json` without a running backend.
