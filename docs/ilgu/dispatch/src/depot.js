// 송현안전센터 안을 위에서 본 그림. 도면(벽, 물건 자리)은 station.js가 정하고 여기서는 한 장으로 그려 둔다
(function (D) {
  'use strict';
  const G = globalThis.G, A = G.art, M = D.STATION, PX = 48, P = D.depot = {}, FONT = '"Pretendard","Malgun Gothic",sans-serif'; let base = null;
  P.clear = () => { base = null; };
  P.box = [M.x0 - 0.2, M.y0 - 0.2, M.x1 + 0.2, M.y1 + 0.2];
  P.get = () => base || (base = make());
  const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  // 그림을 자리에 맞춰 놓는다. turn은 90도씩 도는 횟수
  function put(c, n, b, turn, fit) {
    const im = A.img[n]; if (!im) return false; const w = b[2] - b[0], h = b[3] - b[1], q = turn % 2; let lw = q ? h : w, lh = q ? w : h; if (fit) { const k = Math.min(lw / im.width, lh / im.height); lw = im.width * k; lh = im.height * k; }
    c.save(); c.translate((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 9; c.shadowOffsetX = 3; c.shadowOffsetY = 5; c.rotate(turn * Math.PI / 2); c.imageSmoothingQuality = 'high'; c.drawImage(im, -lw / 2, -lh / 2, lw, lh); c.restore(); return true;
  }
  const under = (c, b, k) => { c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(b[0] + (k || 0.07), b[1] + (k || 0.09), b[2] - b[0], b[3] - b[1]); };
  // 옷걸이에 걸린 방화복 한 벌: 위에서 보면 헬멧, 어깨, 밑에 장화가 보인다
  function suit(c, x, y, o) {
    if (o.coat && o.helmet && A.img.suit) { if (o.pants && A.img.boots) [-0.12, 0.12].forEach((d, i) => { c.save(); c.translate(x + d, y + 0.3); c.scale(i ? -1 : 1, 1); c.drawImage(A.img.boots, -0.09, -0.12, 0.17, 0.44); c.restore(); }); put(c, 'suit', [x - 0.42, y - 0.36, x + 0.42, y + 0.26], 0); return; }
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0.04, 0.12, 0.34, 0.27, 0, 0, 7); c.fill();
    if (o.pants) { [-0.13, 0.13].forEach((d) => { rr(c, d - 0.09, 0.2, 0.18, 0.28, 0.07, '#1d1b19'); c.fillStyle = '#d8d24a'; c.fillRect(d - 0.09, 0.27, 0.18, 0.045); }); rr(c, -0.24, 0.02, 0.48, 0.24, 0.07, '#7b6944'); }
    if (o.coat) { const g = c.createLinearGradient(-0.35, 0, 0.35, 0); g.addColorStop(0, '#6f5e3b'); g.addColorStop(0.5, '#a08a5c'); g.addColorStop(1, '#66563a'); rr(c, -0.35, -0.15, 0.7, 0.35, 0.12, g); c.fillStyle = '#ded75a'; c.fillRect(-0.34, 0.06, 0.68, 0.045); c.fillStyle = '#d9dcd8'; c.fillRect(-0.34, 0.075, 0.68, 0.014); c.fillStyle = '#ded75a'; c.fillRect(-0.24, -0.14, 0.045, 0.33); c.fillRect(0.2, -0.14, 0.045, 0.33); }
    if (o.helmet) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(0.02, -0.02, 0.17, 0, 7); c.fill(); const g = c.createRadialGradient(-0.05, -0.1, 0.01, 0, -0.04, 0.17); g.addColorStop(0, '#ffd766'); g.addColorStop(1, '#c78a12'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -0.04, 0.145, 0.165, 0, 0, 7); c.fill(); c.fillStyle = '#b77c0e'; c.fillRect(-0.018, -0.19, 0.036, 0.29); }
    c.restore();
  }
  P.suit = suit;
  const roll = (c, x, y, r) => { if (A.img.hoseroll) { put(c, 'hoseroll', [x - r * 1.1, y - r * 1.05, x + r * 1.2, y + r * 1.05], 0, true); return; } c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 0.03, y + 0.04, r, 0, 7); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#b8a97a' : '#ddd1a6'; c.beginPath(); c.arc(x, y, r * (1 - i * 0.15), 0, 7); c.fill(); } c.fillStyle = '#8b9296'; c.beginPath(); c.arc(x, y, r * 0.16, 0, 7); c.fill(); };
  const THING = {
    desks(c, b) { const w = (b[2] - b[0]) / 3, m = (b[1] + b[3]) / 2; for (let i = 0; i < 3; i++) { put(c, i % 2 ? 'desk1' : 'desk', [b[0] + i * w, b[1], b[0] + (i + 1) * w, m], 0) || rr(c, b[0] + i * w, b[1], w - 0.03, m - b[1], 0.03, '#8d765a'); put(c, i % 2 ? 'desk' : 'desk1', [b[0] + i * w, m, b[0] + (i + 1) * w, b[3]], 2) || rr(c, b[0] + i * w, m, w - 0.03, b[3] - m, 0.03, '#8d765a'); } },
    printer(c, b) { if (put(c, 'printer', b, 0)) return; under(c, b); rr(c, b[0], b[1], b[2] - b[0], b[3] - b[1], 0.03, '#7e6a50'); rr(c, b[0] + 0.3, b[1] + 0.06, 0.72, 0.46, 0.05, '#d3d6d4'); rr(c, b[0] + 0.38, b[1] + 0.12, 0.56, 0.17, 0.02, '#3a3f43'); c.fillStyle = '#f7f5ea'; c.fillRect(b[0] + 0.42, b[1] + 0.32, 0.46, 0.17); c.fillStyle = '#39c463'; c.fillRect(b[0] + 0.86, b[1] + 0.45, 0.06, 0.03); },
    cabinet(c, b) { put(c, 'cabinet', b, 1); }, sofa(c, b) { put(c, 'sofa', b, 2); }, sofa2(c, b) { put(c, 'sofa', b, 1); }, table(c, b) { put(c, 'table', b, 0); }, locker(c, b) { const n = 4, w = (b[2] - b[0]) / n; for (let i = 0; i < n; i++) put(c, 'cabinet', [b[0] + i * w, b[1], b[0] + (i + 1) * w, b[3]], 0); }, bunk(c, b) { put(c, 'bed', [b[0], b[1], b[0] + 1.02, b[3]], 0); put(c, 'bed', [b[0] + 1.08, b[1], b[2], b[3]], 0); },
    wash(c, b) { const w = (b[2] - b[0]) / 2; under(c, b); for (let i = 0; i < 2; i++) put(c, 'sink', [b[0] + i * w, b[1], b[0] + (i + 1) * w, b[3]], 2) || rr(c, b[0] + i * w, b[1], w, b[3] - b[1], 0.05, '#c9cdca'); },
    rack(c, b) { under(c, b); rr(c, b[0], b[1], b[2] - b[0], 0.16, 0.02, '#5d6367'); c.strokeStyle = '#8b9296'; c.lineWidth = 0.05; for (let x = b[0]; x <= b[2] + 0.01; x += 0.85) { c.beginPath(); c.moveTo(x, b[1]); c.lineTo(x, b[3]); c.stroke(); } c.fillStyle = 'rgba(20,22,24,.5)'; c.fillRect(b[0], b[1] + 0.14, b[2] - b[0], b[3] - b[1] - 0.1); [5.72, 8.75, 12.05].forEach((x) => suit(c, x - 0.02, 26.42, { pants: 1, coat: 1, helmet: 1 })); },
    air(c, b) { under(c, b); rr(c, b[0], b[1], b[2] - b[0], b[3] - b[1], 0.03, '#474d51'); for (let y = b[1] + 0.28; y < b[3] - 0.1; y += 0.43) { if (put(c, 'cylinder', [b[0] - 0.02, y - 0.17, b[0] + 0.66, y + 0.17], 0, true)) continue; rr(c, b[0] + 0.05, y - 0.13, 0.5, 0.26, 0.12, '#b98d17'); rr(c, b[0] + 0.07, y - 0.1, 0.44, 0.09, 0.05, '#e9bf44'); c.fillStyle = '#2b2e30'; c.fillRect(b[0] + 0.03, y - 0.05, 0.08, 0.1); c.strokeStyle = '#1d1f21'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(b[0] + 0.24, y - 0.15); c.lineTo(b[0] + 0.24, y + 0.15); c.stroke(); } },
    hose(c, b) { under(c, b); rr(c, b[0], b[1], b[2] - b[0], b[3] - b[1], 0.03, '#54595c'); for (let y = b[1] + 0.38; y < b[3] - 0.2; y += 0.66) roll(c, (b[0] + b[2]) / 2, y, 0.29); },
    bench(c, b) { if (A.img.bench) { under(c, b); const w = (b[2] - b[0]) / 2; put(c, 'bench', [b[0], b[1], b[0] + w, b[3]], 0); put(c, 'bench', [b[0] + w, b[1], b[2], b[3]], 2); roll(c, b[0] + w + 0.5, b[1] + 0.36, 0.25); return; } under(c, b); rr(c, b[0], b[1], b[2] - b[0], b[3] - b[1], 0.03, '#7b6348'); c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 1; i < 5; i++) c.fillRect(b[0], b[1] + i * 0.15, b[2] - b[0], 0.015); rr(c, b[0] + 0.35, b[1] + 0.12, 0.8, 0.42, 0.04, '#b3321f'); c.fillStyle = '#e9dfc4'; c.fillRect(b[0] + 0.35, b[1] + 0.3, 0.8, 0.05); c.strokeStyle = '#c9ced0'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(b[0] + 1.6, b[1] + 0.2); c.lineTo(b[0] + 2.4, b[1] + 0.5); c.moveTo(b[0] + 2.7, b[1] + 0.2); c.lineTo(b[0] + 3.3, b[1] + 0.22); c.stroke(); roll(c, b[0] + 4.2, b[1] + 0.38, 0.27); },
  };
  function make() {
    const [x0, y0, x1, y1] = P.box, cv = A.canvas((x1 - x0) * PX, (y1 - y0) * PX), c = cv.getContext('2d'), R = D.rng(77), Q = M.rooms; c.scale(PX, PX); c.translate(-x0, -y0);
    c.fillStyle = '#3a3937'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    // 바닥
    const room = (b, col, tile, line, seam) => { const X0 = b[0] - 0.05, Y0 = b[1] - 0.05, X1 = b[2] + 0.05, Y1 = b[3] + 0.05; c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip(); c.fillStyle = col; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); if (tile) for (let y = Y0; y < Y1; y += tile[1]) for (let x = X0 - (seam && (Math.round((y - Y0) / tile[1]) % 2) ? tile[0] / 2 : 0); x < X1; x += tile[0]) { const v = R(); c.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.02 + v * 0.09})` : `rgba(255,250,235,${(v - 0.5) * 0.09})`; c.fillRect(x, y, tile[0], tile[1]); c.strokeStyle = line; c.lineWidth = 0.016; c.strokeRect(x, y, tile[0], tile[1]); } c.restore(); };
    M.gaps.forEach((b) => { c.fillStyle = '#6d675b'; c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); });
    room(Q.bay, '#6b7175'); room(Q.gear, '#73787a', [0.6, 0.6], 'rgba(0,0,0,.2)'); room(Q.store, '#6a6d6e', [0.6, 0.6], 'rgba(0,0,0,.2)'); room(Q.hall, '#8b877a', [0.6, 0.6], 'rgba(40,35,25,.25)'); room(Q.office, '#868477', [0.6, 0.6], 'rgba(40,35,25,.26)'); room(Q.rest, '#93734e', [1.5, 0.16], 'rgba(50,28,10,.34)', true);
    // 차고 바닥: 에폭시, 바퀴 자국, 노란 선, 배수구
    c.save(); c.beginPath(); c.rect(Q.bay[0], Q.bay[1], Q.bay[2] - Q.bay[0], Q.bay[3] - Q.bay[1]); c.clip(); for (let i = 0; i < 1500; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.07)'; c.fillRect(-12.6 + R() * 17, 22.5 + R() * 13.5, 0.03 + R() * 0.12, 0.03 + R() * 0.06); }
    [-0.95, 0.95, -7.6, -6].forEach((x) => { const g = c.createLinearGradient(x - 0.2, 0, x + 0.2, 0); g.addColorStop(0, 'rgba(12,12,12,0)'); g.addColorStop(0.5, 'rgba(12,12,12,.24)'); g.addColorStop(1, 'rgba(12,12,12,0)'); c.fillStyle = g; c.fillRect(x - 0.2, 22.4, 0.4, x > -2 ? 8.4 : 6); });
    c.fillStyle = '#d2a52c'; [[-1.95, 9.5], [1.85, 9.5], [-8.6, 7.2], [-5.1, 7.2]].forEach(([x, l]) => c.fillRect(x, 22.5, 0.1, l)); c.fillRect(-1.95, 31.95, 3.9, 0.1); c.fillRect(-8.6, 29.65, 3.6, 0.1); c.fillStyle = 'rgba(240,236,220,.6)'; c.font = `800 0.62px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('송현펌프', 0, 32.5); c.fillText('송현구급', -6.8, 30.2);
    c.fillStyle = 'rgba(16,18,20,.6)'; c.fillRect(-12.6, 32.95, 17, 0.22); c.strokeStyle = 'rgba(150,158,162,.5)'; c.lineWidth = 0.03; for (let x = -12.6; x < 4.4; x += 0.12) { c.beginPath(); c.moveTo(x, 32.96); c.lineTo(x, 33.16); c.stroke(); } for (let i = 0; i < 9; i++) { const x = -12 + R() * 16, y = 23 + R() * 12, r = 0.3 + R() * 0.7, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(14,13,12,.24)'); g.addColorStop(1, 'rgba(14,13,12,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.restore();
    // 장비실로 가는 노란 발자국 선
    c.fillStyle = 'rgba(214,168,44,.75)'; for (let y = 32.2; y < 35.9; y += 0.55) c.fillRect(8.7, y, 0.1, 0.32);
    // 방 이름
    const plate = (t, x, y) => { c.font = `600 0.27px ${FONT}`; const w = c.measureText(t).width + 0.22; c.fillStyle = '#e9e4d4'; c.fillRect(x - w / 2, y - 0.2, w, 0.4); c.fillStyle = '#2b2a26'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.01); };
    // 벽 그림자, 물건, 벽
    M.walls.forEach(({ b }) => { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(b[0], b[1], b[2] - b[0] + 0.14, b[3] - b[1] + 0.24); });
    M.things.forEach((t) => { if (THING[t.kind]) THING[t.kind](c, t.b); });
    if (A.img.chair) [[7.4, 43.45, 2], [9, 43.45, 2], [10.3, 43.5, 2], [7.1, 41.25, 0], [8.9, 41.3, 0]].forEach(([x, y, q]) => put(c, 'chair', [x - 0.33, y - 0.38, x + 0.33, y + 0.38], q, true)); else [[7.4, 43.45], [9, 43.45], [10.3, 43.5], [7.1, 41.25], [8.9, 41.3]].forEach(([x, y]) => { rr(c, x - 0.22 + 0.04, y - 0.2 + 0.05, 0.46, 0.44, 0.12, 'rgba(0,0,0,.35)'); rr(c, x - 0.23, y - 0.2, 0.46, 0.42, 0.12, '#2c3137'); rr(c, x - 0.18, y - 0.14, 0.36, 0.28, 0.09, '#3d444b'); });
    put(c, 'plant', [11.6, 44.7, 12.5, 45.6], 0, true); put(c, 'plant', [-0.95, 44.85, -0.15, 45.65], 0, true); put(c, 'shelf', [10.4, 22.55, 12.5, 23.15], 0); put(c, 'shelf', [7.8, 22.55, 10, 23.15], 0); put(c, 'clutter', [5, 24.6, 6.4, 25.7], 0, true); put(c, 'washer', [11.6, 24.8, 12.5, 25.8], 0, true);
    M.walls.forEach(({ b }) => { const [a, y, d, e] = b, long = d - a > e - y, w = d - a, h = e - y; c.fillStyle = '#4a4844'; c.fillRect(a, y, w, h); if (long) { c.fillStyle = '#827c6e'; c.fillRect(a, y, w, 0.05); c.fillStyle = '#6e695e'; c.fillRect(a, e - 0.02, w, 0.03); c.fillStyle = '#c3bcab'; c.fillRect(a, e, w, 0.17); c.fillStyle = '#8f8877'; c.fillRect(a, e + 0.13, w, 0.045); } else { c.fillStyle = '#827c6e'; c.fillRect(a, y, 0.05, h); c.fillRect(d - 0.05, y, 0.05, h); } });
    [['차고', 0.35, 36.42], ['장비실', 7.35, 36.42], ['대기실', -7, 39.12], ['사무실', 0.5, 39.12]].forEach(([t, x, y]) => plate(t, x, y));
    // 출동 스위치
    rr(c, 4.17, 28.3, 0.25, 0.6, 0.04, '#d8b22c'); c.fillStyle = '#1d1f20'; c.fillRect(4.2, 28.36, 0.19, 0.48); c.fillStyle = '#c8271b'; c.beginPath(); c.arc(4.295, 28.6, 0.085, 0, 7); c.fill();
    return cv;
  }
})(globalThis.D = globalThis.D || {});
