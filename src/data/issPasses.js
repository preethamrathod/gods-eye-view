import {
  elementsCatalogNumber,
  satrecFromElements,
} from '../sources/orbitalElements.js';
import { findNextSatellitePass } from './satellitePass.js';

export const ISS_NORAD_ID = 25544;

/**
 * Predict upcoming ISS passes over an observer using the project's existing
 * SGP4 pass calculator.
 *
 * @param {Array<object>} entries Parsed CelesTrak orbital-element entries.
 * @param {object} options
 * @param {number} options.latDeg Observer latitude.
 * @param {number} options.lonDeg Observer longitude.
 * @param {number} [options.fromMs=Date.now()] UTC start time.
 * @param {number} [options.count=3] Maximum number of passes to return.
 * @param {number} [options.horizonHours=72] Search horizon for each pass.
 * @returns {Array<object>} Predicted passes, ordered by rise time.
 */
export function predictIssPasses(
  entries,
  {
    latDeg,
    lonDeg,
    fromMs = Date.now(),
    count = 3,
    horizonHours = 72,
  } = {},
) {
  if (
    !Array.isArray(entries) ||
    ![latDeg, lonDeg, fromMs, count, horizonHours].every(Number.isFinite) ||
    Math.abs(latDeg) > 90 ||
    Math.abs(lonDeg) > 180 ||
    count < 1 ||
    count > 10 ||
    horizonHours <= 0 ||
    horizonHours > 85
  ) {
    return [];
  }

  const issEntry = entries.find(
    (entry) => elementsCatalogNumber(entry) === ISS_NORAD_ID,
  );
  if (!issEntry) return [];

  const satrec = satrecFromElements(issEntry);
  if (!satrec || satrec.error !== 0) return [];

  const passes = [];
  let cursor = fromMs;
  for (let index = 0; index < count; index++) {
    const pass = findNextSatellitePass({
      satrec,
      latDeg,
      lonDeg,
      fromMs: cursor,
      minElevDeg: 10,
      horizonHours,
    });
    if (!pass) break;
    passes.push(pass);
    cursor = pass.setMs + 1000;
  }
  return passes;
}
