const clockEl   = document.getElementById('clock');
const timeInput  = document.getElementById('timeInput');
const labelInput = document.getElementById('labelInput');
const addBtn     = document.getElementById('addBtn');
const alarmList  = document.getElementById('alarmList');
const overlay    = document.getElementById('overlay');
const alertLabel = document.getElementById('alertLabel');
const alertTime  = document.getElementById('alertTime');
const dismissBtn = document.getElementById('dismissBtn');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringingId = null;
let oscillators = [];

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playAlarm() {
  const ctx = getAudioCtx();
  const freqs = [880, 1100, 880, 1100];
  let t = ctx.currentTime;
  freqs.forEach(freq => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
    t += 0.45;
    oscillators.push(osc);
  });
}

function stopAlarm() {
  oscillators.forEach(o => { try { o.stop(); } catch(_) {} });
  oscillators = [];
}

function save() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function nowHHMM() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function renderAlarms() {
  alarmList.innerHTML = '';
  alarms.forEach((alarm, i) => {
    const li = document.createElement('li');
    li.className = `alarm-item ${alarm.on ? 'active' : ''}`;
    li.dataset.id = alarm.id;

    li.innerHTML = `
      <div class="alarm-left">
        <span class="alarm-time">${alarm.time}</span>
        ${alarm.label ? `<span class="alarm-label">${alarm.label}</span>` : ''}
      </div>
      <div class="alarm-right">
        <button class="toggle ${alarm.on ? 'on' : 'off'}" data-i="${i}" aria-label="toggle"></button>
        <button class="delete-btn" data-i="${i}" aria-label="delete">×</button>
      </div>
    `;

    alarmList.appendChild(li);
  });
}

function addAlarm() {
  const time = timeInput.value;
  if (!time) return;
  const label = labelInput.value.trim();
  alarms.push({ id: Date.now(), time, label, on: true, fired: false });
  save();
  renderAlarms();
  labelInput.value = '';
}

function showAlert(alarm) {
  ringingId = alarm.id;
  alertTime.textContent = alarm.time;
  alertLabel.textContent = alarm.label || '';
  overlay.classList.add('show');
  playAlarm();
  const li = document.querySelector(`[data-id="${alarm.id}"]`);
  if (li) li.classList.add('ringing');
}

function dismiss() {
  overlay.classList.remove('show');
  stopAlarm();
  if (ringingId !== null) {
    const li = document.querySelector(`[data-id="${ringingId}"]`);
    if (li) li.classList.remove('ringing');
    const alarm = alarms.find(a => a.id === ringingId);
    if (alarm) { alarm.on = false; alarm.fired = true; }
    save();
    renderAlarms();
    ringingId = null;
  }
}

function tick() {
  const d = new Date();
  clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

  const hhmm = nowHHMM();
  if (d.getSeconds() === 0) {
    alarms.forEach(alarm => {
      if (alarm.on && !alarm.fired && alarm.time === hhmm && ringingId === null) {
        showAlert(alarm);
      }
    });
    // reset fired flag when minute changes away
    alarms.forEach(alarm => {
      if (alarm.fired && alarm.time !== hhmm) alarm.fired = false;
    });
    save();
  }
}

alarmList.addEventListener('click', e => {
  const toggleBtn = e.target.closest('.toggle');
  const deleteBtn = e.target.closest('.delete-btn');
  if (toggleBtn) {
    const i = parseInt(toggleBtn.dataset.i);
    alarms[i].on = !alarms[i].on;
    alarms[i].fired = false;
    save();
    renderAlarms();
  }
  if (deleteBtn) {
    const i = parseInt(deleteBtn.dataset.i);
    alarms.splice(i, 1);
    save();
    renderAlarms();
  }
});

addBtn.addEventListener('click', addAlarm);
timeInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });
labelInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });
dismissBtn.addEventListener('click', dismiss);

renderAlarms();
setInterval(tick, 1000);
tick();
