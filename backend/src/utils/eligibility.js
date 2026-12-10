const COOLDOWN_DAYS = 90;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Calculates 90-day donation eligibility from lastDonationDate.
 */
function checkEligibility(lastDonationDate, referenceDate = new Date()) {
  if (!lastDonationDate) {
    return {
      isEligible: true,
      eligible: true,
      daysSinceLastDonation: null,
      daysRemaining: 0,
      nextEligibleDate: null
    };
  }

  const last = new Date(lastDonationDate);
  if (Number.isNaN(last.getTime())) {
    return {
      isEligible: true,
      eligible: true,
      daysSinceLastDonation: null,
      daysRemaining: 0,
      nextEligibleDate: null
    };
  }

  const diffMs = referenceDate.getTime() - last.getTime();
  const daysSince = Math.max(0, Math.floor(diffMs / MS_PER_DAY));
  const daysRemaining = Math.max(0, COOLDOWN_DAYS - daysSince);
  const nextEligibleDate = new Date(last.getTime() + COOLDOWN_DAYS * MS_PER_DAY);
  const isEligible = daysSince >= COOLDOWN_DAYS;

  return {
    isEligible,
    eligible: isEligible,
    daysSinceLastDonation: daysSince,
    daysRemaining,
    nextEligibleDate
  };
}

module.exports = {
  COOLDOWN_DAYS,
  checkEligibility
};
