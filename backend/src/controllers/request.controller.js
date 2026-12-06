const prisma = require('../config/db');
const { maskPhone } = require('../utils/privacy');

const VALID_TRANSITIONS = {
  GENERATED: ['DONOR_FOUND', 'CANCELLED', 'EXPIRED'],
  DONOR_FOUND: ['IN_PROGRESS', 'GENERATED', 'CANCELLED', 'EXPIRED'],
  IN_PROGRESS: ['FULFILLED', 'CANCELLED'],
  FULFILLED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
  EXPIRED: []
};

function formatRequest(reqRecord) {
  return {
    id: reqRecord.id,
    requester_name: reqRecord.requesterName,
    blood_group: reqRecord.bloodGroup,
    units: reqRecord.units,
    urgency: reqRecord.urgency,
    area: reqRecord.area,
    hospital: reqRecord.hospital,
    network_type: reqRecord.networkType,
    status: reqRecord.status,
    matched_donor_id: reqRecord.matchedDonorId,
    matched_donor: reqRecord.matchedDonor
      ? {
          id: reqRecord.matchedDonor.id,
          name: reqRecord.matchedDonor.name,
          blood_group: reqRecord.matchedDonor.bloodGroup,
          area: reqRecord.matchedDonor.area,
          phone: maskPhone(reqRecord.matchedDonor.phone)
        }
      : null,
    created_at: reqRecord.createdAt,
    expires_at: reqRecord.expiresAt
  };
}

async function listRequests(req, res, next) {
  try {
    const { status, blood_group } = req.query;
    const where = {};
    if (status) where.status = status.toUpperCase();
    if (blood_group) where.bloodGroup = blood_group.toUpperCase();

    const requests = await prisma.bloodRequest.findMany({
      where,
      include: { matchedDonor: true },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ count: requests.length, requests: requests.map(formatRequest) });
  } catch (err) {
    return next(err);
  }
}

async function getRequestById(req, res, next) {
  try {
    const record = await prisma.bloodRequest.findUnique({
      where: { id: req.params.id },
      include: { matchedDonor: true }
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
      network_type = 'direct'
    } = req.body;

    if (!requester_name || !blood_group || !area || !hospital) {
      return res.status(400).json({
        error: 'requester_name, blood_group, area, and hospital are required'
      });
    }

    const now = new Date();
    const hours = urgency.toUpperCase() === 'CRITICAL' ? 2 : 8;
    const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000);

    const created = await prisma.bloodRequest.create({
      data: {
        requesterName: requester_name,
        bloodGroup: blood_group.trim().toUpperCase(),
        units: Number(units) || 1,
        urgency: urgency.trim().toUpperCase(),
        area,
        hospital,
        networkType: network_type,
        status: 'GENERATED',
        expiresAt
      },
      include: { matchedDonor: true }
    });

    return res.status(201).json(formatRequest(created));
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
      return res.status(400).json({ error: 'matched_donor_id is required when transitioning to DONOR_FOUND' });
    }

    const updated = await prisma.bloodRequest.update({
      where: { id: req.params.id },
      data: {
        status: nextStatus,
        ...(matched_donor_id !== undefined ? { matchedDonorId: matched_donor_id } : {})
      },
      include: { matchedDonor: true }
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
  updateRequestStatus
};
