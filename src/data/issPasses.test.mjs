import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictIssPasses, ISS_NORAD_ID } from './issPasses.js';

const L1 =
  '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927';
const L2 =
  '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537';
const ISS = [{ name: 'ISS (ZARYA)', line1: L1, line2: L2 }];

test('ISS pass predictions reuse the existing SGP4 pass calculator', () => {
  const passes = predictIssPasses(ISS, {
    latDeg: 30.2672,
    lonDeg: -97.7431,
    fromMs: Date.UTC(2008, 8, 20, 12, 30, 0),
    count: 1,
  });
  assert.equal(ISS_NORAD_ID, 25544);
  assert.equal(passes.length, 1);
  assert.ok(passes[0].riseMs < passes[0].maxElevMs);
  assert.ok(passes[0].maxElevMs < passes[0].setMs);
  assert.ok(passes[0].maxElevDeg >= 10);
});

test('ISS pass predictions reject invalid observer coordinates', () => {
  assert.deepEqual(
    predictIssPasses(ISS, { latDeg: 91, lonDeg: 0 }),
    [],
  );
});

test('ISS pass predictions return no passes when the ISS is absent', () => {
  assert.deepEqual(
    predictIssPasses([], { latDeg: 12.9646, lonDeg: 77.5066 }),
    [],
  );
});
