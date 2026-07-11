// ===== CONFIG: safe ranges for each sensor =====
const THRESHOLDS = {
  temperature: { min: 15, max: 35 },
  humidity: { min: 20, max: 70 },
  voltage: { min: 200, max: 240 }
};

// ===== STATE: current sensor values =====
let state = {
  temperature: 25,
  humidity: 50,
  voltage: 220
};

let manualMode = false;

// track min/max seen so far for each sensor
let history = {
  temperature: { min: null, max: null },
  humidity: { min: null, max: null },
  voltage: { min: null, max: null }
};

// ===== DOM ELEMENTS =====
const tempValueEl = document.getElementById('tempValue');
const humidityValueEl = document.getElementById('humidityValue');
const voltageValueEl = document.getElementById('voltageValue');

const tempCard = document.getElementById('tempCard');
const humidityCard = document.getElementById('humidityCard');
const voltageCard = document.getElementById('voltageCard');

const tempInput = document.getElementById('tempInput');
const humidityInput = document.getElementById('humidityInput');
const voltageInput = document.getElementById('voltageInput');

const modeToggle = document.getElementById('modeToggle');
const alertLog = document.getElementById('alertLog');

const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');

const tempMinEl = document.getElementById('tempMin');
const tempMaxEl = document.getElementById('tempMax');
const humidityMinEl = document.getElementById('humidityMin');
const humidityMaxEl = document.getElementById('humidityMax');
const voltageMinEl = document.getElementById('voltageMin');
const voltageMaxEl = document.getElementById('voltageMax');

// ===== CHART SETUP =====
const ctx = document.getElementById('sensorChart').getContext('2d');
const maxPoints = 20; // how many points to show before scrolling old ones off

const chart = new Chart(ctx, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      {
        label: 'Temperature (°C)',
        data: [],
        borderColor: '#f87171',
        tension: 0.3
      },
      {
        label: 'Humidity (%)',
        data: [],
        borderColor: '#60a5fa',
        tension: 0.3
      },
      {
        label: 'Voltage (V)',
        data: [],
        borderColor: '#34d399',
        tension: 0.3
      }
    ]
  },
  options: {
    responsive: true,
    animation: false,
    scales: {
      x: { ticks: { color: '#94a3b8' } },
      y: { ticks: { color: '#94a3b8' } }
    },
    plugins: {
      legend: { labels: { color: '#e2e8f0' } }
    }
  }
});

// ===== SIMULATE REALISTIC DATA DRIFT =====
// instead of pure random jumps, nudge the value slightly each tick
// this mimics how real sensors behave (gradual drift, not teleporting)
function drift(current, min, max, step) {
  const change = (Math.random() - 0.5) * step;
  let next = current + change;
  if (next < min) next = min;
  if (next > max) next = max;
  return next;
}

function updateSimulatedData() {
  // smaller step size = smoother, more realistic sensor drift
  state.temperature = drift(state.temperature, 10, 45, 0.6);
  state.humidity = drift(state.humidity, 10, 90, 1.2);
  state.voltage = drift(state.voltage, 190, 250, 1.5);
}

// track the lowest/highest value seen for each sensor
function updateHistory(key, value) {
  if (history[key].min === null || value < history[key].min) {
    history[key].min = value;
  }
  if (history[key].max === null || value > history[key].max) {
    history[key].max = value;
  }
}

// ===== CHECK THRESHOLDS + UPDATE UI =====
function checkThreshold(value, { min, max }) {
  return value < min || value > max;
}

function updateCardStyle(card, isAlert) {
  card.classList.toggle('alert', isAlert);
}

function logAlert(sensorName, value) {
  // remove "no alerts yet" placeholder if present
  const placeholder = alertLog.querySelector('.no-alerts');
  if (placeholder) placeholder.remove();

  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString();
  li.textContent = `[${time}] ${sensorName} out of range: ${value.toFixed(1)}`;
  alertLog.prepend(li);

  // keep log from growing forever
  while (alertLog.children.length > 15) {
    alertLog.removeChild(alertLog.lastChild);
  }
}

// ===== MAIN UPDATE LOOP =====
function updateDashboard() {
  if (!manualMode) {
    updateSimulatedData();
  } else {
    // in manual mode, read values directly from the sliders
    state.temperature = parseFloat(tempInput.value);
    state.humidity = parseFloat(humidityInput.value);
    state.voltage = parseFloat(voltageInput.value);
  }

  // update card numbers
  tempValueEl.textContent = state.temperature.toFixed(1);
  humidityValueEl.textContent = state.humidity.toFixed(1);
  voltageValueEl.textContent = state.voltage.toFixed(1);

  // update min/max history
  updateHistory('temperature', state.temperature);
  updateHistory('humidity', state.humidity);
  updateHistory('voltage', state.voltage);

  tempMinEl.textContent = history.temperature.min.toFixed(1);
  tempMaxEl.textContent = history.temperature.max.toFixed(1);
  humidityMinEl.textContent = history.humidity.min.toFixed(1);
  humidityMaxEl.textContent = history.humidity.max.toFixed(1);
  voltageMinEl.textContent = history.voltage.min.toFixed(1);
  voltageMaxEl.textContent = history.voltage.max.toFixed(1);

  // check thresholds and update card styling / alerts
  const tempAlert = checkThreshold(state.temperature, THRESHOLDS.temperature);
  const humidityAlert = checkThreshold(state.humidity, THRESHOLDS.humidity);
  const voltageAlert = checkThreshold(state.voltage, THRESHOLDS.voltage);

  updateCardStyle(tempCard, tempAlert);
  updateCardStyle(humidityCard, humidityAlert);
  updateCardStyle(voltageCard, voltageAlert);

  if (tempAlert) logAlert('Temperature', state.temperature);
  if (humidityAlert) logAlert('Humidity', state.humidity);
  if (voltageAlert) logAlert('Voltage', state.voltage);

  // update overall system status indicator
  const anyAlert = tempAlert || humidityAlert || voltageAlert;
  statusDot.classList.toggle('alert', anyAlert);
  statusText.textContent = anyAlert ? 'Alert: value out of range' : 'All systems normal';

  // update chart
  const timeLabel = new Date().toLocaleTimeString();
  chart.data.labels.push(timeLabel);
  chart.data.datasets[0].data.push(state.temperature);
  chart.data.datasets[1].data.push(state.humidity);
  chart.data.datasets[2].data.push(state.voltage);

  // keep only the last `maxPoints` points on the chart
  if (chart.data.labels.length > maxPoints) {
    chart.data.labels.shift();
    chart.data.datasets.forEach(ds => ds.data.shift());
  }

  chart.update();
}

// ===== MODE TOGGLE =====
modeToggle.addEventListener('change', () => {
  manualMode = modeToggle.checked;

  // show/hide the manual sliders
  [tempInput, humidityInput, voltageInput].forEach(input => {
    input.classList.toggle('hidden', !manualMode);
  });

  // sync sliders with current values when switching to manual
  if (manualMode) {
    tempInput.value = state.temperature;
    humidityInput.value = state.humidity;
    voltageInput.value = state.voltage;
  }
});

// ===== START THE LOOP =====
// runs every 2 seconds — simulates a sensor "tick"
setInterval(updateDashboard, 2000);

// run once immediately so the dashboard isn't empty on load
updateDashboard();
