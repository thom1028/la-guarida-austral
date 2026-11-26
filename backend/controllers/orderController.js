const pool = require('../config/db');

const createOrder = async (req, res) => {
  const { items } = req.body; 
  const clientId = req.client.id; 

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'El carrito está vacío o no se enviaron items.' });
  }

  const clientDb = await pool.connect();

  try {
    await clientDb.query('BEGIN');

    
    const orderQuery = `
      INSERT INTO customer_order (client_id, order_status)
      VALUES ($1, 'Pending')
      RETURNING id_order, order_date, order_status;
    `;
    const orderResult = await clientDb.query(orderQuery, [clientId]);
    const newOrder = orderResult.rows[0];
    const orderId = newOrder.id_order;

    
    for (const item of items) {
      const { collectible_id, quantity, unit_price } = item;

      
      const stockCheckQuery = `
        SELECT stock_quantity FROM inventory WHERE collectible_id = $1 FOR UPDATE;
      `;
      const stockResult = await clientDb.query(stockCheckQuery, [collectible_id]);

      if (stockResult.rows.length === 0) {
        throw new Error(`El producto con ID ${collectible_id} no existe en el inventario.`);
      }

      const currentStock = stockResult.rows[0].stock_quantity;

      if (currentStock < quantity) {
        throw new Error(`Stock insuficiente para el producto ID ${collectible_id}. Disponible: ${currentStock}, Solicitado: ${quantity}`);
      }

      
      const detailQuery = `
        INSERT INTO order_detail (order_id, collectible_id, quantity, unit_price)
        VALUES ($1, $2, $3, $4);
      `;
      await clientDb.query(detailQuery, [orderId, collectible_id, quantity, unit_price]);

      
      const updateInventoryQuery = `
        UPDATE inventory
        SET stock_quantity = stock_quantity - $1, last_updated = CURRENT_TIMESTAMP
        WHERE collectible_id = $2;
      `;
      await clientDb.query(updateInventoryQuery, [quantity, collectible_id]);
    }

    await clientDb.query('COMMIT');

    return res.status(201).json({
      message: '¡Orden de compra creada exitosamente y stock actualizado!',
      order: {
        id_order: orderId,
        client_id: clientId,
        items
      }
    });

  } catch (error) {
    await clientDb.query('ROLLBACK');
    console.error('Error al procesar la orden (Rollback ejecutado):', error.message);
    return res.status(400).json({ error: error.message });
  } finally {
    clientDb.release();
  }
};



const getClientOrders = async (req, res) => {
  const clientId = req.client.id; 

  try {
    const query = `
      SELECT 
        O.id_order, 
        O.order_date, 
        O.order_status,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id_order_detail', OD.id_order_detail,
              'collectible_id', OD.collectible_id,
              'quantity', OD.quantity,
              'unit_price', OD.unit_price,
              'subtotal', OD.subtotal
            )
          ) FILTER (WHERE OD.id_order_detail IS NOT NULL), 
          '[]'
        ) AS items
      FROM customer_order O
      LEFT JOIN order_detail OD ON O.id_order = OD.order_id
      WHERE O.client_id = $1
      GROUP BY O.id_order
      ORDER BY O.order_date DESC;
    `;

    const result = await pool.query(query, [clientId]);

    return res.status(200).json({
      success: true,
      orders: result.rows
    });

  } catch (error) {
    console.error('Error al obtener el historial de órdenes:', error.message);
    return res.status(500).json({ error: 'Error interno del servidor al obtener las órdenes.' });
  }
};


const registerPayment = async (req, res) => {
  const { order_id, payment_method, amount, transaction_reference } = req.body;

  try {
    
    const orderCheck = await pool.query('SELECT * FROM customer_order WHERE id_order = $1', [order_id]);
    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'La orden especificada no existe.' });
    }

    const query = `
      INSERT INTO payment (order_id, payment_method, payment_status, amount, transaction_reference)
      VALUES ($1, $2, 'Completed', $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(query, [order_id, payment_method, amount, transaction_reference]);

    
    await pool.query(`UPDATE customer_order SET order_status = 'Processing' WHERE id_order = $1`, [order_id]);

    return res.status(201).json({
      message: '¡Pago registrado exitosamente y orden en proceso!',
      payment: result.rows[0]
    });

  } catch (error) {
    console.error('Error al registrar el pago:', error.message);
    return res.status(500).json({ error: 'Error interno al registrar el pago.' });
  }
};


const getAllOrdersForAdmin = async (req, res) => {
  try {
    const query = `
      SELECT 
        O.id_order,
        O.order_date,
        O.order_status,
        C.first_name || ' ' || C.last_name AS client_name,
        D.shipping_address,
        D.delivery_status,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id_order_detail', OD.id_order_detail,
              'collectible_id', OD.collectible_id,
              'quantity', OD.quantity,
              'unit_price', OD.unit_price,
              'subtotal', OD.subtotal
            )
          ) FILTER (WHERE OD.id_order_detail IS NOT NULL),
          '[]'
        ) AS items,
        (SELECT SUM(subtotal) FROM order_detail WHERE order_id = O.id_order) AS total
      FROM customer_order O
      JOIN client C ON O.client_id = C.id_client
      LEFT JOIN delivery D ON O.id_order = D.order_id
      LEFT JOIN order_detail OD ON O.id_order = OD.order_id
      GROUP BY O.id_order, C.first_name, C.last_name, D.shipping_address, D.delivery_status
      ORDER BY O.order_date DESC;
    `;

    const result = await pool.query(query);

   
    return res.status(200).json(result.rows);

  } catch (error) {
    console.error('Error al obtener los despachos para el admin:', error.message);
    return res.status(500).json({ error: 'Error interno del servidor al obtener los despachos.' });
  }
};


const registerDelivery = async (req, res) => {
  const { order_id, shipping_address, tracking_number } = req.body;

  try {
    const orderCheck = await pool.query('SELECT * FROM customer_order WHERE id_order = $1', [order_id]);
    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'La orden especificada no existe.' });
    }

    const query = `
      INSERT INTO delivery (order_id, tracking_number, delivery_status, shipping_address, dispatch_date)
      VALUES ($1, $2, 'Dispatched', $3, CURRENT_TIMESTAMP)
      RETURNING *;
    `;
    const result = await pool.query(query, [order_id, tracking_number, shipping_address]);

    
    await pool.query(`UPDATE customer_order SET order_status = 'Shipped' WHERE id_order = $1`, [order_id]);

    return res.status(201).json({
      message: '¡Envío registrado y orden despachada!',
      delivery: result.rows[0]
    });

  } catch (error) {
    console.error('Error al registrar el envío:', error.message);
    return res.status(500).json({ error: 'Error interno al registrar el envío.' });
  }
};

const updateDeliveryStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; 

  try {
    const query = `
      UPDATE delivery 
      SET delivery_status = $1 
      WHERE order_id = $2
      RETURNING *;
    `;
    const result = await pool.query(query, [status, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No se encontró el registro de envío para esta orden.' });
    }

    
    await pool.query(`UPDATE customer_order SET order_status = $1 WHERE id_order = $2`, [status, id]);

    return res.status(200).json({
      message: 'Estado de despacho actualizado con éxito',
      delivery: result.rows[0]
    });

  } catch (error) {
    console.error('Error al actualizar el estado del envío:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar el estado.' });
  }
};

module.exports = {
  createOrder,
  getClientOrders,
  registerPayment,
  updateDeliveryStatus,
  registerDelivery,
  getAllOrdersForAdmin
};





