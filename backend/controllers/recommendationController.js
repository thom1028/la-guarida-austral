const pool = require('../config/db');


const getRecommendations = async (req, res) => {
  try {
    const query = `
      SELECT 
        r.id_recommendation,
        col.id_collectible,
        col.product_name AS collectible_name,
        t.title_name,
        dp.predicted_demand,
        dp.confidence_score,
        r.recommended_quantity,
        r.estimated_profit,
        r.recommendation_status,
        r.recommendation_date
      FROM recommendation r
      JOIN demand_prediction dp ON r.prediction_id = dp.id_prediction
      JOIN title t ON dp.title_id = t.id_title
      JOIN collectible col ON r.collectible_id = col.id_collectible
      ORDER BY r.recommendation_date DESC;
    `;
    const result = await pool.query(query);

    return res.status(200).json({
      total: result.rows.length,
      recommendations: result.rows
    });
  } catch (error) {
    console.error('Error al obtener las recomendaciones:', error.message);
    return res.status(500).json({ error: 'Error interno al obtener las recomendaciones de stock.' });
  }
};


const createPredictionRecommendation = async (req, res) => {
  const { title_id, collectible_id, predicted_demand, confidence_score, recommended_stock, recommended_quantity, estimated_profit, algorithm_version } = req.body;

  if (!title_id || !collectible_id || predicted_demand === undefined || recommended_quantity === undefined) {
    return res.status(400).json({ error: 'Faltan campos obligatorios para generar la predicción.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

  
    const predictionQuery = `
      INSERT INTO demand_prediction (title_id, predicted_demand, confidence_score, recommended_stock, algorithm_version)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id_prediction;
    `;
    const predictionValues = [
      title_id, 
      predicted_demand, 
      confidence_score || 0.8500, 
      recommended_stock || predicted_demand, 
      algorithm_version || 'ARIMA-v2.1'
    ];
    const predictionResult = await client.query(predictionQuery, predictionValues);
    const predictionId = predictionResult.rows[0].id_prediction;

    const recommendationQuery = `
      INSERT INTO recommendation (prediction_id, collectible_id, recommended_quantity, estimated_profit, recommendation_status)
      VALUES ($1, $2, $3, $4, 'Pending')
      RETURNING *;
    `;
    const recommendationValues = [
      predictionId, 
      collectible_id, 
      recommended_quantity, 
      estimated_profit || 0.00
    ];
    const recommendationResult = await client.query(recommendationQuery, recommendationValues);

    await client.query('COMMIT');

    return res.status(201).json({
      message: '¡Predicción y recomendación de stock generadas con éxito por el algoritmo!',
      recommendation: recommendationResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error en transacción de predicción:', error.message);
    return res.status(500).json({ error: 'Error interno al procesar la predicción de demanda.' });
  } finally {
    client.release();
  }
};


const updateRecommendationStatus = async (req, res) => {
  const { id } = req.params;
  const { recommendation_status } = req.body;

  const validStatuses = ['Pending', 'Approved', 'Rejected', 'Applied'];
  if (!validStatuses.includes(recommendation_status)) {
    return res.status(400).json({ 
      error: `Estado no válido. Debe ser uno de: ${validStatuses.join(', ')}` 
    });
  }

  try {
    const query = `
      UPDATE recommendation
      SET recommendation_status = $1
      WHERE id_recommendation = $2
      RETURNING *;
    `;
    const result = await pool.query(query, [recommendation_status, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recomendación no encontrada.' });
    }

    return res.status(200).json({
      message: `¡Estado de la recomendación actualizado a '${recommendation_status}'!`,
      recommendation: result.rows[0]
    });

  } catch (error) {
    console.error('Error al actualizar recomendación:', error.message);
    return res.status(500).json({ error: 'Error interno al actualizar la recomendación.' });
  }
};

module.exports = {
  getRecommendations,
  createPredictionRecommendation,
  updateRecommendationStatus
};