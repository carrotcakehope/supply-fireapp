// 운전음. 복사해 오는 audio.js의 엔진과 바람 소리(톱니파)는 떼어 내고 이것으로 바꾼다.
// 실제 대형 트럭 녹음(bigsoundbank 1442, 1443, 2999)을 재서 음역과 떨림을 맞췄다. 녹음 자체는 쓰지 않는다
// 잰 결과: 한 방씩 튀는 소리가 아니라 넓게 깔린 소음이 폭발 박자에 맞춰 18%쯤만 떨리고, 57Hz와 86Hz의 낮은 울림이 얹힌다. 달리면 떨림과 울림은 묻히고 500~1000Hz 소음이 주가 된다
(function (D) {
  'use strict';
  const RPM = [570, 800, 1100, 1450, 1850, 2300], RATE = 24000, N = 65536, PI = Math.PI;
  // 거꾸로 푸는 푸리에 변환. 처음과 끝이 저절로 이어지는 2.7초짜리 소리가 나온다
  function unfold(re, im) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let l = 2; l <= N; l <<= 1) { const h = l >> 1, wr = Math.cos(2 * PI / l), wi = Math.sin(2 * PI / l); for (let i = 0; i < N; i += l) { let c = 1, s = 0; for (let k = i; k < i + h; k++) { const b = k + h, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[k] - x; im[b] = im[k] - y; re[k] += x; im[k] += y; const t = c * wr - s * wi; s = c * wi + s * wr; c = t; } } } return re;
  }
  // 옥타브(31Hz부터 8kHz까지)마다 잰 크기(dB). 앞은 서서 도는 엔진, 뒤는 시속 50km로 달리는 트럭
  const STAND = [-34, -20, -17, -11, -7, -7, -11, -16, -25], DRIVE = [-40, -24, -11, -9, -6, -5, -10, -19, -27];
  D.engineLoop = function (rpm, seed) {
    const R = D.rng(seed || 41), u = D.clamp((rpm - 570) / 1000, 0, 1), laps = Math.round(rpm / 120 * N / RATE), fire = laps * 6, hz = RATE / N, rms = (a) => { let e = 0; for (let i = 0; i < N; i++) e += a[i] * a[i]; return Math.sqrt(e / N) || 1; };
    // 넓게 깔린 소음
    const nr = new Float64Array(N), ni = new Float64Array(N); for (let k = Math.ceil(24 / hz); k < N / 2; k++) { const o = D.clamp(Math.log2(k * hz / 31.25), 0, 7.999), q = Math.floor(o), w = o - q, a = (v) => v[q] + (v[q + 1] - v[q]) * w, g = Math.pow(10, (a(STAND) * (1 - u) + a(DRIVE) * u) / 20) / Math.sqrt(k), p = R() * 2 * PI, m = g * Math.sqrt(-Math.log(1 - R() * 0.9999)); nr[k] = m * Math.cos(p); ni[k] = m * Math.sin(p); }
    // 낮은 울림: 폭발 박자의 곱절들. 차체가 잘 울리는 57Hz 둘레가 가장 크다. 회전이 조금씩 흔들려 한 점이 아니라 살짝 번져 있다
    const tr = new Float64Array(N), ti = new Float64Array(N); for (let h = 1; h <= 28; h++) { const f = fire * h / 2 * hz; if (f > 420) break; const half = h % 2, g = (half ? 0.1 : 1) * (Math.exp(-Math.pow(Math.log2(f / 60) / 0.5, 2)) + 0.13 + 0.12 * Math.exp(-Math.pow(Math.log2(f / 300) / 0.5, 2))) * (f < 40 ? 0.25 : 1); for (let d = -3; d <= 3; d++) { const p = R() * 2 * PI, m = g * Math.exp(-d * d / 2.5) * (0.6 + R() * 0.8), k = Math.round(fire * h / 2) + d; tr[k] += m * Math.cos(p); ti[k] += m * Math.sin(p); } }
    const n = unfold(nr, ni), t = unfold(tr, ti), a = 1 / rms(n), b = (0.8 - 0.42 * u) / rms(t), m = 0.27 - 0.2 * u, CYL = [0, 0.05, -0.04, 0.03, -0.05, 0.01], out = new Float32Array(N); for (let i = 0; i < N; i++) { const q = i / N * fire, c = CYL[Math.floor(q) % 6] * (1 - u); out[i] = n[i] * a * (1 + m * Math.cos(2 * PI * q) + m * 0.3 * Math.cos(4 * PI * q + 1) + c) + t[i] * b; }
    const e = 0.2 / rms(out); for (let i = 0; i < N; i++) out[i] *= e; return out;
  };

  // 자동변속기. 올려 붙일 때 회전수가 툭 떨어지고, 가속페달을 떼면 천천히 가라앉는다
  const UP = [3.4, 6.4, 10.2, 15.2, 40], PER = [600, 319, 200, 134, 96];
  D.gearbox = () => ({ g: 0, rpm: 620, shift: 0, load: 0, boost: 0, ev: [] });
  D.stepGear = function (B, sp, gas, dt) {
    B.ev = []; B.shift = Math.max(0, B.shift - dt); const want = Math.max(620 + gas * 420 * Math.max(0, 1 - sp / 3), sp * PER[B.g] + gas * 130);
    if (!B.shift) { if (B.g < 4 && sp * PER[B.g] > 1500 + gas * 520) { B.g++; B.shift = 0.42; B.ev.push('up'); } else if (B.g > 0 && sp < UP[B.g - 1] * 0.62) { B.g--; B.shift = 0.3; B.ev.push('down'); } }
    B.rpm += (want - B.rpm) * (1 - Math.exp(-dt * (B.shift ? 7 : want > B.rpm ? 4.2 : 3))); B.load += ((B.shift ? 0.12 : gas) - B.load) * (1 - Math.exp(-dt * 9)); const b = B.load * D.clamp((B.rpm - 800) / 1100, 0, 1); B.boost += (b - B.boost) * (1 - Math.exp(-dt * (b > B.boost ? 1.6 : 4.5))); return B;
  };

  const S = D.sound, base = { init: S.init, update: S.update, bump: S.bump }; let ac = null, out = null, noise = null, E = null, box = null, brake = 0, foot = 0, gap = 0, idle = 0, crank = 0, fx = null;
  // audio.js가 소리판을 만들 때 옆에서 지켜보다가 엔진(260Hz)과 바람(500Hz) 줄만 뽑아 둔다. 사이렌(1500Hz)은 확성기를 거치게 한다
  S.init = function () {
    if (ac || typeof window === 'undefined') return base.init(); const N = window.AudioContext || window.webkitAudioContext, key = window.AudioContext ? 'AudioContext' : 'webkitAudioContext'; if (!N) return base.init(); const cut = {}, gains = []; let made = null;
    window[key] = function () { made = new N(); const f = made.createBiquadFilter.bind(made), g = made.createGain.bind(made), bag = []; made.createBiquadFilter = () => { const b = f(); bag.push(b); return b; }; made.createGain = () => { const b = g(); gains.push(b); return b; }; made.done = () => { delete made.createBiquadFilter; delete made.createGain; bag.forEach((b) => { if (b.type === 'lowpass') cut[Math.round(b.frequency.value)] = b; }); }; return made; };
    try { base.init(); } finally { window[key] = N; } if (!made) return; made.done(); ac = made; out = gains[0]; if (S.decks) S.decks.push(() => ac); build(cut);
  };
  function build(cut) {
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, q, to, db) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (db) b.gain.value = db; b.connect(to); return b; };
    noise = ac.createBuffer(1, RATE * 3, RATE); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hiss = (to) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
    [260, 500].forEach((k) => { if (cut[k]) cut[k].disconnect(); });
    // 엔진: 운전실 안이라 높은 소리는 유리와 바닥판에 막혀 줄어든다. 페달을 밟으면 조금 트인다
    const vol = gain(0, out), cab = filt('highshelf', 700, 0.7, vol, -9), tone = filt('lowpass', 1400, 0.5, cab), L = RPM.map((r, i) => { const w = D.engineLoop(r, 41 + i * 7), b = ac.createBuffer(1, w.length, RATE); b.copyToChannel ? b.copyToChannel(w, 0) : b.getChannelData(0).set(w); const s = ac.createBufferSource(), g = gain(0, tone); s.buffer = b; s.loop = true; s.connect(g); s.start(0, Math.random() * 2); return { r, s, g }; });
    const tg = gain(0, out), tb = filt('bandpass', 3000, 9, tg); hiss(tb); // 터보: 가는 바람 소리
    const rg = gain(0, out), rl = filt('lowpass', 210, 0.5, rg); hiss(rl); const mg = gain(0, out), rm = filt('bandpass', 520, 0.4, mg); hiss(rm); // 노면과 타이어
    fx = gain(0.5, out); // 변속, 브레이크, 덜컹거림 같은 짧은 소리
    // 사이렌: 지붕 확성기의 좁은 울림과 건물에 부딪혀 돌아오는 메아리
    if (cut[1500]) { const s = cut[1500], shape = ac.createWaveShaper(), cv = new Float32Array(257), wet = ac.createDelay(1), back = gain(0.32, wet), dl = filt('lowpass', 1300, 0.5, back); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6) * 0.62; shape.curve = cv; const sg = (E = { siren: gain(0, out) }).siren; s.disconnect(); s.connect(shape); const horn = filt('highpass', 420, 0.7, filt('peaking', 1250, 1.4, filt('peaking', 2400, 2, sg, 5), 7)); shape.connect(horn); wet.delayTime.value = 0.19; horn.connect(wet); wet.connect(dl); wet.connect(filt('lowpass', 1500, 0.5, gain(0.3, sg))); }
    E = Object.assign(E || {}, { vol, tone, cab, L, tg, tb, rg, rl, mg });
  }
  const puff = (type, f, q, t, dur, vol, f2) => { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), a = ac.currentTime + t; s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, a); if (f2) b.frequency.exponentialRampToValueAtTime(f2, a + dur); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(vol, a + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, a + dur); s.connect(b); b.connect(g); g.connect(fx); s.start(a, Math.random() * 2); s.stop(a + dur + 0.02); };
  const thud = (f, f2, t, dur, vol) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f2, a + dur); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(vol, a + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, a + dur); o.connect(g); g.connect(fx); o.start(a); o.stop(a + dur + 0.02); };
  // 시동: 시동 모터가 몇 번 힘겹게 돌리다가 걸린다
  S.start = function () { if (!ac) return; for (let i = 0; i < 6; i++) { thud(92, 58, i * 0.14, 0.13, 0.34); puff('bandpass', 760 + i * 25, 3, i * 0.14, 0.13, 0.3, 560); } puff('lowpass', 420, 0.8, 0.82, 0.5, 0.8, 160); crank = 0.8; };
  // 방지턱: 차체가 내려앉는 묵직한 쿵 뒤에 판스프링과 적재함 장비가 덜그럭거린다
  S.bump = function (k) { if (!ac) return base.bump(k); thud(88 + k * 20, 38, 0, 0.2 + k * 0.14, 0.45 + k * 0.7); puff('lowpass', 300, 0.8, 0, 0.13, 0.3 + k * 0.6); thud(64, 34, 0.24, 0.2, 0.16 + k * 0.34); for (let i = 0; i < 3 + k * 8; i++) { const t = 0.03 + Math.random() * 0.42; puff('bandpass', 900 + Math.random() * 2600, 9, t, 0.05, (0.12 + k * 0.3) * (1 - t)); } };
  S.update = function (G, dt, live) {
    base.update(G, dt, live); if (!ac || !E) return; const now = ac.currentTime, set = (p, v, k) => p.setTargetAtTime(v, now, k || 0.06), t = G && G.truck; box = box || D.gearbox();
    if (!live || !t) { [E.vol, E.tg, E.rg, E.mg, E.siren].forEach((q) => q && set(q.gain, 0, 0.12)); return; }
    const sp = Math.abs(t.v), gas = D.clamp(t.gas || 0, 0, 1), B = D.stepGear(box, sp, gas, dt); idle += dt; crank = Math.max(0, crank - dt); const rpm = B.rpm + Math.sin(idle * 5.3) * 5 + Math.sin(idle * 13.7) * 4 + (crank > 0 ? 200 : 0), i = D.clamp(RPM.findIndex((r) => r > rpm), 1, RPM.length - 1), u = D.clamp((rpm - RPM[i - 1]) / (RPM[i] - RPM[i - 1]), 0, 1), hot = D.talking ? D.talking() : !!(window.speechSynthesis && speechSynthesis.speaking);
    E.L.forEach((q, k) => { set(q.g.gain, k === i - 1 ? Math.cos(u * PI / 2) : k === i ? Math.sin(u * PI / 2) : 0, 0.05); set(q.s.playbackRate, D.clamp(rpm / q.r, 0.6, 1.6), 0.04); });
    // 엔진사이렌이나 사이렌이 울리면 차 소리는 뒤로 물러난다. 말이 나올 때도 그렇다
    const loud = D.clamp((t.spin || 0) * 1.6, 0, 1), back = (1 - 0.45 * loud) * (t.siren && !G.hush ? 0.85 : 1) * (hot ? 0.7 : 1), r = Math.min(1, sp / 17);
    set(E.vol.gain, (crank > 0.05 ? 0.05 : 0.17 + 0.05 * r + B.load * 0.13) * back * (D.engineLeft ? D.engineLeft(G) : 1) /* 퍼지면 털털거리다 꺼진다 */, G.body && G.body.dead ? 0.03 : 0.12); set(E.tone.frequency, 1300 + B.load * 1500, 0.12); set(E.cab.gain, -10 + B.load * 4, 0.15);
    const f = 2100 + rpm * 1.9 * (0.4 + B.boost); set(E.tb.frequency, f, 0.15); set(E.tg.gain, 0.02 * B.boost * B.boost * back, 0.2);
    set(E.rg.gain, 0.24 * Math.pow(r, 1.2) * back, 0.2); set(E.rl.frequency, 130 + sp * 7, 0.2); set(E.mg.gain, 0.05 * Math.pow(r, 1.5) * back, 0.2);
    if (E.siren) set(E.siren.gain, t.siren && !G.hush ? (hot ? 0.06 : 0.13) : 0, 0.1);
    B.ev.forEach((e) => { thud(70, 44, 0.05, 0.12, e === 'up' ? 0.2 : 0.12); if (e === 'up') puff('highpass', 2600, 0.7, 0.02, 0.16, 0.05); });
    // 에어브레이크: 밟았던 페달을 떼면 공기가 빠진다
    const b = t.rev ? 0 : t.brake || 0; if (b > 0.3) brake = Math.min(1, brake + dt * 2.5); else if (b < 0.1 && brake > 0.25) { puff('highpass', 2300, 0.6, 0, 0.3 + brake * 0.35, 0.1 + brake * 0.14, 5200); brake = 0; } if (b > 0.3 && !foot) puff('bandpass', 3200, 0.8, 0, 0.12, 0.05); foot = b > 0.3;
    // 고르지 않은 길: 이따금 바퀴가 툭 떨어지고 장비가 가볍게 부딪힌다
    if ((gap -= dt * sp) < 0) { if (sp > 2) { const v = 0.05 + Math.random() * 0.12; thud(80 + Math.random() * 25, 48, 0, 0.1, v * Math.min(1, sp / 9)); if (Math.random() < 0.45) puff('bandpass', 1300 + Math.random() * 1900, 8, 0.03, 0.05, v * 0.45); } gap = 7 + Math.random() * 22; }
  };
})(globalThis.D = globalThis.D || {});
