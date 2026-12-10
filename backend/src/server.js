require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const donorRoutes = require('./routes/donor.routes');
const requestRoutes = require('./routes/request.routes');
const bankRoutes = require('./routes/bank.routes');
const adminRoutes = require('./routes/admin.routes');
const { router: networkRoutes, createRecurringRequest } = require('./routes/network.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const { optionalAuth } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const { startEscalationJob } = require('./jobs/escalationJob');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'rakta-vriksha-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.post('/api/requests/recurring', optionalAuth, createRecurringRequest);
app.use('/api/requests', requestRoutes);
app.use('/api/banks', bankRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/networks', networkRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(errorHandler);

if (require.main === module) {
  startEscalationJob(60000);
  app.listen(PORT, () => {
    console.log(`Rakta Vriksha backend listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
