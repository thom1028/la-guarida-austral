const { Router } = require('express');
const router = Router();
const { loginEmployee } = require('../controllers/authController');

router.post('/login', loginEmployee);

module.exports = router;