const { Router } = require('express');
const router = Router();
const { 
  createProvider, 
  getProviders, 
  getProviderById, 
  updateProvider, 
  deleteProvider 
} = require('../controllers/providerController');
const { verifyToken } = require('../middleware/authMiddleware');

router.post('/', verifyToken, createProvider);
router.get('/', verifyToken, getProviders);
router.get('/:id', verifyToken, getProviderById);
router.put('/:id', verifyToken, updateProvider);
router.delete('/:id', verifyToken, deleteProvider);

module.exports = router;