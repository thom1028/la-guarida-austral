const pool = require('../config/db');


const getPayments = async (req, res) => {
  try {
    const query = `
      SELECT 
        p.id_payment,
        p.order_id,
        co.client_id,
        c.first_name AS client_first_name,
        c.last_name AS client_last_name,
        p.payment_method,
        p.payment_status,
        p.amount,
        p.transaction_date,
        p.transaction_reference
      FROM payment p
      JOIN customer_order co ON p.order_id = co.id_order
      JOIN client c ON co.client_id = c.id_client
      ORDER BY p.transaction_date DESC;
    `;
    const result = await pool.query(query);

    return res.status(200).json({
      total: result.rows.length,
      payments: result.rows
    });
  } catch (error) {
    console.error('Error al listar los pagos:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener los pagos.' });
  }
};


const createPayment = async (req, res) => {
  const { order_id, payment_method, amount, transaction_reference } = req.body;

  if (!order_id || !payment_method || !amount) {
    return res.status(400).json({ error: 'Faltan campos obligatorios (order_id, payment_method, amount).' });
  }

  try {
    
    const orderCheck = await pool.query('SELECT * FROM customer_order WHERE id_order = $1;', [order_id]);
    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'La orden especificada no existe.' });
    }

    
    const insertQuery = `
      INSERT INTO payment (order_id, payment_method, payment_status, amount, transaction_reference)
      VALUES ($1, $2, 'Completed', $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(insertQuery, [order_id, payment_method, amount, transaction_reference || null]);

    
    await pool.query(`UPDATE customer_order SET order_status = 'Paid' WHERE id_order = $1;`, [order_id]);

    return res.status(201).json({
      message: '¡Pago registrado exitosamente!',
      payment: result.rows[0]
    });

  } catch (error) {
    console.error('Error al registrar el pago:', error.message);
    return res.status(500).json({ error: 'Error interno al registrar el pago.' });
  }
};


const updatePaymentStatus = async (req, res) => {
  const { id } = req.params;
  const { payment_status } = req.body;

  const validStatuses = ['Pending', 'Completed', 'Failed', 'Refunded'];
  if (!validStatuses.includes(payment_status)) {
    return res.status(400).json({ 
      error: `Estado no válido. Debe ser uno de: ${validStatuses.join(', ')}` 
    });
  }

  try {
    const query = `
      UPDATE payment
      SET payment_status = $1
      WHERE id_payment = $2
      RETURNING *;
    `;
    const result = await pool.query(query, [payment_status, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pago no encontrado.' });
    }

    return res.status(200).json({
      message: `¡Estado del pago actualizado exitosamente a '${payment_status}'!`,
      payment: result.rows[0]
    });

  } catch (error) {
    console.error('Error al actualizar el estado del pago:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar el pago.' });
  }
};

module.exports = {
  getPayments,
  createPayment,
  updatePaymentStatus
};