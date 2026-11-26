const { Router } = require('express');
const router = Router();
const { verifyToken } = require('../middleware/authMiddleware');


router.get('/perfil', verifyToken, (req, res) => {
  res.json({
    message: 'Acceso concedido a ruta protegida',
    clientData: req.client
  });
});

module.exports = router;