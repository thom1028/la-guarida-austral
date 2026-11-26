
const calculateShippingByDistance = (distanceKm) => {
  const km = parseFloat(distanceKm) || 2.0;

  const baseFee = 2000; 
  let totalShipping = baseFee;

  if (km > 3) {
    const extraKm = km - 3; 
    const ratePerExtraKm = 450;
    totalShipping += extraKm * ratePerExtraKm;
  }

  if (km > 15) {
    totalShipping += 2500; 
  }

  return Math.round(totalShipping / 50) * 50;
};

module.exports = { calculateShippingByDistance };