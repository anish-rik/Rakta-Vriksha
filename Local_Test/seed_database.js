const fs = require('fs');
const path = require('path');

const backendDir = path.resolve(__dirname, '../backend');
const { PrismaClient } = require(path.join(backendDir, 'node_modules/@prisma/client'));
const bcrypt = require(path.join(backendDir, 'node_modules/bcryptjs'));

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
  await prisma.donationRecord.deleteMany();
  await prisma.requestResponse.deleteMany();
  await prisma.bloodRequest.deleteMany();
  await prisma.stockEntry.deleteMany();
  await prisma.bloodBank.deleteMany();
  await prisma.donorProfile.deleteMany();
  await prisma.user.deleteMany();

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password || 'password123', 10);
    await prisma.user.create({
      data: {
        id: u.id,
        name: u.name,
        email: u.email || null,
        passwordHash,
        phone: u.phone,
        role: u.role || 'PATIENT',
        area: u.area || '',
        verified: Boolean(u.verified)
      }
    });
  }

  for (const d of donors) {
    await prisma.donorProfile.create({
      data: {
        id: d.id,
        userId: d.user_id,
        bloodGroup: d.blood_group,
        lastDonationDate: d.last_donation_date ? new Date(d.last_donation_date) : null,
        available: Boolean(d.available),
        networks: JSON.stringify((d.networks || ['DIRECT']).map((n) => n.toUpperCase()))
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
        adminId: b.id === 'bnk_001' ? 'usr_006' : null,
        verified: true
      }
    });

    const stockObj = b.stock || {};
    for (const [bloodGroup, units] of Object.entries(stockObj)) {
      await prisma.stockEntry.create({
        data: {
          bankId: b.id,
          bloodGroup,
          units: Number(units) || 0
        }
      });
    }
  }

  for (const r of requests) {
    await prisma.bloodRequest.create({
      data: {
        id: r.id,
        requesterId: r.requester_id || (r.requester_name === 'Rohan' ? 'usr_004' : null),
        requesterName: r.requester_name,
        bloodGroup: r.blood_group,
        units: r.units,
        urgency: r.urgency || 'NORMAL',
        area: r.area,
        hospital: r.hospital,
        networkType: (r.network_type || 'DIRECT').toUpperCase(),
        status: r.status || 'GENERATED',
        matchedDonorId: r.matched_donor_id || null,
        createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        expiresAt: r.expires_at ? new Date(r.expires_at) : null
      }
    });
  }

  console.log(
    `✅ Seeded ${users.length} users, ${donors.length} donor profiles, ${requests.length} requests, ${banks.length} blood banks.`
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
