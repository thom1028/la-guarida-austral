const jwt = require('jsonwebtoken');

// 1. Verificar que el token JWT sea válido
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
  }

  const token = authHeader.split(' ')[1]; // Formato: Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Token mal formado.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secreto_super_seguro');
    req.employee = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};


const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.employee || !allowedRoles.includes(req.employee.role)) {
      return res.status(403).json({ 
        error: 'Acceso prohibido. No cuentas con los privilegios necesarios para realizar esta acción.' 
      });
    }
    next();
  };
};

module.exports = {
  verifyToken,
  checkRole
};