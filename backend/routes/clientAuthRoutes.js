const { Router } = require('express');
const router = Router();
const { 
  registerClient, 
  loginClient 
} = require('../controllers/clientAuthController');


router.post('/register', registerClient);


router.post('/login', loginClient);

module.exports = router;