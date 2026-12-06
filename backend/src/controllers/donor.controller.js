const prisma = require('../config/db');
const { getCompatibleDonorGroups } = require('../utils/compatibility');
const { checkEligibility } = require('../utils/eligibility');
const { maskPhone } = require('../utils/privacy');

function formatDonor(donor) {
  const eligibility = checkEligibility(donor.lastDonationDate);
  let networks = ['direct'];
  try {
    networks = JSON.parse(donor.networks);
  } catch {
    networks = ['direct'];
  }

  return {
    id: donor.id,
    name: donor.name,
    phone: maskPhone(donor.phone),
    blood_group: donor.bloodGroup,
    area: donor.area,
    last_donation_date: donor.lastDonationDate
      ? donor.lastDonationDate.toISOString().split('T')[0]
      : null,
    available: donor.available,
    verified: donor.verified,
    networks,
    eligibility
  };
}

async function searchDonors(req, res, next) {
  try {
    const { blood_group, area, include_ineligible } = req.query;

    const where = {};
    if (blood_group) {
      const compatible = getCompatibleDonorGroups(blood_group);
      if (compatible.length > 0) {
        where.bloodGroup = { in: compatible };
      } else {
        where.bloodGroup = blood_group.trim().toUpperCase();
      }
    }

    const donors = await prisma.donor.findMany({ where });

    const filtered = donors
      .filter((d) => {
        if (area && !d.area.toLowerCase().includes(area.trim().toLowerCase())) {
          return false;
        }
        return true;
      })
      .map(formatDonor)
      .filter((d) => {
        if (include_ineligible === 'true') return true;
        return d.available && d.eligibility.eligible;
      });

    return res.json({ count: filtered.length, donors: filtered });
  } catch (err) {
    return next(err);
  }
}

async function getDonorById(req, res, next) {
  try {
    const donor = await prisma.donor.findUnique({ where: { id: req.params.id } });
    if (!donor) {
      return res.status(404).json({ error: 'Donor not found' });
    }
    return res.json(formatDonor(donor));
  } catch (err) {
    return next(err);
  }
}

async function updateAvailability(req, res, next) {
  try {
    const { available } = req.body;
    if (typeof available !== 'boolean') {
      return res.status(400).json({ error: 'available (boolean) is required' });
    }

    const existing = await prisma.donor.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Donor not found' });
    }

    const updated = await prisma.donor.update({
      where: { id: req.params.id },
      data: { available }
    });

    return res.json(formatDonor(updated));
  } catch (err) {
    return next(err);
  }
}

module.exports = { searchDonors, getDonorById, updateAvailability };
