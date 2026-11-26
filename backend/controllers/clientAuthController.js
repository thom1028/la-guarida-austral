const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


const registerClient = async (req, res) => {
  const { username, email, password, first_name, last_name } = req.body;

  if (!username || !email || !password || !first_name || !last_name) {
    return res.status(400).json({ error: 'Faltan campos obligatorios para el registro.' });
  }

  try {
    
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const query = `
      INSERT INTO client (username, email, password_hash, first_name, last_name)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id_client, username, email, first_name, last_name, registration_date;
    `;
    const values = [username, email, password_hash, first_name, last_name];
    const result = await pool.query(query, values);

    return res.status(201).json({
      message: '¡Cliente registrado exitosamente en La Guarida Austral!',
      client: result.rows[0]
    });

  } catch (error) {
    console.error('Error al registrar cliente:', error.message);
    if (error.code === '23505') { // Código de violación de restricción UNIQUE en PostgreSQL
      return res.status(400).json({ error: 'El correo electrónico o el nombre de usuario ya están registrados.' });
    }
    return res.status(500).json({ error: 'Error interno al registrar el cliente.' });
  }
};

const loginClient = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Por favor, ingresa tu correo y contraseña.' });
  }

  try {
    
    let query = `SELECT id_client AS id, username, email, password_hash, first_name, last_name, 'client' AS role FROM client WHERE email = $1;`;
    let result = await pool.query(query, [email]);
    let userRecord = result.rows[0];
    let role = 'client';

    
    if (!userRecord) {
      query = `SELECT id_employee AS id, username, email, password_hash, first_name, last_name, role FROM employee WHERE email = $1;`;
      result = await pool.query(query, [email]);
      userRecord = result.rows[0];
      
      role = userRecord ? (userRecord.role ? userRecord.role.toLowerCase() : 'employee') : null;
    }

    
    if (!userRecord) {
      return res.status(401).json({ error: 'Credenciales inválidas o cuenta no registrada.' });
    }

    
    const isPasswordValid = await bcrypt.compare(password, userRecord.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Contraseña incorrecta.' });
    }

   
    const token = jwt.sign(
      { id: userRecord.id, email: userRecord.email, role },
      process.env.JWT_SECRET || 'tu_secreto_jwt_super_seguro',
      { expiresIn: '8h' }
    );

    
    return res.status(200).json({
      message: '¡Inicio de sesión exitoso!',
      token,
      client: {
        id: userRecord.id,
        username: userRecord.username,
        email: userRecord.email,
        first_name: userRecord.first_name,
        last_name: userRecord.last_name,
        role: role.toLowerCase() 
      }
    });

  } catch (error) {
    console.error('Error en el login:', error.message);
    return res.status(500).json({ error: 'Error interno al iniciar sesión.' });
  }
};

module.exports = {
  registerClient,
  loginClient
};