// 복사본: fire-escape/src/art.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 그림: 바닥 무늬, 가구, 소방시설을 코드로 그린다. G.ART에 이름이 있으면 assets의 그림을 대신 쓴다
(function (G) {
  'use strict';
  const TS = G.TS = 40, A = G.art = { img: {} };
  G.ART = G.ART || {};
  Object.keys(G.ART).forEach((n) => { const i = new Image(); i.onload = () => { A.img[n] = i; if (A.onload) A.onload(n); }; i.src = G.ART[n]; });
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  A.canvas = cv;

  // ---- 바닥 무늬: 칸마다 조금씩 다른 색과 얼룩
  const FLOORS = {
    hall: { base: [168, 163, 152], tile: 2, line: 'rgba(70,64,54,.30)', speck: 26 }, stair: { base: [134, 134, 130], tile: 0, speck: 30 },
    office: { base: [104, 112, 118], tile: 1, line: 'rgba(40,46,52,.22)', speck: 40, alt: 7 }, meeting: { base: [112, 104, 96], tile: 1, line: 'rgba(40,36,30,.22)', speck: 40, alt: 6 },
    class: { base: [172, 158, 132], wood: 1, speck: 12 }, store: { base: [128, 126, 120], tile: 0, speck: 46 }, machine: { base: [96, 108, 102], tile: 0, speck: 40 }, electric: { base: [104, 110, 116], tile: 1, line: 'rgba(30,34,38,.4)', speck: 14 },
    lounge: { base: [164, 146, 120], wood: 1, speck: 10 }, toilet: { base: [170, 182, 184], tile: 0.5, line: 'rgba(80,96,100,.35)', speck: 8 }, laundry: { base: [160, 172, 174], tile: 0.5, line: 'rgba(80,96,100,.3)', speck: 8 },
    shop: { base: [184, 180, 170], tile: 1, line: 'rgba(90,86,76,.3)', speck: 14 }, food: { base: [142, 108, 82], wood: 1, speck: 14 }, kitchen: { base: [148, 88, 72], tile: 0.5, line: 'rgba(60,30,24,.4)', speck: 14 },
    bed: { base: [186, 162, 118], wood: 1, speck: 8 }, home: { base: [190, 164, 118], wood: 1, speck: 8 }, control: { base: [150, 154, 150], tile: 1, line: 'rgba(60,64,60,.3)', speck: 12 },
  };
  function floorCell(c, F, x, y, r, rnd) {
    const s = FLOORS[r.type] || FLOORS.hall, X = x * TS, Y = y * TS, j = (rnd() - 0.5) * 9 + (s.alt && (x + y) % 2 ? -s.alt : 0), [R, Gg, B] = s.base;
    c.fillStyle = `rgb(${R + j | 0},${Gg + j | 0},${B + j | 0})`; c.fillRect(X, Y, TS, TS);
    if (s.wood) for (let i = 0; i < 4; i++) { const k = (rnd() - 0.5) * 16; c.fillStyle = `rgba(${k > 0 ? '255,240,210' : '60,36,14'},${Math.abs(k) / 90})`; c.fillRect(X, Y + i * TS / 4, TS, TS / 4); c.fillStyle = 'rgba(70,44,20,.20)'; c.fillRect(X, Y + i * TS / 4, TS, 1); if ((x + i * 3 + y) % 5 === 0) c.fillRect(X + rnd() * TS | 0, Y + i * TS / 4, 1, TS / 4); }
    for (let i = 0; i < s.speck; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(20,16,10,.09)'; const q = 1 + rnd() * 2; c.fillRect(X + rnd() * TS, Y + rnd() * TS, q, q); }
    if (s.tile) { c.fillStyle = s.line; if (s.tile >= 1) { if (x % s.tile === 0) c.fillRect(X, Y, 1, TS); if (y % s.tile === 0) c.fillRect(X, Y, TS, 1); } else for (let i = 0; i < 2; i++) { c.fillRect(X + i * TS / 2, Y, 1, TS); c.fillRect(X, Y + i * TS / 2, TS, 1); } }
  }

  // ---- 가구 (위에서 본 모양). 왼쪽 위가 0,0
  const box = (c, x, y, w, h, col, edge) => { c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = edge || 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 1, y + 1, w - 2, 2); };
  const shade = (c, x, y, w, h, d) => { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + (d || 4), y + (d || 4), w, h); };
  const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const pick = (v, l) => l[v % l.length];
  const ITEM = {
    desk(c, w, h, v) { const wood = pick(v, ['#b89a70', '#c9bfae', '#8d6f4e']); const lie = w >= h; shade(c, 3, 3, w - 6, h - 6); box(c, 3, 3, w - 6, h - 6, wood); const cx = w / 2, cy = h / 2;
      c.save(); c.translate(cx, cy); if (!lie) c.rotate(Math.PI / 2); c.fillStyle = '#23272b'; c.fillRect(-13, -14, 26, 5); c.fillStyle = '#5c6a74'; c.fillRect(-12, -10, 24, 2); c.fillStyle = '#d9d8d2'; c.fillRect(-10, -3, 20, 6); c.fillStyle = '#8b8b88'; for (let i = 0; i < 5; i++) c.fillRect(-9 + i * 4, -2, 3, 1); if (w * h > 2000) { c.fillStyle = '#f0ece0'; c.save(); c.translate(-26, 3); c.rotate((v % 9 - 4) / 14); c.fillRect(-6, -8, 12, 15); c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(-4, -5 + i * 3, 8, 1); c.restore(); disc(c, 27, -4, 4, '#7c3c30'); disc(c, 27, -4, 2.5, '#2c1a12'); } c.restore(); },
    table(c, w, h, v) { const seat = (x, y) => { box(c, x - 6, y - 6, 12, 12, pick(v, ['#4b5560', '#6b4a35', '#55604f'])); }; for (let i = 14; i < w - 8; i += 24) { seat(i, 6); seat(i, h - 6); } shade(c, 5, 8, w - 10, h - 16); box(c, 5, 8, w - 10, h - 16, pick(v, ['#a67c50', '#cfc6b4', '#7d5a3c'])); },
    cabinet(c, w, h, v) { shade(c, 3, 3, w - 6, h - 6, 5); box(c, 3, 3, w - 6, h - 6, pick(v, ['#8e979c', '#a9a294', '#77807f'])); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(w / 2, 4, 1, h - 8); if (v % 3 === 0) { c.fillStyle = '#b8996a'; c.fillRect(9, 9, 14, 11); } },
    shelf(c, w, h, v) { shade(c, 2, 4, w - 4, h - 8, 5); box(c, 2, 4, w - 4, h - 8, '#6d5a45'); const lie = w >= h, n = (lie ? w : h) / 6 | 0; for (let i = 0; i < n - 1; i++) { c.fillStyle = ['#8c3b32', '#3f5a6b', '#b79b5e', '#4d6048', '#d5cdbd', '#5b4a62'][(v + i * 7) % 6]; const l = 14 + (v * (i + 3)) % 9; if (lie) c.fillRect(5 + i * 6, h / 2 - l / 2, 5, l); else c.fillRect(w / 2 - l / 2, 5 + i * 6, l, 5); } },
    boxes(c, w, h, v) { shade(c, 5, 5, w - 9, h - 9, 5); box(c, 4, 5, 22, 20, '#b08a5a'); box(c, 14, 17, 22, 18, '#c49c69'); c.fillStyle = '#d8c08e'; c.fillRect(14, 25, 22, 3); c.fillRect(13, 5, 3, 12); if (v % 2) box(c, 23, 4, 13, 12, '#9c7748'); },
    plant(c, w, h, v) { shade(c, 10, 10, 20, 20, 6); disc(c, w / 2, h / 2, 10, '#7a4a34'); disc(c, w / 2, h / 2, 8, '#2e2218'); for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, h / 2); c.rotate(i * 0.7 + v); c.fillStyle = i % 2 ? '#456b3c' : '#567e48'; c.beginPath(); c.ellipse(10, 0, 10, 4, 0, 0, 7); c.fill(); c.restore(); } },
    copier(c, w, h) { shade(c, 4, 4, 32, 32, 5); box(c, 4, 4, 32, 32, '#c9ccca'); c.fillStyle = '#39424a'; c.fillRect(8, 8, 24, 14); c.fillStyle = '#7fa7a0'; c.fillRect(25, 26, 8, 5); },
    pump(c, w, h) { shade(c, 8, 14, w - 16, h - 28, 6); box(c, 8, 16, w - 16, h - 32, '#5c6660'); c.fillStyle = '#a63a2c'; c.fillRect(14, 24, 30, 30); disc(c, 58, h / 2, 13, '#8e2f24'); disc(c, 58, h / 2, 7, '#3c3c3a'); c.fillStyle = '#a63a2c'; c.fillRect(54, 2, 8, 24); },
    tank(c, w, h) { disc(c, w / 2 + 5, h / 2 + 6, w / 2 - 6, 'rgba(0,0,0,.3)'); disc(c, w / 2, h / 2, w / 2 - 6, '#7f8c90'); disc(c, w / 2, h / 2, w / 2 - 12, '#94a1a4'); disc(c, w / 2, h / 2, 9, '#55605f'); },
    rack(c, w, h, v) { shade(c, 3, 3, w - 6, h - 6, 6); box(c, 3, 3, w - 6, h - 6, '#4a5257'); const lie = w > h; for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,.35)'; if (lie) c.fillRect(8 + i * 17, 8, 12, h - 16); else c.fillRect(8, 8 + i * 17, w - 16, 12); c.fillStyle = (v + i) % 3 ? '#79b06a' : '#c98f3e'; if (lie) c.fillRect(10 + i * 17, 10, 2, 2); else c.fillRect(10, 10 + i * 17, 2, 2); } },
    sofa(c, w, h, v) { shade(c, 2, 2, w - 4, h - 4); const col = pick(v, ['#5b4338', '#4a5450']); box(c, 2, 2, w - 4, h - 4, col); const lie = w >= h; c.fillStyle = 'rgba(255,255,255,.1)'; if (lie) { c.fillRect(9, 13, w / 2 - 11, h - 18); c.fillRect(w / 2 + 2, 13, w / 2 - 11, h - 18); } else { c.fillRect(13, 9, w - 18, h / 2 - 11); c.fillRect(13, h / 2 + 2, w - 18, h / 2 - 11); } },
    fridge(c, w, h) { shade(c, 3, 3, 34, 34, 6); box(c, 3, 3, 34, 34, '#cdd2d2'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(3, 30, 34, 1); c.fillStyle = '#70787a'; c.fillRect(8, 32, 2, 4); },
    toilet(c, w, h) { box(c, 11, 4, 18, 9, '#dde2e2'); c.fillStyle = '#eef1f0'; c.beginPath(); c.ellipse(20, 22, 9, 12, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); c.fillStyle = '#aebcc0'; c.beginPath(); c.ellipse(20, 23, 5, 8, 0, 0, 7); c.fill(); },
    sink(c, w, h) { box(c, 4, 6, 32, 28, '#d5dada'); c.fillStyle = '#aab6ba'; c.beginPath(); c.ellipse(20, 21, 11, 8, 0, 0, 7); c.fill(); c.fillStyle = '#7d878a'; c.fillRect(18, 7, 4, 9); },
    washer(c, w, h) { shade(c, 3, 3, 34, 34); box(c, 3, 3, 34, 34, '#d6dadb'); disc(c, 20, 22, 11, '#7f8c92'); disc(c, 20, 22, 8, '#3d4a52'); c.fillStyle = '#5a6468'; c.fillRect(7, 6, 26, 3); },
    counter(c, w, h, v) { shade(c, 2, 6, w - 4, h - 12); box(c, 2, 6, w - 4, h - 12, '#8b6a48'); c.fillStyle = '#d8d2c4'; c.fillRect(5, 9, w - 10, h - 18); c.fillStyle = '#2c3135'; c.fillRect(w / 2 - 6, h / 2 - 6, 12, 10); },
    stove(c, w, h) { shade(c, 2, 2, w - 4, h - 4); box(c, 2, 2, w - 4, h - 4, '#a4a8a6'); const lie = w >= h; for (let i = 0; i < 2; i++) { const x = lie ? w * (0.27 + i * 0.46) : w / 2, y = lie ? h / 2 : h * (0.27 + i * 0.46); disc(c, x, y, 12, '#2a2b2b'); disc(c, x, y, 7, '#4b4d4c'); disc(c, x, y, 4, '#222'); } },
    bed(c, w, h, v) { const lie = w > h; c.save(); if (lie) { c.translate(w, 0); c.rotate(Math.PI / 2); [w, h] = [h, w]; } shade(c, 2, 2, w - 4, h - 4); box(c, 2, 2, w - 4, h - 4, '#8a6a48'); box(c, 4, 4, w - 8, h - 8, '#e4dfd2'); box(c, 8, 7, w - 16, 14, '#f3f0e8'); c.fillStyle = pick(v, ['#596d80', '#7d5a52', '#66735a', '#8a8272']); c.fillRect(4, 27, w - 8, h - 32); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(4, 27, w - 8, 6); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(13, 38, 2, h - 46); c.fillRect(24, 42, 2, h - 50); c.restore(); },
    mybed(c, w, h) { ITEM.bed(c, w, h, 0); },
    receiver(c, w, h) { shade(c, 3, 0, w - 6, 18, 5); box(c, 3, 0, w - 6, 18, '#c8c4b4'); c.fillStyle = '#8e2a20'; c.fillRect(8, 4, 18, 5); for (let i = 0; i < 6; i++) { c.fillStyle = '#51594e'; c.fillRect(32 + i * 6, 4, 4, 4); } c.fillStyle = '#6d6a5e'; c.fillRect(8, 12, w - 16, 3); },
  };
  // 그림이 있으면 그림으로: 비율을 지키고, 벽 쪽을 등지게 돌린다
  const PIC = { mybed: 'bed', boxes: 'clutter' }, WIDE = { desk: 1, sofa: 1, shelf: 1, table: 1, stove: 1, rack: 1, counter: 1, dining: 1, books: 1 };
  A.item = function (c, i) {
    const w = i.w * TS, h = i.h * TS; let n = PIC[i.kind] || i.kind; if (n === 'desk' && i.w * i.h === 1) n = 'desk1'; if (n === 'table' && i.food) n = 'dining'; if (n === 'shelf' && i.book) n = 'books'; if (n === 'clutter' && i.v % 3 === 0) n = i.bed ? 'bedding' : 'junk';
    const im = A.img[n]; c.save(); c.translate(i.x * TS, i.y * TS);
    if (!im) { (ITEM[i.kind] || ITEM.cabinet)(c, w, h, i.v || 0); c.restore(); return; }
    c.translate(w / 2, h / 2); let q = i.turn || 0; const wide = im.width > im.height * 1.25, tall = im.height > im.width * 1.25; if (wide && h > w && q % 2 === 0) q += 1; if (wide && w > h && q % 2) q = (q + 1) % 4; if (tall && w > h && q % 2 === 0) q += 1; if (tall && h > w && q % 2) q += 1;
    c.rotate(q * Math.PI / 2); const [bw, bh] = q % 2 ? [h, w] : [w, h], k = Math.min((bw - 1) / im.width, (bh - 1) / im.height), kx = Math.min((bw - 1) / im.width, k * 1.14), ky = Math.min((bh - 1) / im.height, k * 1.14), big = n === 'dining' ? 1.4 : 1, W2 = im.width * kx * big, H2 = im.height * ky * big;
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 7; c.shadowOffsetX = 4; c.shadowOffsetY = 5; c.drawImage(im, -W2 / 2, -H2 / 2, W2, H2); c.restore();
  };

  // ---- 한 층의 움직이지 않는 부분
  A.floor = function (F) {
    const { W, H, T, at } = G, c0 = cv(W * TS, H * TS), c = c0.getContext('2d'), rnd = G.rng(500 + F.f);
    c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, c0.width, c0.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = at(x, y), t = F.t[k]; if (t === T.WALL || t === T.LIFT) continue; const r = F.rooms[F.room[k]] || F.rooms[0]; floorCell(c, F, x, y, r, rnd); }
    // 때가 탄 자리
    for (let i = 0; i < 120; i++) { const x = rnd() * W * TS, y = rnd() * H * TS, q = 16 + rnd() * 60, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(30,22,10,.10)'); g.addColorStop(1, 'rgba(30,22,10,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    // 계단
    G.STAIRS.forEach((s) => [['up', T.UP], ['down', T.DOWN]].forEach(([n, t]) => {
      const [sx, sy] = s[n]; if (F.t[at(sx, sy)] !== t) return; const X = sx * TS, Y = sy * TS, up = n === 'up', top = s.id === 'A';
      for (let i = 0; i < 12; i++) { const q = top ? i : 11 - i, lv = up ? 172 - q * 5 : 66 + q * 8; c.fillStyle = `rgb(${lv},${lv},${lv - 6})`; c.fillRect(X, Y + i * 10, TS * 2, 10); c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(X, Y + i * 10 + (top ? 8 : 0), TS * 2, 2); c.fillStyle = 'rgba(206,176,72,.55)'; c.fillRect(X + 4, Y + i * 10 + (top ? 6 : 2), TS * 2 - 8, 1); }
      c.fillStyle = '#3d4244'; c.fillRect(X + (up ? TS * 2 - 3 : 0), Y, 3, TS * 3);
      c.save(); c.translate(X + TS, Y + (top ? TS * 2.35 : TS * 0.65)); c.fillStyle = 'rgba(20,20,20,.72)'; c.fillRect(-30, -10, 60, 20); c.fillStyle = '#efe9d8'; c.font = '700 13px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(up ? '올라감' : '내려감', 0, 1); c.restore();
    }));
    // 벽 그림자
    c.fillStyle = 'rgba(0,0,0,.20)'; for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const t = F.t[at(x, y)]; if (t === T.WALL || t === T.LIFT) continue; const wl = (a, b) => { const q = F.t[at(a, b)]; return q === T.WALL || q === T.LIFT; }; if (wl(x, y - 1)) { c.fillRect(x * TS, y * TS, TS, 9); c.fillRect(x * TS, y * TS, TS, 4); } if (wl(x - 1, y)) c.fillRect(x * TS, y * TS, 7, TS); }
    F.items.forEach((i) => A.item(c, i));
    // 벽
    const isW = (x, y) => x < 0 || y < 0 || x >= W || y >= H || F.t[at(x, y)] === T.WALL;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (F.t[at(x, y)] !== T.WALL) continue; const X = x * TS, Y = y * TS; let near = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!isW(x + i, y + j)) near = true;
      c.fillStyle = near ? '#4a4844' : '#24252a'; c.fillRect(X, Y, TS, TS); if (!near) continue;
      for (let i = 0; i < 14; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.09)'; c.fillRect(X + rnd() * 36, Y + rnd() * 36, 2 + rnd() * 3, 2); }
      if (!isW(x, y + 1)) { c.fillStyle = '#c3bcab'; c.fillRect(X, Y + TS - 11, TS, 11); c.fillStyle = '#8f8877'; c.fillRect(X, Y + TS - 3, TS, 3); c.fillStyle = '#6e695e'; c.fillRect(X, Y + TS - 12, TS, 1); }
      c.fillStyle = '#827c6e'; if (!isW(x, y - 1)) c.fillRect(X, Y, TS, 3); if (!isW(x - 1, y)) c.fillRect(X, Y, 3, TS); if (!isW(x + 1, y)) c.fillRect(X + TS - 3, Y, 3, TS);
    }
    // 바깥 창
    for (let x = 2; x < W - 2; x++) [0, H - 1].forEach((y) => { const q = y ? y - 1 : 1; if (F.f && F.t[at(x, y)] === T.WALL && F.t[at(x, q)] === T.FLOOR && x % 4 < 2) { c.fillStyle = '#20303c'; c.fillRect(x * TS, y * TS + 12, TS, 14); c.fillStyle = '#6f8a96'; c.fillRect(x * TS, y * TS + 17, TS, 3); } });
    // 승강기 (승강기가 있는 건물만)
    if (F.t[at(21, 1)] === T.LIFT) { const X = 21 * TS, Y = TS; c.fillStyle = '#33373a'; c.fillRect(X, Y, TS * 4, TS * 3 + TS); box(c, X + 14, Y + 12, TS * 4 - 28, TS * 3 - 24, '#5a6063'); c.fillStyle = '#9aa1a3'; c.fillRect(22 * TS, 4 * TS + 26, TS * 2, 12); c.fillStyle = '#2a2d2f'; c.fillRect(23 * TS - 1, 4 * TS + 26, 2, 12); c.fillStyle = '#c3bcab'; c.fillRect(21 * TS, 4 * TS + 29, TS, 11); c.fillRect(24 * TS, 4 * TS + 29, TS, 11); c.fillStyle = '#d8d2be'; c.font = '700 12px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.fillText('승강기', 23 * TS, 2.7 * TS); }
    // 출구
    F.exits.forEach(([x, y]) => { c.fillStyle = '#7d99a5'; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = 'rgba(255,255,255,.35)'; if (y === 27) c.fillRect(x * TS, y * TS + 8, TS, 5); else c.fillRect(x * TS + 27, y * TS, 5, TS); });
    // 방 이름 (문 위 명패)
    c.textAlign = 'center'; c.textBaseline = 'middle';
    F.rooms.forEach((r) => { if (!r.doors) return; const [dx, dy] = r.doors[0]; const vert = F.t[at(dx, dy - 1)] === T.WALL && F.t[at(dx, dy + 1)] === T.WALL; c.font = '600 10px "Malgun Gothic",sans-serif'; const w = c.measureText(r.name).width + 8; const px = (dx + 0.5) * TS + (vert ? 0 : TS / 2 + w / 2 + 2), py = vert ? (dy - 0.25) * TS - 5 : (dy + 0.5) * TS + (dy < r.y ? -8 : 13); c.fillStyle = '#e9e4d4'; c.fillRect(px - w / 2, py - 7, w, 14); c.fillStyle = '#2b2a26'; c.fillText(r.name, px, py + 0.5); });
    [...F.descent].forEach((h) => { const X = h.x * TS, Y = h.y * TS; const r = (a, b, w, l) => h.nx ? c.fillRect(X + a, Y + b, w, l) : c.fillRect(X + b, Y + a, l, w); c.fillStyle = '#25465a'; r(6, -14, TS - 12, TS + 28); c.fillStyle = '#86a7b5'; r(17, -14, 5, TS + 28); });
    return c0;
  };

  // ---- 벽에 붙은 소방시설 (밤에는 따로 그려서 가릴 수 있다)
  A.fixture = function (c, h, open) {
    c.save(); c.translate((h.x + 0.5) * TS, (h.y + 0.5) * TS); c.rotate(Math.atan2(h.ny, h.nx) - Math.PI / 2); c.translate(0, TS / 2);
    if (h.kind === 'hydrant') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-17, 2, 36, 8); box(c, -18, -13, 36, 19, '#a92a1e'); c.fillStyle = '#e9e4d6'; c.fillRect(-16, -9.500, 24, 12); c.fillStyle = '#a92a1e'; c.font = '700 7px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.save(); c.translate(-4, -3.5); if (h.ny < 0) c.rotate(Math.PI); c.textBaseline = 'middle'; c.fillText('소화전', 0, 0.5, 21); c.restore(); disc(c, 13, -7, 3.2, '#ff6a52'); disc(c, 13, 1, 2.4, '#e8e2d2'); if (open) { c.strokeStyle = '#d8cfb4'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 10); c.stroke(); } }
    if (h.kind === 'ext') { c.fillStyle = '#e9e4d4'; c.fillRect(-9, -13, 18, 5); if (!open) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(3, 13, 9, 4, 0, 0, 7); c.fill(); c.save(); c.translate(0, 1.5); c.rotate(-Math.PI / 2); c.scale(0.92, 1.12); A.extBody(c); c.restore(); } }
    if (h.kind === 'plan') { box(c, -14, -12, 28, 10, '#efe9d8'); c.fillStyle = '#1f7a4c'; c.fillRect(-12, -10, 24, 2); c.fillStyle = '#7b776a'; c.fillRect(-11, -6, 14, 1); c.fillRect(-11, -4, 18, 1); }
    if (h.kind === 'descent') { box(c, -14, -9, 28, 15, '#d5703a'); c.fillStyle = '#f2ead6'; c.font = '700 8px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; if (h.ny < 0) c.rotate(Math.PI); c.fillText('완강기', 0, 1); }
    c.restore();
  };
  // 피난구 유도등: 열린 문으로 뛰어나가는 사람. 크게 한 번 그려 두고 줄여 쓴다
  const EXIT = {};
  function exitArt(off) {
    const e = document.createElement('canvas'), q = e.getContext('2d'), k = 8; e.width = 44 * k; e.height = 24 * k; q.scale(k, k); q.lineCap = q.lineJoin = 'round'; const fg = off ? '#7d8783' : '#f6fffa', bg = off ? '#26332d' : '#00914f';
    let g = q.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#dfe2df'); g.addColorStop(1, '#8f9693'); q.fillStyle = g; q.beginPath(); q.roundRect(0.5, 0.5, 43, 23, 2.4); q.fill(); g = q.createLinearGradient(0, 2, 0, 22); g.addColorStop(0, off ? '#303d37' : '#0aa862'); g.addColorStop(1, bg); q.fillStyle = g; q.beginPath(); q.roundRect(2, 2, 40, 20, 1.2); q.fill();
    q.fillStyle = fg; q.fillRect(26, 4, 12, 16); q.fillStyle = bg; q.beginPath(); q.moveTo(33.6, 4); q.lineTo(38, 4); q.lineTo(38, 20); q.lineTo(33.6, 21.6); q.fill(); q.strokeStyle = fg; q.lineWidth = 0.9; q.strokeRect(33.6, 4.45, 4, 15.1); // 문틀과 열린 문짝
    const limb = (w, ...p) => { q.lineWidth = w; q.beginPath(); p.forEach(([x, y], n) => q[n ? 'lineTo' : 'moveTo'](x, y)); q.stroke(); }, man = (col, more) => { q.strokeStyle = q.fillStyle = col; q.beginPath(); q.arc(21.6, 5.700, 2 + more / 2, 0, 7); q.fill(); limb(3.4 + more, [19.4, 9.6], [17, 13.2]); limb(1.9 + more, [20, 9.2], [23.4, 11.4], [26, 9.6]); limb(1.9 + more, [19, 8.9], [14.6, 9], [12.6, 11.8]); limb(2.2 + more, [17.4, 13.6], [21.6, 15], [21.4, 19.4]); limb(2.2 + more, [16.600, 13.4], [14.4, 16.9], [9.6, 17.2]); };
    man(bg, 1.5); man(fg, 0); if (!off) { g = q.createLinearGradient(0, 2, 0, 12); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(2, 2, 40, 8); } return e;
  }
  A.exitSign = function (c, x, y, off) { const im = EXIT[off ? 1 : 0] || (EXIT[off ? 1 : 0] = exitArt(off)); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - 17.500, y - 8, 38, 21); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x - 19.5, y - 10.6, 39, 21.3); };
  // 방화문을 괴어 놓은 물건. 원점은 문짝이 닿는 자리, 물건은 +y 쪽에 놓인다
  A.prop = function (c, kind) {
    const sh = (x, y, rx, ry) => { c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(x + 2, y + 3, rx, ry, 0, 0, 7); c.fill(); };
    if (kind === 'brick') { sh(0, 6, 13, 7); c.save(); c.translate(0, 6); c.rotate(-0.13); c.fillStyle = '#6e2f20'; c.beginPath(); c.roundRect(-12, -5, 24, 12, 1.2); c.fill(); c.fillStyle = '#a9533a'; c.beginPath(); c.roundRect(-12, -6, 24, 10.5, 1.2); c.fill(); c.fillStyle = '#6a3022'; [-6.4, 0, 6.4].forEach((x) => { c.beginPath(); c.ellipse(x, -0.8, 1.9, 2.3, 0, 0, 7); c.fill(); }); c.fillStyle = 'rgba(255,220,190,.28)'; c.fillRect(-11, -5.6, 22, 1); [[-9, 2], [-3, -4], [4, 2.4], [10, -2.5]].forEach(([x, y]) => { c.fillStyle = 'rgba(50,20,12,.4)'; c.fillRect(x, y, 1.2, 1); }); c.restore(); }
    else if (kind === 'jug') { const y = 11; sh(0, y, 12, 11); const g = c.createRadialGradient(-4, y - 4, 1, 0, y, 12); g.addColorStop(0, '#d5eefa'); g.addColorStop(0.45, '#79b4d4'); g.addColorStop(1, '#33698c'); disc(c, 0, y, 11.5, g); [10, 7.4].forEach((r) => { c.strokeStyle = 'rgba(24,66,94,.5)'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, y, r, 0, 7); c.stroke(); }); disc(c, 0, y, 4.4, '#2b5f84'); disc(c, 0, y, 3.5, '#f0f3f3'); disc(c, 0, y, 1.6, '#c5ced2'); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.arc(0, y, 8.8, 3.5, 4.5); c.stroke(); }
    else if (kind === 'ext') { sh(0, 8, 15, 7); c.save(); c.translate(-1, 7.5); c.rotate(0.1); c.scale(1.15, 1.15); A.extBody(c); c.strokeStyle = '#17181a'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 1); c.bezierCurveTo(17, 7, 4, 8.5, -7, 6); c.stroke(); c.restore(); }
    else if (kind === 'pot') { const y = 12; sh(0, y, 12, 11); disc(c, 0, y, 11, '#8d4a30'); disc(c, 0, y, 10, '#b9674a'); disc(c, 0, y, 8, '#33241a'); for (let n = 0; n < 11; n++) { const t = n * 2.4, r = 7 + (n % 3) * 2.6; c.save(); c.translate(0, y); c.rotate(t); c.fillStyle = ['#3f6b3a', '#558449', '#2f5531'][n % 3]; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -3.6, r + 3, 0); c.quadraticCurveTo(r * 0.5, 3.6, 0, 0); c.fill(); c.strokeStyle = 'rgba(210,235,180,.35)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(1, 0); c.lineTo(r + 1, 0); c.stroke(); c.restore(); } }
    else { sh(0, 7, 6, 9); const g = c.createLinearGradient(0, -3, 0, 17); g.addColorStop(0, '#e0b57a'); g.addColorStop(1, '#9a6c3a'); c.fillStyle = '#6d4a26'; c.beginPath(); c.moveTo(-5.500, -2); c.lineTo(7, -2); c.lineTo(7.5, 17.5); c.lineTo(-5, 17.5); c.fill(); c.fillStyle = g; c.beginPath(); c.moveTo(-6, -3); c.lineTo(6, -3); c.lineTo(6, 16); c.lineTo(-6, 16); c.fill(); c.strokeStyle = 'rgba(92,58,24,.5)'; c.lineWidth = 0.7; [-3.4, -0.8, 2.6].forEach((x) => { c.beginPath(); c.moveTo(x, -3); c.quadraticCurveTo(x + 1.4, 6, x, 16); c.stroke(); }); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-6, 14.5, 12, 1.5); }
  };
  A.clutter = function (c, x, y, v, burnt) { const X = x * TS, Y = y * TS; c.save(); c.translate(X, Y); const im = A.img[['clutter', 'junk', 'bedding'][v % 3]] || A.img.clutter; if (im) { const k = (TS + 8) / Math.max(im.width, im.height); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 6; c.shadowOffsetX = 4; c.shadowOffsetY = 5; c.drawImage(im, TS / 2 - im.width * k / 2, TS / 2 - im.height * k / 2, im.width * k, im.height * k); c.shadowColor = 'transparent'; } else { ITEM.boxes(c, TS, TS, v); if (v % 2) { c.strokeStyle = '#3a4247'; c.lineWidth = 3; c.beginPath(); c.arc(28, 28, 8, 0, 7); c.stroke(); } } if (burnt) { c.fillStyle = 'rgba(12,8,5,.72)'; c.fillRect(2, 2, 36, 36); } c.restore(); };
  // 길을 막는 물건: 두 칸에 걸쳐 놓인다. 위에서 내려다본 모습
  A.junk = function (c, kind, cells, id, burnt) {
    const [[x0, y0], [x1, y1]] = cells, flat = y0 === y1; c.save(); c.translate((x0 + x1 + 1) / 2 * TS, (y0 + y1 + 1) / 2 * TS); if (!flat) c.rotate(Math.PI / 2); if (id % 2) c.scale(-1, 1); c.lineCap = c.lineJoin = 'round';
    const line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.stroke(); }, ring = (a, b, r, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(a, b, r, 0, 7); c.stroke(); };
    const shade = (on) => { c.shadowColor = on ? 'rgba(0,0,0,.55)' : 'transparent'; c.shadowBlur = on ? 5 : 0; c.shadowOffsetX = on ? 3 : 0; c.shadowOffsetY = on ? 4 : 0; }, carton = (a, b, w, h, r, col) => { c.save(); c.translate(a, b); c.rotate(r); shade(1); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); shade(0); c.strokeStyle = 'rgba(60,38,16,.55)'; c.lineWidth = 1; c.strokeRect(-w / 2, -h / 2, w, h); c.fillStyle = 'rgba(236,222,186,.75)'; c.fillRect(-w / 2, -2.5, w, 5); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-w / 2, -h / 2, w, 2); c.fillStyle = '#ece8dc'; c.fillRect(w / 2 - 11, h / 2 - 9, 8, 6); c.restore(); };
    if (kind === 'bike') { // 옆으로 쓰러진 자전거
      const col = ['#2f6f8f', '#a33a2c', '#3f6b46'][id % 3], hub = [-24, 5], fork = [24, 5], crank = [-3, 7], seat = [-9, -12], head = [16, -12]; shade(1); [hub, fork].forEach(([a, b]) => ring(a, b, 14.5, '#1a1b1c', 3.4)); shade(0);
      [hub, fork].forEach(([a, b]) => { ring(a, b, 12.4, '#9a9d9e', 1); for (let i = 0; i < 7; i++) { const t = i * Math.PI / 7 + 0.2; line('rgba(190,194,196,.55)', 0.7, [a - Math.cos(t) * 12, b - Math.sin(t) * 12], [a + Math.cos(t) * 12, b + Math.sin(t) * 12]); } disc(c, a, b, 2.4, '#c9cccd'); });
      shade(1); line(col, 3.4, hub, crank, head, seat, crank); line(col, 2.6, hub, seat); line(col, 3, [15, -15], fork); shade(0); ring(...crank, 5, '#b9bcbd', 1.6); line('#8b8e90', 2, [-9, 12], crank, [3, 2]); line('#222', 4, [-12, 13], [-6, 13]); line('#222', 4, [1, 1], [6, 1]); line('#9a9d9e', 2, seat, [-10, -16]); line('#17181a', 5.5, [-17, -17], [-5, -17]); line('#a9acae', 2.4, [15, -15], [14, -19], [21, -20]); line('#1b1c1e', 4, [20, -20], [27, -17]);
    } else if (kind === 'stroller') {
      const col = ['#4a5b78', '#7a4650', '#56604a'][id % 3]; line('#8f9395', 3, [-34, -12], [-22, -12], [14, -11]); line('#8f9395', 3, [-34, 12], [-22, 12], [14, 11]); shade(1); line('#222427', 5, [-34, -13], [-34, 13]); [[-14, -17], [-14, 17], [22, -13], [22, 13]].forEach(([a, b]) => { c.fillStyle = '#1b1c1e'; c.beginPath(); c.ellipse(a, b, 7, 3.4, 0, 0, 7); c.fill(); });
      c.fillStyle = '#2b2e33'; c.beginPath(); c.ellipse(6, 0, 23, 12.5, 0, 0, 7); c.fill(); shade(0); c.fillStyle = '#c9c1ae'; c.beginPath(); c.ellipse(11, 0, 14, 8.5, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(2, -14); c.quadraticCurveTo(-25, -15, -25, 0); c.quadraticCurveTo(-25, 15, 2, 14); c.quadraticCurveTo(-4, 0, 2, -14); c.fill(); [-5, -12, -19].forEach((a) => { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a + 3, -13 + (-5 - a) * 0.25); c.quadraticCurveTo(a - 4, 0, a + 3, 13 - (-5 - a) * 0.25); c.stroke(); }); line('#2b2e33', 3, [25, -7], [25, 7]);
    } else if (kind === 'rack') { // 빨래 건조대와 널린 빨래
      shade(1); [-17, 17].forEach((b) => line('#c4c8ca', 3, [-37, b], [37, b])); [-37, 0, 37].forEach((a) => line('#c4c8ca', 3, [a, -17], [a, 17])); shade(0); for (let a = -31; a < 36; a += 6) line('#aab0b3', 1.2, [a, -17], [a, 17]);
      [[-33, -15, 13, 29, '#d9d4c7'], [-17, -13, 12, 22, '#5d7690'], [-3, -15, 16, 27, '#a35a4c'], [16, -14, 9, 18, '#ded9cc'], [27, -13, 8, 25, '#4b5148']].forEach(([a, b, w, h, col]) => { shade(1); c.fillStyle = col; c.fillRect(a, b, w, h); shade(0); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(a + w / 2 - 1, b, 2, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(a + 1, b, 2, h); });
    } else if (kind === 'parcels') { carton(-23, 3, 30, 27, 0.06, '#a8804e'); carton(9, 5, 31, 25, -0.09, '#b88f5b'); carton(31, -6, 15, 21, 0.12, '#9c7444'); carton(-8, -9, 23, 17, 0.2, '#c49a64'); carton(-25, -1, 17, 14, -0.22, '#bb9058'); carton(12, 1, 16, 12, 0.4, '#d0a873');
    } else if (kind === 'chairs') { [[-23, 2, -0.35, '#54636e'], [5, -3, 1.9, '#7b4b3b'], [27, 5, 0.5, '#54636e']].forEach(([a, b, r, col]) => { c.save(); c.translate(a, b); c.rotate(r); shade(1); [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([i, j]) => line('#2a2c2e', 3, [i * 0.6, j * 0.6], [i * 1.15, j * 1.15])); c.fillStyle = col; c.fillRect(-10, -10, 20, 20); c.fillStyle = '#26282a'; c.fillRect(-13, -11, 5, 22); shade(0); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(-7, -8, 15, 4); c.restore(); }); }
    if (burnt) { c.fillStyle = 'rgba(12,8,5,.6)'; c.fillRect(-38, -18, 76, 36); } c.restore();
  };
  A.tap = function (c, x, y) { const X = x * TS + 20, Y = y * TS + 22; if (A.img.tap) { c.drawImage(A.img.tap, X - 18, Y - 18, 36, 36); return; } c.lineWidth = 2; ['#1c1c1c', '#3a2c22', '#d5d2c8', '#2a3238'].forEach((k, i) => { c.strokeStyle = k; c.beginPath(); c.moveTo(X - 9 + i * 6, Y); c.bezierCurveTo(X - 20 + i * 14, Y - 16, X + 16 - i * 10, Y - 14, X - 14 + i * 9, Y - 20); c.stroke(); }); box(c, X - 14, Y - 5, 28, 10, '#e2ded2'); for (let i = 0; i < 4; i++) box(c, X - 12 + i * 6, Y - 4, 5, 8, '#23262a'); disc(c, X + 12, Y + 3, 1.6, '#e0452e'); };

  // 분말소화기: 빨간 통, 은색 목, 검은 손잡이, 압력계. 통 가운데가 원점이고 머리가 +x 쪽
  A.extBody = function (c) {
    const g = c.createLinearGradient(0, -5.2, 0, 5.2); g.addColorStop(0, '#8f1f14'); g.addColorStop(0.3, '#df4a36'); g.addColorStop(0.55, '#c4301f'); g.addColorStop(1, '#741409');
    c.fillStyle = '#24272a'; c.beginPath(); c.roundRect(-13.5, -4.6, 4, 9.2, 1.5); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(-12, -5.2, 21, 10.4, [2.5, 5, 5, 2.5]); c.fill();
    c.fillStyle = '#ece6d6'; c.fillRect(-6, -5, 8, 10); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(-6, 2.4, 8, 2.6); c.fillStyle = '#b5301f'; c.fillRect(-4.6, -3, 5.200, 1.5); c.fillStyle = '#6b665a'; c.fillRect(-4.6, -0.4, 5.2, 0.8); c.fillRect(-4.6, 1.2, 3.6, 0.8);
    c.fillStyle = '#b9bec1'; c.fillRect(8.6, -2.2, 3, 4.4); c.fillStyle = '#1d1f21'; c.beginPath(); c.roundRect(11, -2.6, 4, 5.2, 1); c.fill(); c.strokeStyle = '#1d1f21'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(12, -2); c.lineTo(5.5, -4.6); c.moveTo(12, -2.4); c.lineTo(6.500, -7); c.stroke(); disc(c, 12.8, 3, 1.7, '#e9e6dc'); disc(c, 12.8, 3, 0.8, '#2f8a4e');
  };
  // 호스와 노즐. 노즐 끝은 A.NOZZLE (render.js가 여기서 분말을 뿜는다)
  A.NOZZLE = [30, -5];
  function extHose(c, on) {
    const path = () => { c.beginPath(); c.moveTo(20, 15.5); c.bezierCurveTo(31, 15, 25, 1, 15, -4.5); c.quadraticCurveTo(12.5, -7, 18, -6.500); c.lineTo(22, -5.6); }; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 4; c.save(); c.translate(1.5, 2); path(); c.stroke(); c.restore(); c.strokeStyle = '#17181a'; c.lineWidth = 3.2; path(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.8; path(); c.stroke();
    c.save(); c.translate(22, -5.6); c.rotate(0.06); c.fillStyle = '#121314'; c.beginPath(); c.moveTo(-1, -1.8); c.lineTo(8, -3.2); c.lineTo(8, 3.2); c.lineTo(-1, 1.8); c.fill(); c.fillStyle = on ? '#f3efe6' : '#3b3e41'; c.fillRect(7.2, -2.6, 1.2, 5.2); c.restore(); disc(c, 17, -7, 3.1, '#d0a585'); disc(c, 16.2, -7.6, 1.3, '#e0ba9c');
  }
  function extHeld(c) { c.save(); c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(8, 19, 14, 6, 0, 0, 7); c.fill(); c.translate(7, 15.5); A.extBody(c); c.restore(); }

  // ---- 사람 (위에서 본 모습). 걸음에 따라 팔다리가 움직인다
  const LOOK = [['#3f4d5c', '#191614', '#2b2f36'], ['#6d4a40', '#2a1d14', '#3a3f45'], ['#77806f', '#0f0f10', '#2c3038'], ['#8a8577', '#3b2a1c', '#40444a'], ['#445a4d', '#171513', '#35383c'], ['#5a4a63', '#241a16', '#2e3036'], ['#a3a6a3', '#141414', '#2a3140'], ['#33475f', '#2b2320', '#23262b'], ['#8c7a5c', '#5e5a56', '#3b3a38'], ['#b9b3a4', '#1a1715', '#4a5564']];
  // 그림이 있으면 그림으로: 다리만 밑에서 움직이고 몸은 걸음에 맞춰 흔들린다
  function painted(c, x, y, a, step, look, o) {
    const im = A.img[(o.down ? 'lie' : 'man') + look % 10]; if (!im) return false; const s = Math.sin(step * 3.1); c.save(); c.translate(x * TS, y * TS);
    if (o.down) { const h = 66, w = h * im.width / im.height; c.rotate(a + Math.PI / 2); if (o.mat) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-20, -35, 46, 76); c.fillStyle = '#a9a08c'; c.fillRect(-23, -38, 46, 76); c.strokeStyle = 'rgba(60,52,40,.35)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-23, -38 + i * 19); c.lineTo(23, -38 + i * 19); c.stroke(); } c.fillStyle = '#d6cfbd'; c.fillRect(-15, -36, 30, 15); } c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetX = 2; c.shadowOffsetY = 3; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); return true; }
    const who = look % 10, U = 0.0804, put = (n, w, h, ax, ay) => { const q = A.img[n]; if (q) c.drawImage(q, -w * ax, -h * ay, w, h); return !!q; };
    if (o.crouch) { // 손과 무릎으로 긴다. 그림을 좌우로 뒤집어 다음 걸음을 만들고, 그사이는 몸을 조금씩 비틀며 앞으로 민다
      c.rotate(a); c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(-3, 3, 24, 12, 0, 0, 7); c.fill(); c.rotate(Math.PI / 2);
      const ph = step * 3.1, sw = o.moving ? Math.sin(ph) : 0, side = o.moving && Math.cos(ph) < 0 ? -1 : 1, n = o.towel ? (o.towel === 'wet' ? 'crawlw' : 'crawlt') + who : 'crawl' + who; c.save(); c.transform(1, sw * 0.09, 0, 1 + Math.abs(sw) * 0.035, 0, 0); if (!o.towel) c.scale(side, 1); else c.rotate(sw * 0.05); put(n, 41, 57.4, 0.5, 0.42); c.restore(); c.rotate(-Math.PI / 2); if (o.tool === 'ext') { extHeld(c); extHose(c, o.on); } c.restore(); return true;
    }
    c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(5, 6, 17, 14, 0, 0, 7); c.fill(); c.rotate(a);
    // 치우는 동작: 두 손을 번갈아 뻗어 잡고 당긴다. 손을 뻗을 때 몸이 앞으로 숙고, 당길 때 뒤로 젖힌다
    const W0 = o.work ? o.work * 8.5 : 0, wk = o.work ? Math.sin(W0) : 0, arm = o.work ? Math.abs(wk) : 0, hand = wk < 0 ? -1 : 1; if (o.work) { c.translate(-3 + arm * 6, 0); c.rotate(-hand * arm * 0.2); } c.rotate(Math.PI / 2);
    // 발: 어깨 밑에서 앞코가 나왔다 들어가고 뒤꿈치가 뒤로 빠진다
    const W = 560 * U, H = 700 * U, navy = who === 9 || who === 7 ? 9 : 0; if (o.moving) [-1, 1].forEach((d) => { const f = s * -d; c.save(); c.scale(-d, 1); if (f > 0) { const back = (1 - f) * 20; c.fillStyle = '#191919'; c.fillRect(-9, -15.4 + back, 5.8, Math.max(0, 17 - back)); c.fillStyle = navy ? '#2a3350' : '#454543'; c.fillRect(-8.4, -15.4 + back, 4.6, Math.max(0, 17 - back)); c.translate(0, back); put('toe' + navy, W, H, 0.5, 430 / 700); } else { c.scale(-1, 1); c.translate(0, (1 + f) * -9); put('heel' + navy, W, H, 0.5, 430 / 700); } c.restore(); }); c.rotate(-Math.PI / 2);
    if (o.tool === 'hose') { c.strokeStyle = '#d9cfae'; c.lineWidth = 5; c.beginPath(); c.moveTo(-12, 13); c.lineTo(13, 8); c.stroke(); c.strokeStyle = '#8f7a35'; c.beginPath(); c.moveTo(13, 8); c.lineTo(27, 0); c.stroke(); }
    if (o.tool === 'ext') extHeld(c); else if (o.light && !o.tool) { c.fillStyle = '#0d0f11'; c.beginPath(); c.roundRect(8, 10.2, 11.5, 5.4, 1.4); c.fill(); c.fillStyle = '#3a4148'; c.beginPath(); c.roundRect(9, 11, 9.5, 3.8, 0.8); c.fill(); c.fillStyle = '#fff8de'; c.beginPath(); c.arc(18.4, 12.9, 1, 0, 7); c.fill(); }
    c.save(); c.rotate(Math.PI / 2 + (o.moving ? s * 0.06 : 0)); if (o.work && who && who !== 9) [-1, 1].forEach((d) => { const q = d === hand ? arm : 0, X = d * 13, y1 = -11 - q * 13; c.lineCap = 'round'; c.strokeStyle = LOOK[look % LOOK.length][0]; c.lineWidth = 7; c.beginPath(); c.moveTo(X, 0); c.lineTo(X - d * q * 3, y1 + 3); c.stroke(); c.strokeStyle = '#d7a585'; c.lineWidth = 5; c.beginPath(); c.moveTo(X - d * q * 3, y1 + 2); c.lineTo(X - d * q * 4, y1 - 3); c.stroke(); disc(c, X - d * q * 4, y1 - 5, 3.4, '#dfae8d'); });
    if (o.work && hand < 0 && !(who && who !== 9)) c.scale(-1, 1);
    const pose = o.tool || (who && who !== 9) ? '' : o.work ? (arm > 0.35 ? 'reach' : 'stand') : o.reach === 2 ? 'reach' : o.towel ? (o.towel === 'wet' ? 'holdw' : 'hold') : o.reach ? 'reach' : 'stand', w = 37, h = w * im.height / im.width; if (!pose || !put(pose + who, W, H, 0.5, 430 / 700)) c.drawImage(im, -w / 2, -h * 0.56, w, h); c.restore();
    if (o.tool === 'ext') extHose(c, o.on);
    c.restore(); return true;
  }
  // 소방관: 방화복, 헬멧, 공기통
  A.stretcher = function (c, x, y, a) { // 들것: 손잡이가 앞뒤로 나온 주황 천
    c.save(); c.translate(x * TS, y * TS); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(-41, -10, 86, 27, 5); c.fill(); [-12, 12].forEach((q) => { c.fillStyle = '#5c6462'; c.fillRect(-54, q - 2, 108, 4); c.fillStyle = '#c3cbc8'; c.fillRect(-54, q - 2, 108, 1.4); c.fillStyle = '#1f2221'; c.fillRect(-54, q - 2.4, 9, 4.8); c.fillRect(45, q - 2.4, 9, 4.8); });
    const g = c.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#d9661f'); g.addColorStop(0.5, '#c2531a'); g.addColorStop(1, '#a14212'); c.fillStyle = g; c.beginPath(); c.roundRect(-42, -11.5, 84, 23, 4); c.fill(); c.fillStyle = 'rgba(255,240,215,.75)'; c.fillRect(-20, -11.5, 3, 23); c.fillRect(17, -11.5, 3, 23); c.restore();
  };
  A.crew = function (c, x, y, a, step, o) {
    const s = Math.sin(step * 3.1), im = A.img['crew' + (o.hose ? 0 : 1)] || A.img.crew0; c.save(); c.translate(x * TS, y * TS); c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(5, 6, 19, 16, 0, 0, 7); c.fill(); c.rotate(a);
    if (o.moving) [[s, -6], [-s, 6]].forEach(([q, sy]) => { c.fillStyle = '#2b2a26'; c.beginPath(); c.ellipse(q * 9, sy, 9, 5, 0, 0, 7); c.fill(); c.fillStyle = '#d8d24a'; c.fillRect(q * 9 + 1, sy - 4, 2.5, 8); });
    if (o.hose) { c.strokeStyle = '#d9cfae'; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, 13); c.lineTo(13, 8); c.stroke(); c.strokeStyle = '#8f7a35'; c.beginPath(); c.moveTo(13, 8); c.lineTo(28, 0); c.stroke(); }
    if (im) { const w = o.hose ? 34 : 45, h = w * im.height / im.width; c.rotate(Math.PI / 2 + (o.moving ? s * 0.06 : 0)); c.drawImage(im, -w / 2, -h * 0.56, w, h); }
    else { c.fillStyle = '#3a3830'; c.beginPath(); c.ellipse(-1, 0, 9, 16, 0, 0, 7); c.fill(); c.fillStyle = '#d8d24a'; c.fillRect(-3, -15, 3, 30); c.fillStyle = '#c9b530'; c.fillRect(-13, -4, 10, 8); disc(c, 3, 0, 8.5, '#e0a51e'); disc(c, 3, 0, 5, '#f0bf3c'); }
    // 뒤따르는 사람이 든 장비: 도끼, 구조 가방과 랜턴
    if (o.gear) { if (im) c.rotate(-Math.PI / 2 - (o.moving ? s * 0.06 : 0)); }
    if (o.gear === 'axe') { c.save(); c.translate(9, 15); c.rotate(-0.12); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-15, 2, 36, 4); c.fillStyle = '#b98a4e'; c.fillRect(-16, -1.8, 36, 3.6); c.fillStyle = '#8d6535'; c.fillRect(-16, 0.8, 36, 1); c.fillStyle = '#b0301f'; c.beginPath(); c.moveTo(14, -3); c.lineTo(21, -3); c.lineTo(23, 9); c.quadraticCurveTo(17.5, 12, 12, 9); c.closePath(); c.fill(); c.fillStyle = '#dfe4e2'; c.beginPath(); c.moveTo(12, 9); c.quadraticCurveTo(17.5, 12, 23, 9); c.lineTo(23, 7); c.quadraticCurveTo(17.5, 9.6, 12, 7); c.closePath(); c.fill(); c.fillStyle = '#8c1f14'; c.beginPath(); c.moveTo(15, -3); c.lineTo(20, -3); c.lineTo(17.5, -8); c.closePath(); c.fill(); c.restore(); }
    if (o.gear === 'kit') { c.save(); c.translate(6, -20); c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.roundRect(-12, -5, 28, 15, 3); c.fill(); c.fillStyle = '#c4401f'; c.beginPath(); c.roundRect(-14, -8, 28, 15, 3); c.fill(); c.fillStyle = '#e9dfc4'; c.fillRect(-14, -2, 28, 2.4); c.fillStyle = '#7d2411'; c.fillRect(-14, 5, 28, 2); c.strokeStyle = '#2b2a26'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(0, -13, 6, -8); c.stroke(); c.fillStyle = '#fff'; c.fillRect(6, -6, 2, 6); c.fillRect(4, -4, 6, 2); c.restore(); }
    c.restore();
  };
  A.person = function (c, x, y, a, step, look, o) {
    o = o || {}; if (painted(c, x, y, a, step, look, o)) return; const [top, hair, leg] = LOOK[look % LOOK.length], s = Math.sin(step * 3.1), k = o.crouch ? 0.9 : 1; c.save(); c.translate(x * TS, y * TS);
    if (o.down) { c.rotate(a); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(3, 4, 30, 12, 0, 0, 7); c.fill(); c.fillStyle = leg; c.fillRect(-32, -8, 22, 6); c.fillRect(-30, 2, 21, 6); c.fillStyle = top; c.beginPath(); c.ellipse(-2, 0, 14, 10, 0, 0, 7); c.fill(); c.fillStyle = '#c99e7f'; c.fillRect(4, -16, 5, 10); disc(c, 17, 0, 8, '#c99e7f'); disc(c, 19, 0, 7.6, hair); c.restore(); return; }
    c.fillStyle = 'rgba(0,0,0,.33)'; c.beginPath(); c.ellipse(4, 5, 14, 12, 0, 0, 7); c.fill(); c.rotate(a); c.scale(k, k);
    c.fillStyle = leg; if (o.moving) { c.beginPath(); c.ellipse(s * 8, -5, 7, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(-s * 8, 5, 7, 4, 0, 0, 7); c.fill(); }
    const arm = (sy, q) => { c.strokeStyle = top; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, sy * 11); c.lineTo(q, sy * 12.5); c.stroke(); disc(c, q + 2.5, sy * 12, 3, '#d0a585'); };
    if (o.tool) { arm(-1, 9); arm(1, 11); } else { arm(-1, o.moving ? -s * 7 : 2); arm(1, o.moving ? s * 7 : 2); }
    c.fillStyle = top; c.beginPath(); c.ellipse(-0.5, 0, 7.5, 13, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.09)'; c.beginPath(); c.ellipse(-2, -4, 4, 7, 0, 0, 7); c.fill();
    if (o.crouch) { disc(c, 7, -3, 3.2, '#d0a585'); }
    disc(c, 2.5, 0, 7, '#d0a585'); disc(c, 1, 0, 7, hair); c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.ellipse(-1, -2, 3.4, 2.4, 0.5, 0, 7); c.fill();
    if (o.tool === 'ext') { extHeld(c); extHose(c, o.on); } else if (o.tool === 'hose') { c.strokeStyle = '#d9cfae'; c.lineWidth = 5; c.beginPath(); c.moveTo(-6, 13); c.lineTo(14, 4); c.stroke(); c.strokeStyle = '#8f7a35'; c.lineWidth = 5; c.beginPath(); c.moveTo(14, 4); c.lineTo(24, 0); c.stroke(); } else if (o.light) { c.fillStyle = '#17191b'; c.fillRect(10, 9, 9, 4); }
    c.restore();
  };
  // 소방관이 씌워 준 보조마스크: 얼굴을 덮은 검은 마스크와 투명 창, 뒤통수로 넘어간 끈
  const bare = A.person; A.person = function (c, x, y, a, step, look, o) {
    bare(c, x, y, a, step, look, o); if (!o || !o.hood || o.down) return; c.save(); c.translate(x * TS, y * TS); c.rotate(a); c.strokeStyle = '#17191b'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 9.6, -1, 1); c.stroke(); c.fillStyle = '#17191b'; c.beginPath(); c.ellipse(9.5, 0, 5, 7.5, 0, 0, 7); c.fill(); c.fillStyle = '#9fc3cf'; c.beginPath(); c.ellipse(10.3, 0, 2.7, 5.6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(10.4, -3.6, 1.3, 2.8); c.fillStyle = '#e0a51e'; c.beginPath(); c.arc(14.2, 0, 2.6, 0, 7); c.fill(); c.restore();
  };
  A.LOOKS = LOOK.length;
})(window.G = window.G || {});
