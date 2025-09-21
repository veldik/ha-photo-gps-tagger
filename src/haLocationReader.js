const { parseISO } = require('date-fns');

/**
 * Loads location history from Home Assistant API
 * @param {object} apiConfig Object with API config { baseUrl, token, entityId, startTime }
 * @returns {Promise<Array>} Array of objects with time and coordinates
 */
async function readLocationHistory(apiConfig) {
  const { baseUrl, token, entityId, startTime } = apiConfig;
  const endTime = new Date().toISOString();
  const url = `${baseUrl.replace(/\/$/, '')}/api/history/period/${startTime}?end_time=${endTime}&filter_entity_id=${entityId}`;
  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.statusText}`);
  }
  const data = await res.json();
  if (!data || data.length === 0) {
    throw new Error('No location history data found. Check entity_id and time period.');
  }
  const locationHistory = data[0]
    .filter(e => e.attributes && e.attributes.latitude && e.attributes.longitude)
    .map(e => ({
      time: parseISO(e.last_changed),
      latitude: e.attributes.latitude,
      longitude: e.attributes.longitude
    }));
  if (locationHistory.length > 0) {
    const oldest = locationHistory.reduce((min, record) => record.time < min.time ? record : min);
    const newest = locationHistory.reduce((max, record) => record.time > max.time ? record : max);
    console.log(`Oldest record: ${oldest.time.toISOString()} (${oldest.latitude}, ${oldest.longitude})`);
    console.log(`Newest record: ${newest.time.toISOString()} (${newest.latitude}, ${newest.longitude})`);
  }
  return locationHistory;
}

module.exports = { readLocationHistory };