const pool = require('../config/db');


const createProvider = async (req, res) => {
  const { business_name, tax_id, email, phone, address } = req.body;

  if (!business_name || !tax_id) {
    return res.status(400).json({ error: 'La Razón Social (business_name) y el RUT (tax_id) son obligatorios.' });
  }

  try {
    const query = `
      INSERT INTO provider (business_name, tax_id, email, phone, address, active)
      VALUES ($1, $2, $3, $4, $5, TRUE)
      RETURNING *;
    `;
    const result = await pool.query(query, [business_name, tax_id, email, phone, address]);

    return res.status(201).json({
      message: '¡Proveedor creado exitosamente!',
      provider: result.rows[0]
    });
  } catch (error) {
    console.error('Error al crear el proveedor:', error.message);
    return res.status(500).json({ error: 'Error interno al registrar el proveedor (¿RUT o correo duplicado?).' });
  }
};


const getProviders = async (req, res) => {
  try {
    const query = `SELECT * FROM provider ORDER BY id_provider ASC;`;
    const result = await pool.query(query);

    return res.status(200).json({
      total: result.rows.length,
      providers: result.rows
    });
  } catch (error) {
    console.error('Error al listar los proveedores:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener los proveedores.' });
  }
};


const getProviderById = async (req, res) => {
  const { id } = req.params;

  try {
    const query = `SELECT * FROM provider WHERE id_provider = $1;`;
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proveedor no encontrado.' });
    }

    return res.status(200).json({ provider: result.rows[0] });
  } catch (error) {
    console.error('Error al obtener el proveedor:', error.message);
    return res.status(500).json({ error: 'Error interno al buscar el proveedor.' });
  }
};


const updateProvider = async (req, res) => {
  const { id } = req.params;
  const { business_name, tax_id, email, phone, address, active } = req.body;

  try {
    const query = `
      UPDATE provider
      SET 
        business_name = COALESCE($1, business_name),
        tax_id = COALESCE($2, tax_id),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        address = COALESCE($5, address),
        active = COALESCE($6, active)
      WHERE id_provider = $7
      RETURNING *;
    `;
    const result = await pool.query(query, [business_name, tax_id, email, phone, address, active, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proveedor no encontrado para actualizar.' });
    }

    return res.status(200).json({
      message: '¡Proveedor actualizado exitosamente!',
      provider: result.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar el proveedor:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar el proveedor.' });
  }
};


const deleteProvider = async (req, res) => {
  const { id } = req.params;
  try {
    
    const result = await pool.query('DELETE FROM provider WHERE id_provider = $1 RETURNING *;', [id]);
    
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'El proveedor no existe en la base de datos o el ID es incorrecto' });
    }
    
    res.json({ message: 'Proveedor eliminado con éxito', deleted: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar proveedor: ' + err.message });
  }
};

module.exports = {
  createProvider,
  getProviders,
  getProviderById,
  updateProvider,
  deleteProvider
};