const pool = require('../config/db'); 


const calculateShippingByDistance = (distance_km) => {
  const baseRate = 500; 
  return Number(distance_km || 0) * baseRate;
};


const createSale = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { items, distance_km, shipping_address, payment_method, tracking_number } = req.body;
    const userId = req.user?.id || req.user?.userId || req.user?.id_client || 1;

    if (!items || items.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'La venta debe incluir al menos un producto.' });
    }

    const shippingCost = calculateShippingByDistance ? calculateShippingByDistance(distance_km || 0) : 0;
    
    let productsTotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const stockQuery = `
        SELECT c.id_collectible AS id, i.stock_quantity AS stock, c.base_price AS price, c.product_name AS name
        FROM collectible c
        JOIN inventory i ON c.id_collectible = i.collectible_id
        WHERE c.id_collectible = $1 FOR UPDATE
      `;
      const stockResult = await client.query(stockQuery, [item.product_id]);

      if (stockResult.rows.length === 0) {
        throw new Error(`El producto con ID ${item.product_id} no existe.`);
      }

      const product = stockResult.rows[0];

      if (product.stock < item.quantity) {
        throw new Error(`Stock insuficiente para el producto: ${product.name}. Stock disponible: ${product.stock}`);
      }

      const unitPrice = Number(product.price);
      productsTotal += unitPrice * item.quantity;

      validatedItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unitPrice
      });
    }

    const totalAmount = productsTotal + shippingCost;

   
    const orderInsertQuery = `
      INSERT INTO customer_order (client_id, order_status)
      VALUES ($1, 'Completed')
      RETURNING id_order;
    `;
    const orderResult = await client.query(orderInsertQuery, [userId]);
    const orderId = orderResult.rows[0].id_order;

    
    for (const item of validatedItems) {
      const detailQuery = `
        INSERT INTO order_detail (order_id, collectible_id, quantity, unit_price)
        VALUES ($1, $2, $3, $4)
      `;
      await client.query(detailQuery, [orderId, item.product_id, item.quantity, item.unit_price]);

      const updateInventoryQuery = `
        UPDATE inventory 
        SET stock_quantity = stock_quantity - $1 
        WHERE collectible_id = $2;
      `;
      await client.query(updateInventoryQuery, [item.quantity, item.product_id]);
    }

    
    const paymentQuery = `
      INSERT INTO payment (order_id, payment_method, payment_status, amount, transaction_reference)
      VALUES ($1, $2, 'Completed', $3, $4);
    `;
    await client.query(paymentQuery, [
      orderId, 
      payment_method || 'Transferencia Bancaria', 
      totalAmount,
      'REF-' + Date.now()
    ]);

    
    const deliveryQuery = `
      INSERT INTO delivery (order_id, tracking_number, delivery_status, shipping_address, dispatch_date)
      VALUES ($1, $2, 'Pending', $3, NOW());
    `;
    await client.query(deliveryQuery, [
      orderId,
      tracking_number || 'TRK-' + Math.floor(100000 + Math.random() * 900000),
      shipping_address || 'Retiro en Sucursal / Región de Los Lagos'
    ]);

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Venta y despacho registrados con éxito',
      sale_id: orderId,
      total_amount: totalAmount,
      shipping_cost: shippingCost
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al registrar la venta:', error.message);
    return res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};
    


const getSales = async (req, res) => {
  console.log("👉 ¡Llegó una petición para obtener las ventas desde el frontend!");
  try {
    const result = await pool.query(`
      SELECT 
        o.id_order AS id,
        o.client_id,
        COALESCE(c.username, 'Cliente #' || o.client_id) AS client_name,
        COALESCE(p.amount, SUM(d.subtotal), 0) AS total,
        o.order_date AS date,
        o.order_status AS status,
        COALESCE(p.payment_method, 'Transferencia Bancaria') AS payment_method
      FROM customer_order o
      LEFT JOIN client c ON o.client_id = c.id_client
      LEFT JOIN order_detail d ON o.id_order = d.order_id
      LEFT JOIN payment p ON o.id_order = p.order_id
      GROUP BY o.id_order, o.client_id, c.username, p.amount, o.order_date, o.order_status, p.payment_method
      ORDER BY o.id_order DESC;
    `);
    
    return res.status(200).json(result.rows);
  } catch (err) {
    console.error('Error al obtener las ventas:', err.message);
    return res.status(500).json({ error: 'Error al obtener las ventas: ' + err.message });
  }
};


const getSaleById = async (req, res) => {
  try {
    const { id } = req.params;
    const orderResult = await pool.query('SELECT * FROM customer_order WHERE id_order = $1', [id]);
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    const detailResult = await pool.query('SELECT * FROM order_detail WHERE order_id = $1', [id]);

    return res.json({
      order: orderResult.rows[0],
      items: detailResult.rows
    });
  } catch (error) {
    console.error('Error al obtener la venta:', error.message);
    return res.status(500).json({ error: error.message });
  }
};


const updateShippingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { order_status } = req.body;

    const result = await pool.query(
      'UPDATE customer_order SET order_status = $1 WHERE id_order = $2 RETURNING *',
      [order_status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    return res.json({ message: 'Estado actualizado con éxito', order: result.rows[0] });
  } catch (error) {
    console.error('Error al actualizar estado:', error.message);
    return res.status(500).json({ error: error.message });
  }
};


module.exports = {
  createSale,
  getSales,
  getSaleById,
  updateShippingStatus
};