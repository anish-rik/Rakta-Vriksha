const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');
const { checkEligibility } = require('../utils/eligibility');

function buildToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      id: user.id,
      role: user.role,
      donorId: user.donorProfile?.id || null
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      phone,
      role = 'PATIENT',
      area = '',
      blood_group,
      last_donation_date,
      networks
    } = req.body;

    if (!name || !password || !phone) {
      return res.status(400).json({ error: 'name, phone, and password are required' });
    }

    const existingPhone = await prisma.user.findUnique({ where: { phone } });
    if (existingPhone) {
      return res.status(409).json({ error: 'Phone number already registered' });
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return res.status(409).json({ error: 'Email already registered' });
      }
    }

    const normalizedRole = role.trim().toUpperCase();
    if (normalizedRole === 'DONOR' && !blood_group) {
      return res.status(400).json({ error: 'blood_group is required for DONOR registration' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email: email || null,
        phone,
        passwordHash,
        role: normalizedRole,
        area,
        verified: false,
        ...(normalizedRole === 'DONOR'
          ? {
              donorProfile: {
                create: {
                  bloodGroup: blood_group.trim().toUpperCase(),
                  lastDonationDate: last_donation_date ? new Date(last_donation_date) : null,
                  available: true,
                  networks: JSON.stringify((networks || ['DIRECT']).map((n) => n.toUpperCase()))
                }
              }
            }
          : {})
      },
      include: { donorProfile: true }
    });

    const token = buildToken(user);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        area: user.area,
        verified: user.verified,
        donorId: user.donorProfile?.id || null
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, phone, password } = req.body;
    if ((!email && !phone) || !password) {
      return res.status(400).json({ error: 'phone (or email) and password are required' });
    }

    const user = await prisma.user.findFirst({
      where: phone ? { phone } : { email },
      include: { donorProfile: true }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = buildToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        area: user.area,
        verified: user.verified,
        donorId: user.donorProfile?.id || null
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { donorProfile: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const eligibility = user.donorProfile
      ? checkEligibility(user.donorProfile.lastDonationDate)
      : null;

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      area: user.area,
      verified: user.verified,
      donorId: user.donorProfile?.id || null,
      donorProfile: user.donorProfile
        ? {
            id: user.donorProfile.id,
            blood_group: user.donorProfile.bloodGroup,
            available: user.donorProfile.available,
            last_donation_date: user.donorProfile.lastDonationDate
              ? user.donorProfile.lastDonationDate.toISOString().split('T')[0]
              : null,
            eligibility
          }
        : null
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe };
