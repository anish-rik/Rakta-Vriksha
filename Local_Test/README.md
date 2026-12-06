# Local Test Sandbox (`Local_Test/`)

This folder provides realistic mock datasets, a database seeder, and REST client tests for offline/local verification before deploying to Vercel or Netlify.

## 1. Seed the Local SQLite Database
From the repository root:
```bash
npm run seed:local
```
Or from `backend/`:
```bash
npm run seed:local
```
This wipes existing dev records and inserts all records from `Local_Test/data/*.json`.

## 2. Run API Tests
Open `Local_Test/api_tests.http` in VS Code (with the **REST Client** extension) and click **Send Request** on each block while the backend is running on `http://localhost:5000`.

## 3. Frontend Offline Mock Mode
In `frontend/.env`, set:
```env
VITE_USE_LOCAL_MOCK=true
```
The frontend will read directly from `Local_Test/data/*.json` without needing the backend server running.
