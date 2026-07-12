/** Convert radius to meters based on unit */
function radiusToMeters(value, unit) {
  const n = Number(value);
  if (Number.isNaN(n) || n < 0) return 0;
  switch (String(unit).toUpperCase()) {
    case 'KM':
      return n * 1000;
    case 'CM':
      return n / 100;
    case 'M':
    default:
      return n;
  }
}

/** Haversine distance in meters between two WGS84 points */
function distanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);
  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isWithinGeoFence(userLat, userLng, fence) {
  const allowed = radiusToMeters(fence.radiusValue, fence.radiusUnit);
  const distance = distanceMeters(userLat, userLng, fence.latitude, fence.longitude);
  return {
    allowed: distance <= allowed,
    distanceMeters: Math.round(distance * 100) / 100,
    allowedRadiusMeters: allowed,
  };
}

module.exports = { radiusToMeters, distanceMeters, isWithinGeoFence };
