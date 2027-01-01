<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '../../i18n/index.js';
import { parseOrbitalElements } from '../../sources/orbitalElements.js';
import { predictIssPasses } from '../../data/issPasses.js';

const COLLEGE = Object.freeze({
  latDeg: 12.9646,
  lonDeg: 77.5066,
});
const passes = ref([]);
const loading = ref(true);
const error = ref('');
const stale = ref(false);
const updatedAt = ref(null);
let controller = null;
let refreshTimer = null;

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

function formatDate(value) {
  return dateFormatter.format(new Date(value));
}
function formatTime(value) {
  return timeFormatter.format(new Date(value));
}
function directionFromAzimuth(value) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round((((value % 360) + 360) % 360) / 45) % 8];
}

async function refreshPasses() {
  controller?.abort();
  const requestController = new AbortController();
  controller = requestController;
  loading.value = true;
  error.value = '';
  try {
    const response = await fetch('/api/celestrak/stations', {
      signal: requestController.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(t('The satellite feed is temporarily unavailable.'));
    }
    const body = await response.text();
    const entries = parseOrbitalElements(body);
    if (!entries.length) {
      throw new Error(t('No current orbital data was returned.'));
    }
    passes.value = predictIssPasses(entries, {
      latDeg: COLLEGE.latDeg,
      lonDeg: COLLEGE.lonDeg,
      fromMs: Date.now(),
      count: 3,
      horizonHours: 72,
    });
    stale.value = response.headers.get('x-tle-cache') === 'STALE-ERROR';
    updatedAt.value = Date.now();
  } catch (cause) {
    if (cause?.name !== 'AbortError') {
      error.value = cause?.message || t('Could not calculate ISS passes.');
      passes.value = [];
    }
  } finally {
    if (!requestController.signal.aborted) loading.value = false;
  }
}

onMounted(() => {
  refreshPasses();
  refreshTimer = setInterval(refreshPasses, 30 * 60 * 1000);
});
onBeforeUnmount(() => {
  controller?.abort();
  if (refreshTimer !== null) clearInterval(refreshTimer);
});
</script>

<template>
  <aside class="pv-iss-panel" aria-labelledby="pv-iss-title">
    <header class="pv-iss-header">
      <div>
        <p class="pv-iss-kicker">{{ t('ORBITAL TRACKING') }}</p>
        <h2 id="pv-iss-title">{{ t('ISS PASSES') }}</h2>
      </div>
      <button
        class="pv-iss-refresh"
        type="button"
        :disabled="loading"
        :aria-label="t('Refresh ISS pass predictions')"
        @click="refreshPasses"
      >
        {{ loading ? '…' : '↻' }}
      </button>
    </header>
    <p class="pv-iss-location">
      {{ t('Over Dr. Ambedkar Institute of Technology') }}
    </p>
    <p v-if="loading" class="pv-iss-message" role="status">
      {{ t('Calculating upcoming passes…') }}
    </p>
    <p v-else-if="error" class="pv-iss-message pv-iss-error" role="alert">
      {{ error }}
    </p>
    <p v-else-if="!passes.length" class="pv-iss-message">
      {{ t('No pass above 10° was found in the next 72 hours.') }}
    </p>
    <ol v-else class="pv-iss-list">
      <li v-for="(pass, index) in passes" :key="pass.riseMs">
        <div class="pv-iss-pass-heading">
          <span>{{ t('PASS {number}', { number: index + 1 }) }}</span>
          <strong>{{ formatDate(pass.riseMs) }}</strong>
        </div>
        <p class="pv-iss-time">{{ formatTime(pass.riseMs) }} IST</p>
        <div class="pv-iss-details">
          <span>
            {{ t('Direction') }}:
            {{ directionFromAzimuth(pass.riseAzDeg) }}
            ({{ pass.riseAzDeg.toFixed(0) }}°)
          </span>
          <span>
            {{ t('Maximum elevation') }}: {{ pass.maxElevDeg.toFixed(1) }}°
          </span>
        </div>
      </li>
    </ol>
    <footer class="pv-iss-footer">
      <span v-if="stale">{{ t('Showing cached orbital data.') }}</span>
      <span v-else>{{ t('Predictions use public orbital data.') }}</span>
      <span v-if="updatedAt">{{ t('Updated') }} {{ formatTime(updatedAt) }} IST</span>
    </footer>
  </aside>
</template>

<style scoped>
.pv-iss-panel {
  position: fixed;
  right: 18px;
  bottom: 22px;
  z-index: 30;
  width: min(340px, calc(100vw - 36px));
  max-height: min(48vh, 430px);
  overflow: auto;
  padding: 16px;
  color: #e9f2f6;
  background: rgba(8, 15, 22, 0.94);
  border: 1px solid rgba(95, 194, 220, 0.42);
  border-radius: 10px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(12px);
  font-family: Inter, sans-serif;
}
.pv-iss-header,
.pv-iss-pass-heading,
.pv-iss-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.pv-iss-kicker {
  margin: 0 0 4px;
  color: #71cbe5;
  font: 600 10px 'JetBrains Mono', monospace;
  letter-spacing: 0.12em;
}
.pv-iss-header h2 {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.06em;
}
.pv-iss-refresh {
  width: 34px;
  height: 34px;
  color: inherit;
  background: rgba(113, 203, 229, 0.12);
  border: 1px solid rgba(113, 203, 229, 0.3);
  border-radius: 6px;
  cursor: pointer;
  font-size: 20px;
}
.pv-iss-refresh:disabled {
  opacity: 0.5;
  cursor: wait;
}
.pv-iss-location,
.pv-iss-message {
  margin: 10px 0;
  color: #aebec7;
  font-size: 12px;
  line-height: 1.5;
}
.pv-iss-error {
  color: #ffb2a8;
}
.pv-iss-list {
  display: grid;
  gap: 9px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
}
.pv-iss-list li {
  padding: 10px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 7px;
}
.pv-iss-pass-heading {
  color: #aebec7;
  font: 600 10px 'JetBrains Mono', monospace;
  letter-spacing: 0.06em;
}
.pv-iss-pass-heading strong {
  color: #e9f2f6;
  font-size: 11px;
}
.pv-iss-time {
  margin: 6px 0;
  color: #71cbe5;
  font: 600 16px 'JetBrains Mono', monospace;
}
.pv-iss-details {
  display: grid;
  gap: 4px;
  color: #c4d1d8;
  font-size: 11px;
}
.pv-iss-footer {
  flex-wrap: wrap;
  color: #82939e;
  font-size: 10px;
}
@media (max-width: 700px) {
  .pv-iss-panel {
    right: 10px;
    bottom: 10px;
    width: min(300px, calc(100vw - 20px));
    max-height: 36vh;
    padding: 12px;
  }
}
</style>
