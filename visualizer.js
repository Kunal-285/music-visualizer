/**
 * SoundCanvas — Real-Time Music Visualizer
 * Author: [Your Name]
 * College: [Your College Name]
 * Course: BCA First Year
 * Tech: Web Audio API + Canvas API (Vanilla JS)
 */

// ─── Canvas Setup ───────────────────────────────────────────────
const C = document.getElementById('mainC');
const ctx = C.getContext('2d');
let W, H, dpr;

function resize() {
  dpr = window.devicePixelRatio || 1;
  const wrap = document.getElementById('vroot');
  W = wrap.clientWidth;
  H = 420;
  C.width  = W * dpr;
  C.height = H * dpr;
  C.style.width  = W + 'px';
  C.style.height = H + 'px';
  ctx.scale(dpr, dpr);
}

resize();
window.addEventListener('resize', () => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  resize();
});

// ─── Audio Engine ────────────────────────────────────────────────
let audioCtx, analyser, freqData, timeData, micStream, bufSrc;
let hasAudio = false;
const FFT = 2048;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = FFT;
  analyser.smoothingTimeConstant = 0.82;
  analyser.connect(audioCtx.destination);
  freqData = new Uint8Array(analyser.frequencyBinCount);
  timeData = new Uint8Array(analyser.frequencyBinCount);
}

// ─── File Upload ─────────────────────────────────────────────────
document.getElementById('fileIn').addEventListener('change', async function () {
  const f = this.files[0];
  if (!f) return;

  document.getElementById('trackName').textContent = f.name.replace(/\.[^.]+$/, '');
  document.getElementById('hint').style.opacity = '0';

  if (micStream) {
    micStream.getTracks().forEach(t => t.stop());
    micStream = null;
    document.getElementById('micBtn').classList.remove('on');
  }

  initAudio();
  if (bufSrc) { try { bufSrc.stop(); } catch (e) {} }

  const ab      = await f.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(ab);

  bufSrc        = audioCtx.createBufferSource();
  bufSrc.buffer = decoded;
  bufSrc.loop   = true;
  bufSrc.connect(analyser);
  bufSrc.start(0);

  hasAudio = true;
  isPaused = false;
  updatePauseUI();
  document.getElementById('pauseBtn').style.display = '';

  if (!animId) loop();
});

// ─── Microphone ───────────────────────────────────────────────────
async function toggleMic() {
  if (micStream) {
    micStream.getTracks().forEach(t => t.stop());
    micStream = null;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('trackName').textContent = 'mic off';
    document.getElementById('pauseBtn').style.display = 'none';
    return;
  }

  try {
    initAudio();
    if (bufSrc) { try { bufSrc.stop(); } catch (e) {} bufSrc = null; }

    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const src = audioCtx.createMediaStreamSource(micStream);
    src.connect(analyser);

    document.getElementById('micBtn').classList.add('on');
    document.getElementById('trackName').textContent = 'mic — live';
    document.getElementById('hint').style.opacity = '0';
    document.getElementById('pauseBtn').style.display = 'none';

    hasAudio = true;
    isPaused = false;
    if (!animId) loop();
  } catch (e) {
    document.getElementById('trackName').textContent = 'mic denied';
  }
}

// ─── Pause / Play ─────────────────────────────────────────────────
let isPaused = false;

function togglePause() {
  if (!audioCtx || !hasAudio) return;
  isPaused = !isPaused;
  isPaused ? audioCtx.suspend() : audioCtx.resume();
  updatePauseUI();
}

function updatePauseUI() {
  const btn     = document.getElementById('pauseBtn');
  const overlay = document.getElementById('pauseOverlay');
  if (isPaused) {
    btn.textContent = 'play';
    btn.classList.add('on');
    overlay.style.display = 'flex';
  } else {
    btn.textContent = 'pause';
    btn.classList.remove('on');
    overlay.style.display = 'none';
  }
}

// ─── Visualization Modes ──────────────────────────────────────────
let mode = 0;

function switchMode(m) {
  mode = m;
  for (let i = 0; i < 4; i++)
    document.getElementById('m' + i).classList.toggle('on', i === m);
  particles.length = 0;
}

// ─── Beat Detection ───────────────────────────────────────────────
let bpmArr = [], lastBeat = 0, detectedBpm = 0;

function detectBeat(bass) {
  const now = performance.now();
  if (bass > 160 && now - lastBeat > 300) {
    const gap = now - lastBeat;
    lastBeat = now;
    bpmArr.push(60000 / gap);
    if (bpmArr.length > 8) bpmArr.shift();
    detectedBpm = Math.round(bpmArr.reduce((a, b) => a + b, 0) / bpmArr.length);
    triggerBeat(bass);
  }
}

function triggerBeat(bass) {
  const flash = document.getElementById('beatFlash');
  const r = Math.round(80  + bass * 0.5);
  const g = Math.round(20  + bass * 0.1);
  const b = Math.round(200 + bass * 0.2);
  flash.style.boxShadow = `inset 0 0 80px rgba(${r},${g},${b},0.25)`;
  flash.style.opacity = '1';
  setTimeout(() => flash.style.opacity = '0', 80);
  spawnBurstParticles(bass);
}

// ─── Particle System ──────────────────────────────────────────────
const particles = [];
const MAX_P = 200;

function spawnBurstParticles(energy) {
  const count = Math.floor(energy / 10);
  for (let i = 0; i < count && particles.length < MAX_P; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4 * (energy / 255);
    particles.push({
      x: W / 2, y: H / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.01 + Math.random() * 0.02,
      size: 1 + Math.random() * 3,
      hue: Math.random() * 360
    });
  }
}

// ─── Helpers ──────────────────────────────────────────────────────
function avg(arr, s, e) {
  let sum = 0;
  for (let i = s; i < e; i++) sum += arr[i];
  return sum / (e - s) || 0;
}

function hsl(h, s, l, a = 1) {
  return `hsla(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%,${a})`;
}

// ─── Main Loop ────────────────────────────────────────────────────
let animId, t = 0;

function loop() {
  animId = requestAnimationFrame(loop);
  t++;
  ctx.clearRect(0, 0, W, H);

  if (!analyser) { drawIdle(); return; }

  analyser.getByteFrequencyData(freqData);
  analyser.getByteTimeDomainData(timeData);

  const len  = freqData.length;
  const bass = avg(freqData, 0,                     Math.floor(len * 0.05));
  const mid  = avg(freqData, Math.floor(len * 0.05), Math.floor(len * 0.35));
  const hi   = avg(freqData, Math.floor(len * 0.35), Math.floor(len * 0.80));

  document.getElementById('sBass').textContent = Math.round(bass);
  document.getElementById('sMid').textContent  = Math.round(mid);
  document.getElementById('sHi').textContent   = Math.round(hi);
  document.getElementById('sBpm').textContent  = detectedBpm || '—';

  if (!isPaused) detectBeat(bass);

  if      (mode === 0) drawTunnel(bass, mid, hi);
  else if (mode === 1) drawGalaxy(bass, mid, hi);
  else if (mode === 2) drawMirror(bass, mid, hi);
  else                 drawScope (bass, mid, hi);

  drawParticles();
}

// ─── Mode: Tunnel ─────────────────────────────────────────────────
function drawTunnel(bass, mid, hi) {
  const len = freqData.length;
  const rings = 28;
  const beatScale = 1 + bass / 600;

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 0, W, H);

  for (let r = rings; r >= 1; r--) {
    const prog    = r / rings;
    const radius  = (1 - prog) * Math.min(W, H) * 0.52 * beatScale;
    const freqIdx = Math.floor(prog * (len * 0.6));
    const freqVal = freqData[freqIdx] / 255;
    const wobble  = freqVal * radius * 0.3;
    const hue     = (t * 0.4 + prog * 160 + bass * 0.3) % 360;
    const alpha   = prog * 0.9;
    const lum     = 30 + freqVal * 40;

    ctx.beginPath();
    const pts = 32;
    for (let i = 0; i <= pts; i++) {
      const ang   = (i / pts) * Math.PI * 2;
      const noise = Math.sin(ang * 3 + t * 0.05 + r) * wobble * 0.5;
      const rx    = (radius + noise) * Math.cos(ang) + W / 2;
      const ry    = (radius + noise) * Math.sin(ang) * 0.6 + H / 2;
      i === 0 ? ctx.moveTo(rx, ry) : ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.strokeStyle = hsl(hue, 80, lum, alpha);
    ctx.lineWidth   = 1 + freqVal * 2;
    ctx.stroke();
    if (freqVal > 0.5) {
      ctx.fillStyle = hsl(hue, 80, lum, freqVal * 0.08);
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 18 + bass / 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hsl((t * 2) % 360, 80, 70, 0.8);
  ctx.lineWidth = 1;
  ctx.stroke();
}

// ─── Mode: Galaxy ─────────────────────────────────────────────────
function drawGalaxy(bass, mid, hi) {
  const len = freqData.length;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 0, W, H);

  const arms       = 5;
  const ptsPerArm  = 120;
  const beatR      = 1 + bass / 400;

  for (let arm = 0; arm < arms; arm++) {
    const armOffset = (arm / arms) * Math.PI * 2;
    for (let i = 0; i < ptsPerArm; i++) {
      const prog    = i / ptsPerArm;
      const angle   = armOffset + prog * Math.PI * 3 + t * 0.008;
      const freqIdx = Math.floor(prog * (len * 0.5));
      const fv      = freqData[freqIdx] / 255;
      const r       = prog * Math.min(W, H) * 0.45 * beatR * (1 + fv * 0.3);
      const scatter = fv * 30 * (1 - prog);
      const px      = W / 2 + Math.cos(angle) * r + (Math.random() - 0.5) * scatter;
      const py      = H / 2 + Math.sin(angle) * r * 0.55 + (Math.random() - 0.5) * scatter * 0.5;
      const hue     = (arm * 72 + prog * 120 + t * 0.5) % 360;
      const size    = 0.5 + fv * 2.5;
      const alpha   = (1 - prog) * 0.8 + fv * 0.4;

      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fillStyle = hsl(hue, 85, 60 + fv * 30, alpha);
      ctx.fill();
    }
  }

  const cGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, 50 + bass / 4);
  cGrad.addColorStop(0,   `hsla(${(t * 2) % 360},80%,90%,0.9)`);
  cGrad.addColorStop(0.4, `hsla(${(t * 2 + 60) % 360},80%,60%,0.4)`);
  cGrad.addColorStop(1,   'transparent');
  ctx.fillStyle = cGrad;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 50 + bass / 4, 0, Math.PI * 2);
  ctx.fill();
}

// ─── Mode: Mirror Bars ────────────────────────────────────────────
function drawMirror(bass, mid, hi) {
  const len = freqData.length;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, W, H);

  const halfLen   = Math.floor(len * 0.6);
  const barW      = W / halfLen;
  const maxH      = H / 2 * 0.9;
  const beatBoost = 1 + bass / 300;

  for (let i = 0; i < halfLen; i++) {
    const fv    = freqData[i] / 255;
    const bh    = fv * maxH * beatBoost;
    const hue   = (i / halfLen * 240 + t * 0.8 + bass * 0.3) % 360;
    const x     = i * barW;
    const alpha = 0.6 + fv * 0.4;

    const g1 = ctx.createLinearGradient(0, H / 2 - bh, 0, H / 2);
    g1.addColorStop(0, hsl(hue, 90, 70, alpha));
    g1.addColorStop(1, hsl(hue, 90, 30, alpha * 0.3));
    ctx.fillStyle = g1;
    ctx.fillRect(x, H / 2 - bh, barW - 0.5, bh);

    const g2 = ctx.createLinearGradient(0, H / 2, 0, H / 2 + bh);
    g2.addColorStop(0, hsl(hue, 90, 30, alpha * 0.3));
    g2.addColorStop(1, hsl(hue, 90, 70, alpha * 0.05));
    ctx.fillStyle = g2;
    ctx.fillRect(x, H / 2, barW - 0.5, bh * 0.6);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(0, H / 2 - 1, W, 2);
}

// ─── Mode: Oscilloscope ───────────────────────────────────────────
function drawScope(bass, mid, hi) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, 0, W, H);

  const len   = timeData.length;
  const lines = 4;

  for (let l = 0; l < lines; l++) {
    const offset = (l / (lines - 1) - 0.5) * H * 0.7;
    const hue    = (l * 80 + t * 0.6 + bass * 0.4) % 360;
    const alpha  = 0.5 + 0.5 / (l + 1);
    const thick  = 1 + l * 0.5 + bass / 200;

    ctx.beginPath();
    ctx.lineWidth   = thick;
    ctx.strokeStyle = hsl(hue, 80, 60, alpha);

    for (let i = 0; i < len; i++) {
      const x    = (i / len) * W;
      const v    = (timeData[i] / 128) - 1;
      const warp = Math.sin(i / len * Math.PI * 6 + t * 0.05 + l) * 15 * (bass / 255);
      const y    = H / 2 + v * H * 0.35 + offset * 0.3 + warp;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < len; i += 8) {
    const x  = (i / len) * W;
    const v  = (timeData[i] / 128) - 1;
    const y  = H / 2 + v * H * 0.35;
    const fv = freqData[Math.floor(i * 0.4)] / 255;
    if (fv > 0.5) {
      ctx.beginPath();
      ctx.arc(x, y, fv * 4, 0, Math.PI * 2);
      ctx.fillStyle = hsl((t + i) * 0.5 % 360, 80, 70, fv * 0.7);
      ctx.fill();
    }
  }
}

// ─── Particles ────────────────────────────────────────────────────
function drawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.96; p.vy *= 0.96;
    p.life -= p.decay;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fillStyle = hsl(p.hue, 90, 70, p.life * 0.9);
    ctx.fill();
  }
}

// ─── Idle Animation ───────────────────────────────────────────────
function drawIdle() {
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  ctx.fillRect(0, 0, W, H);
  const n = 64;
  for (let i = 0; i < n; i++) {
    const v  = 0.04 + 0.03 * Math.sin(t * 0.03 + i * 0.4 + Math.sin(i * 0.2));
    const bh = v * H;
    const x  = i * (W / n);
    const hue = (i / n * 180 + t * 0.3) % 360;
    ctx.fillStyle = hsl(hue, 70, 40, 0.35);
    ctx.fillRect(x, H - bh, W / n - 0.5, bh);
  }
}

// ─── Start ────────────────────────────────────────────────────────
loop();
