const prisma = require('../config/db');
const { getCompatibleDonors } = require('../utils/compatibility');
const { checkEligibility } = require('../utils/eligibility');
const { maskPhone, maskName } = require('../utils/privacy');

function parseNetworks(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return ['DIRECT'];
  }
}

function formatDonor(donor, { mask = true, includeHistory = false } = {}) {
  const user = donor.user || {};
  const eligibility = checkEligibility(donor.lastDonationDate);

  const formatted = {
    id: donor.id,
    user_id: donor.userId,
    name: mask ? maskName(user.name) : user.name,
    phone: mask ? maskPhone(user.phone) : user.phone,
    blood_group: donor.bloodGroup,
    area: user.area || '',
    last_donation_date: donor.lastDonationDate
      ? donor.lastDonationDate.toISOString().split('T')[0]
      : null,
    available: donor.available,
    verified: Boolean(user.verified),
    networks: parseNetworks(donor.networks),
    eligibility
  };

  if (includeHistory && donor.donations) {
    formatted.donation_history = donor.donations;
  }

  return formatted;
}

async function getMyDonorProfile(req, res, next) {
  try {
    const donor = await prisma.donorProfile.findUnique({
      where: { userId: req.user.userId },
      include: {
        user: true,
        donations: { orderBy: { donatedAt: 'desc' } }
      }
    });

    if (!donor) {
      return res.status(404).json({ error: 'Donor profile not found for this user' });
    }

    return res.json(formatDonor(donor, { mask: false, includeHistory: true }));
  } catch (err) {
    return next(err);
  }
}

async function updateMyAvailability(req, res, next) {
  try {
    const { available } = req.body;
    if (typeof available !== 'boolean') {
      return res.status(400).json({ error: 'available (boolean) is required' });
    }

    const existing = await prisma.donorProfile.findUnique({
      where: { userId: req.user.userId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Donor profile not found' });
    }

    const updated = await prisma.donorProfile.update({
      where: { id: existing.id },
      data: { available },
      include: { user: true }
    });

    return res.json(formatDonor(updated, { mask: false }));
  } catch (err) {
    return next(err);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const { blood_group, area, last_donation_date, networks } = req.body;

    const existing = await prisma.donorProfile.findUnique({
      where: { userId: req.user.userId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Donor profile not found' });
    }

    if (area !== undefined) {
      await prisma.user.update({
        where: { id: req.user.userId },
        data: { area }
      });
    }

    const updated = await prisma.donorProfile.update({
      where: { id: existing.id },
      data: {
        ...(blood_group ? { bloodGroup: blood_group.trim().toUpperCase() } : {}),
        ...(last_donation_date !== undefined
          ? { lastDonationDate: last_donation_date ? new Date(last_donation_date) : null }
          : {}),
        ...(networks ? { networks: JSON.stringify(networks.map((n) => n.toUpperCase())) } : {})
      },
      include: { user: true }
    });

    return res.json(formatDonor(updated, { mask: false }));
  } catch (err) {
    return next(err);
  }
}

async function searchDonors(req, res, next) {
  try {
    const { blood_group, area, network, include_ineligible } = req.query;

    const where = {};
    if (blood_group) {
      const compatible = getCompatibleDonors(blood_group);
      where.bloodGroup = compatible.length > 0 ? { in: compatible } : blood_group.trim().toUpperCase();
    }

    const donors = await prisma.donorProfile.findMany({
      where,
      include: { user: true }
    });

    const queryArea = (area || '').trim().toLowerCase();

    const eligibleList = donors
      .filter((d) => {
        if (network) {
          const nets = parseNetworks(d.networks);
          if (!nets.includes(network.trim().toUpperCase())) return false;
        }
        return true;
      })
      .map((d) => ({
        rawArea: (d.user?.area || '').toLowerCase(),
        formatted: formatDonor(d, { mask: true })
      }))
      .filter(({ formatted }) => {
        if (include_ineligible === 'true') return true;
        return formatted.available && formatted.eligibility.isEligible;
      });

    // Prioritize exact/matching area first; if area specified and exact matches exist, filter or sort
    let results;
    if (queryArea) {
      const exactMatches = eligibleList.filter((item) => item.rawArea.includes(queryArea));
      results = exactMatches.map((item) => item.formatted);
    } else {
      results = eligibleList.map((item) => item.formatted);
    }

    return res.json({ count: results.length, donors: results });
  } catch (err) {
    return next(err);
  }
}

async function getDonorById(req, res, next) {
  try {
    const donor = await prisma.donorProfile.findUnique({
      where: { id: req.params.id },
      include: { user: true }
    });
    if (!donor) {
      return res.status(404).json({ error: 'Donor not found' });
    }
    return res.json(formatDonor(donor, { mask: true }));
  } catch (err) {
    return next(err);
  }
}

async function updateAvailabilityById(req, res, next) {
  try {
    const { available } = req.body;
    if (typeof available !== 'boolean') {
      return res.status(400).json({ error: 'available (boolean) is required' });
    }

    const existing = await prisma.donorProfile.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Donor not found' });
    }

    const updated = await prisma.donorProfile.update({
      where: { id: req.params.id },
      data: { available },
      include: { user: true }
    });

    return res.json(formatDonor(updated, { mask: true }));
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMyDonorProfile,
  updateMyAvailability,
  updateMyProfile,
  searchDonors,
  getDonorById,
  updateAvailabilityById
};
