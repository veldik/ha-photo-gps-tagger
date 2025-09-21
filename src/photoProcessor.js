const glob = require('glob');
const path = require('path');
const fs = require('fs').promises;
const { differenceInMinutes } = require('date-fns');
const { getExifData, writeGpsToExif } = require('./exifWriter');

/**
 * Processes media (photos and videos) and adds GPS coordinates to them
 * @param {Array} locationHistory Location history
 * @param {string} mediaDir Directory with media
 * @param {number} maxTimeDiff Maximum time difference in minutes
 * @returns {Promise<Object>} Processing statistics
 */
async function processMedia(locationHistory, mediaDir, maxTimeDiff) {
  const stats = { total: 0, successful: 0, failed: 0 };
  // Find the time range of the location history
  const oldestLocation = locationHistory.reduce((min, record) => record.time < min.time ? record : min);
  const newestLocation = locationHistory.reduce((max, record) => record.time > max.time ? record : max);
  const historyStart = oldestLocation.time;
  const historyEnd = newestLocation.time;
  console.log(`Location history time range: ${historyStart.toISOString()} - ${historyEnd.toISOString()}`);
  return new Promise(async (resolve, reject) => {
    try {
      const files = await fs.readdir(mediaDir);
      // Filter only images and videos and add full path
      const mediaFiles = files
        .filter(file => {
          const ext = path.extname(file).toLowerCase();
          return ['.jpg', '.jpeg', '.png', '.mp4', '.mov', '.avi', '.mkv', '.wmv'].includes(ext);
        })
        .map(file => path.join(mediaDir, file));
      console.log(`Searching for media in: ${path.resolve(mediaDir)}`);
      console.log(`Media found: ${mediaFiles.length}`);
      stats.total = mediaFiles.length;
      for (const file of mediaFiles) {
        try {
          const exifData = await getExifData(file);
          let photoTime;
          // Try to get the date taken from EXIF data
          if (exifData && exifData.DateTimeOriginal) {
            photoTime = exifData.DateTimeOriginal;
            console.log(`File ${path.basename(file)}: Used DateTimeOriginal from EXIF = ${photoTime.toISOString()}`);
          } else {
            // Fallback to file modification or creation date (whichever is older)
            const stats_file = await fs.stat(file);
            // Use the older of both dates - mtime is preserved better when copying
            photoTime = stats_file.mtime < stats_file.birthtime ? stats_file.mtime : stats_file.birthtime;
            console.log(`File ${path.basename(file)}: EXIF date unavailable, used file date (mtime: ${stats_file.mtime.toISOString()}, birthtime: ${stats_file.birthtime.toISOString()}) = ${photoTime.toISOString()}`);
          }
          // Date and time the photo was taken
          console.log(`File ${path.basename(file)}: Final time for comparison = ${photoTime.toISOString()}`);
          // Check if the file time falls within the location history range
          if (photoTime < historyStart || photoTime > historyEnd) {
            console.log(`  ❌ File time (${photoTime.toISOString()}) is outside the location history range (${historyStart.toISOString()} - ${historyEnd.toISOString()})`);
            stats.failed++;
            continue;
          } else {
            console.log(`  ✅ File time fits within the location history range`);
          }
          // Find the nearest location record
          const nearestLocation = findNearestLocation(locationHistory, photoTime, maxTimeDiff);
          if (!nearestLocation) {
            console.log(`No suitable location found for photo ${file} within the specified time window.`);
            stats.failed++;
            continue;
          }
          // Write GPS data to the file
          await writeGpsToExif(file, nearestLocation.latitude, nearestLocation.longitude);
          console.log(`File ${file} successfully tagged with GPS data (${nearestLocation.latitude}, ${nearestLocation.longitude}).`);
          stats.successful++;
        } catch (error) {
          console.error(`Error processing file ${file}:`, error.message);
          stats.failed++;
        }
      }
      resolve(stats);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Finds the nearest location record to the photo taken time
 * @param {Array} locationHistory Location history
 * @param {Date} photoTime Photo taken time
 * @param {number} maxTimeDiff Maximum time difference in minutes
 * @returns {Object|null} Nearest location record or null
 */
function findNearestLocation(locationHistory, photoTime, maxTimeDiff) {
  let nearestLocation = null;
  let minTimeDiff = Infinity;
  for (const location of locationHistory) {
    const timeDiff = Math.abs(differenceInMinutes(location.time, photoTime));
    if (timeDiff <= maxTimeDiff && timeDiff < minTimeDiff) {
      minTimeDiff = timeDiff;
      nearestLocation = location;
    }
  }
  return nearestLocation;
}

module.exports = { processMedia };