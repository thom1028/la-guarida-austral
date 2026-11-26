const db = require('../config/db');

// Obtener todos los productos desde PostgreSQL
const getProducts = async (req, res) => {
  try {
    const query = `
      SELECT 
        c.id_collectible AS id, 
        c.product_name AS name, 
        c.description, 
        c.base_price AS price, 
        i.stock_quantity AS stock, 
        c.product_type AS category
      FROM collectible c
      LEFT JOIN inventory i ON c.id_collectible = i.collectible_id
      WHERE c.active = TRUE
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ error: 'Error al obtener productos' });
  }
};

// Obtener un producto por ID desde PostgreSQL
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        c.id_collectible AS id, 
        c.product_name AS name, 
        c.description, 
        c.base_price AS price, 
        i.stock_quantity AS stock, 
        c.product_type AS category
      FROM collectible c
      LEFT JOIN inventory i ON c.id_collectible = i.collectible_id
      WHERE c.id_collectible = $1 AND c.active = TRUE
    `;
    
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al obtener el producto:', error);
    res.status(500).json({ error: 'Error al obtener el producto' });
  }
};


const createCollectible = async (req, res) => {
  
  const product_name = req.body.product_name || req.body.name;
  const { description, product_type, franchise_id, base_price, stock_quantity, minimum_stock } = req.body;

  try {
    
    if (!product_name) {
      return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
    }

    
    const collectibleQuery = `
      INSERT INTO collectible (product_name, description, product_type, franchise_id, base_price, active)
      VALUES ($1, $2, $3, $4, $5, TRUE)
      RETURNING *;
    `;
    
    const collectibleValues = [
      product_name, 
      description || 'Coleccionable oficial de La Guarida Austral', 
      product_type || 'General', 
      franchise_id || 1, 
      base_price || 0
    ];
    
    const collectibleResult = await db.query(collectibleQuery, collectibleValues);
    const newCollectible = collectibleResult.rows[0];

    
    const inventoryQuery = `
      INSERT INTO inventory (collectible_id, stock_quantity, minimum_stock)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    
    const initialStock = stock_quantity !== undefined ? Number(stock_quantity) : (req.body.stock !== undefined ? Number(req.body.stock) : 0);
    const inventoryValues = [newCollectible.id_collectible, initialStock, minimum_stock || 2];
    
    const inventoryResult = await db.query(inventoryQuery, inventoryValues);

    
    return res.status(201).json({
      message: 'Coleccionable creado con éxito',
      product: {
        ...newCollectible,
        stock: inventoryResult.rows[0].stock_quantity
      }
    });

  } catch (error) {
    console.error('Error detallado al crear el coleccionable:', error.message);
    return res.status(500).json({ error: 'Error en BD: ' + error.message });
  }
};

const updateCollectible = async (req, res) => {
  const { id } = req.params; 
  const { product_name, description, product_type, franchise_id, base_price, stock, minimum_stock } = req.body;

  try {
    
    const collectibleQuery = `
      UPDATE collectible 
      SET product_name = COALESCE($1, product_name),
          description = COALESCE($2, description),
          product_type = COALESCE($3, product_type),
          franchise_id = COALESCE($4, franchise_id),
          base_price = COALESCE($5, base_price)
      WHERE id_collectible = $6 AND active = TRUE
      RETURNING *;
    `;
    const collectibleValues = [product_name, description, product_type, franchise_id, base_price, id];
    const collectibleResult = await db.query(collectibleQuery, collectibleValues);

    if (collectibleResult.rows.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    
    const newStock = stock !== undefined ? stock : req.body.stock_quantity;
    
    if (newStock !== undefined || minimum_stock !== undefined) {
      const inventoryQuery = `
        UPDATE inventory 
        SET stock_quantity = COALESCE($1, stock_quantity),
            minimum_stock = COALESCE($2, minimum_stock)
        WHERE collectible_id = $3
        RETURNING *;
      `;
      const inventoryValues = [newStock, minimum_stock, id];
      await db.query(inventoryQuery, inventoryValues);
    }

    return res.json({
      message: '¡Producto e inventario actualizados con éxito en PostgreSQL!',
      collectible: collectibleResult.rows[0]
    });

  } catch (error) {
    console.error('Error al actualizar coleccionable:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar el producto.' });
  }
};


const deleteCollectible = async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      UPDATE collectible 
      SET active = FALSE 
      WHERE id_collectible = $1 AND active = TRUE
      RETURNING *;
    `;
    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado o ya eliminado' });
    }

    res.json({ message: 'Coleccionable desactivado con éxito' });
  } catch (error) {
    console.error('Error al eliminar el producto:', error);
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
};














module.exports = { getProducts, getProductById, createCollectible, updateCollectible, deleteCollectible };