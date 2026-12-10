const express = require('express');
const prisma = require('../config/db');
const { optionalAuth } = require('../middleware/auth');
const { checkEligibility } = require('../utils/eligibility');
const { maskPhone, maskName } = require('../utils/privacy');

const router = express.Router();

router.get('/:group/donors', async (req, res, next) => {
  try {
    const group = req.params.group.trim().toUpperCase();
    const donors = await prisma.donorProfile.findMany({
      where: { available: true },
      include: { user: true }
    });

    const matched = donors
      .filter((d) => {
        try {
          const nets = JSON.parse(d.networks);
          return nets.some((n) => n.toUpperCase().includes(group));
        } catch {
          return false;
        }
      })
      .map((d) => ({
        id: d.id,
        name: maskName(d.user?.name),
        phone: maskPhone(d.user?.phone),
        blood_group: d.bloodGroup,
        area: d.user?.area || '',
        verified: Boolean(d.user?.verified),
        eligibility: checkEligibility(d.lastDonationDate)
      }));

    return res.json({ group, count: matched.length, donors: matched });
  } catch (err) {
    return next(err);
  }
});

async function createRecurringRequest(req, res, next) {
  try {
    const {
      requester_name,
      blood_group,
      units = 1,
      area,
      hospital,
      network_type = 'THALASSEMIA',
      recurrence_days = 30
    } = req.body;

    if (!blood_group || !area || !hospital) {
      return res.status(400).json({ error: 'blood_group, area, and hospital are required' });
    }

    let resolvedName = requester_name;
    if (!resolvedName && req.user?.userId) {
      const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
      resolvedName = user?.name;
    }
    if (!resolvedName) {
      return res.status(400).json({ error: 'requester_name is required' });
    }

    const created = await prisma.bloodRequest.create({
      data: {
        requesterId: req.user?.userId || null,
        requesterName: resolvedName,
        bloodGroup: blood_group.trim().toUpperCase(),
        units: Number(units) || 1,
        urgency: 'URGENT',
        area,
        hospital,
        networkType: network_type.trim().toUpperCase(),
        status: 'GENERATED',
        isRecurring: true,
        recurrenceDays: Number(recurrence_days) || 30,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }
    });

    return res.status(201).json({
      id: created.id,
      requester_name: created.requesterName,
      blood_group: created.bloodGroup,
      units: created.units,
      area: created.area,
      hospital: created.hospital,
      network_type: created.networkType,
      is_recurring: created.isRecurring,
      recurrence_days: created.recurrenceDays,
      status: created.status,
      created_at: created.createdAt
    });
  } catch (err) {
    return next(err);
  }
}

router.post('/recurring', optionalAuth, createRecurringRequest);

module.exports = { router, createRecurringRequest };
