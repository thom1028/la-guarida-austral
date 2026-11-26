const { Router } = require('express');
const router = Router();
const { 
  createOrder, 
  getClientOrders, 
  registerPayment,
  getAllOrdersForAdmin,
  updateDeliveryStatus,
  registerDelivery 
} = require('../controllers/orderController');
const { verifyToken } = require('../middleware/authMiddleware');

router.post('/', verifyToken, createOrder);
router.get('/', verifyToken, getClientOrders);
router.get('/admin', verifyToken, getAllOrdersForAdmin);

router.post('/payment', verifyToken, registerPayment);
router.post('/delivery', verifyToken, registerDelivery);
router.put('/:id', verifyToken, updateDeliveryStatus);
module.exports = router;