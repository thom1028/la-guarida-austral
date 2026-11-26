const { Router } = require('express');
const router = Router();
const { triggerSteamSync, getSteamCatalogFiltered } = require('../controllers/steamController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');


router.post('/sync', verifyToken, checkRole(['admin']), triggerSteamSync);


router.get('/games', getSteamCatalogFiltered);

module.exports = router;