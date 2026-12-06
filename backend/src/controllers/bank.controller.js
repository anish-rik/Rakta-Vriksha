const prisma = require('../config/db');

async function listBanks(req, res, next) {
  try {
    const banks = await prisma.bloodBank.findMany();
    const formatted = banks.map((b) => {
      let stock = {};
      try {
        stock = JSON.parse(b.stock);
      } catch {
        stock = {};
      }
      return {
        id: b.id,
        name: b.name,
        area: b.area,
        phone: b.phone,
        stock
      };
    });
    return res.json({ count: formatted.length, banks: formatted });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listBanks };
