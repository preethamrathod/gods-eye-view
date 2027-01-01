import { createApplicationControls } from '../app/controls.js';
import { applicationServices } from '../services/application.js';
import { getStandaloneCatalog } from './catalog.js';
export function createStandaloneControls(options) {
  return createApplicationControls({
    catalog: options?.catalog ?? getStandaloneCatalog(),
    // Start over Bengaluru, India, for the Planetary Vision college project.
    startView: { lon: 77.5066, lat: 12.9646, height: 1800000 },
    spotWeatherService: applicationServices.weather,
    ...options,
  });
}
