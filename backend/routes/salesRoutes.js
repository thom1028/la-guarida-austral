const { Router } = require('express');
const router = Router();
const { 
  getSales, 
  getSaleById, 
  updateShippingStatus, 
  createSale 
} = require('../controllers/salesController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');


router.post('/', verifyToken, checkRole(['client', 'admin']), createSale);

router.get('/', verifyToken, checkRole(['admin', 'warehouse', 'employee']), getSales);
router.get('/:id', verifyToken, checkRole(['admin', 'warehouse', 'employee']), getSaleById);
router.patch('/:id/shipping', verifyToken, checkRole(['admin', 'warehouse']), updateShippingStatus);

module.exports = router;