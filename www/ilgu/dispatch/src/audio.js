// 복사본: fire-dispatch/src/audio.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 소리: 모두 코드로 만든다. 운전석 안이라 바깥 소리는 조금 먹먹하다
(function (D) {
  'use strict';
  const S = D.sound = { on: true }; let ac = null, out, noise, eng, wail, roar, wind, beep = 0, near = 0, queue = [];
  try { S.on = localStorage.getItem('dispatch.sound') !== '0'; } catch (e) { /* 저장 공간 없음 */ }
  S.toggle = () => { S.on = !S.on; try { localStorage.setItem('dispatch.sound', S.on ? '1' : '0'); } catch (e) { /* 저장 공간 없음 */ } if (out) out.gain.value = S.on ? 0.5 : 0; if (!S.on) S.hushVoice(); };
  S.init = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = S.on ? 0.5 : 0; const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; }, gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    // 디젤 엔진: 낮은 톱니파 둘에 덜덜거림을 얹는다
    const eg = gain(0, out), ef = filt('lowpass', 260, 1.2, eg), o1 = osc('sawtooth', 32, gain(0.55, ef)), o2 = osc('square', 16, gain(0.4, ef)), rat = ac.createBufferSource(); rat.buffer = noise; rat.loop = true; const rg = gain(0.12, ef); rat.connect(filt('bandpass', 180, 0.8, rg)); rat.start(); eng = { g: eg, f: ef, o1, o2 };
    const wg = gain(0, out), wf = filt('lowpass', 500, 0.4, wg), wn = ac.createBufferSource(); wn.buffer = noise; wn.loop = true; wn.connect(wf); wn.start(); wind = { g: wg, f: wf };
    const sg = gain(0, out), sf = filt('lowpass', 1500, 0.5, sg), sb = filt('bandpass', 950, 0.6, sf), s1 = osc('sawtooth', 600, gain(0.5, sb)), s2 = osc('square', 602, gain(0.25, sb)); wail = { g: sg, o1: s1, o2: s2 };
    // 공기를 끊어 내는 회전판 소리: 배음을 직접 정한 파형에 바람 소리를 조금 섞는다
    const rgn = gain(0, out), rf = filt('lowpass', 2600, 0.5, rgn), re = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0]), im = new Float32Array([0, 1, 0.55, 0.42, 0.2, 0.13, 0.08, 0.05, 0.03]), wave = ac.createPeriodicWave(re, im), r1 = ac.createOscillator(), r2 = ac.createOscillator(), rb = filt('bandpass', 1200, 2.5, gain(0.22, rf)), rn = ac.createBufferSource(); r1.setPeriodicWave(wave); r2.setPeriodicWave(wave); r1.connect(gain(0.5, rf)); r2.connect(gain(0.22, rf)); r1.start(); r2.start(); rn.buffer = noise; rn.loop = true; rn.connect(rb); rn.start(); roar = { g: rgn, o1: r1, o2: r2, b: rb };
  };
  const burst = (type, f, q, t, dur, vol) => { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), a = ac.currentTime + t; s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(0.0008, a + dur); s.connect(b); b.connect(g); g.connect(out); s.start(a, Math.random()); s.stop(a + dur); };
  const tone = (type, f, t, dur, vol) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + 0.02); g.gain.setValueAtTime(vol, a + dur - 0.04); g.gain.linearRampToValueAtTime(0, a + dur); o.connect(g); g.connect(out); o.start(a); o.stop(a + dur); };
  S.hit = (grade) => { if (grade === 1) { burst('bandpass', 2300, 2, 0, 0.35, 0.35); burst('lowpass', 300, 1, 0, 0.12, 0.6); } else { burst('lowpass', 140, 1, 0, 0.5, 1.6); burst('bandpass', 1500, 0.8, 0, 0.4, 0.7); if (grade === 3) for (let i = 0; i < 7; i++) burst('highpass', 3500 + Math.random() * 3000, 2, 0.08 + Math.random() * 0.5, 0.14, 0.3); } };
  // 방지턱: 천천히 넘으면 낮은 쿵, 빠르면 큰 충격음에 실은 장비가 덜그럭거린다
  S.bump = (k) => { burst('lowpass', 105, 1.2, 0, 0.16 + k * 0.2, 0.35 + k * 1.25); burst('lowpass', 320, 1, 0.01, 0.09, 0.12 + k * 0.5); if (k > 0.3) for (let i = 0; i < 3 + k * 6; i++) burst('bandpass', 1500 + Math.random() * 2600, 5, 0.06 + Math.random() * 0.4, 0.07, 0.1 + k * 0.2); };
  S.horn = () => { tone('sawtooth', 233, 0, 0.55, 0.13); tone('sawtooth', 294, 0, 0.55, 0.11); };
  // 소방서 안: 출동벨, 발소리, 옷, 셔터, 시동
  S.bell = () => { for (let i = 0; i < 4; i++) { tone('square', 784, i * 0.36, 0.17, 0.07); tone('square', 587, i * 0.36 + 0.18, 0.17, 0.07); } };
  S.foot = (run, hard) => { burst('lowpass', hard ? 420 : 300, 1.2, 0, run ? 0.09 : 0.07, run ? 0.5 : 0.25); burst('bandpass', hard ? 2100 : 1400, 1, 0, 0.035, run ? 0.1 : 0.05); };
  S.cloth = (id) => { if (id === 'helmet') { burst('bandpass', 900, 3, 0.5, 0.08, 0.4); burst('bandpass', 2600, 5, 0.75, 0.04, 0.35); return; } for (let i = 0; i < 6; i++) burst('bandpass', 1300 + Math.random() * 1500, 0.7, i * 0.24, 0.2, 0.1 + Math.random() * 0.1); if (id === 'coat') for (let i = 0; i < 16; i++) burst('bandpass', 2800 + i * 60, 5, 1.05 + i * 0.03, 0.03, 0.16); };
  S.paper = () => { burst('highpass', 3200, 0.7, 0, 0.16, 0.18); burst('highpass', 4200, 0.7, 0.12, 0.1, 0.12); };
  S.print = () => { for (let i = 0; i < 9; i++) burst('bandpass', 1500 + (i % 2) * 500, 6, i * 0.1, 0.07, 0.09); };
  S.door = () => { burst('lowpass', 190, 1, 0, 0.25, 1.1); burst('bandpass', 1100, 1.5, 0.02, 0.09, 0.35); };
  S.start = () => { for (let i = 0; i < 7; i++) burst('lowpass', 240, 2, i * 0.12, 0.1, 0.7); };
  let motor = null; S.shutter = (on) => { if (!ac) return; if (!motor) { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 74; b.type = 'lowpass'; b.frequency.value = 520; g.gain.value = 0; o.connect(b); b.connect(g); g.connect(out); o.start(); motor = g; } motor.gain.setTargetAtTime(on ? 0.09 : 0, ac.currentTime, 0.12); if (on && Math.random() < 0.12) burst('bandpass', 1500 + Math.random() * 900, 4, 0, 0.06, 0.09); };
  S.click = () => burst('bandpass', 2600, 4, 0, 0.03, 0.4);
  S.update = function (G, dt, live) {
    if (!ac) return; const t = G.truck, now = ac.currentTime, sp = Math.abs(t.v), set = (p, v, k) => p.setTargetAtTime(v, now, k || 0.06), load = t.gas;
    if (!live) { [eng, wind, wail, roar].forEach((q) => set(q.g.gain, 0, 0.12)); return; }
    // 기어가 올라갈 때마다 회전수가 떨어졌다 다시 오른다
    const gear = [0, 3.2, 6.8, 11, 16, 30], i = Math.max(1, gear.findIndex((v) => sp < v)), rpm = 0.32 + 0.68 * (sp - gear[i - 1]) / (gear[i] - gear[i - 1]) * (sp > 0.3 ? 1 : 0) + load * 0.16; const f = 24 + rpm * 46; set(eng.o1.frequency, f, 0.09); set(eng.o2.frequency, f / 2, 0.09); set(eng.f.frequency, 190 + rpm * 330 + load * 260); set(eng.g.gain, 0.3 + load * 0.26);
    set(wind.g.gain, Math.min(0.2, sp * 0.0105)); set(wind.f.frequency, 260 + sp * 34);
    // 사이렌: 천천히 올라갔다 내려오는 소리
    const q = (now % 4.4) / 4.4, u = q < 0.45 ? Math.sin(q / 0.45 * Math.PI / 2) : Math.cos((q - 0.45) / 0.55 * Math.PI / 2); set(wail.o1.frequency, 520 + 700 * u, 0.03); set(wail.o2.frequency, 523 + 702 * u, 0.03); const talk = window.speechSynthesis && speechSynthesis.speaking; set(wail.g.gain, t.siren && !G.hush ? (talk ? 0.045 : 0.1) : 0, 0.1);
    const hz = 90 + 540 * Math.pow(t.spin || 0, 0.8); set(roar.o1.frequency, hz, 0.04); set(roar.o2.frequency, hz * 1.004, 0.04); set(roar.b.frequency, hz * 2, 0.05); set(roar.g.gain, t.spin > 0.03 ? (talk ? 0.12 : 0.24) * Math.min(1, t.spin * 1.6) : 0, 0.08); // 손을 뗀 뒤 꺼지는 길이는 truck.js가 정한다
    // 경고음: 옆이나 앞이 바짝 붙을수록 잦게 울린다
    near -= dt; const w = Math.max(...G.warn); if (w > 0.45 && sp > 0.1 && near <= 0) { near = 0.62 - w * 0.46; tone('square', w > 0.85 ? 1500 : 1180, 0, 0.055, 0.03); }
    beep -= dt; if (t.rev && beep <= 0) { beep = 0.95; tone('square', 1050, 0, 0.42, 0.035); }
    if (G.scrape && sp > 0.2 && Math.random() < dt * 22) burst('bandpass', 1700 + Math.random() * 1500, 3, 0, 0.12, 0.2);
  };
  // ---- 3층 안: 면체로 쉬는 숨, 타는 소리, 물, 경종, 공기 경보
  S.radio = () => { burst('bandpass', 1800, 1.5, 0, 0.1, 0.25); burst('bandpass', 1500, 1.5, 0.9, 0.08, 0.2); };
  S.crawl = (low) => { if (low) { burst('bandpass', 700 + Math.random() * 500, 0.7, 0, 0.2, 0.14); burst('lowpass', 260, 1, 0.05, 0.09, 0.22); } else { burst('lowpass', 330, 1.2, 0, 0.09, 0.32); burst('bandpass', 1500, 1, 0, 0.04, 0.06); } };
  S.mask = () => { for (let i = 0; i < 4; i++) burst('bandpass', 1500 + i * 300, 1, i * 0.1, 0.12, 0.14); burst('highpass', 3500, 0.8, 0.5, 0.5, 0.3); };
  S.charge = () => { burst('lowpass', 420, 0.8, 0, 0.9, 0.8); burst('bandpass', 900, 0.8, 0.15, 0.8, 0.25); };
  S.knock = () => { burst('bandpass', 900, 0.8, 0, 0.22, 0.12); burst('lowpass', 240, 1.5, 0.1, 0.1, 0.4); };
  S.roll = () => { burst('lowpass', 190, 0.7, 0, 1.9, 1.7); burst('bandpass', 620, 0.6, 0.05, 1.3, 0.55); };
  S.alarm = () => { tone('square', 2300, 0, 0.12, 0.05); tone('square', 2300, 0.2, 0.12, 0.05); };
  let hall = null, breath = 0, inhale = false, strike = 0, snap = 0, pip = 0;
  S.floor = function (Z, dt, live) {
    if (!ac) return; const now = ac.currentTime, set = (p, v, k) => p.setTargetAtTime(v, now, k || 0.08);
    if (!hall) { if (!live) return; const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random()); return { b, g }; }, o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.value = 2650; og.gain.value = 0; o.connect(og); og.connect(out); o.start(); hall = { air: loop('bandpass', 1100, 0.9), fire: loop('lowpass', 210, 0.6), low: loop('bandpass', 560, 0.5), jet: loop('bandpass', 1500, 0.35), rush: loop('lowpass', 300, 0.6), whistle: { o, g: og } }; }
    if (!live) { Object.values(hall).forEach((q) => set(q.g.gain, 0, 0.1)); return; }
    const p = Z.me, G = globalThis.G, W = G.W; let near = 0; for (let y = Math.max(0, Math.floor(p.y) - 9); y < Math.min(G.H, p.y + 9); y++) for (let x = Math.max(0, Math.floor(p.x) - 9); x < Math.min(W, p.x + 9); x++) { const h = Z.L.fire[y * W + x]; if (h > 0.05) near += h / (2 + (x - p.x) ** 2 + (y - p.y) ** 2); }
    near = Math.min(1, near * 0.8) * (Z.open && !Z.door.open && !Z.door.gone ? 0.45 : 1); const talk = window.speechSynthesis && speechSynthesis.speaking ? 0.6 : 1;
    set(hall.fire.g.gain, (0.12 * Math.sqrt(near) + 0.5 * near + Z.burst * 0.5) * talk, 0.25); set(hall.low.g.gain, 0.11 * near * talk * (0.7 + Math.random() * 0.6), 0.09); snap -= dt; if (snap <= 0 && near > 0.02) { snap = 0.04 + Math.random() * 0.35 / (0.3 + near); burst('bandpass', 1200 + Math.random() * 3200, 4, 0, 0.03 + Math.random() * 0.05, (0.05 + Math.random() * 0.22) * Math.sqrt(near)); }
    // 숨: 들이쉴 때 공기 밸브가 쉭 열리고, 내쉴 때는 낮고 짧다. 힘들수록 빨라진다
    if (p.mask) { breath -= dt; if (breath <= 0) { inhale = !inhale; const hard = Math.min(1, p.v / 2.4 * 0.5 + p.heat * 0.7 + (Z.spray ? 0.2 : 0)); breath = (inhale ? 1.35 : 1.75) * (1 - 0.42 * hard); const g = hall.air.g.gain, v = (inhale ? 0.16 : 0.085) * (0.8 + hard * 0.5) * talk; hall.air.b.frequency.setTargetAtTime(inhale ? 1650 : 620, now, 0.05); g.cancelScheduledValues(now); g.setTargetAtTime(v, now, 0.1); g.setTargetAtTime(0.0001, now + breath * 0.62, 0.12); burst('bandpass', inhale ? 2600 : 1300, 3, 0, 0.025, 0.12); } }
    set(hall.jet.g.gain, (Z.spray === 1 ? 0.2 : Z.spray === 2 ? 0.27 : 0) * talk, 0.05); set(hall.jet.b.frequency, Z.spray === 2 ? 2600 : 1300, 0.05); set(hall.rush.g.gain, Z.spray ? 0.3 : 0, 0.06);
    if (Z.steam.length && Math.random() < dt * 9) burst('highpass', 3200, 0.6, 0, 0.3, 0.1);
    // 경종: 쇠종을 빠르게 때린다. 멀고 벽이 있어 조금 작다
    if (Z.alarm) { strike -= dt; if (strike <= 0) { strike = 0.105; let d = 99; Z.F.hydrants.forEach((h) => { d = Math.min(d, Math.hypot(h.x - p.x, h.y - p.y)); }); const v = 0.05 / (1 + d * 0.16) * (Z.inside ? 1 : 0.5); if (S.on) { tone('triangle', 1180, 0, 0.1, v); tone('sine', 2790, 0, 0.07, v * 0.6); } } }
    const w = p.mask && p.air <= D.ENTER.alarm && Z.state === 'enter'; if (w) { pip -= dt; if (pip <= 0) { pip = p.air <= 25 ? 0.55 : 1.1; if (S.on) [0, 0.13, 0.26].slice(0, p.air <= 25 ? 2 : 3).forEach((d) => { tone('square', 2050, d, 0.085, 0.07); tone('sine', 2050, d, 0.085, 0.09); }); } } else pip = 0; set(hall.whistle.o.frequency, 2600 + Math.sin(now * 38) * 110, 0.01); set(hall.whistle.g.gain, w ? 0.02 : 0, 0.05);
  };
  // 무전, 내비, 동료의 말. 밀린 말은 버리고 새 말을 먼저 한다
  let voice = null; const pick = () => { if (!voice && window.speechSynthesis) voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ko')) || null; return voice; };
  S.say = function (text, kind, vol) {
    if (kind === 'radio') { burst('bandpass', 1800, 1.5, 0, 0.12, 0.3); } else if (kind === 'navi') { tone('sine', 880, 0, 0.12, 0.1); tone('sine', 1174, 0.12, 0.16, 0.1); }
    if (!S.on || !window.speechSynthesis) return; pick(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = 'ko-KR'; u.volume = vol || 0.95; u.rate = kind === 'mate' ? 1.3 : kind === 'radio' ? 1.12 : 1.1; if (kind === 'caller') u.rate = 1.45; u.pitch = kind === 'caller' ? 1.5 : kind === 'mate' ? 0.75 : kind === 'radio' ? 0.9 : 1.15; if (kind === 'mate' && speechSynthesis.speaking && queue === 'mate') speechSynthesis.cancel(); queue = kind; if (!speechSynthesis.pending) speechSynthesis.speak(u);
  };
  S.hushVoice = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
})(globalThis.D = globalThis.D || {});
