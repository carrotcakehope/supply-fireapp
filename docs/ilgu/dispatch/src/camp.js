// 앞마당 그림: 바닥, 소방차와 구급차, 지휘소, 공기통, 임시응급의료소, 밖으로 나온 사람들. 규칙(자리와 막힌 칸)은 yard.js와 site.js에 있다
(function (D) {
  'use strict';
  const G = globalThis.G, { W, TS, BH, YARD: Y } = G, A = G.art, E = D.ENTER, PI = Math.PI, FONT = '"Pretendard","Malgun Gothic",sans-serif', TOP = BH - 1, ROWS = 15, C = D.camp = {}; let floor = null, lamp = null;
  const img = (c, n, x, y, w, a, plain) => { const q = A.img[n]; if (!q) return; const h = w * q.height / q.width; c.save(); c.translate(x * TS, y * TS); if (!plain) { c.save(); c.translate(4, 5); c.rotate(a || 0); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(-w * TS / 2, -h * TS / 2, w * TS, h * TS, 8); c.fill(); c.restore(); } c.rotate(a || 0); c.imageSmoothingQuality = 'high'; c.drawImage(q, -w * TS / 2, -h * TS / 2, w * TS, h * TS); c.restore(); };
  // 눕는 자리 열 곳과, 걸어 나온 사람이 모이는 자리 [x, y, 보는 쪽]. 줄 세운 것처럼 보이지 않게 둘셋씩 마주 보거나 건물을 올려다보고, 혼자 떨어진 사람도 있다
  const BED = Array.from({ length: 10 }, (_, i) => [28.9 + (i % 5) * 1.5, i < 5 ? 29.5 : 32.5]), REST = [[10.1, 29.55, 0.5], [11.25, 29.35, 2.4], [13.5, 28.95, -1.3], [12.05, 31.75, -1.9], [10.85, 30.5, -1.75], [14.4, 29.2, -1.95], [14.75, 31.6, -1.2], [13.0, 31.95, -1.45], [10.15, 32.55, 0.75], [12.6, 30.95, 1.35], [10.95, 33.15, -2.4], [13.7, 33.35, 0.25]];

  // ---- 움직이지 않는 바닥
  function paint() {
    const k = A.canvas(W * TS, ROWS * TS), c = k.getContext('2d'), R = G.rng(77), S = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * TS, y * TS, w * TS, h * TS); }; c.translate(0, -TOP * TS); const y0 = Y.y, y1 = Y.y + Y.h;
    S(0, y0, W, ROWS, '#33363a'); for (let i = 0; i < 9000; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.12)'; c.fillRect(R() * W * TS, (y0 + R() * ROWS) * TS, 2, 2); }
    // 보도블록 깔린 마당과 경계석
    for (let y = 0; y < Y.h * 2; y++) for (let x = -1; x < W; x++) { const v = 92 + R() * 20; c.fillStyle = `rgb(${v + 5 | 0},${v + 1 | 0},${v - 6 | 0})`; c.fillRect((x + (y % 2) / 2) * TS + 1, (y0 + y / 2) * TS + 1, TS - 2, TS / 2 - 2); }
    S(0, y1, W, 0.2, '#8f8d86'); S(0, y1 + 0.2, W, 0.08, 'rgba(0,0,0,.4)'); for (let x = 0; x < W; x += 1.5) S(x, y1, 0.04, 0.2, 'rgba(0,0,0,.35)'); for (let x = 0.5; x < W; x += 5) S(x, y1 + 6.4, 3, 0.16, '#b9a23c');
    for (let i = 0; i < 40; i++) { const x = R() * W * TS, y = (y0 + R() * 12) * TS, r = 20 + R() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(14,13,12,.2)'); g.addColorStop(1, 'rgba(14,13,12,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    // 건물 앞벽과 정문 발판
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, y0 * TS, W * TS, 13); for (let x = 0; x < W; x++) { if (x === 22 || x === 23) continue; S(x, y0 - 0.28, 1, 0.28, '#c3bcab'); S(x, y0 - 0.07, 1, 0.07, '#8f8877'); } S(21.7, y0 + 0.08, 2.6, 0.75, '#2d3a35'); for (let i = 0; i < 6; i++) S(21.8, y0 + 0.15 + i * 0.11, 2.4, 0.03, 'rgba(255,255,255,.12)');
    // 안전선: 구경하는 사람이 못 들어오게 친 노란 띠
    [Y.x - 0.12, Y.x + Y.w + 0.12].forEach((x) => { for (let y = y0 + 0.3; y < y1; y += 0.34) S(x - 0.05, y, 0.1, 0.24, Math.round(y / 0.34) % 2 ? '#e6bd2c' : '#26272a'); [y0 + 0.4, y0 + 3, y1 - 0.3].forEach((y) => { c.fillStyle = '#d8552a'; c.beginPath(); c.arc(x * TS, y * TS, 8, 0, 7); c.fill(); c.fillStyle = '#f0ece0'; c.beginPath(); c.arc(x * TS, y * TS, 4, 0, 7); c.fill(); }); });
    const word = (t, x, y, col, px) => { c.font = `800 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x * TS, y * TS); };
    // 임시응급의료소: 깔개, 녹십자, 눕는 자리
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(27.95 * TS + 4, 28.55 * TS + 5, 8.3 * TS, 4.95 * TS); S(27.95, 28.55, 8.3, 4.95, '#cfd3cb'); c.strokeStyle = '#2f8a57'; c.lineWidth = 5; c.strokeRect(28.05 * TS, 28.65 * TS, 8.1 * TS, 4.75 * TS); S(34.45, 30.94, 0.9, 0.26, '#2f8a57'); S(34.77, 30.62, 0.26, 0.9, '#2f8a57'); word('임시응급의료소', 31.3, 31.07, '#2f6d49', 21);
    BED.forEach(([x, y]) => { S(x - 0.5, y - 0.8, 1, 1.6, '#8d5a2c'); S(x - 0.45, y - 0.75, 0.9, 1.5, '#d8863a'); S(x - 0.33, y - 0.7, 0.66, 0.34, '#efe8d6'); });
    // 지휘소: 깔개와 상황판
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(15.7 * TS + 4, 30.55 * TS + 5, 3.7 * TS, 2.6 * TS); S(15.7, 30.55, 3.7, 2.6, '#7c2f26'); c.strokeStyle = '#e2b13a'; c.lineWidth = 4; c.strokeRect(15.78 * TS, 30.63 * TS, 3.54 * TS, 2.44 * TS); word('지휘소', 17, 32.55, '#f1d38a', 19); S(16, 31.05, 1.95, 0.95, '#2b2d30'); S(16.04, 31.08, 1.87, 0.85, '#e9e6da'); c.strokeStyle = '#6a6f74'; c.lineWidth = 2; for (let i = 0; i < 3; i++) c.strokeRect((16.15 + i * 0.6) * TS, 31.18 * TS, 0.5 * TS, 0.62 * TS); c.fillStyle = '#c2371f'; c.fillRect(16.85 * TS, 31.3 * TS, 7, 7); S(17.55, 31.55, 0.28, 0.3, '#3c4a3f');
    [[20.9, 28.6], [24.9, 28.6]].forEach(([x, y]) => img(c, 'planter', x, y, 0.9, 0)); return k;
  }
  C.ground = function (c, t) {
    if (!floor || (!C.full && A.img.planter)) { C.full = !!A.img.planter; floor = paint(); } c.drawImage(floor, 0, TOP * TS); img(c, 'airrack', 19, 29.5, 1.8); img(c, 'hoseroll', 21, 33.2, 0.8); img(c, 'hoseroll', 20.1, 33.4, 0.8, 1); img(c, 'medbag', 28.4, 31.1, 0.75);
    img(c, 'car_pumper', 21.5, 36.7, 3.7, PI / 2); img(c, 'car_ambulance', 32.2, 36.6, 3.1, -PI / 2); // 경광등
    c.globalCompositeOperation = 'lighter'; [[24.2, 36.7, 0], [30.6, 36.6, 0.5]].forEach(([x, y, o]) => [-1, 1].forEach((s) => { const v = Math.max(0, Math.sin((t * 1.5 + o + (s > 0 ? 0.5 : 0)) * PI * 2)); if (v < 0.05) return; const g = c.createRadialGradient(x * TS, (y + s * 0.9) * TS, 0, x * TS, (y + s * 0.9) * TS, TS * 6), col = s > 0 ? '60,100,255' : '255,50,30'; g.addColorStop(0, `rgba(${col},${0.5 * v})`); g.addColorStop(0.25, `rgba(${col},${0.13 * v})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect((x - 6) * TS, (y - 6) * TS, 12 * TS, 12 * TS); })); c.globalCompositeOperation = 'source-over';
  };
  // 어둠에서 걷어 낼 만큼: 소방차가 비추는 조명
  C.light = function (g) {
    if (!lamp) { lamp = A.canvas(W * 5, ROWS * 5); const c = lamp.getContext('2d'); [[23, 31, 12, 0.85], [31, 31, 9, 0.75], [15, 31, 9, 0.7], [23, 37, 14, 0.5]].forEach(([x, y, r, al]) => { const q = c.createRadialGradient(x * 5, (y - TOP) * 5, 0, x * 5, (y - TOP) * 5, r * 5); q.addColorStop(0, `rgba(0,0,0,${al})`); q.addColorStop(0.55, `rgba(0,0,0,${al * 0.62})`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, W * 5, ROWS * 5); }); }
    g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(lamp, 0, TOP * TS, W * TS, ROWS * TS);
  };

  // ---- 밖에 있는 사람들: 구급대, 팀장, 구한 사람(눕거나 앉아서 치료), 스스로 나온 사람
  const man = (c, n, x, y, a) => { const q = n === 'commander' ? A.hat(n, 'boss') : A.img[n]; if (!q) return; const w = 0.98, h = w * q.height / q.width; c.save(); c.translate(x * TS, y * TS); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(4, 5, 17, 15, 0, 0, 7); c.fill(); c.rotate(a + PI / 2); c.drawImage(q, -w * TS / 2, -h * TS / 2, w * TS, h * TS); c.restore(); };
  C.people = function (c, Z, dt, lay) {
    const cr = Z.crowd = Z.crowd || { bed: 0, rest: 0, l: [], seen: new Set(), m: [{ x: E.medic[0] + 0.3, y: E.medic[1], a: -PI * 0.85 }, { x: 33.7, y: 31.1, a: -PI / 2 }] }, add = (n, x, y, lie) => { cr.seen.add(n); const i = lie ? cr.bed++ : cr.rest++, S = lie ? BED : REST, s = S[i % S.length]; cr.l = cr.l.filter((q) => q.s !== s); /* 자리가 다 차면 먼저 온 사람부터 병원으로 간다 */ cr.l.push({ n, x, y, s, lie, a: -PI / 2, step: 0 }); };
    Z.care.forEach((q) => { if (!cr.seen.has(q.n)) add(q.n, q.x, q.y, q.lie); }); Z.S.npcs.forEach((n) => { if (n.state !== 'out' || n.byCrew || n.safe || cr.seen.has(n)) return; const i = REST[cr.rest % REST.length]; if (Z.t < 1) add(n, i[0], i[1], false); else add(n, n.x, Math.max(n.y, BH + 0.3), false); });
    // 누운 사람은 구급대원 둘이 들것으로 옮긴다. 둘이 머리 쪽과 발 쪽에 붙어야 움직이고, 뒤에 온 사람은 넘겨받은 자리에서 차례를 기다린다
    const near = (v, w, k) => v + D.angle(w - v) * Math.min(1, k), up = cr.l.find((q) => q.lie && !q.done), ends = (q) => [-1, 1].map((s) => [q.x + Math.cos(q.b) * s * 1.22, q.y + Math.sin(q.b) * s * 1.22, q.b + (s > 0 ? PI : 0)]); let last = null;
    if (up) {
      const dx = up.s[0] - up.x, dy = up.s[1] - up.y, d = Math.hypot(dx, dy), rest = up.s[1] < 31 ? -PI / 2 : PI / 2; if (up.b === undefined) up.b = Math.atan2(dy, dx);
      const E2 = ends(up), set = cr.m.every((m, i) => Math.hypot(E2[i][0] - m.x, E2[i][1] - m.y) < 0.12); if (set) up.lift = true;
      if (up.lift) { const m = Math.min(d, dt * 1.9); if (d > 0.02) { up.x += dx / d * m; up.y += dy / d * m; } up.b = near(up.b, d > 1.3 ? Math.atan2(dy, dx) : rest, dt * 5); if (d < 0.03 && Math.abs(D.angle(up.b - rest)) < 0.05) { up.done = true; up.b = rest; } }
    }
    cr.l.forEach((q) => { if (q.lie) { if (q.done) last = q; if (q.lift && !q.done) A.stretcher(c, q.x, q.y, q.b); lay(q.n, q.x, q.y, q.b === undefined ? -PI / 2 : q.b); return; } const dx = q.s[0] - q.x, dy = q.s[1] - q.y, d = Math.hypot(dx, dy), m = Math.min(d, dt * 2.3); if (d > 0.02) { q.x += dx / d * m; q.y += dy / d * m; q.step += m; q.a = Math.atan2(dy, dx); } else q.a = q.s[2] + Math.sin(Z.t * 0.6 + q.s[0] * 9) * 0.14; A.person(c, q.x, q.y, q.a, q.step, 1 + q.n.look % 8, { moving: d > 0.02 }); });
    if (!Z.planSeen && !Z.inside) { const v = 0.55 + Math.sin(Z.t * 4) * 0.35; c.strokeStyle = `rgba(255,214,60,${v})`; c.lineWidth = 4; c.strokeRect(15.94 * TS, 30.99 * TS, 2.07 * TS, 1.03 * TS); c.font = `800 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(14,16,18,.85)'; c.fillRect(16.98 * TS - 38, 33.5 * TS - 12, 76, 24); c.fillStyle = '#ffd63c'; c.fillText('건물 도면', 16.98 * TS, 33.5 * TS + 1); } // 아직 안 봤으면 상황판이 반짝인다
    const E3 = up && !up.done && ends(up), post = E3 || [[E.medic[0] + 0.3, E.medic[1], -PI * 0.85], last ? [last.s[0] + 0.1, last.s[1] < 31 ? 30.55 : 31.5, last.s[1] > 31 ? PI / 2 : -PI / 2] : [33.7, 31.1, -PI / 2]];
    cr.m.forEach((o, i) => { const [x, y, a] = post[i], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), k = E3 && up.lift ? d : Math.min(d, dt * 2.6); if (d > 0.02) { o.x += dx / d * k; o.y += dy / d * k; } o.a = E3 && up.lift ? a : near(o.a, d > 0.3 ? Math.atan2(dy, dx) : a, dt * 9); man(c, 'medic', o.x, o.y, o.a); });
    man(c, 'commander', ...E.chiefAt, -PI / 2 + 0.4);
  };
})(globalThis.D);
