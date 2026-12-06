const COOLDOWN_DAYS = 90;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Calculates 90-day donation eligibility from lastDonationDate.
 */
function checkEligibility(lastDonationDate, referenceDate = new Date()) {
  if (!lastDonationDate) {
    return {
      eligible: true,
      daysSinceLastDonation: null,
      daysRemaining: 0
    };
  }

  const last = new Date(lastDonationDate);
  if (Number.isNaN(last.getTime())) {
    return {
      eligible: true,
      daysSinceLastDonation: null,
      daysRemaining: 0
    };
  }

  const diffMs = referenceDate.getTime() - last.getTime();
  const daysSince = Math.max(0, Math.floor(diffMs / MS_PER_DAY));
  const daysRemaining = Math.max(0, COOLDOWN_DAYS - daysSince);

  return {
    eligible: daysSince >= COOLDOWN_DAYS,
    daysSinceLastDonation: daysSince,
    daysRemaining
  };
}

module.exports = {
  COOLDOWN_DAYS,
  checkEligibility
};
