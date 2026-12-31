const express = require('express');
const router = express.Router();
const {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  processPrototypePayment,
  getMyTransactions,
  getAllTransactions,
} = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createOrderSchema,
  verifyPaymentSchema,
  recordPaymentFailureSchema,
  prototypePaymentSchema,
} = require('../utils/validationSchemas');

router.use(authenticate);

router.get('/config', getPaymentConfig);
router.post('/create-order', validate(createOrderSchema), createOrder);
router.post('/verify', validate(verifyPaymentSchema), verifyPayment);
router.post('/record-failure', validate(recordPaymentFailureSchema), recordPaymentFailure);
router.post('/prototype-pay', validate(prototypePaymentSchema), processPrototypePayment);
router.get('/my', authorize('C'), getMyTransactions);
router.get('/', authorize('A'), getAllTransactions);

module.exports = router;
