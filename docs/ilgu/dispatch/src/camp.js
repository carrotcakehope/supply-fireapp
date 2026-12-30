// 앞마당 그림: 바닥, 소방차와 구급차, 지휘소, 공기용기, 임시응급의료소, 밖으로 나온 사람들. 규칙(자리와 막힌 칸)은 yard.js와 site.js에 있다
(function (D) {
  'use strict';
  const G = globalThis.G, { W, TS, BH, YARD: Y } = G, A = G.art, E = D.ENTER0 /* 남쪽 기준 자리 */, PI = Math.PI, FONT = '"Pretendard","Malgun Gothic",sans-serif', TOP = BH - 1, ROWS = 17, C = D.camp = {}, west = () => Y.side === 'west', north = () => Y.side === 'north', spin = (c, fn) => { if (!west() && !north()) return fn(); c.save(); if (west()) c.transform(0, 1, -1, 0, 35 * TS, -6 * TS); else c.transform(-1, 0, 0, -1, 46 * TS, 35 * TS); fn(); c.restore(); }; let floor = {}, lamp = null, spot = null;
  const img = (c, n, x, y, w, a, plain) => { const q = A.img[n]; if (!q) return; const h = w * q.height / q.width; c.save(); c.translate(x * TS, y * TS); if (!plain) { c.save(); c.translate(4, 5); c.rotate(a || 0); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(-w * TS / 2, -h * TS / 2, w * TS, h * TS, 8); c.fill(); c.restore(); } c.rotate(a || 0); c.imageSmoothingQuality = 'high'; c.drawImage(q, -w * TS / 2, -h * TS / 2, w * TS, h * TS); c.restore(); };
  // 눕는 자리 열 곳과, 걸어 나온 사람이 모이는 자리 [x, y, 보는 쪽]. 줄 세운 것처럼 보이지 않게 둘셋씩 마주 보거나 건물을 올려다보고, 혼자 떨어진 사람도 있다
  const BED = [1, 2, 3, 4, 6, 7, 8, 9, 0, 5].map((i) => [28.9 + (i % 5) * 1.5, i < 5 ? 29.5 : 32.5]) /* 구급대원이 서 있는 맨 앞자리는 마지막에 쓴다 */, REST = [[10.1, 29.55, 0.5], [11.25, 29.35, 2.4], [13.5, 28.95, -1.3], [12.05, 31.75, -1.9], [10.85, 30.5, -1.75], [14.4, 29.2, -1.95], [14.75, 31.6, -1.2], [13.0, 31.95, -1.45], [10.15, 32.55, 0.75], [12.6, 30.95, 1.35], [10.95, 33.15, -2.4], [13.7, 33.35, 0.25]];

  // ---- 움직이지 않는 바닥
  function paint() {
    const k = A.canvas(W * TS, ROWS * TS), c = k.getContext('2d'), R = G.rng(77), Y = { x: 9, y: BH, w: 28, h: 6 }, a0 = west() ? 6 : 0, a1 = west() ? 34 : W /* 건물 앞벽이 있는 데 */, S = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * TS, y * TS, w * TS, h * TS); }; c.translate(0, -TOP * TS); const y0 = Y.y, y1 = Y.y + Y.h;
    S(0, y0, W, ROWS, '#33363a'); for (let i = 0; i < 9000; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.12)'; c.fillRect(R() * W * TS, (y0 + R() * ROWS) * TS, 2, 2); }
    // 보도블록 깔린 마당과 경계석
    for (let y = 0; y < Y.h * 2; y++) for (let x = -1; x < W; x++) { const v = 92 + R() * 20; c.fillStyle = `rgb(${v + 5 | 0},${v + 1 | 0},${v - 6 | 0})`; c.fillRect((x + (y % 2) / 2) * TS + 1, (y0 + y / 2) * TS + 1, TS - 2, TS / 2 - 2); }
    S(0, y1, W, 0.2, '#8f8d86'); S(0, y1 + 0.2, W, 0.08, 'rgba(0,0,0,.4)'); for (let x = 0; x < W; x += 1.5) S(x, y1, 0.04, 0.2, 'rgba(0,0,0,.35)'); for (let x = 0.5; x < W; x += 5) S(x, y1 + 6.4, 3, 0.16, '#b9a23c');
    for (let i = 0; i < 40; i++) { const x = R() * W * TS, y = (y0 + R() * 12) * TS, r = 20 + R() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(14,13,12,.2)'); g.addColorStop(1, 'rgba(14,13,12,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    // 건물 앞벽과 정문 발판
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(a0 * TS, y0 * TS, (a1 - a0) * TS, 13); for (let x = a0; x < a1; x++) { if (x === 22 || x === 23) continue; S(x, y0 - 0.28, 1, 0.28, '#c3bcab'); S(x, y0 - 0.07, 1, 0.07, '#8f8877'); } S(21.7, y0 + 0.08, 2.6, 0.75, '#2d3a35'); for (let i = 0; i < 6; i++) S(21.8, y0 + 0.15 + i * 0.11, 2.4, 0.03, 'rgba(255,255,255,.12)');
    // 안전선: 구경하는 사람이 못 들어오게 친 노란 띠
    [Y.x - 0.12, Y.x + Y.w + 0.12].forEach((x) => { for (let y = y0 + 0.3; y < y1; y += 0.34) S(x - 0.05, y, 0.1, 0.24, Math.round(y / 0.34) % 2 ? '#e6bd2c' : '#26272a'); [y0 + 0.4, y0 + 3, y1 - 0.3].forEach((y) => { c.fillStyle = '#d8552a'; c.beginPath(); c.arc(x * TS, y * TS, 8, 0, 7); c.fill(); c.fillStyle = '#f0ece0'; c.beginPath(); c.arc(x * TS, y * TS, 4, 0, 7); c.fill(); }); });
    const word = (t, x, y, col, px) => { c.font = `800 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x * TS, y * TS); };
    // 임시응급의료소: 깔개, 녹십자, 눕는 자리
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(27.95 * TS + 4, 28.55 * TS + 5, 8.3 * TS, 4.95 * TS); S(27.95, 28.55, 8.3, 4.95, '#cfd3cb'); c.strokeStyle = '#2f8a57'; c.lineWidth = 5; c.strokeRect(28.05 * TS, 28.65 * TS, 8.1 * TS, 4.75 * TS); S(34.45, 30.94, 0.9, 0.26, '#2f8a57'); S(34.77, 30.62, 0.26, 0.9, '#2f8a57'); if (west()) [...'임시응급의료소'].forEach((t, i) => { c.save(); c.translate((28.9 + i * 0.72) * TS, 31.07 * TS); c.rotate(-PI / 2); c.font = `800 21px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2f6d49'; c.fillText(t, 0, 0); c.restore(); }); /* 돌아간 마당에서는 세로쓰기 */ else if (north()) { c.save(); c.translate(31.3 * TS, 31.07 * TS); c.rotate(PI); word('임시응급의료소', 0, 0, '#2f6d49', 21); c.restore(); } else word('임시응급의료소', 31.3, 31.07, '#2f6d49', 21);
    BED.forEach(([x, y]) => { S(x - 0.5, y - 0.8, 1, 1.6, '#8d5a2c'); S(x - 0.45, y - 0.75, 0.9, 1.5, '#d8863a'); S(x - 0.33, y - 0.7, 0.66, 0.34, '#efe8d6'); });
    [[20.9, 28.6], [24.9, 28.6]].forEach(([x, y]) => img(c, 'planter', x, y, 0.9, 0)); return k;
  }
  // 지휘소: 깔개와, 이 건물의 진짜 1층 도면이 붙은 상황판. 확대해도 흐리지 않게 네 배로 그려 둔다
  let post = null, whose = null; const PX = 15.5, PY = 30.35, PW = 4.1, PH = 3.5, Q = 4;
  function command(Z) {
    const k = A.canvas(PW * TS * Q, PH * TS * Q), c = k.getContext('2d'); c.scale(Q, Q); c.translate(-PX * TS, -PY * TS); const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * TS, y * TS, w * TS, h * TS); }, soft = (v, x, y) => { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = v * Q; c.shadowOffsetX = x * Q; c.shadowOffsetY = y * Q; }, flat = () => { c.shadowColor = 'transparent'; }, word = (t, x, y, col, px, al) => { c.font = `800 ${px}px ${FONT}`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x * TS, y * TS); };
    // 깔개: 두꺼운 천, 박음질, 모서리 쇠고리
    soft(6, 3, 4); box(15.7, 30.5, 3.7, 2.75, '#74291f'); flat(); const R = G.rng(31); for (let i = 0; i < 700; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,220,200,.05)' : 'rgba(0,0,0,.08)'; c.fillRect((15.7 + R() * 3.7) * TS, (30.5 + R() * 2.75) * TS, 3, 0.6); } c.strokeStyle = '#d9a934'; c.lineWidth = 2.6; c.strokeRect(15.79 * TS, 30.59 * TS, 3.52 * TS, 2.57 * TS); c.setLineDash([4, 3]); c.lineWidth = 0.7; c.strokeStyle = 'rgba(255,235,190,.55)'; c.strokeRect(15.88 * TS, 30.68 * TS, 3.34 * TS, 2.39 * TS); c.setLineDash([]);
    // 상황판: 알루미늄 틀, 흰 판, 자석으로 붙인 도면
    const bx = 15.95, by = 30.78, bw = 2.12, bh = 1.62; soft(5, 2, 4); const m = c.createLinearGradient(0, by * TS, 0, (by + bh) * TS); m.addColorStop(0, '#dfe3e6'); m.addColorStop(0.5, '#9aa1a6'); m.addColorStop(1, '#c9ced2'); c.fillStyle = m; c.beginPath(); c.roundRect(bx * TS, by * TS, bw * TS, bh * TS, 3); c.fill(); flat(); box(bx + 0.06, by + 0.06, bw - 0.12, bh - 0.12, '#f4f5f3');
    const P = D.place(Z.place), sx = bx + 0.11, sy = by + 0.28, sw = bw - 0.22, sh = sw * D.planSheet(Z, 1).height / D.planSheet(Z, 1).width; c.save(); c.translate((sx + sw / 2) * TS, (sy + sh / 2) * TS); c.rotate(-0.025); soft(2, 1, 1); c.fillStyle = '#e7e3d4'; c.fillRect(-sw * TS / 2, -sh * TS / 2, sw * TS, sh * TS); flat(); c.restore(); soft(2, 1, 1); box(sx, sy, sw, sh, '#fff'); flat(); c.imageSmoothingQuality = 'high'; A.blit(c, D.planSheet(Z, 1), sx * TS, sy * TS, sw * TS, sh * TS); c.strokeStyle = '#20303c'; c.lineWidth = 0.6; c.strokeRect(sx * TS, sy * TS, sw * TS, sh * TS);
    word(`${P.name} 1층 평면도`, sx + 0.02, by + 0.17, '#20303c', 5.6, 'left'); [[sx + 0.05, sy + 0.04, '#c2371f'], [sx + sw - 0.05, sy + 0.04, '#2457a0']].forEach(([x, y, col]) => { soft(1.5, 0.5, 1); c.fillStyle = col; c.beginPath(); c.arc(x * TS, y * TS, 2.3, 0, 7); c.fill(); flat(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x * TS - 0.7, y * TS - 0.7, 0.7, 0, 7); c.fill(); });
    [['#c2371f', 0.62], ['#26282c', 0.92], ['#2457a0', 1.22]].forEach(([col, x]) => { c.fillStyle = '#eceae2'; c.fillRect((bx + x) * TS, (by + bh - 0.045) * TS, 9, 1.9); c.fillStyle = col; c.fillRect((bx + x) * TS + 6, (by + bh - 0.045) * TS, 3.4, 1.9); }); // 보드마카
    word('건물 도면', bx + bw / 2, 32.76, '#f3d998', 13.5); return k;
  }
  C.ground = function (c, t, Z) {
    const s = Y.side; if (!C.full && A.img.planter) { C.full = true; floor = {}; } if (!floor[s]) floor[s] = paint(); if (whose !== Z.S) { whose = Z.S; post = command(Z); } spin(c, () => things(c, Z)); const [x, y] = desk(); c.imageSmoothingQuality = 'high'; A.blit(c, post, x * TS, y * TS, PW * TS, PH * TS);
  };
  // 지휘소가 놓이는 왼쪽 위. 서쪽 마당에서도 도면 글자가 바로 보이게 세워 둔다
  const desk = () => { if (!west() && !north()) return [PX, PY]; const [x, y] = G.turn(PX + PW / 2, PY + PH / 2); return [x - PW / 2, y - PH / 2]; };
  function things(c, Z) {
    c.drawImage(floor[Y.side], 0, TOP * TS); img(c, 'scba_rack', 19, 29.5, 1.8); img(c, 'hoseroll', 20, 30.35, 0.8); img(c, 'hoseroll', 20.05, 31.15, 0.8, 1); /* 펌프차 왼쪽 뒤에서 오는 호스 길을 비운다 */ img(c, 'medbag', 28.4, 31.1, 0.75);
    { // 탱크차에서 펌프차로 물을 대는 호스
      const p = [[13.4, 37.9], [14.8, 39.5], [18.4, 39.5], [19.6, 38]].map(([x, y]) => [x * TS, y * TS]); c.lineCap = 'round'; [['rgba(0,0,0,.4)', 8, 3], ['#8c8058', 7, 0], ['#d9cd9f', 4.6, 0]].forEach(([f, w, o]) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(p[0][0], p[0][1] + o); c.bezierCurveTo(p[1][0], p[1][1] + o, p[2][0], p[2][1] + o, p[3][0], p[3][1] + o); c.stroke(); }); }
    img(c, 'car_tanker', ...C.TANK, 3.7, PI / 2); C.cars = C.parked(Z); C.cars.forEach(([x, y]) => img(c, 'car_pumper', x, y, 3.7, PI / 2)); img(c, 'car_pumper', 21.5, 36.7, 3.7, PI / 2); img(c, 'car_ambulance', 32.2, 36.6, 3.1, -PI / 2);
  }
  // 뒤에 온 팀의 펌프차 [x, y]: 팀이 들어오기 4초 전부터 왼쪽 길로 달려와 우리 차 뒤에 차례로 선다. 한 줄에 두 대, 나머지는 옆 차로 (2026-12-27, 사용자가 정함)
  const SLOT = [[3.4, 36.7], [25.7, 41], [17, 41], [8.3, 41], [-0.4, 41]] /* 우리 바로 뒤는 탱크차 자리라, 첫 팀이 그 뒤에 서고 나머지는 옆 차로 앞에서부터 선다 */, COME = 4;
  C.TANK = [12.3, 36.7]; // 하나탱크: 우리 펌프차 바로 뒤 (2026-12-31, 사용자가 정함)
  C.parked = (Z) => Z.squads.map((q, i) => [q, SLOT[i]]).filter(([q, s]) => s && Z.t > q.at - COME).map(([q, [x, y]]) => { const u = Math.min(1, (Z.t - q.at + COME) / COME); return [x - (1 - u) * (1 - u) * 26, y]; });
  // 호스는 펌프차 왼쪽 뒤 방수구에서 나온다. 규칙이 쓰는 호스 길(Z.trail)은 그대로 두고, 차 옆 몇 칸만 방수구까지 휘어 그린다. [방수구, 휘는 점 둘, 이어지는 점의 번호] (2026-12-27, 사용자가 정함)
  C.outlet = function (l0) {
    const s = !west() && !north(), l = s ? l0 : l0.map(([f, x, y]) => [f, G.fx({ x, y }), G.fy({ x, y })]), o = bend(l); if (!o || s) return o; ['p', 'a', 'b'].forEach((k) => { o[k] = G.turn(...o[k]); }); return o;
  };
  function bend(l) {
    if (!l.length || l[0][0] !== 1 || l[0][2] < 34) return null; let k = l.findIndex(([f, , y]) => f !== 1 || y < 33.1); if (k < 0) k = l.length - 1; const [f, x, y] = l[k]; if (f !== 1) return null; const px = l[0][1] > 23.7 ? 18.75 : 18.15, py = 35.2; return { k, p: [px, py], a: [px - 0.05, 33.7], b: [x - 2.2, y + 0.75] };
  }
  C.valve = (c, [x, y], [ax, ay]) => A.outlet(c, x * TS, y * TS, Math.atan2(ay - y, ax - x));
  // 경광등 불빛. 넓게 번져서 저사양에서는 작은 그림에 그린다
  C.lights = (c, t) => spin(c, () => lights(c, t));
  function lights(c, t) {
    c.globalCompositeOperation = 'lighter'; [[24.2, 36.7, 0], [30.6, 36.6, 0.5], [C.TANK[0] + 2.9, C.TANK[1], 0.2], ...(C.cars || []).map(([x, y], i) => [x + 2.7, y, 0.3 + i * 0.37])].forEach(([x, y, o]) => [-1, 1].forEach((s) => { const v = Math.max(0, Math.sin((t * 1.5 + o + (s > 0 ? 0.5 : 0)) * PI * 2)); if (v < 0.05) return; const g = c.createRadialGradient(x * TS, (y + s * 0.9) * TS, 0, x * TS, (y + s * 0.9) * TS, TS * 6), col = s > 0 ? '60,100,255' : '255,50,30'; g.addColorStop(0, `rgba(${col},${0.5 * v})`); g.addColorStop(0.25, `rgba(${col},${0.13 * v})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect((x - 6) * TS, (y - 6) * TS, 12 * TS, 12 * TS); })); c.globalCompositeOperation = 'source-over';
  }
  // 어둠에서 걷어 낼 만큼: 소방차가 비추는 조명
  C.light = (g) => spin(g, () => shine(g));
  function shine(g) {
    if (!lamp) { lamp = A.canvas(W * 5, ROWS * 5); const c = lamp.getContext('2d'); [[23, 31, 12, 0.85], [31, 31, 9, 0.75], [15, 31, 9, 0.7], [23, 37, 14, 0.5], [12.3, 36.7, 7, 0.42]].forEach(([x, y, r, al]) => { const q = c.createRadialGradient(x * 5, (y - TOP) * 5, 0, x * 5, (y - TOP) * 5, r * 5); q.addColorStop(0, `rgba(0,0,0,${al})`); q.addColorStop(0.55, `rgba(0,0,0,${al * 0.62})`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, W * 5, ROWS * 5); }); }
    g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(lamp, 0, TOP * TS, W * TS, ROWS * TS);
    if (C.cars && C.cars.length) { if (!spot) { spot = A.canvas(64, 64); const c = spot.getContext('2d'), q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(0.5, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); } C.cars.forEach(([x, y]) => g.drawImage(spot, (x - 7) * TS, (y - 5) * TS, 14 * TS, 10 * TS)); }
  }

  // ---- 밖에 있는 사람들: 구급대, 팀장, 구한 사람(눕거나 앉아서 치료), 스스로 나온 사람
  const man = (c, n, x, y, a) => { const q = n === 'commander' ? A.hat(n, 'boss') : n === 'medic' ? A.medicArt(true) : A.img[n]; if (!q) return; const w = 0.98, h = w * q.height / q.width; c.save(); c.translate(x * TS, y * TS); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(4, 5, 17, 15, 0, 0, 7); c.fill(); c.rotate(a + PI / 2); A.blit(c, q, -w * TS / 2, -h * TS / 2, w * TS, h * TS); c.restore(); };
  // 걸어 나온 구조대상자: 연기를 마셨으므로 의료소에 남는다. 가운데 통로로 들어가 자리 끝에 걸터앉고, 보조마스크 대신 산소마스크를 쓴다 (2026-12-27, 사용자가 정함). 앉았으면 참
  function sit(c, q, Z, dt) {
    const up = q.s[1] < 31 ? 1 : -1, seat = [q.s[0], q.s[1] + up * 0.42], to = Math.abs(q.x - seat[0]) > 0.06 && !q.in ? [seat[0], Math.abs(q.y - 31) > 0.1 && q.x < 28 ? q.y + D.clamp(31 - q.y, -0.6, 0.6) : 31] : (q.in = true, seat), dx = to[0] - q.x, dy = to[1] - q.y, d = Math.hypot(dx, dy), m = Math.min(d, dt * 1.7), done = q.in && d < 0.03;
    if (!done) { q.x += dx / (d || 1) * m; q.y += dy / (d || 1) * m; q.step += m; q.a = Math.atan2(dy, dx); A.person(c, q.x, q.y, q.a, q.step, 1 + q.n.look % 8, { moving: true, hood: q.n.hood }); return false; }
    if (!q.at) q.at = Z.t || 0.01; const a = up * PI / 2, sway = Math.sin(Z.t * 1.6 + q.s[0] * 5); q.a = a + sway * 0.05; const X = q.x * TS, Y = q.y * TS, bx = X + 22, by = Y - up * 14;
    c.save(); c.lineCap = 'round'; c.strokeStyle = '#39404a'; c.lineWidth = 6.5; [-5, 5].forEach((k) => { c.beginPath(); c.moveTo(X + k, Y); c.lineTo(X + k * 1.1, Y + up * 17); c.stroke(); }); c.fillStyle = '#20242a'; [-5, 5].forEach((k) => { c.beginPath(); c.ellipse(X + k * 1.1, Y + up * 20, 3.6, 5, 0, 0, 7); c.fill(); }); c.restore();
    A.person(c, q.x, q.y, q.a, 0, 1 + q.n.look % 8, {});
    c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(bx - 3, by - 8, 11, 21, 4); c.fill(); c.fillStyle = '#2f9a5c'; c.beginPath(); c.roundRect(bx - 5, by - 10, 10, 20, 4); c.fill(); c.fillStyle = '#e9ece6'; c.fillRect(bx - 5, by - 3, 10, 5); c.fillStyle = '#b9bec1'; c.fillRect(bx - 2, by - 13, 4, 4); c.lineCap = 'round'; c.strokeStyle = 'rgba(214,240,226,.95)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(X, Y + up * 10); c.quadraticCurveTo(X + 17, Y + up * 14, bx, by - 11); c.stroke(); c.fillStyle = 'rgba(206,240,224,.95)'; c.strokeStyle = '#5fae86'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(X, Y + up * 9.5, 5.4, 4.2 + sway * 0.25, 0, 0, 7); c.fill(); c.stroke(); c.restore(); return true;
  }
  C.people = (c, Z, dt, lay) => { spin(c, () => folk(c, Z, dt, lay)); signs(c, Z); };
  // 바로 서 있어야 읽히는 것: 지휘소 이름표, 아직 안 봤으면 반짝이는 상황판 테두리
  function signs(c, Z) {
    const [x, y] = desk(); if (!Z.planSeen && !Z.inside) { const v = 0.55 + Math.sin(Z.t * 4) * 0.35; c.strokeStyle = `rgba(255,214,60,${v})`; c.lineWidth = 4; c.strokeRect((x + 0.4) * TS, (y + 0.38) * TS, 2.22 * TS, 1.72 * TS); }
    c.font = `800 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const X = (x + 2.05) * TS, Y1 = (y + (west() ? -0.35 : 3.27)) * TS; /* 서쪽 마당에서는 아래쪽에 팀장이 서서 위에 단다 */ c.fillStyle = 'rgba(14,16,18,.85)'; c.fillRect(X - 30, Y1 - 12, 60, 24); c.fillStyle = '#ffd63c'; c.fillText('지휘소', X, Y1 + 1);
  }
  function folk(c, Z, dt, lay) {
    const cr = Z.crowd = Z.crowd || { bed: 0, rest: 0, l: [], seen: new Set(), m: [{ x: E.medic[0] + 0.3, y: E.medic[1], a: -PI * 0.85 }, { x: 33.7, y: 31.1, a: -PI / 2 }] }, add = (n, x, y, lie, care) => { cr.seen.add(n); const i = care ? cr.bed++ : cr.rest++, S = care ? BED : REST, s = S[i % S.length]; cr.l = cr.l.filter((q) => q.s !== s); /* 자리가 다 차면 먼저 온 사람부터 병원으로 간다 */ cr.l.push({ n, x, y, s, lie, care, a: -PI / 2, step: 0 }); };
    Z.care.forEach((q) => { if (!cr.seen.has(q.n)) add(q.n, G.fx(q), G.fy(q), q.lie, true); }); Z.S.npcs.forEach((n) => { if (n.state !== 'out' || n.byCrew || n.safe || cr.seen.has(n)) return; const i = REST[cr.rest % REST.length]; if (Z.t < 1) add(n, i[0], i[1], false); else add(n, G.fx(n), Math.max(G.fy(n), BH + 0.3), false); });
    // 누운 사람은 구급대원 둘이 들것으로 옮긴다. 둘이 머리 쪽과 발 쪽에 붙어야 움직이고, 뒤에 온 사람은 넘겨받은 자리에서 차례를 기다린다
    const near = (v, w, k) => v + D.angle(w - v) * Math.min(1, k), up = cr.l.find((q) => q.lie && !q.done), ends = (q) => [-1, 1].map((s) => [q.x + Math.cos(q.b) * s * 1.22, q.y + Math.sin(q.b) * s * 1.22, q.b + (s > 0 ? PI : 0)]); let last = null;
    if (up) {
      const dx = up.s[0] - up.x, dy = up.s[1] - up.y, d = Math.hypot(dx, dy), rest = up.s[1] < 31 ? -PI / 2 : PI / 2; if (up.b === undefined) up.b = Math.atan2(dy, dx);
      const E2 = ends(up), set = cr.m.every((m, i) => Math.hypot(E2[i][0] - m.x, E2[i][1] - m.y) < 0.12); if (set) up.lift = true;
      if (up.lift) { const m = Math.min(d, dt * 1.9); if (d > 0.02) { up.x += dx / d * m; up.y += dy / d * m; } up.b = near(up.b, d > 1.3 ? Math.atan2(dy, dx) : rest, dt * 5); if (d < 0.03 && Math.abs(D.angle(up.b - rest)) < 0.05) { up.done = true; up.b = rest; } }
    }
    cr.l.forEach((q) => { if (q.lie) { if (q.done) last = q; if (q.lift && !q.done) A.stretcher(c, q.x, q.y, q.b); lay(q.n, q.x, q.y, q.b === undefined ? -PI / 2 : q.b); return; } if (q.care) { if (sit(c, q, Z, dt)) last = !last || last.lie || q.at > last.at ? q : last; return; } const dx = q.s[0] - q.x, dy = q.s[1] - q.y, d = Math.hypot(dx, dy), m = Math.min(d, dt * 2.3); if (d > 0.02) { q.x += dx / d * m; q.y += dy / d * m; q.step += m; q.a = Math.atan2(dy, dx); } else q.a = q.s[2] + Math.sin(Z.t * 0.6 + q.s[0] * 9) * 0.14; A.person(c, q.x, q.y, q.a, q.step, 1 + q.n.look % 8, { moving: d > 0.02 }); });
    const E3 = up && !up.done && ends(up), post = E3 || [[E.medic[0] + 0.3, E.medic[1], -PI * 0.85], last && !last.lie ? [last.s[0] + 0.35, last.s[1] < 31 ? 30.95 : 31.05, last.s[1] > 31 ? PI / 2 + 0.3 : -PI / 2 - 0.3] : last ? [last.s[0] + 0.1, last.s[1] < 31 ? 30.55 : 31.5, last.s[1] > 31 ? PI / 2 : -PI / 2] : [33.7, 31.1, -PI / 2]];
    cr.m.forEach((o, i) => { const [x, y, a] = post[i], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), k = E3 && up.lift ? d : Math.min(d, dt * 2.6); if (d > 0.02) { o.x += dx / d * k; o.y += dy / d * k; } o.a = E3 && up.lift ? a : near(o.a, d > 0.3 ? Math.atan2(dy, dx) : a, dt * 9); man(c, 'medic', o.x, o.y, o.a); });
    const [bx, by] = D.ENTER.chiefAt; man(c, 'commander', G.fx({ x: bx, y: by }), G.fy({ x: bx, y: by }), -PI / 2 + 0.4);
  }
})(globalThis.D);
