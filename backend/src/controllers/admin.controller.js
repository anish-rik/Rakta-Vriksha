const prisma = require('../config/db');

async function getPendingVerifications(_req, res, next) {
  try {
    const unverifiedDonors = await prisma.user.findMany({
      where: { role: 'DONOR', verified: false },
      include: { donorProfile: true }
    });

    const unverifiedBanks = await prisma.bloodBank.findMany({
      where: { verified: false }
    });

    return res.json({
      donors: unverifiedDonors.map((u) => ({
        user_id: u.id,
        name: u.name,
        phone: u.phone,
        area: u.area,
        blood_group: u.donorProfile?.bloodGroup || null,
        verified: u.verified
      })),
      blood_banks: unverifiedBanks
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyUser(req, res, next) {
  try {
    const { userId } = req.params;
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { verified: true }
    });

    return res.json({
      id: updated.id,
      name: updated.name,
      role: updated.role,
      verified: updated.verified
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getPendingVerifications, verifyUser };
