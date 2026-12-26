// 복사본: fire-dispatch/src/paint.js (여기서 고치지 말 것)
// 재질과 모양: 벽, 가게, 도로 무늬는 모두 코드로 그린다 (그림 파일이 없어 더블클릭으로 바로 열린다)
(function (D) {
  'use strict';
  const T3 = THREE, P = D.paint = {}, FONT = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  P.canvas = canvas;
  P.tex = function (c, o) { const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; if (o && o.repeat) t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };

  // ---- 네모를 모아 한 덩어리로 만드는 도구. 자리는 (x, 높이, y)
  P.Batch = function () { this.p = []; this.n = []; this.u = []; this.c = []; };
  P.Batch.prototype = {
    // 네 점 a, b, c, d를 돌며 잇는다. 앞면은 n 쪽
    quad(a, b, c, d, n, uv, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
      const V = [a, b, c, d], U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]], C = col || [1, 1, 1];
      for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(...V[i]); this.n.push(...n); this.u.push(...U[i]); this.c.push(...C); }
    },
    // 바닥에 붙는 네모
    flat(x0, y0, x1, y1, h, uv, col) { this.quad([x0, h, y0], [x1, h, y0], [x1, h, y1], [x0, h, y1], [0, 1, 0], uv, col); },
    // 볼록 다각형 기둥. wall(i, 길이)이 벽의 uv를 정한다
    prism(poly, h0, h1, scale, top, col, off) {
      let cx = 0, cy = 0; poly.forEach(([x, y]) => { cx += x / poly.length; cy += y / poly.length; }); const [ou, ov] = off || [0, 0]; let run = ou;
      for (let i = 0; i < poly.length; i++) {
        const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], l = Math.hypot(bx - ax, by - ay); let nx = (by - ay) / l, ny = (ax - bx) / l; if (nx * ((ax + bx) / 2 - cx) + ny * ((ay + by) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        const s = scale || 1, u0 = run, u1 = run + Math.max(1, Math.round(l / s * 8)) / 8, v0 = ov, v1 = ov + (h1 - h0) / s; run = u1;
        this.quad([ax, h0, ay], [bx, h0, by], [bx, h1, by], [ax, h1, ay], [nx, 0, ny], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col);
      }
      if (top) for (let i = 1; i < poly.length - 1; i++) { const a = poly[0], b = poly[i], c = poly[i + 1], q = ([x, y]) => [x, h1, y], t = top === true ? col : top; this.quad(q(a), q(b), q(c), q(c), [0, 1, 0], [a, b, c, c].map(([x, y]) => [x / 6, y / 6]), t); }
    },
    // 상자: 가운데 자리와 크기, 색
    box(x, y, z, sx, sy, sz, col) {
      const a = x - sx / 2, b = x + sx / 2, c = y - sy / 2, d = y + sy / 2, e = z - sz / 2, f = z + sz / 2, q = (A, B, C, E, n) => this.quad(A, B, C, E, n, null, col);
      q([b, c, e], [b, c, f], [b, d, f], [b, d, e], [1, 0, 0]); q([a, c, f], [a, c, e], [a, d, e], [a, d, f], [-1, 0, 0]); q([a, d, e], [b, d, e], [b, d, f], [a, d, f], [0, 1, 0]); q([a, c, f], [b, c, f], [b, c, e], [a, c, e], [0, -1, 0]); q([a, c, f], [b, c, f], [b, d, f], [a, d, f], [0, 0, 1]); q([b, c, e], [a, c, e], [a, d, e], [b, d, e], [0, 0, -1]);
    },
    // three의 도형을 옮겨 담기
    geo(g, m, col) {
      const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); const p = q.attributes.position.array, n = q.attributes.normal.array, u = q.attributes.uv && q.attributes.uv.array;
      for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) { this.u.push(u ? u[i * 2] : 0, u ? u[i * 2 + 1] : 0); this.c.push(...(col || [1, 1, 1])); } q.dispose();
    },
    done() { const g = new T3.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T3.BufferAttribute(new Float32Array(a), k)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); return g; },
  };
  P.rgb = (hex) => { const c = new T3.Color(hex); return [c.r, c.g, c.b]; };

  // ---- 바닥
  const speckle = (g, w, h, n, a, dark) => { for (let i = 0; i < n; i++) { const v = dark ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  P.asphalt = () => canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#3b3d40'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.1); speckle(g, w, h, 9000, 0.22, true);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(20,21,23,${0.1 + Math.random() * 0.14})`; g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 150, 20 + Math.random() * 60); }
    g.strokeStyle = 'rgba(12,12,13,.55)'; for (let i = 0; i < 5; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.3) * 40; g.lineTo(x, y); } g.lineWidth = 1 + Math.random(); g.stroke(); }
  });
  P.paving = () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#6d6a66'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const v = 92 + Math.random() * 26; g.fillStyle = `rgb(${v + 6},${v},${v - 5})`; g.fillRect(x * 64 + (y % 2 ? 32 : 0) + 1, y * 32 + 1, 62, 30); if (y % 2 && x === 3) g.fillRect(1 - 32, y * 32 + 1, 62, 30); } speckle(g, w, h, 1500, 0.12, true); });

  // ---- 건물 벽: 가로 8칸(한 칸 3.2m), 세로 8층(한 층 3.2m). 불 켜진 창은 따로 빛나게
  const WALL = [['#7c4a3a', 'brick'], ['#a3988a', 'tile'], ['#84878a', 'plain'], ['#b4ada0', 'plain'], ['#5f4438', 'brick'], ['#59646e', 'glass']];
  P.facade = function (k) {
    const [base, type] = WALL[k], S = 1024, B = S / 8, lit = []; const rnd = D.rng(500 + k);
    for (let i = 0; i < 64; i++) lit.push(rnd() < (type === 'glass' ? 0.2 : 0.26) ? rnd.pick(['#ffd9a0', '#ffe7c4', '#ffcf8a', '#dfe9ff', '#fff1d8']) : null);
    const win = (i, j) => type === 'glass' ? [i * B + 5, j * B + 22, B - 10, B - 40] : (i + j * 0) % 4 === 3 && k % 2 ? [i * B + 44, j * B + 40, 40, 44] : [i * B + 24, j * B + 30, B - 48, 62];
    const map = canvas(S, S, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, S, S);
      if (type === 'brick') { for (let y = 0; y < S; y += 8) for (let x = (y / 8 % 2) * 10; x < S; x += 20) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,220,190'},${rnd() * 0.12})`; g.fillRect(x, y, 19, 7); } }
      if (type === 'tile') { g.strokeStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < S; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } for (let x = 0; x < S; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); } }
      for (let i = 0; i < 90; i++) { const x = rnd() * S, w = 2 + rnd() * 7, y = rnd() * S, h = 40 + rnd() * 190, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(20,16,12,${0.05 + rnd() * 0.12})`); q.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); }
      for (let j = 0; j < 8; j++) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, j * B + B - 6, S, 3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, j * B + B - 9, S, 3); }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const [x, y, w, h] = win(i, j); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 3, y - 3, w + 6, h + 8); g.fillStyle = '#c9cac8'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = lit[j * 8 + i] ? '#c8a878' : '#10151b'; g.fillRect(x, y, w, h);
        if (!lit[j * 8 + i]) { const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, 'rgba(120,140,165,.28)'); q.addColorStop(0.5, 'rgba(60,75,95,.08)'); q.addColorStop(1, 'rgba(110,125,150,.18)'); g.fillStyle = q; g.fillRect(x, y, w, h); }
        g.fillStyle = '#b9bab8'; g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 4, y + h + 4, w + 8, 3);
        if (type !== 'glass' && rnd() < 0.22) { g.fillStyle = '#c4c5c2'; g.fillRect(x + 6, y + h + 8, 30, 20); g.strokeStyle = '#7a7c7a'; g.beginPath(); g.arc(x + 17, y + h + 18, 7, 0, 7); g.stroke(); }
      }
    });
    const glow = canvas(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const c = lit[j * 8 + i]; if (!c) continue; const [x, y, w, h] = win(i, j); g.fillStyle = c; g.globalAlpha = 0.45 + rnd() * 0.5; g.fillRect(x, y, w, h); g.globalAlpha = 0.5; g.fillStyle = '#4a3a28'; const m = rnd(); if (m < 0.5) { g.fillRect(x, y, w * 0.22, h); g.fillRect(x + w * 0.8, y, w * 0.2, h); } else if (m < 0.75) g.fillRect(x, y, w, h * 0.45); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(x + w / 2 - 1.5, y, 3, h); } });
    return [P.tex(map, { repeat: true }), P.tex(glow, { repeat: true })];
  };

  // ---- 1층: 가게 16가지(4x4). 켜진 가게, 닫은 가게. 이름은 모두 지어낸 것
  const SHOP = [['한빛약국', '#e8f3ea', '#0d7d4a', 1], ['중앙분식', '#c8321f', '#fff3d6', 1], ['시장세탁', '#dfe8f2', '#2457a0', 0], ['24시 편의점', '#1f6f5c', '#ffffff', 1], ['미소치과', '#f4f4f0', '#2a6f97', 0], ['돌솥밥집', '#4a2a18', '#ffd98a', 1], ['우리부동산', '#f2d648', '#24231f', 0], ['가온헤어', '#2c2a30', '#f0c8d0', 1], ['정든철물', '#e9e4d6', '#a8311f', 0], ['새벽치킨', '#d9771c', '#fff6e2', 1], ['다온카페', '#3a2b22', '#efe3cf', 1], ['큰길안경', '#f6f6f6', '#1b2f6b', 0], ['바른정형외과', '#eef4f7', '#0f6b8f', 0], ['골목호프', '#7c1f1f', '#ffe39a', 1], ['행복꽃집', '#f7e8ee', '#8c2f5a', 0], ['통큰마트', '#c9281e', '#ffffff', 1]];
  function shop(g, x, y, w, h, i, glow) {
    const [name, bg, fg, open] = SHOP[i], sh = h * 0.24;
    if (!glow) { g.fillStyle = '#4c4a47'; g.fillRect(x, y, w, h); }
    g.globalAlpha = glow ? (open ? 0.95 : 0.3) : 1; g.fillStyle = bg; g.fillRect(x + 4, y + 4, w - 8, sh); g.fillStyle = fg; g.font = `700 ${sh * 0.66}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + w / 2, y + 5 + sh / 2, w - 26); g.globalAlpha = 1;
    const y1 = y + sh + 12, h1 = h - sh - 18;
    if (open) { const q = g.createLinearGradient(0, y1, 0, y1 + h1); q.addColorStop(0, '#fff0cf'); q.addColorStop(1, '#c79a5e'); g.globalAlpha = glow ? 0.8 : 1; g.fillStyle = q; g.fillRect(x + 10, y1, w - 20, h1); g.fillStyle = 'rgba(60,40,25,.55)'; for (let k = 0; k < 6; k++) g.fillRect(x + 16 + k * (w - 30) / 6, y1 + h1 * (0.45 + (k * 37 % 10) / 40), (w - 60) / 7, h1 * 0.5); g.globalAlpha = 1; g.fillStyle = glow ? '#000' : '#3a3b3d'; for (let k = 0; k <= 3; k++) g.fillRect(x + 8 + k * (w - 20) / 3, y1, 5, h1); g.fillRect(x + 8, y1 + h1 * 0.9, w - 16, h1 * 0.1); }
    else if (!glow) { g.fillStyle = '#8b8e90'; g.fillRect(x + 10, y1, w - 20, h1); g.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < h1; k += 7) g.fillRect(x + 10, y1 + k, w - 20, 2); }
  }
  P.shops = () => { const f = (glow) => canvas(1280, 1024, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) shop(g, (i % 4) * 320, (i >> 2) * 256, 320, 256, i, glow); }); return [P.tex(f(false)), P.tex(f(true))]; };
  P.SHOPS = SHOP;
  // 골목 1층 8가지(4x2): 철문, 담, 주차장, 창고문
  P.gates = () => { const f = (glow) => canvas(1024, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const rnd = D.rng(31);
    for (let i = 0; i < 8; i++) { const x = (i % 4) * 256, y = (i >> 2) * 256; if (!glow) { g.fillStyle = ['#6d5a4e', '#77746e', '#5d4a42', '#8a857b'][i % 4]; g.fillRect(x, y, 256, 256); for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(x + rnd() * 250, y + rnd() * 250, 6, 3); } }
      if (i % 4 === 0) { if (!glow) { g.fillStyle = '#2f4f48'; g.fillRect(x + 70, y + 60, 110, 196); g.fillStyle = '#23403a'; for (let k = 0; k < 5; k++) g.fillRect(x + 78 + k * 21, y + 70, 12, 180); g.fillStyle = '#d8d2c0'; g.fillRect(x + 196, y + 110, 26, 34); } else { g.fillStyle = '#ffdfa6'; g.fillRect(x + 118, y + 36, 16, 12); } }
      if (i % 4 === 1 && !glow) { g.fillStyle = '#54524e'; g.fillRect(x, y + 60, 256, 8); g.fillStyle = 'rgba(200,190,170,.7)'; [[30, 100], [150, 120]].forEach(([a, b]) => { g.fillRect(x + a, y + b, 40, 54); }); }
      if (i % 4 === 2) { g.fillStyle = glow ? '#3a3020' : '#17181a'; g.fillRect(x + 20, y + 40, 216, 216); if (!glow) { g.fillStyle = '#8f8b84'; g.fillRect(x + 118, y + 40, 20, 216); } else { g.fillStyle = '#e8ecff'; g.fillRect(x + 60, y + 44, 40, 6); g.fillRect(x + 170, y + 44, 40, 6); } }
      if (i % 4 === 3 && !glow) { g.fillStyle = '#7f8890'; g.fillRect(x + 24, y + 50, 208, 206); g.fillStyle = 'rgba(0,0,0,.24)'; for (let k = 0; k < 206; k += 9) g.fillRect(x + 24, y + 50 + k, 208, 3); }
    } }); return [P.tex(f(false)), P.tex(f(true))]; };

  P.glow = () => P.tex(canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.22, 'rgba(255,255,255,.48)'); q.addColorStop(0.55, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  P.puff = () => P.tex(canvas(128, 128, (g) => { for (let i = 0; i < 46; i++) { const a = Math.random() * 7, r = Math.random() * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = 12 + Math.random() * 18, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }));
  P.label = (text, o) => P.tex(canvas(o.w || 512, o.h || 128, (g, w, h) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } g.fillStyle = o.fg || '#fff'; g.font = `800 ${o.size || h * 0.7}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 12); }));

  // ---- 자동차 모양. 앞은 +x, 바닥은 0
  const PAINT = P.PAINT = ['#d9dadb', '#b8bcc0', '#2a2c30', '#5f656c', '#f1f0ec', '#1f3a5f', '#7d1f1f', '#34423c', '#8a7f6c'];
  const profile = (pts, w, bevel) => { const s = new T3.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new T3.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -(w - bevel * 2) / 2); return g; };
  const cache = {};
  P.car = function (kind, color) {
    const key = kind + color; if (cache[key]) return cache[key];
    const K = D.KIND[kind], L = K.len, W = K.w, h = L / 2, b = new P.Batch(), head = new P.Batch(), tail = new P.Batch(), paint = P.rgb(kind === 'taxi' ? '#d8762a' : kind === 'bus' ? '#2c5fa8' : PAINT[color % PAINT.length]), glass = P.rgb('#0c1116'), dark = P.rgb('#141517'), metal = P.rgb('#8d9196');
    const e = 0.05, put = (pts, w, col) => b.geo(profile(pts, w, e), null, col); let hy = 0.68, hw = W / 2 - 0.26, ty = 0.82, base = 0.33;
    if (kind === 'bus') {
      b.box(0, 1.72, 0, L, 2.6, W, paint); b.box(0, 0.42, 0, L - 0.3, 0.3, W - 0.1, dark); b.box(0, 2.0, 0, L - 0.5, 0.95, W + 0.03, glass); b.box(h + 0.005, 1.9, 0, 0.03, 1.4, W - 0.25, glass); b.box(0, 3.08, 0, L - 1, 0.14, W - 0.4, P.rgb('#d6d8da')); b.box(0, 1.2, 0, L, 0.12, W + 0.04, P.rgb('#e9e9e4')); hy = 0.8; ty = 1; base = 0.46;
      for (let i = -4; i <= 4; i++) { [1, -1].forEach((s) => head.quad([i * 1.08 - 0.42, 1.62, s * (W / 2 + 0.02)], [i * 1.08 + 0.42, 1.62, s * (W / 2 + 0.02)], [i * 1.08 + 0.42, 2.4, s * (W / 2 + 0.02)], [i * 1.08 - 0.42, 2.4, s * (W / 2 + 0.02)], [0, 0, s], null, [0.34, 0.33, 0.28])); }
    } else if (kind === 'truck') {
      put([[h - 1.55, 0.4], [h - 0.06, 0.4], [h - 0.05, 1.0], [h - 0.42, 1.9], [h - 1.55, 1.92]], W, paint); b.box(h - 0.98, 1.5, 0, 0.8, 0.46, W + 0.03, glass);
      const m = new T3.Matrix4().makeRotationZ(0.39).setPosition(h - 0.2, 1.46, 0); b.geo(new T3.BoxGeometry(0.04, 0.72, W - 0.22), m, glass);
      b.box(-0.85, 0.62, 0, L - 1.75, 0.16, W, metal); [1, -1].forEach((s) => b.box(-0.85, 0.88, s * (W / 2 - 0.03), L - 1.75, 0.38, 0.05, P.rgb('#3d63a0'))); b.box(-h + 0.06, 0.88, 0, 0.05, 0.38, W, P.rgb('#3d63a0')); b.box(-1, 1.02, 0.1, 1.9, 0.62, 1.1, P.rgb('#7a6a4c')); hy = 0.72; ty = 0.62;
    } else {
      const tall = { suv: 1.68, van: 1.94, small: 1.52 }[kind] || 1.45, belt = kind === 'van' ? 1.06 : tall * 0.62;
      if (kind === 'van') { put([[-h, 0.3], [h - 0.05, 0.3], [h, 0.8], [h - 0.5, belt], [-h, belt]], W, paint); put([[-h + 0.04, belt], [h - 0.55, belt], [h - 1.25, tall], [-h + 0.12, tall]], W - 0.14, glass); b.box(-0.55, tall - 0.02, 0, L - 1.55, 0.1, W - 0.16, paint); [-h + 0.25, -0.6, 0.75].forEach((x) => b.box(x, (belt + tall) / 2, 0, 0.12, tall - belt, W - 0.1, paint)); }
      else {
        const hood = h - (kind === 'small' ? 0.85 : 1.25), rear = kind === 'sedan' || kind === 'taxi' ? -h + 0.75 : -h + 0.08, deck = kind === 'sedan' || kind === 'taxi' ? belt + 0.02 : belt;
        put([[-h, 0.28], [h - 0.04, 0.28], [h, 0.62], [h - 0.12, belt - 0.1], [hood, belt], [rear, deck], [-h + 0.03, deck - 0.06]], W, paint);
        put([[rear + 0.02, belt], [hood + 0.1, belt], [hood - 0.62, tall - 0.04], [rear + (kind === 'sedan' || kind === 'taxi' ? 0.75 : 0.32), tall - 0.04]], W - 0.24, glass);
        b.box((hood - 0.62 + rear + 0.5) / 2, tall - 0.03, 0, hood - 0.72 - rear - 0.42, 0.08, W - 0.34, paint); b.box((hood + rear) / 2 - 0.15, (belt + tall) / 2, 0, 0.09, tall - belt, W - 0.2, paint);
      }
      [1, -1].forEach((s) => b.box(h - (kind === 'van' ? 1.0 : kind === 'small' ? 1.15 : 1.6), belt + 0.1, s * (W / 2 + 0.03), 0.16, 0.14, 0.14, paint)); b.box(h - 0.01, 0.42, 0, 0.06, 0.16, W * 0.5, dark);
      if (kind === 'taxi') head.box(-0.15, tall + 0.12, 0, 0.24, 0.14, 0.5, [0.9, 0.72, 0.3]);
    }
    const wheel = new T3.CylinderGeometry(base, base, 0.22, 16), hub = new T3.CylinderGeometry(base * 0.58, base * 0.58, 0.235, 10), turn = new T3.Matrix4().makeRotationX(Math.PI / 2), ax = kind === 'bus' ? [h - 2.5, -h + 2.8] : [h * 0.62, -h * 0.6];
    ax.forEach((x) => [1, -1].forEach((s) => { const m = turn.clone().setPosition(x, base, s * (W / 2 - 0.11)); b.geo(wheel, m, dark); b.geo(hub, m, metal); }));
    [1, -1].forEach((s) => { head.box(h - 0.02, hy, s * hw, 0.08, 0.13, 0.32, [1, 0.96, 0.86]); tail.box(-h + 0.01, ty, s * hw, 0.08, 0.16, 0.3, [1, 0.06, 0.04]); b.box(-h + 0.0, 0.5, 0, 0.05, 0.14, 0.5, P.rgb('#d9dad4')); });
    return (cache[key] = { body: b.done(), head: head.done(), tail: tail.done(), hy, hw, ty, h });
  };
})(globalThis.D = globalThis.D || {});
