# Local Test Sandbox (`Local_Test/`)

This folder provides realistic mock datasets, a database seeder, and REST client tests for local verification before deploying to Vercel or Netlify.

## Datasets (`Local_Test/data/`)
- `users.json`: 6 sample users across `DONOR`, `PATIENT`, `BANK_ADMIN`, and `SUPER_ADMIN` roles (all passwords: `password123`).
- `donors.json`: 3 donor profiles (`Aarav` `O-` eligible, `Meera` `A+` in `<90`-day cooldown, `Vikram` `B+` eligible).
- `requests.json`: 3 sample requests across `GENERATED`, `DONOR_FOUND`, and `CLOSED` states.
- `blood_banks.json`: **82 licensed Bengaluru blood banks** (13 Government, 25 Voluntary/NGO, 4 Private Standalone, 40 Private Hospital) with per-group stock entries.

## 1. Seed the Local SQLite Database
From the repository root:
```bash
npm run seed:local
```
This wipes existing dev records in dependency order and inserts all records from `Local_Test/data/*.json` into `backend/prisma/dev.db`.

## 2. Run API Tests
1. Start the backend (`npm run dev:backend`).
2. Open `Local_Test/api_tests.http` in VS Code (with the **REST Client** extension) and click **Send Request** on any block.

## 3. Frontend Offline Mock Mode
In `frontend/.env`, set:
```env
VITE_USE_LOCAL_MOCK=true
```
The frontend will read directly from `Local_Test/data/*.json` without needing the backend server running.
