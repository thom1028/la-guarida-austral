const { Router } = require('express');
const router = Router();
const { 
  createPurchaseOrder, 
  getPurchaseOrders, 
  getPurchaseOrderById,
  updateOrderStatus 
} = require('../controllers/purchaseController');
const { verifyToken } = require('../middleware/authMiddleware');

router.post('/', verifyToken, createPurchaseOrder);

router.get('/', verifyToken, getPurchaseOrders);

router.get('/:id', verifyToken, getPurchaseOrderById);

router.patch('/:id/status', verifyToken, updateOrderStatus);

module.exports = router;