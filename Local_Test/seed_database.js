const fs = require('fs');
const path = require('path');

// Resolve PrismaClient and bcryptjs from backend/node_modules
const backendDir = path.resolve(__dirname, '../backend');
const { PrismaClient } = require(path.join(backendDir, 'node_modules/@prisma/client'));
const bcrypt = require(path.join(backendDir, 'node_modules/bcryptjs'));

// Ensure DATABASE_URL is set to backend's dev.db if not already provided
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = `file:${path.join(backendDir, 'prisma/dev.db')}`;
}

const prisma = new PrismaClient();

async function loadJson(filename) {
  const filePath = path.join(__dirname, 'data', filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

async function seed() {
  console.log('🌱 Seeding Rakta Vriksha local database...');

  const users = await loadJson('users.json');
  const donors = await loadJson('donors.json');
  const requests = await loadJson('requests.json');
  const banks = await loadJson('blood_banks.json');

  // Wipe existing dev records in dependency order
  await prisma.bloodRequest.deleteMany();
  await prisma.donor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.bloodBank.deleteMany();

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password || 'password123', 10);
    await prisma.user.create({
      data: {
        id: u.id,
        name: u.name,
        email: u.email,
        passwordHash,
        phone: u.phone,
        role: u.role
      }
    });
  }

  for (const d of donors) {
    await prisma.donor.create({
      data: {
        id: d.id,
        userId: d.user_id || null,
        name: d.name,
        phone: d.phone,
        bloodGroup: d.blood_group,
        area: d.area,
        lastDonationDate: d.last_donation_date ? new Date(d.last_donation_date) : null,
        available: Boolean(d.available),
        verified: Boolean(d.verified),
        networks: JSON.stringify(d.networks || ['direct'])
      }
    });
  }

  for (const r of requests) {
    await prisma.bloodRequest.create({
      data: {
        id: r.id,
        requesterName: r.requester_name,
        bloodGroup: r.blood_group,
        units: r.units,
        urgency: r.urgency,
        area: r.area,
        hospital: r.hospital,
        networkType: r.network_type || 'direct',
        status: r.status || 'GENERATED',
        matchedDonorId: r.matched_donor_id || null,
        createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        expiresAt: r.expires_at ? new Date(r.expires_at) : null
      }
    });
  }

  for (const b of banks) {
    await prisma.bloodBank.create({
      data: {
        id: b.id,
        name: b.name,
        area: b.area,
        phone: b.phone,
        stock: JSON.stringify(b.stock || {})
      }
    });
  }

  console.log(
    `✅ Seeded ${users.length} users, ${donors.length} donors, ${requests.length} requests, ${banks.length} blood banks.`
  );
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
