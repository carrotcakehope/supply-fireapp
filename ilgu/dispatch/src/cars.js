// 위에서 본 차. 오른쪽(+x)이 앞이다. 그림 파일(assets/car)이 있으면 그것을, 없으면 코드로 그린 것을 쓴다
(function (D) {
  'use strict';
  const G = globalThis.G, A = G.art, PX = 40, S = D.cars = {}, made = {}; // 1m를 40점으로 그려 둔다
  S.clear = () => { Object.keys(made).forEach((k) => delete made[k]); };
  const COL = ['#c9ccce', '#23262a', '#e4e2dc', '#5a6168', '#3a4c66', '#7c2a24', '#8d8f90', '#f0efeb', '#2f4a3f'];
  const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  // 승용차 꼴: 보닛, 앞유리, 지붕, 뒷유리, 트렁크
  function body(c, L, W, col, o) {
    const w = W / 2, g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, shade(col, -0.34)); g.addColorStop(0.16, col); g.addColorStop(0.5, shade(col, 0.16)); g.addColorStop(0.84, col); g.addColorStop(1, shade(col, -0.4));
    const { hood, trunk, roof } = o, x0 = -L / 2, x1 = L / 2; c.fillStyle = '#15171a'; [[x1 - 0.95, 1], [x0 + 0.85, 1]].forEach(([x]) => { c.fillRect(x - 0.32, -w - 0.015, 0.64, W + 0.03); }); // 바퀴
    c.fillStyle = '#22262a'; [[-1], [1]].forEach(([s]) => { c.beginPath(); c.roundRect(x1 - hood - 0.32, s * (w + 0.06) - 0.07, 0.2, 0.14, 0.05); c.fill(); });
    c.fillStyle = g; c.beginPath(); c.moveTo(x0 + 0.18, -w + 0.03); c.lineTo(x1 - 0.55, -w + 0.02); c.quadraticCurveTo(x1, -w + 0.12, x1, -w * 0.45); c.lineTo(x1, w * 0.45); c.quadraticCurveTo(x1, w - 0.12, x1 - 0.55, w - 0.02); c.lineTo(x0 + 0.18, w - 0.03); c.quadraticCurveTo(x0, w - 0.06, x0, w * 0.6); c.lineTo(x0, -w * 0.6); c.quadraticCurveTo(x0, -w + 0.06, x0 + 0.18, -w + 0.03); c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 0.035; c.stroke();
    // 유리 전체를 어둡게 깔고 지붕을 얹는다
    const a = x1 - hood, b = x0 + trunk, q = w - 0.16; c.fillStyle = '#12181e'; c.beginPath(); c.moveTo(a, -q + 0.1); c.quadraticCurveTo(a + 0.14, 0, a, q - 0.1); c.lineTo(b, q - 0.06); c.quadraticCurveTo(b - 0.08, 0, b, -q + 0.06); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,180,205,.22)'; c.beginPath(); c.moveTo(a - 0.03, -q + 0.16); c.lineTo(a + 0.05, -0.1); c.lineTo(a - 0.5, 0.05); c.lineTo(a - 0.56, -q + 0.26); c.fill();
    const g2 = c.createLinearGradient(0, -q, 0, q); g2.addColorStop(0, shade(col, -0.16)); g2.addColorStop(0.45, shade(col, 0.24)); g2.addColorStop(1, shade(col, -0.2)); rr(c, b + roof[1], -q + 0.13, a - roof[0] - b - roof[1], q * 2 - 0.26, 0.16, g2);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(a + 0.12, -w * 0.62); c.lineTo(x1 - 0.14, -w * 0.5); c.moveTo(a + 0.12, w * 0.62); c.lineTo(x1 - 0.14, w * 0.5); if (trunk > 0.6) { c.moveTo(b - 0.1, -w + 0.16); c.lineTo(b - 0.1, w - 0.16); } c.stroke();
    c.fillStyle = '#f4efdc'; c.fillRect(x1 - 0.24, -w + 0.14, 0.16, 0.36); c.fillRect(x1 - 0.24, w - 0.5, 0.16, 0.36); c.fillStyle = '#7d1a14'; c.fillRect(x0 + 0.03, -w + 0.12, 0.1, 0.4); c.fillRect(x0 + 0.03, w - 0.52, 0.1, 0.4);
  }
  const bar = (c, x, l) => { rr(c, x - 0.13, -l / 2, 0.3, l, 0.07, '#1b1d20'); for (let i = 0; i < 6; i++) { c.fillStyle = i < 3 ? '#c42a1c' : '#2450b8'; c.fillRect(x - 0.08, -l / 2 + 0.05 + i * (l - 0.1) / 6, 0.2, (l - 0.1) / 6 - 0.04); } c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 0.04, -l / 2 + 0.06, 0.04, l - 0.12); };
  const ART = {
    sedan: (c, k) => body(c, 4.7, 1.84, k, { hood: 1.32, trunk: 0.85, roof: [0.62, 0.42] }), small: (c, k) => body(c, 3.6, 1.6, k, { hood: 0.82, trunk: 0.16, roof: [0.52, 0.2] }),
    taxi: (c) => { body(c, 4.7, 1.84, '#d9822b', { hood: 1.32, trunk: 0.85, roof: [0.62, 0.42] }); rr(c, -0.12, -0.36, 0.26, 0.72, 0.07, '#f7f2df'); c.fillStyle = '#1c4f9c'; c.fillRect(-0.05, -0.24, 0.12, 0.48); },
    suv: (c, k) => { body(c, 4.6, 1.88, k, { hood: 1.12, trunk: 0.14, roof: [0.5, 0.24] }); c.strokeStyle = '#94999c'; c.lineWidth = 0.05; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(-1.85, s * 0.66); c.lineTo(0.45, s * 0.66); c.stroke(); }); },
    van: (c, k) => { body(c, 5.1, 1.94, k, { hood: 0.62, trunk: 0.1, roof: [0.55, 0.12] }); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 0.03; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-2.2 + i * 0.52, -0.6); c.lineTo(-2.2 + i * 0.52, 0.6); c.stroke(); } },
    truck: (c) => { // 1톤 화물차: 앞칸과 빈 짐칸
      c.fillStyle = '#15171a'; c.fillRect(1.1, -0.88, 0.6, 1.76); c.fillRect(-1.9, -0.88, 0.6, 1.76); rr(c, -2.55, -0.87, 3.4, 1.74, 0.05, '#3f5f7e'); rr(c, -2.45, -0.77, 3.2, 1.54, 0.03, '#55595b'); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.03; for (let y = -0.6; y < 0.7; y += 0.24) { c.beginPath(); c.moveTo(-2.42, y); c.lineTo(0.72, y); c.stroke(); } rr(c, -2.2, -0.62, 0.9, 0.7, 0.05, '#8a6a42'); rr(c, -1.2, 0.05, 0.6, 0.55, 0.05, '#9a7a50');
      c.save(); c.translate(1.72, 0); body(c, 1.62, 1.72, '#dcdedd', { hood: 0.2, trunk: 0.08, roof: [0.5, 0.05] }); c.restore(); },
    bus: (c) => { const g = c.createLinearGradient(0, -1.24, 0, 1.24); g.addColorStop(0, '#173a78'); g.addColorStop(0.12, '#2a5cae'); g.addColorStop(0.5, '#3a72c8'); g.addColorStop(0.88, '#2a5cae'); g.addColorStop(1, '#122d5e'); c.fillStyle = '#121417'; [3.3, -2.9].forEach((x) => c.fillRect(x, -1.27, 0.95, 2.54)); [-1, 1].forEach((s) => rr(c, 5.05, s * 1.34 - 0.09, 0.35, 0.18, 0.06, '#1d2024')); rr(c, -5.45, -1.24, 10.9, 2.48, 0.22, g); rr(c, -5.3, -1.06, 10.5, 2.12, 0.18, '#e9ebea'); rr(c, -5.1, -0.9, 10, 1.8, 0.12, '#dfe2e1'); rr(c, 5.12, -1.1, 0.26, 2.2, 0.1, '#10171d');
      rr(c, -1.9, -0.72, 2.9, 1.44, 0.1, '#c3c8c8'); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.035; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-1.7 + i * 0.32, -0.6); c.lineTo(-1.7 + i * 0.32, 0.6); c.stroke(); } [2.5, -3.6].forEach((x) => { rr(c, x - 0.4, -0.4, 0.8, 0.8, 0.08, '#b7bdbd'); c.strokeRect(x - 0.3, -0.3, 0.6, 0.6); }); c.fillStyle = '#1d3f80'; c.font = '700 0.9px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('24', 3.85, 0.04); },
    ambulance: (c) => { body(c, 5.4, 2, '#f1f1ec', { hood: 0.75, trunk: 0.08, roof: [0.6, 0.08] }); c.fillStyle = '#c8331f'; c.fillRect(-2.55, -0.72, 3.55, 0.12); c.fillRect(-2.55, 0.6, 3.55, 0.12); bar(c, 1.0, 1.34); c.fillStyle = '#1b8a4c'; c.fillRect(-1.25, -0.36, 0.24, 0.72); c.fillRect(-1.49, -0.12, 0.72, 0.24); rr(c, -2.45, -0.3, 0.4, 0.6, 0.05, '#c2c6c5'); },
    // 하나펌프: 높은 네 문 칸, 경광등, 흰 띠, 난간 두른 지붕에 사다리와 호스, 방수포
    pumper: (c) => {
      const W = 1.25; c.fillStyle = '#121315'; c.fillRect(2.55, -W - 0.03, 1, W * 2 + 0.06); c.fillRect(-2.2, -W - 0.03, 1, W * 2 + 0.06); [-1, 1].forEach((s) => { rr(c, 3.4, s * 1.43 - 0.1, 0.26, 0.24, 0.05, '#1b1e21'); c.strokeStyle = '#1b1e21'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(3.45, s * 1.2); c.lineTo(3.52, s * 1.4); c.stroke(); });
      let g = c.createLinearGradient(0, -W, 0, W); g.addColorStop(0, '#7d130c'); g.addColorStop(0.1, '#b9231a'); g.addColorStop(0.5, '#cf3024'); g.addColorStop(0.9, '#b3221a'); g.addColorStop(1, '#6f110b'); rr(c, -3.9, -W, 5.35, W * 2, 0.1, g); c.fillStyle = '#ece9e0'; c.fillRect(-3.86, -W + 0.05, 5.3, 0.1); c.fillRect(-3.86, W - 0.15, 5.3, 0.1);
      // 뒤쪽 지붕: 미끄럼 막는 은색 바닥
      rr(c, -3.72, -1.02, 4.95, 2.04, 0.05, '#8c9294'); c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 0.02; for (let x = -3.7; x < 1.2; x += 0.14) { c.beginPath(); c.moveTo(x, -1.02); c.lineTo(x + 0.1, 1.02); c.stroke(); }
      // 호스 칸: 접어 쌓은 노란 호스
      rr(c, -3.55, -0.14, 2.6, 0.86, 0.04, '#2a2c2e'); for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#d8cda2' : '#c4b88b'; c.fillRect(-3.48, -0.09 + i * 0.112, 2.46, 0.095); } c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-3.48, -0.09, 0.1, 0.76); c.fillRect(-1.12, -0.09, 0.1, 0.76);
      // 사다리
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-3.62, -0.82, 4.75, 0.52); c.strokeStyle = '#d5dadb'; c.lineWidth = 0.075; c.beginPath(); c.moveTo(-3.65, -0.86); c.lineTo(1.12, -0.86); c.moveTo(-3.65, -0.4); c.lineTo(1.12, -0.4); c.stroke(); c.lineWidth = 0.045; for (let x = -3.5; x < 1.1; x += 0.3) { c.beginPath(); c.moveTo(x, -0.86); c.lineTo(x, -0.4); c.stroke(); }
      // 방수포와 흡수관 상자
      rr(c, -0.7, -0.14, 0.95, 0.86, 0.06, '#565c5f'); c.fillStyle = '#a6adaf'; c.beginPath(); c.arc(-0.22, 0.28, 0.27, 0, 7); c.fill(); c.fillStyle = '#b8281c'; c.beginPath(); c.arc(-0.22, 0.28, 0.16, 0, 7); c.fill(); c.strokeStyle = '#2a2d2f'; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.22, 0.28); c.lineTo(0.5, 0.28); c.stroke(); rr(c, 0.45, -0.13, 0.68, 0.3, 0.04, '#d0402c'); rr(c, 0.62, 0.45, 0.5, 0.3, 0.04, '#d0402c');
      // 난간
      c.strokeStyle = '#e3e7e8'; c.lineWidth = 0.055; c.strokeRect(-3.75, -1.04, 5, 2.08); c.fillStyle = '#f5f7f7'; for (let x = -3.75; x <= 1.26; x += 1) [-1.04, 1.04].forEach((y) => { c.beginPath(); c.arc(x, y, 0.055, 0, 7); c.fill(); });
      // 앞칸
      g = c.createLinearGradient(0, -W, 0, W); g.addColorStop(0, '#8c160e'); g.addColorStop(0.12, '#c4291e'); g.addColorStop(0.5, '#dc3a2c'); g.addColorStop(0.88, '#bf271d'); g.addColorStop(1, '#7a130c'); c.fillStyle = g; c.beginPath(); c.moveTo(1.38, -W); c.lineTo(3.5, -W); c.quadraticCurveTo(3.88, -W + 0.03, 3.9, -W + 0.4); c.lineTo(3.9, W - 0.4); c.quadraticCurveTo(3.88, W - 0.03, 3.5, W); c.lineTo(1.38, W); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.03; c.stroke();
      c.fillStyle = '#ece9e0'; c.fillRect(1.42, -W + 0.05, 2.1, 0.09); c.fillRect(1.42, W - 0.14, 2.1, 0.09); c.fillStyle = '#10171d'; c.beginPath(); c.moveTo(3.52, -W + 0.17); c.quadraticCurveTo(3.8, 0, 3.52, W - 0.17); c.lineTo(3.3, W - 0.25); c.quadraticCurveTo(3.52, 0, 3.3, -W + 0.25); c.fill(); c.fillStyle = 'rgba(160,195,220,.4)'; c.beginPath(); c.moveTo(3.56, -0.86); c.lineTo(3.68, -0.2); c.lineTo(3.56, -0.2); c.lineTo(3.44, -0.86); c.fill();
      rr(c, 1.48, -1.02, 1.05, 2.04, 0.1, '#d63829'); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(2.56, -1.05); c.lineTo(2.56, 1.05); c.stroke(); rr(c, 1.72, -0.34, 0.5, 0.68, 0.06, '#a9201a'); bar(c, 2.92, 2.06); c.fillStyle = '#fffbe8'; c.fillRect(3.76, -W + 0.2, 0.11, 0.34); c.fillRect(3.76, W - 0.54, 0.11, 0.34); c.fillStyle = '#e9e6dc'; c.fillRect(3.84, -0.9, 0.06, 1.8);
      c.fillStyle = '#fff'; c.font = '800 0.42px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(1.97, 0); c.rotate(Math.PI / 2); c.fillText('하나', 0, 0.02); c.restore(); c.fillStyle = '#6a0f09'; c.fillRect(-3.9, -1.05, 0.08, 0.3); c.fillRect(-3.9, 0.75, 0.08, 0.3); },
  };
  const SIZE = { sedan: [4.7, 1.84], taxi: [4.7, 1.84], suv: [4.6, 1.88], small: [3.6, 1.6], van: [5.1, 1.94], truck: [5.1, 1.74], bus: [10.9, 2.48], ambulance: [5.4, 2], pumper: [7.8, 2.5], tanker: [8.5, 2.5] };
  S.size = SIZE;
  // 하나탱크: 펌프차 그림의 앞칸과 뒤 범퍼를 그대로 쓰고, 그 사이에 물탱크를 그려 넣는다. 같은 화풍으로 보이게 짙은 테두리를 두른다 (2026-12-31)
  function tanker(im) {
    const w = im.width, u = w / 197, H = Math.round(458 * u), k = A.canvas(w, H), c = k.getContext('2d'), INK = '#1c1a19', cab = 156, end = 46; c.scale(u, u); const h = H / u, y0 = cab - 4, y1 = h - end + 4, ih = im.height / u;
    // 차틀과 옆 발판
    c.fillStyle = '#8f1c15'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(16, y0, 165, y1 - y0, 4); c.fill(); c.stroke(); c.fillStyle = '#c9ccc9'; [[19, 7], [171, 7]].forEach(([x, l]) => c.fillRect(x, y0 + 4, l, y1 - y0 - 8)); c.strokeStyle = 'rgba(28,26,25,.55)'; c.lineWidth = 1; for (let y = y0 + 8; y < y1 - 6; y += 7) [[19, 26], [171, 178]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); });
    // 둥근 물탱크: 가운데가 밝고 옆으로 갈수록 어둡다
    const g = c.createLinearGradient(30, 0, 167, 0); [[0, '#6d1510'], [0.12, '#a8261c'], [0.36, '#d8412f'], [0.5, '#ec6a55'], [0.64, '#d23b2a'], [0.88, '#9c2118'], [1, '#5f110c']].forEach(([p, q]) => g.addColorStop(p, q)); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(33, y0 + 7, 137, y1 - y0 - 8, 22); c.fill(); c.fillStyle = g; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(30, y0 + 4, 137, y1 - y0 - 10, 22); c.fill(); c.stroke();
    // 흰 띠, 이음매
    c.fillStyle = 'rgba(240,236,226,.9)'; [[41, 6], [150, 6]].forEach(([x, l]) => c.fillRect(x, y0 + 20, l, y1 - y0 - 42)); c.strokeStyle = 'rgba(40,8,5,.5)'; c.lineWidth = 1.6; [0.27, 0.52, 0.77].forEach((q) => { const y = y0 + (y1 - y0) * q; c.beginPath(); c.moveTo(31, y); c.quadraticCurveTo(98, y + 5, 166, y); c.stroke(); });
    // 위 발판과 물 넣는 뚜껑 둘
    c.fillStyle = '#a9afb0'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.roundRect(76, y0 + 16, 45, y1 - y0 - 34, 4); c.fill(); c.stroke(); c.strokeStyle = 'rgba(30,32,34,.3)'; c.lineWidth = 1; for (let y = y0 + 20; y < y1 - 22; y += 5) { c.beginPath(); c.moveTo(78, y); c.lineTo(119, y + 3); c.stroke(); }
    [0.2, 0.68].forEach((q) => { const y = y0 + (y1 - y0) * q; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(100.5, y + 3, 17, 0, 7); c.fill(); c.fillStyle = '#d3d7d6'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(98.5, y, 17, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#9ba2a3'; c.beginPath(); c.arc(98.5, y, 11.5, 0, 7); c.fill(); c.lineWidth = 1; c.stroke(); c.strokeStyle = '#3a3d3f'; c.lineWidth = 3; c.beginPath(); c.moveTo(90, y); c.lineTo(107, y); c.stroke(); });
    c.save(); c.translate(98.5, y0 + (y1 - y0) * 0.44); c.fillStyle = '#f6f1e6'; c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.roundRect(-19, -13, 38, 26, 3); c.fill(); c.stroke(); c.fillStyle = '#a3211a'; c.font = '800 15px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('탱크', 0, 1); c.restore();
    c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, (ih - end) * u, w, end * u, 0, h - end, 197, end); c.drawImage(im, 0, 0, w, cab * u, 0, 0, 197, cab); return k;
  }
  S.tank = () => { if (A.img.car_pumper && !A.img.car_tanker) A.img.car_tanker = tanker(A.img.car_pumper); }; S.tank(); { const on = A.onload; A.onload = (n) => { if (n === 'car_pumper') S.tank(); if (on) on(n); }; }
  ART.tanker = (c) => { c.save(); c.scale(8.5 / 7.8, 1); ART.pumper(c); c.restore(); rr(c, -3.9, -0.98, 5.2, 1.96, 0.35, '#c23426'); rr(c, -3.6, -0.25, 4.6, 0.5, 0.08, '#a9afb0'); };
  // 미리 그려 둔 차 그림: [캔버스, 가로 m, 세로 m]
  S.get = function (kind, color) {
    const plain = kind === 'taxi' || kind === 'bus' || kind === 'pumper' || kind === 'tanker' || kind === 'ambulance', key = kind + (plain ? '' : (color || 0) % COL.length); if (made[key]) return made[key];
    const [L, W] = SIZE[kind], pad = 0.35, k = A.canvas((L + pad * 2) * PX, (W + pad * 2) * PX), c = k.getContext('2d'), list = ['car_' + kind + ((color || 0) % 3), 'car_' + kind, 'car_' + kind + ((color || 0) % 2)], im = list.map((n) => A.img[n]).find(Boolean); c.scale(PX, PX); c.translate(L / 2 + pad, W / 2 + pad); c.imageSmoothingQuality = 'high';
    if (im) { c.rotate(Math.PI / 2); const w = W * 1.08; c.drawImage(im, -w / 2, -L / 2, w, L); } else { c.shadowColor = 'transparent'; ART[kind](c, kind === 'van' ? ['#e9e9e4', '#c9ccce', '#2b2e33'][(color || 0) % 3] : COL[(color || 0) % COL.length]); }
    return (made[key] = [k, L + pad * 2, W + pad * 2]);
  };
  S.draw = function (c, kind, color, x, y, a, size) {
    const [im, w, h] = S.get(kind, color), [L, W] = SIZE[kind], z = size || 1; c.save(); c.translate(x, y); c.save(); c.translate(0.12, 0.14); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.roundRect(-L / 2 - 0.06, -W / 2 - 0.06, L + 0.12, W + 0.12, 0.25); c.fill(); c.restore(); c.rotate(a); c.scale(z, z); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  };
})(globalThis.D = globalThis.D || {});
