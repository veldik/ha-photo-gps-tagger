const { exiftool } = require('exiftool-vendored');
const { parseISO } = require('date-fns');

/**
 * Gets EXIF data from a photo
 * @param {string} filePath Path to the photo
 * @returns {Promise<Object>} EXIF data
 */
async function getExifData(filePath) {
  try {
    const metadata = await exiftool.read(filePath);
    // Convert DateTimeOriginal to Date object
    if (metadata.DateTimeOriginal) {
      if (typeof metadata.DateTimeOriginal === 'string') {
        const dateStr = metadata.DateTimeOriginal.replace(/(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
        metadata.DateTimeOriginal = parseISO(dateStr);
      } else if (metadata.DateTimeOriginal && typeof metadata.DateTimeOriginal === 'object' && metadata.DateTimeOriginal.year) {
        // ExifDateTime object
        metadata.DateTimeOriginal = new Date(
          metadata.DateTimeOriginal.year,
          metadata.DateTimeOriginal.month - 1, // JavaScript months are 0-based
          metadata.DateTimeOriginal.day,
          metadata.DateTimeOriginal.hour,
          metadata.DateTimeOriginal.minute,
          metadata.DateTimeOriginal.second,
          metadata.DateTimeOriginal.millisecond || 0
        );
      }
    } else if (metadata.DateTime && typeof metadata.DateTime === 'string') {
      // Try DateTime as a backup
      const dateStr = metadata.DateTime.replace(/(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
      metadata.DateTimeOriginal = parseISO(dateStr);
    } else if (metadata.CreateDate && typeof metadata.CreateDate === 'string') {
      // Try CreateDate as a backup
      const dateStr = metadata.CreateDate.replace(/(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
      metadata.DateTimeOriginal = parseISO(dateStr);
    }
    return metadata;
  } catch (error) {
    console.error(`Error reading EXIF data from ${filePath}:`, error.message);
    return null;
  }
}

/**
 * Writes GPS coordinates to the EXIF data of a photo
 * @param {string} filePath Path to the photo
 * @param {number} latitude Latitude
 * @param {number} longitude Longitude
 * @returns {Promise<void>}
 */
async function writeGpsToExif(filePath, latitude, longitude) {
  // Convert to EXIF-required format (degrees, minutes, seconds)
  const latRef = latitude >= 0 ? 'N' : 'S';
  const lonRef = longitude >= 0 ? 'E' : 'W';
  const latAbs = Math.abs(latitude);
  const lonAbs = Math.abs(longitude);
  
  try {
    await exiftool.write(
      filePath,
      {
        GPSLatitude: latAbs,
        GPSLatitudeRef: latRef,
        GPSLongitude: lonAbs,
        GPSLongitudeRef: lonRef,
      }
    );
  } catch (error) {
    throw new Error(`Error writing GPS data to ${filePath}: ${error.message}`);
  }
}

module.exports = { getExifData, writeGpsToExif };