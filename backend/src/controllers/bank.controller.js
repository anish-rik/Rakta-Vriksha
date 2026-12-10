const prisma = require('../config/db');

function formatBank(bank) {
  const stockMap = {};
  for (const entry of bank.stock || []) {
    stockMap[entry.bloodGroup] = entry.units;
  }
  return {
    id: bank.id,
    name: bank.name,
    area: bank.area,
    phone: bank.phone,
    verified: bank.verified,
    stock: stockMap
  };
}

async function listBanks(_req, res, next) {
  try {
    const banks = await prisma.bloodBank.findMany({
      include: { stock: true }
    });
    const formatted = banks.map(formatBank);
    return res.json({ count: formatted.length, banks: formatted });
  } catch (err) {
    return next(err);
  }
}

async function searchStock(req, res, next) {
  try {
    const { blood_group, area } = req.query;
    const banks = await prisma.bloodBank.findMany({
      include: { stock: true }
    });

    const queryArea = (area || '').trim().toLowerCase();
    const queryGroup = (blood_group || '').trim().toUpperCase();

    const results = banks
      .filter((b) => {
        if (queryArea && !b.area.toLowerCase().includes(queryArea)) return false;
        if (queryGroup) {
          const entry = b.stock.find((s) => s.bloodGroup === queryGroup);
          return entry && entry.units > 0;
        }
        return true;
      })
      .map(formatBank);

    return res.json({ count: results.length, banks: results });
  } catch (err) {
    return next(err);
  }
}

async function updateStock(req, res, next) {
  try {
    const { id } = req.params;
    const { blood_group, units, stock } = req.body;

    const bank = await prisma.bloodBank.findUnique({ where: { id } });
    if (!bank) {
      return res.status(404).json({ error: 'Blood bank not found' });
    }

    const updates = [];
    if (stock && typeof stock === 'object') {
      for (const [bg, count] of Object.entries(stock)) {
        updates.push([bg.trim().toUpperCase(), Math.max(0, Number(count) || 0)]);
      }
    } else if (blood_group && units !== undefined) {
      updates.push([blood_group.trim().toUpperCase(), Math.max(0, Number(units) || 0)]);
    } else {
      return res.status(400).json({ error: 'Provide stock object or blood_group and units' });
    }

    for (const [bg, count] of updates) {
      await prisma.stockEntry.upsert({
        where: { bankId_bloodGroup: { bankId: id, bloodGroup: bg } },
        update: { units: count },
        create: { bankId: id, bloodGroup: bg, units: count }
      });
    }

    const updated = await prisma.bloodBank.findUnique({
      where: { id },
      include: { stock: true }
    });
    return res.json(formatBank(updated));
  } catch (err) {
    return next(err);
  }
}

async function requestFromBank(req, res, next) {
  try {
    const { id } = req.params;
    const { requester_name, blood_group, units = 1, urgency = 'NORMAL', area, hospital } = req.body;

    const bank = await prisma.bloodBank.findUnique({ where: { id } });
    if (!bank) {
      return res.status(404).json({ error: 'Blood bank not found' });
    }

    if (!blood_group || !hospital) {
      return res.status(400).json({ error: 'blood_group and hospital are required' });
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
        urgency: urgency.trim().toUpperCase(),
        area: area || bank.area,
        hospital,
        networkType: 'BANK',
        bloodBankId: bank.id,
        status: 'GENERATED',
        expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000)
      }
    });

    return res.status(201).json({
      id: created.id,
      requester_name: created.requesterName,
      blood_group: created.bloodGroup,
      units: created.units,
      urgency: created.urgency,
      area: created.area,
      hospital: created.hospital,
      network_type: created.networkType,
      blood_bank_id: created.bloodBankId,
      status: created.status,
      created_at: created.createdAt
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listBanks, searchStock, updateStock, requestFromBank };
