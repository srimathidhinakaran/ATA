const express = require('express');
const router = express.Router();
const {
  getDashboardAnalytics,
  getCustomers,
  getReports,
  getSettings,
  updateSettings,
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { settingsSchema } = require('../utils/validationSchemas');

// Publicly readable agency settings (fares/contact) for landing & booking pages
router.get('/public-settings', getSettings);

router.use(authenticate, authorize('A'));
router.get('/dashboard', getDashboardAnalytics);
router.get('/customers', getCustomers);
router.get('/reports', getReports);
router.get('/settings', getSettings);
router.put('/settings', validate(settingsSchema), updateSettings);

module.exports = router;
