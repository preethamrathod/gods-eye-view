import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITY_POIS } from './cityPois.js';

test('Bengaluru preset includes Dr. Ambedkar Institute of Technology', () => {
  const city = CITY_POIS.bengaluru;
  assert.ok(city);
  const college = city.pois.find(
    (poi) => poi.name === 'Dr. Ambedkar Institute of Technology',
  );
  assert.ok(college);
  assert.equal(college.lat, 12.9646);
  assert.equal(college.lon, 77.5066);
});
