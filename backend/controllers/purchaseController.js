const pool = require('../config/db');


const createPurchaseOrder = async (req, res) => {
  const { provider_id, expected_date, items } = req.body; // items: [{ collectible_id, quantity, unit_cost }]

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'La orden de compra debe contener al menos un producto.' });
  }

  const clientDb = await pool.connect();

  try {
    await clientDb.query('BEGIN');

    // 1. Insertar la orden de compra principal en estado 'Pending'
    const poQuery = `
      INSERT INTO purchase_order (provider_id, expected_date, purchase_status)
      VALUES ($1, $2, 'Pending')
      RETURNING id_purchase_order, order_date, expected_date, purchase_status;
    `;
    const poResult = await clientDb.query(poQuery, [provider_id, expected_date || null]);
    const purchaseOrderId = poResult.rows[0].id_purchase_order;

    
    for (const item of items) {
      const { collectible_id, quantity, unit_cost } = item;

      const detailQuery = `
        INSERT INTO purchase_order_detail (purchase_order_id, collectible_id, quantity, unit_cost)
        VALUES ($1, $2, $3, $4);
      `;
      await clientDb.query(detailQuery, [purchaseOrderId, collectible_id, quantity, unit_cost]);
    }

    await clientDb.query('COMMIT');

    return res.status(201).json({
      message: '¡Orden de compra creada exitosamente (Pendiente de recepción)!',
      purchase_order: {
        id_purchase_order: purchaseOrderId,
        provider_id,
        expected_date,
        purchase_status: 'Pending',
        items
      }
    });

  } catch (error) {
    await clientDb.query('ROLLBACK');
    console.error('Error al crear la orden de compra:', error.message);
    return res.status(400).json({ error: error.message });
  } finally {
    clientDb.release();
  }
};

// 2. Listar todas las órdenes de compra con info del proveedor
const getPurchaseOrders = async (req, res) => {
  try {
    const query = `
      SELECT 
        po.id_purchase_order,
        po.provider_id,
        p.business_name AS provider_name,
        po.order_date,
        po.expected_date,
        po.purchase_status
      FROM purchase_order po
      JOIN provider p ON po.provider_id = p.id_provider
      ORDER BY po.order_date DESC;
    `;
    const result = await pool.query(query);

    return res.status(200).json({
      total: result.rows.length,
      purchase_orders: result.rows
    });
  } catch (error) {
    console.error('Error al listar las órdenes de compra:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener las órdenes de compra.' });
  }
};


const getPurchaseOrderById = async (req, res) => {
  const { id } = req.params;

  try {
    const poQuery = `
      SELECT 
        po.id_purchase_order,
        po.provider_id,
        p.business_name AS provider_name,
        p.email AS provider_email,
        po.order_date,
        po.expected_date,
        po.purchase_status
      FROM purchase_order po
      JOIN provider p ON po.provider_id = p.id_provider
      WHERE po.id_purchase_order = $1;
    `;
    const poResult = await pool.query(poQuery, [id]);

    if (poResult.rows.length === 0) {
      return res.status(404).json({ error: 'Orden de compra no encontrada.' });
    }

    const detailsQuery = `
      SELECT 
        pod.id_purchase_detail,
        pod.collectible_id,
        c.name AS collectible_name,
        pod.quantity,
        pod.unit_cost,
        pod.subtotal
      FROM purchase_order_detail pod
      JOIN collectible c ON pod.collectible_id = c.id_collectible
      WHERE pod.purchase_order_id = $1;
    `;
    const detailsResult = await pool.query(detailsQuery, [id]);

    return res.status(200).json({
      purchase_order: poResult.rows[0],
      items: detailsResult.rows
    });

  } catch (error) {
    console.error('Error al obtener la orden de compra:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener el detalle de la orden.' });
  }
};


const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { purchase_status } = req.body; 

  if (!['Pending', 'Received', 'Cancelled'].includes(purchase_status)) {
    return res.status(400).json({ error: 'Estado de orden no válido. Debe ser Pending, Received o Cancelled.' });
  }

  const clientDb = await pool.connect();

  try {
    await clientDb.query('BEGIN');

    
    const checkQuery = `SELECT purchase_status FROM purchase_order WHERE id_purchase_order = $1 FOR UPDATE;`;
    const checkResult = await clientDb.query(checkQuery, [id]);

    if (checkResult.rows.length === 0) {
      await clientDb.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden de compra no encontrada.' });
    }

    const currentStatus = checkResult.rows[0].purchase_status;

    
    if (currentStatus === 'Received' && purchase_status === 'Received') {
      await clientDb.query('ROLLBACK');
      return res.status(400).json({ error: 'Esta orden de compra ya fue recibida anteriormente y su stock ya fue aplicado.' });
    }

    
    const updatePoQuery = `
      UPDATE purchase_order
      SET purchase_status = $1
      WHERE id_purchase_order = $2
      RETURNING id_purchase_order, order_date, expected_date, purchase_status;
    `;
    const updatedPoResult = await clientDb.query(updatePoQuery, [purchase_status, id]);

    
    if (purchase_status === 'Received' && currentStatus !== 'Received') {
      const detailsQuery = `
        SELECT collectible_id, quantity 
        FROM purchase_order_detail 
        WHERE purchase_order_id = $1;
      `;
      const detailsResult = await clientDb.query(detailsQuery, [id]);

      for (const item of detailsResult.rows) {
        const updateStockQuery = `
          UPDATE inventory
          SET stock_quantity = stock_quantity + $1, last_updated = CURRENT_TIMESTAMP
          WHERE collectible_id = $2;
        `;
        await clientDb.query(updateStockQuery, [item.quantity, item.collectible_id]);
      }
    }

    await clientDb.query('COMMIT');

    return res.status(200).json({
      message: `¡Orden de compra actualizada a '${purchase_status}' y stock abastecido exitosamente!`,
      purchase_order: updatedPoResult.rows[0]
    });

  } catch (error) {
    await clientDb.query('ROLLBACK');
    console.error('Error al actualizar el estado de la orden:', error.message);
    return res.status(400).json({ error: error.message });
  } finally {
    clientDb.release();
  }
};

module.exports = {
  createPurchaseOrder,
  getPurchaseOrders,
  getPurchaseOrderById,
  updateOrderStatus
};