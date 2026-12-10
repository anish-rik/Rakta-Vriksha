const prisma = require('../config/db');
const { getCompatibleDonors } = require('../utils/compatibility');
const { checkEligibility } = require('../utils/eligibility');
const { maskPhone, maskName, shouldRevealContact } = require('../utils/privacy');

const VALID_TRANSITIONS = {
  GENERATED: ['DONOR_FOUND', 'CANCELLED', 'EXPIRED'],
  DONOR_FOUND: ['IN_PROGRESS', 'GENERATED', 'CANCELLED', 'EXPIRED'],
  IN_PROGRESS: ['FULFILLED', 'CANCELLED'],
  FULFILLED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
  EXPIRED: []
};

function formatRequest(reqRecord, extra = {}) {
  const reveal = shouldRevealContact(reqRecord.status);
  const donor = reqRecord.matchedDonor;
  const donorUser = donor?.user;

  return {
    id: reqRecord.id,
    requester_id: reqRecord.requesterId,
    requester_name: reqRecord.requesterName,
    requester_phone: reqRecord.requester
      ? reveal
        ? reqRecord.requester.phone
        : maskPhone(reqRecord.requester.phone)
      : null,
    blood_group: reqRecord.bloodGroup,
    units: reqRecord.units,
    urgency: reqRecord.urgency,
    area: reqRecord.area,
    hospital: reqRecord.hospital,
    network_type: reqRecord.networkType,
    status: reqRecord.status,
    escalated: reqRecord.escalated,
    is_recurring: reqRecord.isRecurring,
    recurrence_days: reqRecord.recurrenceDays,
    matched_donor_id: reqRecord.matchedDonorId,
    matched_donor: donor
      ? {
          id: donor.id,
          name: reveal ? donorUser?.name : maskName(donorUser?.name),
          blood_group: donor.bloodGroup,
          area: donorUser?.area || '',
          phone: reveal ? donorUser?.phone : maskPhone(donorUser?.phone)
        }
      : null,
    responses: reqRecord.responses
      ? reqRecord.responses.map((resp) => ({
          id: resp.id,
          responder_id: resp.responderId,
          responder_name: resp.responder?.user?.name
            ? maskName(resp.responder.user.name)
            : undefined,
          decision: resp.decision,
          responded_at: resp.respondedAt
        }))
      : undefined,
    created_at: reqRecord.createdAt,
    expires_at: reqRecord.expiresAt,
    ...extra
  };
}

async function countMatchingDonors(bloodGroup, area) {
  const compatible = getCompatibleDonors(bloodGroup);
  const donors = await prisma.donorProfile.findMany({
    where: {
      available: true,
      bloodGroup: compatible.length > 0 ? { in: compatible } : bloodGroup
    },
    include: { user: true }
  });

  const queryArea = (area || '').trim().toLowerCase();
  return donors.filter((d) => {
    const { isEligible } = checkEligibility(d.lastDonationDate);
    if (!isEligible) return false;
    if (queryArea && !(d.user?.area || '').toLowerCase().includes(queryArea)) return false;
    return true;
  }).length;
}

async function listRequests(req, res, next) {
  try {
    const { status, blood_group, requester_id, area } = req.query;
    const where = {};
    if (status) where.status = status.trim().toUpperCase();
    if (blood_group) where.bloodGroup = blood_group.trim().toUpperCase();
    if (requester_id) where.requesterId = requester_id;

    const requests = await prisma.bloodRequest.findMany({
      where,
      include: {
        requester: true,
        matchedDonor: { include: { user: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const filtered = area
      ? requests.filter((r) => r.area.toLowerCase().includes(area.trim().toLowerCase()))
      : requests;

    return res.json({
      count: filtered.length,
      requests: filtered.map((r) => formatRequest(r))
    });
  } catch (err) {
    return next(err);
  }
}

async function getRequestById(req, res, next) {
  try {
    const record = await prisma.bloodRequest.findUnique({
      where: { id: req.params.id },
      include: {
        requester: true,
        matchedDonor: { include: { user: true } },
        responses: {
          include: { responder: { include: { user: true } } },
          orderBy: { respondedAt: 'asc' }
        }
      }
    });

    if (!record) {
      return res.status(404).json({ error: 'Request not found' });
    }

    return res.json(formatRequest(record));
  } catch (err) {
    return next(err);
  }
}

async function createRequest(req, res, next) {
  try {
    const {
      requester_name,
      blood_group,
      units = 1,
      urgency = 'NORMAL',
      area,
      hospital,
      network_type = 'DIRECT'
    } = req.body;

    if (!blood_group || !area || !hospital) {
      return res.status(400).json({
        error: 'blood_group, area, and hospital are required'
      });
    }

    let resolvedName = requester_name;
    if (!resolvedName && req.user?.userId) {
      const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
      resolvedName = user?.name;
    }
    if (!resolvedName) {
      return res.status(400).json({ error: 'requester_name is required' });
    }

    const normalizedUrgency = urgency.trim().toUpperCase();
    const hoursMap = { CRITICAL: 2, URGENT: 4, NORMAL: 8 };
    const hours = hoursMap[normalizedUrgency] || 2;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    const normalizedBloodGroup = blood_group.trim().toUpperCase();

    const created = await prisma.bloodRequest.create({
      data: {
        requesterId: req.user?.userId || null,
        requesterName: resolvedName,
        bloodGroup: normalizedBloodGroup,
        units: Number(units) || 1,
        urgency: normalizedUrgency,
        area,
        hospital,
        networkType: network_type.trim().toUpperCase(),
        status: 'GENERATED',
        expiresAt
      },
      include: {
        requester: true,
        matchedDonor: { include: { user: true } }
      }
    });

    const matchedDonorsCount = await countMatchingDonors(normalizedBloodGroup, area);

    return res.status(201).json(
      formatRequest(created, { matched_donors_count: matchedDonorsCount })
    );
  } catch (err) {
    return next(err);
  }
}

async function respondToRequest(req, res, next) {
  try {
    const { decision, donor_id } = req.body;
    const normalizedDecision = (decision || '').trim().toUpperCase();
    if (!['ACCEPTED', 'DECLINED'].includes(normalizedDecision)) {
      return res.status(400).json({ error: 'decision must be ACCEPTED or DECLINED' });
    }

    let responderId = donor_id;
    if (!responderId && req.user?.userId) {
      const profile = await prisma.donorProfile.findUnique({
        where: { userId: req.user.userId }
      });
      responderId = profile?.id;
    }

    if (!responderId) {
      return res.status(400).json({ error: 'Donor profile ID is required to respond' });
    }

    const existing = await prisma.bloodRequest.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (normalizedDecision === 'ACCEPTED' && existing.status !== 'GENERATED') {
      return res.status(400).json({
        error: `Cannot accept request in ${existing.status} state; must be GENERATED`
      });
    }

    await prisma.requestResponse.create({
      data: {
        requestId: existing.id,
        responderId,
        decision: normalizedDecision
      }
    });

    if (normalizedDecision === 'ACCEPTED') {
      const updated = await prisma.bloodRequest.update({
        where: { id: existing.id },
        data: {
          status: 'DONOR_FOUND',
          matchedDonorId: responderId
        },
        include: {
          requester: true,
          matchedDonor: { include: { user: true } },
          responses: true
        }
      });
      return res.json(formatRequest(updated));
    }

    const unchanged = await prisma.bloodRequest.findUnique({
      where: { id: existing.id },
      include: {
        requester: true,
        matchedDonor: { include: { user: true } },
        responses: true
      }
    });
    return res.json(formatRequest(unchanged));
  } catch (err) {
    return next(err);
  }
}

async function updateRequestStatus(req, res, next) {
  try {
    const { status, matched_donor_id } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    const nextStatus = status.trim().toUpperCase();
    const existing = await prisma.bloodRequest.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const allowed = VALID_TRANSITIONS[existing.status] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        error: `Invalid state transition: ${existing.status} -> ${nextStatus}. Allowed: ${allowed.join(', ') || 'none'}`
      });
    }

    if (nextStatus === 'DONOR_FOUND' && !matched_donor_id && !existing.matchedDonorId) {
      return res.status(400).json({
        error: 'matched_donor_id is required when transitioning to DONOR_FOUND'
      });
    }

    const updated = await prisma.bloodRequest.update({
      where: { id: req.params.id },
      data: {
        status: nextStatus,
        ...(matched_donor_id !== undefined ? { matchedDonorId: matched_donor_id } : {})
      },
      include: {
        requester: true,
        matchedDonor: { include: { user: true } }
      }
    });

    return res.json(formatRequest(updated));
  } catch (err) {
    return next(err);
  }
}

async function closeRequest(req, res, next) {
  try {
    const existing = await prisma.bloodRequest.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (existing.status !== 'FULFILLED') {
      return res.status(400).json({
        error: `Request must be FULFILLED before closing (current: ${existing.status})`
      });
    }

    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const closedReq = await tx.bloodRequest.update({
        where: { id: existing.id },
        data: { status: 'CLOSED' },
        include: {
          requester: true,
          matchedDonor: { include: { user: true } }
        }
      });

      if (existing.matchedDonorId) {
        await tx.donationRecord.create({
          data: {
            donorId: existing.matchedDonorId,
            requestId: existing.id,
            donatedAt: now
          }
        });

        await tx.donorProfile.update({
          where: { id: existing.matchedDonorId },
          data: {
            lastDonationDate: now,
            available: false
          }
        });
      }

      return closedReq;
    });

    return res.json(formatRequest(updated));
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRequests,
  getRequestById,
  createRequest,
  respondToRequest,
  updateRequestStatus,
  closeRequest
};
