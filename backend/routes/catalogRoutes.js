const { Router } = require('express');
const router = Router();
const { 
  getCatalogProducts, 
  getProductById 
} = require('../controllers/catalogController');


router.get('/', getCatalogProducts);


router.get('/:id', getProductById);

module.exports = router;