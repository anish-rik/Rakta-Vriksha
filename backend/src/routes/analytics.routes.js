const express = require('express');
const prisma = require('../config/db');
const { checkEligibility } = require('../utils/eligibility');

const router = express.Router();

router.get('/summary', async (_req, res, next) => {
  try {
    const [donors, requests, donations] = await Promise.all([
      prisma.donorProfile.findMany(),
      prisma.bloodRequest.findMany({ include: { responses: true } }),
      prisma.donationRecord.findMany()
    ]);

    const eligibleAvailableDonors = donors.filter(
      (d) => d.available && checkEligibility(d.lastDonationDate).isEligible
    ).length;

    const fulfilledCount = requests.filter((r) =>
      ['FULFILLED', 'CLOSED'].includes(r.status)
    ).length;

    const donorCounts = {};
    for (const don of donations) {
      donorCounts[don.donorId] = (donorCounts[don.donorId] || 0) + 1;
    }
    const repeatDonorCount = Object.values(donorCounts).filter((c) => c > 1).length;

    const matchDurationsMs = [];
    for (const r of requests) {
      const accepted = r.responses.find((resp) => resp.decision === 'ACCEPTED');
      if (accepted) {
        matchDurationsMs.push(
          Math.max(0, new Date(accepted.respondedAt).getTime() - new Date(r.createdAt).getTime())
        );
      }
    }

    const avgMatchTimeMinutes =
      matchDurationsMs.length > 0
        ? Math.round(
            matchDurationsMs.reduce((a, b) => a + b, 0) / matchDurationsMs.length / 60000
          )
        : 0;

    return res.json({
      total_registered_donors: donors.length,
      eligible_available_donors: eligibleAvailableDonors,
      total_requests: requests.length,
      total_requests_fulfilled: fulfilledCount,
      total_donations_recorded: donations.length,
      repeat_donor_count: repeatDonorCount,
      average_match_time_minutes: avgMatchTimeMinutes
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
