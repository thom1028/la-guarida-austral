const path = require('path');
const { syncSteamCatalog } = require(path.join(__dirname, '../services/steamService.js'));
const pool = require(path.join(__dirname, '../config/db.js'));

const triggerSteamSync = async (req, res) => {
  try {
    const result = await syncSteamCatalog();
    return res.status(200).json({
      message: '¡Sincronización con la API de Steam completada con éxito!',
      newProductsAdded: result.synced
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};


const getSteamCatalogFiltered = async (req, res) => {
  const { search, min_price, max_price, sort = 'ASC', page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT id_collectible, product_name, description, product_type, base_price, active
      FROM collectible
      WHERE product_type = 'Juego Digital' AND active = TRUE
    `;
    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND product_name ILIKE $${paramIndex}`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (min_price) {
      query += ` AND base_price >= $${paramIndex}`;
      queryParams.push(min_price);
      paramIndex++;
    }

    if (max_price) {
      query += ` AND base_price <= $${paramIndex}`;
      queryParams.push(max_price);
      paramIndex++;
    }

   
    const sortOrder = sort.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    query += ` ORDER BY base_price ${sortOrder} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    return res.status(200).json({
      page: Number(page),
      limit: Number(limit),
      total: result.rows.length,
      games: result.rows
    });

  } catch (error) {
    console.error('Error al consultar el catálogo filtrado:', error.message);
    return res.status(500).json({ error: 'Error interno al consultar los juegos.' });
  }
};

module.exports = {
  triggerSteamSync,
  getSteamCatalogFiltered
};