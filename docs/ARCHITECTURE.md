# Rakta Vriksha — System Architecture

## 1. Request Lifecycle State Machine
```
GENERATED ──▶ DONOR_FOUND ──▶ IN_PROGRESS ──▶ FULFILLED ──▶ CLOSED
    │              │               │
    └──────────────┴───────────────┴──▶ CANCELLED / EXPIRED
```

- **GENERATED**: Patient/hospital raises request.
- **DONOR_FOUND**: Compatible, eligible donor is matched (`matched_donor_id` assigned).
- **IN_PROGRESS**: Donor is en route / donation underway.
- **FULFILLED**: Blood units received.
- **CLOSED**: Request verified and closed; donor's `last_donation_date` can be updated.

## 2. Matching & Eligibility Rules
1. **ABO/Rh Compatibility (`backend/src/utils/compatibility.js`)**:
   - Recipient `O-` can receive from: `O-`
   - Recipient `O+` can receive from: `O-`, `O+`
   - Recipient `A-` can receive from: `O-`, `A-`
   - Recipient `A+` can receive from: `O-`, `O+`, `A-`, `A+`
   - Recipient `B-` can receive from: `O-`, `B-`
   - Recipient `B+` can receive from: `O-`, `O+`, `B-`, `B+`
   - Recipient `AB-` can receive from: `O-`, `A-`, `B-`, `AB-`
   - Recipient `AB+` can receive from: All blood groups
2. **90-Day Cooldown (`backend/src/utils/eligibility.js`)**:
   - A donor is eligible only if `daysSinceLastDonation >= 90` (or `last_donation_date` is null).
3. **Privacy (`backend/src/utils/privacy.js`)**:
   - Phone numbers are masked in public search responses (e.g., `+919876543210` -> `+91 98****3210`).
