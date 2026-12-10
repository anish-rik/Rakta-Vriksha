const prisma = require('../config/db');

const ESCALATION_THRESHOLD_MS = 15 * 60 * 1000;

async function runEscalationCycle(now = new Date()) {
  const cutoff = new Date(now.getTime() - ESCALATION_THRESHOLD_MS);

  const escalatedResult = await prisma.bloodRequest.updateMany({
    where: {
      status: 'GENERATED',
      escalated: false,
      createdAt: { lt: cutoff },
      responses: { none: {} }
    },
    data: { escalated: true }
  });

  const expiredResult = await prisma.bloodRequest.updateMany({
    where: {
      status: { in: ['GENERATED', 'DONOR_FOUND'] },
      expiresAt: { lt: now }
    },
    data: { status: 'EXPIRED' }
  });

  return {
    escalatedCount: escalatedResult.count,
    expiredCount: expiredResult.count
  };
}

function startEscalationJob(intervalMs = 60000) {
  const timer = setInterval(() => {
    runEscalationCycle().catch((err) => {
      console.error('Escalation job error:', err);
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return () => clearInterval(timer);
}

module.exports = { runEscalationCycle, startEscalationJob };
