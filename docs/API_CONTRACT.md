# Rakta Vriksha — API Contract (MVP)

Base URL (local): `http://localhost:5000/api`

---

## 1. Auth (`/api/auth`)

### `POST /api/auth/register`
Registers a new user (`PATIENT`, `DONOR`, or `ADMIN`). If `role === "DONOR"`, also creates a linked donor profile.

**Request:**
```json
{
  "name": "Aarav",
  "email": "aarav@example.com",
  "password": "password123",
  "phone": "+919876543210",
  "role": "DONOR",
  "blood_group": "O-",
  "area": "Koramangala",
  "last_donation_date": "2026-07-15",
  "networks": ["direct", "thalassemia_care"]
}
```
**Response (`201 Created`):**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "Aarav", "email": "aarav@example.com", "role": "DONOR" }
}
```

### `POST /api/auth/login`
**Request:**
```json
{ "email": "aarav@example.com", "password": "password123" }
```
**Response (`200 OK`):**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "Aarav", "email": "aarav@example.com", "role": "DONOR", "donorId": "dnr_001" }
}
```

---

## 2. Donors (`/api/donors`)

### `GET /api/donors/search?blood_group=O-&area=Koramangala`
Returns eligible, available donors whose blood group is compatible with the requested `blood_group` (e.g., `O-` can donate to `A+`, `O+`, etc.; or exact/compatible match). Phone numbers are masked (`+91 98****3210`).

### `GET /api/donors/:id`
Returns donor profile, eligibility status (`eligible`, `days_remaining`, `days_since_last_donation`), and masked phone.

### `PATCH /api/donors/:id/availability`
Toggles donor availability (`{ "available": true | false }`).

---

## 3. Requests (`/api/requests`)

### `GET /api/requests`
Lists blood requests (optional query: `?status=GENERATED&blood_group=O-`).

### `GET /api/requests/:id`
Returns a single blood request with matched donor (masked) if any.

### `POST /api/requests`
Creates a new blood request in `GENERATED` state.

**Request:**
```json
{
  "requester_name": "Rohan",
  "blood_group": "O-",
  "units": 2,
  "urgency": "CRITICAL",
  "area": "Koramangala",
  "hospital": "St. John's Medical College Hospital",
  "network_type": "direct"
}
```

### `PATCH /api/requests/:id/status`
Transitions request status along the state machine:
`GENERATED` -> `DONOR_FOUND` -> `IN_PROGRESS` -> `FULFILLED` -> `CLOSED` (or `CANCELLED` / `EXPIRED`).

**Request:**
```json
{
  "status": "DONOR_FOUND",
  "matched_donor_id": "dnr_001"
}
```

---

## 4. Blood Banks (`/api/banks`) — P1 Placeholder

### `GET /api/banks`
Returns blood banks and their current unit inventory by blood group.
