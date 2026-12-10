# Rakta Vriksha — API Contract

Base URL (local): `http://localhost:5000/api`  
Health Check: `GET http://localhost:5000/health`

---

## 1. Auth (`/api/auth`)

### `POST /api/auth/register`
Registers a user (`PATIENT`, `DONOR`, `BANK_ADMIN`, `SUPER_ADMIN`). If `role === "DONOR"`, `blood_group` is required and a `DonorProfile` is created automatically.

**Request:**
```json
{
  "name": "Sanya Kapoor",
  "email": "sanya@rakta.local",
  "phone": "+919845012345",
  "password": "password123",
  "role": "DONOR",
  "area": "Koramangala",
  "blood_group": "O+",
  "last_donation_date": "2026-06-01",
  "networks": ["DIRECT"]
}
```
**Response (`201 Created`):**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "Sanya Kapoor", "phone": "+919845012345", "role": "DONOR", "donorId": "..." }
}
```

### `POST /api/auth/login`
Supports login via `phone` or `email` + `password`.
```json
{ "phone": "+919876543210", "password": "password123" }
```

### `GET /api/auth/me` *(Auth required)*
Returns authenticated user profile, `donorProfile`, and live `eligibility`.

---

## 2. Donors (`/api/donors`)

### `GET /api/donors/me` *(Auth required)*
Returns logged-in donor's profile, availability, `donation_history`, and `eligibility`.

### `PATCH /api/donors/availability` *(Auth required)*
Toggles logged-in donor's availability (`{ "available": true | false }`).

### `PATCH /api/donors/profile` *(Auth required)*
Updates `blood_group`, `area`, `last_donation_date`, or `networks`.

### `GET /api/donors/search?blood_group=O-&area=Koramangala`
Returns available, eligible ($\ge 90$ days since last donation) donors compatible with `blood_group`. Optional query params: `network`, `include_ineligible=true`. Output is masked (`maskName`, `maskPhone`).

### `GET /api/donors/:id`
Returns a single donor's masked profile and eligibility.

### `PATCH /api/donors/:id/availability`
Toggles availability by donor profile ID (`{ "available": true | false }`).

---

## 3. Requests (`/api/requests`)

### `GET /api/requests`
Lists blood requests. Optional filters: `status`, `blood_group`, `requester_id`, `area`.

### `GET /api/requests/:id`
Returns request details, `responses` timeline, and `matched_donor` (contact unmasked only when `status` is `DONOR_FOUND` or later).

### `POST /api/requests`
Creates a request in `GENERATED` state, sets `expires_at` (`CRITICAL`: 2h, `URGENT`: 4h, `NORMAL`: 8h), and returns `matched_donors_count`.
```json
{
  "requester_name": "Rohan Verma",
  "blood_group": "O-",
  "units": 1,
  "urgency": "CRITICAL",
  "area": "Koramangala",
  "hospital": "St. John's Medical College Hospital",
  "network_type": "DIRECT"
}
```

### `POST /api/requests/:id/respond`
Records a donor's response (`ACCEPTED` or `DECLINED`). If `ACCEPTED` while `GENERATED`, locks `matched_donor_id`, transitions to `DONOR_FOUND`, and reveals contact info.
```json
{ "decision": "ACCEPTED", "donor_id": "dnr_001" }
```

### `PATCH /api/requests/:id/status`
Transitions request status along the state machine (`DONOR_FOUND` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `FULFILLED`, or `CANCELLED`/`EXPIRED`). Invalid jumps return `400 Bad Request`.

### `POST /api/requests/:id/close`
Requester confirmation endpoint (`FULFILLED` $\rightarrow$ `CLOSED`). Creates a `DonationRecord`, sets `lastDonationDate = now()`, and sets `available = false` for the matched donor.

### `POST /api/requests/recurring`
Creates a recurring transfusion request (`is_recurring: true`, `recurrence_days`).

---

## 4. Blood Banks (`/api/banks`)

### `GET /api/banks`
Lists all 82 Bengaluru blood banks with their current `stock` map.

### `GET /api/banks/stock?blood_group=O-&area=Jayanagar`
Searches blood banks with `units > 0` for the requested `blood_group` and `area`.

### `PATCH /api/banks/:id/stock` *(Role: `BANK_ADMIN` | `SUPER_ADMIN`)*
Updates unit counts (`{ "blood_group": "O-", "units": 5 }` or `{ "stock": { "O-": 5 } }`).

### `POST /api/banks/:id/request`
Raises a direct request (`network_type: "BANK"`) to a specific blood bank.

---

## 5. Admin, Networks & Analytics

- `GET /api/admin/pending` *(Role: `SUPER_ADMIN`)* — Lists unverified donors and blood banks.
- `PATCH /api/admin/verify/:userId` *(Role: `SUPER_ADMIN`)* — Marks user `verified = true`.
- `GET /api/networks/:group/donors` — Lists available donors in a disease-specific network (e.g., `THALASSEMIA`, `SICKLE_CELL`).
- `POST /api/networks/recurring` — Alias for creating a recurring transfusion request.
- `GET /api/analytics/summary` — Returns SDG impact metrics (`total_registered_donors`, `eligible_available_donors`, `total_requests`, `total_requests_fulfilled`, `total_donations_recorded`, `repeat_donor_count`, `average_match_time_minutes`).
