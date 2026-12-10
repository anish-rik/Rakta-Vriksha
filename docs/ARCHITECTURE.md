# Rakta Vriksha — System Architecture

## 1. Data Model (`backend/prisma/schema.prisma`)
- **`User`**: Accounts with `role` (`PATIENT`, `DONOR`, `BANK_ADMIN`, `SUPER_ADMIN`), `phone` (unique), `area`, and `verified` badge flag.
- **`DonorProfile`**: 1-to-1 with `User` for donors; stores `bloodGroup`, `lastDonationDate`, `available`, and `networks` (JSON array).
- **`BloodRequest`**: Tracks `status`, `urgency`, `networkType` (`DIRECT`, `BANK`, `DISEASE`, `THALASSEMIA`, `SICKLE_CELL`), `escalated`, `isRecurring`, `matchedDonorId`, and `bloodBankId`.
- **`RequestResponse`**: Audit log of donor `ACCEPTED` / `DECLINED` responses.
- **`DonationRecord`**: Created automatically when a request is closed via `POST /api/requests/:id/close`.
- **`BloodBank` & `StockEntry`**: Stores blood bank metadata and per-blood-group unit counts (`[bankId, bloodGroup]` unique).

---

## 2. Closed-Loop Request Lifecycle State Machine
```text
GENERATED ──(Donor Accepts)──► DONOR_FOUND ──► IN_PROGRESS ──► FULFILLED ──(Requester Confirms)──► CLOSED
    │                              │               │
    └──────────────────────────────┴───────────────┴──► CANCELLED / EXPIRED
```

- Invalid state jumps (e.g., `GENERATED` $\rightarrow$ `CLOSED`) are rejected with `400 Bad Request`.
- Closing a `FULFILLED` request atomically records a `DonationRecord` and resets the donor's 90-day cooldown (`lastDonationDate = now()`, `available = false`).

---

## 3. Core Domain Rules (`backend/src/utils/`)
1. **ABO/Rh Compatibility (`compatibility.js`)**:
   - `O-` $\leftarrow$ `O-`
   - `O+` $\leftarrow$ `O-`, `O+`
   - `A-` $\leftarrow$ `O-`, `A-`
   - `A+` $\leftarrow$ `O-`, `O+`, `A-`, `A+`
   - `B-` $\leftarrow$ `O-`, `B-`
   - `B+` $\leftarrow$ `O-`, `O+`, `B-`, `B+`
   - `AB-` $\leftarrow$ `O-`, `A-`, `B-`, `AB-`
   - `AB+` $\leftarrow$ All 8 blood groups
2. **90-Day Cooldown (`eligibility.js`)**:
   - Donor is eligible only when `daysSinceLastDonation >= 90` (or `lastDonationDate` is null).
3. **Privacy (`privacy.js`)**:
   - Public search results mask phone numbers (`+919876543210` $\rightarrow$ `+91 98****3210`) and show first name only.
   - Full contact details are revealed only once a request reaches `DONOR_FOUND` or later.

---

## 4. Background Escalation Worker (`backend/src/jobs/escalationJob.js`)
Runs every 60 seconds when the server starts:
- Flags `GENERATED` requests older than 15 minutes with zero responses as `escalated = true`.
- Transitions active requests (`GENERATED`, `DONOR_FOUND`) past `expiresAt` to `EXPIRED`.
