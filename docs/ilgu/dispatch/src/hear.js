// 경종: 검색이 끝날 때까지 울리고, 무전이나 말이 나오는 동안만 작아진다. audio.js의 경종도 끄고 이것으로 바꾼다
// 불타는 소리: 길을 따라 잰 거리로 커지고, 불이 있는 쪽 귀에서 들린다. 복사본인 audio.js의 가운데 불 소리는 끄고 이것으로 바꾼다
(function (D) {
  'use strict';
  const base = D.sound.floor, none = new Float32Array(globalThis.G.W * globalThis.G.H); let ac = null, h = null, snap = 0, pan = 0, strike = 0, until = 0;
  function start() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ac = new C(); const out = ac.createGain(), side = ac.createStereoPanner(), noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = noise.getChannelData(0); out.gain.value = 0; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; side.connect(out); out.connect(ac.destination);
    const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(side); s.start(0, Math.random()); return g.gain; };
    const bell = ac.createGain(); bell.gain.value = 0; bell.connect(ac.destination); h = { bell, out: out.gain, side, noise, deep: loop('lowpass', 210, 0.6), low: loop('bandpass', 560, 0.5) }; return true;
  }
  const crack = (v) => { const now = ac.currentTime, len = 0.03 + Math.random() * 0.05, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = h.noise; b.type = 'bandpass'; b.frequency.value = 1200 + Math.random() * 3200; b.Q.value = 4; g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(0.0001, now + len); s.connect(b); b.connect(g); g.connect(h.side); s.start(now, Math.random() * 1.8, len + 0.02); };
  const ding = (f, type, v, len) => { const now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + 0.015); g.gain.setValueAtTime(v, now + len - 0.04); g.gain.linearRampToValueAtTime(0, now + len); o.connect(g); g.connect(h.bell); o.start(now); o.stop(now + len); };
  // 출동벨: 실제 소방서 출동벨 녹음에서 음 높이, 길이, 배음 세기를 재서 만든 가락. 시플랫 레 파 레 파 레 시플랫을 두 번 울린다. 녹음에서 잰 길이대로는 늘어지게 들려서 FAST배로 줄여 빠르게 친다 (모두 2.6초)
  // 음마다 [높이, 배음 세기]. 복도 스피커에서 나오는 소리라 짧은 울림을 조금 섞는다
  const NOTE = { B: [466, [0.41, 0.33, 0.52, 0.18, 0.08, 0.08]], D: [577, [0.99, 0.77, 0.38, 0.14, 0.3]], F: [699, [0.97, 1.5, 0.23, 0.08, 0.02]] }, TUNE = [['B', 0, 0.15], ['D', 0.19, 0.12], ['F', 0.315, 0.15], ['D', 0.515, 0.13], ['F', 0.66, 0.12], ['D', 0.86, 0.17], ['B', 1.085, 0.28]], FAST = 0.85;
  D.chime = function (C, to, at) {
    const mix = C.createGain(), echo = C.createDelay(0.5), back = C.createGain(), dull = C.createBiquadFilter(); mix.gain.value = 0.2; mix.connect(to); echo.delayTime.value = 0.085; back.gain.value = 0.3; dull.type = 'lowpass'; dull.frequency.value = 1900; mix.connect(echo); echo.connect(dull); dull.connect(back); back.connect(echo); back.connect(to);
    const wave = {}; for (const k in NOTE) { const l = NOTE[k][1]; wave[k] = C.createPeriodicWave(new Float32Array(l.length + 1), new Float32Array([0, ...l])); }
    [0, 1.67].forEach((r) => TUNE.forEach(([k, t0, l0]) => { const t = (r + t0) * FAST, len = l0 * FAST; const o = C.createOscillator(), g = C.createGain(), a = at + t; o.setPeriodicWave(wave[k]); o.frequency.value = NOTE[k][0]; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + 0.012); const low = t0 > 1 ? 0.45 : 0.75; g.gain.linearRampToValueAtTime(low, a + len - 0.03); /* 끝 음은 여리게 사라진다 */ g.gain.linearRampToValueAtTime(0, a + len + 0.02); o.connect(g); g.connect(mix); o.start(a); o.stop(a + len + 0.05); }));
  };
  D.sound.bell = () => { if (!D.sound.on || !ac && !start()) return; if (ac.state === 'suspended') ac.resume(); D.chime(ac, ac.destination, ac.currentTime + 0.03); };
  // 말이 나오는 동안인가. 녹음이든 기계음이든 글 길이로 어림하고, 기계음은 끝날 때까지 본다
  const say = D.sound.say; D.sound.say = function (text) { until = Math.max(until, performance.now() + 700 + String(text).length * 130); return say.apply(D.sound, arguments); };
  D.talking = () => performance.now() < until || !!(window.speechSynthesis && speechSynthesis.speaking);
  // 들리는 크기(0~1)와 좌우(-1~1). 화면에서 왼쪽에 있으면 왼쪽에서 들린다
  D.hear = (Z) => { const w = Z && Z.draft; if (!w) return [0, 0]; const k = Math.floor(Z.me.y) * globalThis.G.W + Math.floor(Z.me.x), d = w.d[k]; return d > 900 ? [0, 0] : [Math.exp(-d / 9) * Math.min(1, 0.45 + Z.fires / 30), -w.x[k] * 0.9]; };
  D.sound.floor = function (Z, dt, live) {
    base(Z && Z.L ? Object.create(Z, { L: { value: { fire: none } }, alarm: { value: false } }) : Z, dt, live); if (!live && !ac) return; if (!ac && !start()) return; const now = ac.currentTime, set = (p, v, k) => p.setTargetAtTime(v, now, k); if (!live) { set(h.out, 0, 0.1); set(h.bell.gain, 0, 0.05); return; }
    if (ac.state === 'suspended') ac.resume(); const [v, x] = D.hear(Z), talk = window.speechSynthesis && speechSynthesis.speaking ? 0.6 : 1; pan += (x - pan) * (1 - Math.exp(-dt * 5)); h.side.pan.value = pan; set(h.out, D.sound.on ? 0.5 * talk : 0, 0.1);
    // 쇠종을 빠르게 때린다. 소화전 위 경종에서 멀수록 작고, 말이 나오면 3분의 1로 줄었다가 천천히 돌아온다
    const hush = D.talking(); set(h.bell.gain, D.sound.on ? hush ? 0.16 : 0.5 : 0, hush ? 0.06 : 0.35);
    if (Z.alarm && (strike -= dt) <= 0) { strike = 0.105; let d = 99; Z.F.hydrants.forEach((q) => { d = Math.min(d, Math.hypot(q.x - Z.me.x, q.y - Z.me.y)); }); const v = 0.05 / (1 + d * 0.16) * (Z.inside ? 1 : 0.5); ding(1180, 'triangle', v, 0.1); ding(2790, 'sine', v * 0.6, 0.07); }
    set(h.deep, 0.12 * Math.sqrt(v) + 0.5 * v, 0.25); set(h.low, 0.13 * v * (0.7 + Math.random() * 0.6), 0.09); snap -= dt; if (snap <= 0 && v > 0.02) { snap = 0.04 + Math.random() * 0.35 / (0.3 + v); crack((0.06 + Math.random() * 0.24) * Math.sqrt(v)); }
  };
})(globalThis.D);
