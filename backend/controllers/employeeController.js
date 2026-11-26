const pool = require('../config/db');
const bcrypt = require('bcrypt');


const getEmployees = async (req, res) => {
  try {
    const query = `
      SELECT id_employee, username, email, first_name, last_name, hire_date, active 
      FROM employee 
      ORDER BY id_employee ASC;
    `;
    const result = await pool.query(query);

    return res.status(200).json({
      total: result.rows.length,
      employees: result.rows
    });
  } catch (error) {
    console.error('Error al listar los empleados:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener los empleados.' });
  }
};


const getEmployeeById = async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT id_employee, username, email, first_name, last_name, hire_date, active 
      FROM employee 
      WHERE id_employee = $1;
    `;
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Empleado no encontrado.' });
    }

    return res.status(200).json({ employee: result.rows[0] });
  } catch (error) {
    console.error('Error al obtener el empleado:', error.message);
    return res.status(500).json({ error: 'Error interno al buscar el empleado.' });
  }
};


const createEmployee = async (req, res) => {
  const { username, email, password, first_name, last_name, hire_date } = req.body;

  if (!username || !email || !password || !first_name || !last_name) {
    return res.status(400).json({ error: 'Faltan campos obligatorios para registrar al empleado.' });
  }

  try {
    
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const query = `
      INSERT INTO employee (username, email, password_hash, first_name, last_name, hire_date, active)
      VALUES ($1, $2, $3, $4, $5, $6, TRUE)
      RETURNING id_employee, username, email, first_name, last_name, hire_date, active;
    `;
    const result = await pool.query(query, [
      username, 
      email, 
      password_hash, 
      first_name, 
      last_name, 
      hire_date || new Date()
    ]);

    return res.status(201).json({
      message: '¡Empleado registrado exitosamente!',
      employee: result.rows[0]
    });
  } catch (error) {
    console.error('Error al registrar el empleado:', error.message);
    return res.status(500).json({ error: 'Error interno al registrar el empleado (¿Correo o username ya existen?).' });
  }
};


const updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { username, email, first_name, last_name, active } = req.body;

  try {
    const query = `
      UPDATE employee
      SET 
        username = COALESCE($1, username),
        email = COALESCE($2, email),
        first_name = COALESCE($3, first_name),
        last_name = COALESCE($4, last_name),
        active = COALESCE($5, active)
      WHERE id_employee = $6
      RETURNING id_employee, username, email, first_name, last_name, hire_date, active;
    `;
    const result = await pool.query(query, [username, email, first_name, last_name, active, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Empleado no encontrado para actualizar.' });
    }

    return res.status(200).json({
      message: '¡Empleado actualizado exitosamente!',
      employee: result.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar el empleado:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar el empleado.' });
  }
};


const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM employee WHERE id_employee = $1 RETURNING *;', [id]);
    
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Empleado no encontrado en la base de datos' });
    }
    
    res.json({ message: 'Empleado eliminado con éxito' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar empleado: ' + err.message });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee
};