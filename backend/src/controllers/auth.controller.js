const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      phone,
      role = 'PATIENT',
      blood_group,
      area,
      last_donation_date,
      networks
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ error: 'name, email, password, and phone are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedRole = role.toUpperCase();

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone,
        role: normalizedRole,
        ...(normalizedRole === 'DONOR' && blood_group && area
          ? {
              donor: {
                create: {
                  name,
                  phone,
                  bloodGroup: blood_group.toUpperCase(),
                  area,
                  lastDonationDate: last_donation_date ? new Date(last_donation_date) : null,
                  available: true,
                  verified: false,
                  networks: JSON.stringify(networks || ['direct'])
                }
              }
            }
          : {})
      },
      include: { donor: true }
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, donorId: user.donor?.id || null },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        donorId: user.donor?.id || null
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { donor: true }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, donorId: user.donor?.id || null },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        donorId: user.donor?.id || null
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login };
