const { Router } = require('express');
const router = Router();
const { 
  getRecommendations, 
  createPredictionRecommendation, 
  updateRecommendationStatus 
} = require('../controllers/recommendationController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, checkRole(['admin', 'employee']), getRecommendations);

router.post('/', verifyToken, checkRole(['admin']), createPredictionRecommendation);

router.patch('/:id/status', verifyToken, checkRole(['admin']), updateRecommendationStatus);

module.exports = router;