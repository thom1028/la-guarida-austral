const pool = require('../config/db');


getCatalogProducts = async (req, res) => {
  const { franchise_id, product_type, search } = req.query;

  try {
    let query = `
      SELECT 
        col.id_collectible,
        col.product_name,
        col.description,
        col.product_type,
        col.base_price,
        f.id_franchise,
        f.franchise_name,
        COALESCE(i.stock_quantity, 0) AS stock_quantity,
        i.minimum_stock
      FROM collectible col
      JOIN franchise f ON col.franchise_id = f.id_franchise
      LEFT JOIN inventory i ON col.id_collectible = i.collectible_id
      WHERE col.active = TRUE
    `;

    const queryParams = [];
    let paramIndex = 1;

    
    if (franchise_id) {
      query += ` AND col.franchise_id = $${paramIndex}`;
      queryParams.push(franchise_id);
      paramIndex++;
    }

    if (product_type) {
      query += ` AND col.product_type ILIKE $${paramIndex}`;
      queryParams.push(`%${product_type}%`);
      paramIndex++;
    }

    if (search) {
      query += ` AND (col.product_name ILIKE $${paramIndex} OR col.description ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY col.product_name ASC;`;

    const result = await pool.query(query, queryParams);

    return res.status(200).json({
      total: result.rows.length,
      products: result.rows
    });

  } catch (error) {
    console.error('Error al obtener el catálogo:', error.message);
    return res.status(500).json({ error: 'Error interno al cargar el catálogo de productos.' });
  }
};


const getProductById = async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT 
        col.id_collectible,
        col.product_name,
        col.description,
        col.product_type,
        col.base_price,
        f.id_franchise,
        f.franchise_name,
        d.company_name AS distributor_name,
        COALESCE(i.stock_quantity, 0) AS stock_quantity,
        COALESCE(i.reserved_quantity, 0) AS reserved_quantity
      FROM collectible col
      JOIN franchise f ON col.franchise_id = f.id_franchise
      JOIN distributor d ON f.distributor_id = d.id_distributor
      LEFT JOIN inventory i ON col.id_collectible = i.collectible_id
      WHERE col.id_collectible = $1 AND col.active = TRUE;
    `;
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Coleccionable no encontrado o no disponible.' });
    }

    return res.status(200).json({
      product: result.rows[0]
    });

  } catch (error) {
    console.error('Error al obtener el detalle del producto:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener el producto.' });
  }
};

module.exports = {
  getCatalogProducts,
  getProductById
};