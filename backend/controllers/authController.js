const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const loginEmployee = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Por favor, ingrese correo y contraseña.' });
  }

  try {
    
    const query = `SELECT * FROM employee WHERE email = $1 AND active = TRUE;`;
    const result = await pool.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas o cuenta inactiva.' });
    }

    const employee = result.rows[0];

   
    const isValidPassword = await bcrypt.compare(password, employee.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

   
    const token = jwt.sign(
      { 
        id_employee: employee.id_employee, 
        role: employee.role 
      },
      process.env.JWT_SECRET || 'secreto_super_seguro',
      { expiresIn: '8h' }
    );

    return res.status(200).json({
      message: '¡Login exitoso!',
      token,
      employee: {
        id_employee: employee.id_employee,
        username: employee.username,
        email: employee.email,
        role: employee.role
      }
    });

  } catch (error) {
    console.error('Error en el login:', error.message);
    return res.status(500).json({ error: 'Error interno en el servidor.' });
  }
};

module.exports = {
  loginEmployee
};