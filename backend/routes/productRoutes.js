const { Router } = require('express');
const router = Router();
const { 
  getProducts, 
  getProductById, 
  createCollectible, 
  updateCollectible, 
  deleteCollectible 
} = require('../controllers/productController');

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', createCollectible);
router.put('/:id', updateCollectible);      
router.delete('/:id', deleteCollectible);    

module.exports = router;