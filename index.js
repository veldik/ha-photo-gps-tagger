
require('dotenv').config();

const { exiftool } = require('exiftool-vendored');
const { readLocationHistory } = require('./src/haLocationReader');
const { processMedia } = require('./src/photoProcessor');

const config = {
  locationApi: {
    baseUrl: process.env.HA_BASE_URL,
    token: process.env.HA_TOKEN,
    entityId: process.env.HA_ENTITY_ID,
    startTime: process.env.HA_START_TIME
  },
  locationTimeFormat: process.env.HA_TIME_FORMAT,
  photosDirectory: process.env.PHOTOS_DIRECTORY,
  maxTimeDifference: Number(process.env.MAX_TIME_DIFFERENCE)
};

async function main() {
  try {
    console.log('Loading location history from Home Assistant API...');

    const locationHistory = await readLocationHistory(config.locationApi);
    console.log(`Loaded ${locationHistory.length} location records.`);

    console.log('Processing media and adding GPS data...');
    const result = await processMedia(locationHistory, config.photosDirectory, config.maxTimeDifference);

    console.log('Done!');
    console.log(`Media processed: ${result.total}`);
    console.log(`Successfully added GPS data: ${result.successful}`);
    console.log(`Without GPS data (no suitable location found): ${result.failed}`);
    await exiftool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await exiftool.end();
    process.exit(1);
  }
}

main();