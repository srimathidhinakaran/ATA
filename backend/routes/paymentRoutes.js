const express = require('express');
const router = express.Router();
const {
  getDemoCards,
  processPayment,
  getMyTransactions,
  getAllTransactions,
} = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { processPaymentSchema } = require('../utils/validationSchemas');

router.use(authenticate);

router.get('/demo-cards', getDemoCards);
router.post('/process', validate(processPaymentSchema), processPayment);
router.get('/my', authorize('C'), getMyTransactions);
router.get('/', authorize('A'), getAllTransactions);

module.exports = router;
