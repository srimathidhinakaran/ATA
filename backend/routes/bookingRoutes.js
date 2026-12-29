const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookingById,
  allotDriver,
  completeBooking,
  cancelBooking,
  getTicketDetails,
} = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createBookingSchema, allotDriverSchema } = require('../utils/validationSchemas');

router.use(authenticate);

// Customer routes
router.post('/', authorize('C'), validate(createBookingSchema), createBooking);
router.get('/my', authorize('C'), getMyBookings);

// Admin routes
router.get('/', authorize('A'), getAllBookings);
router.post('/:id/allot-driver', authorize('A'), validate(allotDriverSchema), allotDriver);
router.post('/:id/complete', authorize('A'), completeBooking);

// Shared (ownership checked in controller)
router.get('/:id/ticket', getTicketDetails);
router.get('/:id', getBookingById);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
