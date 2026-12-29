const express = require('express');
const router = express.Router();
const {
  getAllVehicles,
  searchAvailableVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
  deleteVehicle,
} = require('../controllers/vehicleController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { vehicleSchema } = require('../utils/validationSchemas');

router.get('/search', searchAvailableVehicles);
router.get('/', getAllVehicles);
router.get('/:id', getVehicleById);

router.post('/', authenticate, authorize('A'), validate(vehicleSchema), createVehicle);
router.put('/:id', authenticate, authorize('A'), validate(vehicleSchema), updateVehicle);
router.patch('/:id/status', authenticate, authorize('A'), updateVehicleStatus);
router.delete('/:id', authenticate, authorize('A'), deleteVehicle);

module.exports = router;
