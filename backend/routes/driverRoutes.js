const express = require('express');
const router = express.Router();
const {
  getAllDrivers,
  getAvailableDriversForDate,
  getDriverById,
  createDriver,
  updateDriver,
  updateDriverStatus,
  deleteDriver,
} = require('../controllers/driverController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { driverSchema } = require('../utils/validationSchemas');

router.use(authenticate, authorize('A'));

router.get('/available', getAvailableDriversForDate);
router.get('/', getAllDrivers);
router.get('/:id', getDriverById);
router.post('/', validate(driverSchema), createDriver);
router.put('/:id', validate(driverSchema), updateDriver);
router.patch('/:id/status', updateDriverStatus);
router.delete('/:id', deleteDriver);

module.exports = router;
