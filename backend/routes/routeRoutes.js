const express = require('express');
const router = express.Router();
const {
  getAllRoutes,
  getCities,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
} = require('../controllers/routeController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { routeSchema } = require('../utils/validationSchemas');

router.get('/cities', getCities);
router.get('/', getAllRoutes);
router.get('/:id', getRouteById);

router.post('/', authenticate, authorize('A'), validate(routeSchema), createRoute);
router.put('/:id', authenticate, authorize('A'), validate(routeSchema), updateRoute);
router.delete('/:id', authenticate, authorize('A'), deleteRoute);

module.exports = router;
