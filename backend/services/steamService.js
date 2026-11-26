const axios = require('axios');
const pool = require('../config/db');


const syncSteamCatalog = async () => {
  let gamesToProcess = [];

  try {
    
    const response = await axios.get('https://steamspy.com/api.php?request=top100in2weeks', {
      timeout: 8000
    });
    
    
    const data = response.data;
    gamesToProcess = Object.values(data).slice(0, 50); 

  } catch (apiError) {
    console.warn('Aviso: No se pudo conectar a SteamSpy. Usando catálogo de respaldo local...');
    gamesToProcess = [
      { appid: 730, name: 'Counter-Strike 2', price: '1500' },
      { appid: 570, name: 'Dota 2', price: '0' },
      { appid: 271590, name: 'Grand Theft Auto V', price: '29990' },
      { appid: 1091500, name: 'Cyberpunk 2077', price: '39990' },
      { appid: 1172470, name: 'Apex Legends', price: '0' }
    ];
  }

  let syncedCount = 0;

  for (const game of gamesToProcess) {
    const gameName = game.name;
    const appId = game.appid;
    
    
    let basePrice = 19990.00;
    if (game.price) {
     
      const parsedPrice = parseInt(game.price, 10);
      if (!isNaN(parsedPrice) && parsedPrice > 0) {
        basePrice = parsedPrice * 10; 
      }
    }

    if (!gameName || gameName.trim() === '') continue;

    try {
      
      const checkQuery = `SELECT id_collectible FROM collectible WHERE product_name = $1;`;
      const checkResult = await pool.query(checkQuery, [gameName]);

      if (checkResult.rows.length === 0) {
       
        const insertQuery = `
          INSERT INTO collectible (product_name, description, product_type, base_price, franchise_id, active)
          VALUES ($1, $2, 'Juego Digital', $3, 1, TRUE)
        `;
        const description = `Juego digital sincronizado desde Steam (AppID: ${appId}). Desarrollador: ${game.developer || 'Valve'}`;
        
        await pool.query(insertQuery, [gameName, description, basePrice]);
        syncedCount++;
      }
    } catch (dbError) {
      console.error(`Error al insertar el juego ${gameName}:`, dbError.message);
    }
  }

  return { success: true, synced: syncedCount };
};

module.exports = {
  syncSteamCatalog
};