const { Router } = require('express');
const router = Router();
const { 
  getPayments, 
  createPayment, 
  updatePaymentStatus 
} = require('../controllers/paymentController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, checkRole(['admin', 'employee']), getPayments);

router.post('/', verifyToken, checkRole(['admin', 'employee']), createPayment);

router.patch('/:id/status', verifyToken, checkRole(['admin']), updatePaymentStatus);

module.exports = router;