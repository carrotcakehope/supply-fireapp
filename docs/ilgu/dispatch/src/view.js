// 위에서 본 건물 한 층: 바닥, 문, 사람, 호스, 불, 연기, 시야. 규칙은 site.js가 정하고 여기서는 그리기만 한다
// 그리는 순서: 바닥과 사람 → 연기 → 어둠(헤드랜턴이 닿는 곳만 뚫림) → 불빛, 물줄기, 말풍선
// 불꽃, 유도등, 문, 연기 결은 경종 게임(fire-escape/src/render.js)의 그림 방식을 따랐다
(function (D) {
  'use strict';
  const G = globalThis.G, { W, H, T, TS, at, dist } = G, N = W * H, A = G.art, E = D.ENTER, C = D.CELL, { clamp, lerp } = D, PI = Math.PI;
  const V = D.view = { cam: null, shake: 0, reveal: false, talks: [] }, cv = document.getElementById('view'), todoBox = document.getElementById('todo'), main = cv.getContext('2d'), LOW = D.quality; let c = main; // 저사양이면 불, 연기, 어둠을 그리는 동안 c는 작은 그림이다 (quality.js)
  const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif', MS = 0.5; // 어둠은 절반 크기로 그려 가장자리가 부드럽다
  const mask = A.canvas(4, 4), mc = mask.getContext('2d'), flow = A.canvas(4, 4), fc = flow.getContext('2d'), smokeC = A.canvas(W, H), sc = smokeC.getContext('2d'), sImg = sc.createImageData(W, H);
  let VP = 6, vw = 0, vh = 0, dpr = 1, zoom = 1, floors = [], onF = -1, parts = [], owe = {}, Z = null, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  A.onload = () => { floors = []; };
  V.resize = function () { vw = innerWidth; vh = innerHeight; dpr = LOW.scale(vw, vh); cv.width = vw * LOW.full(); cv.height = vh * LOW.full(); mask.width = Math.ceil(vw * dpr * MS); mask.height = Math.ceil(vh * dpr * MS); VP = LOW.low ? 4 : 6; zoom = clamp(Math.max(vw / (23 * TS), vh / (15.5 * TS)), 0.62, 1.7); };
  addEventListener('resize', V.resize); V.resize();
  D.floorLit = () => V.reveal; // 불을 켠 화면에서는 바닥이 다 보인다
  V.start = () => { V.cam = null; V.reveal = false; floors = []; onF = -1; V.shake = 0; V.talks = []; parts = []; owe = {}; SEC.fill(0); };
  V.toScreen = (x, y) => { const q = V.cam || { x: 0, y: 0 }; return [(x * TS - q.x) * zoom + vw / 2, (y * TS - q.y) * zoom + vh / 2]; };
  V.toWorld = (sx, sy) => { const q = V.cam || { x: 0, y: 0 }; return [((sx - vw / 2) / zoom + q.x) / TS, ((sy - vh / 2) / zoom + q.y) / TS]; };

  // ---- 미리 만들어 두는 그림
  const glow = (r, g, b) => { const k = A.canvas(64, 64), x = k.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(0.35, `rgba(${r},${g},${b},.5)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return k; };
  const GL = { orange: glow(255, 138, 30), red: glow(226, 70, 16), green: glow(40, 210, 120), dust: glow(210, 214, 206), neon0: glow(255, 200, 40), neon1: glow(255, 110, 20), neon2: glow(120, 220, 60) };
  const NEON = A.LINES.map((q) => q.rgb); // 라이트라인 색: 처음 것은 노랑, 새 통은 주황, 그다음은 연두 (reel.js)
  const cloud = (n, lo, hi, al) => { const r = G.rng(n * 91), e = A.canvas(128, 128), q = e.getContext('2d'); for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 36, s = 10 + r() * 17, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, g = q.createRadialGradient(x, y, 0, x, y, s), v = lo + Math.floor(r() * (hi - lo)); g.addColorStop(0, `rgba(${v},${v - 3},${v - 7},${al})`); g.addColorStop(1, `rgba(${v},${v - 3},${v - 7},0)`); q.fillStyle = g; q.fillRect(0, 0, 128, 128); } return e; };
  const STEAM = [1, 2, 3, 4].map((n) => cloud(n, 205, 240, 0.26)), SOOT = [5, 6, 7, 8].map((n) => cloud(n, 26, 74, 0.34));
  // 뭉게연기 한 송이: 부드러운 공이 뭉친 모양. 왼쪽 위 공일수록 밝다. 같은 모양을 그늘(검은 연기), 랜턴에 비친 쪽, 불빛에 물든 쪽 셋으로 만들어 겹친다. 비친 쪽과 물든 쪽은 밝은 공만 남겨 틈이 어둡게 보인다
  const billow = (seed) => [[[6, 6, 6], [46, 43, 41]], [[66, 62, 58], [222, 216, 206]], [[70, 20, 5], [255, 146, 66]]].map(([lo, hi], n) => { const M = 128, r = G.rng(seed * 91), e = A.canvas(M, M), q = e.getContext('2d'); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 38, z = M * (0.08 + r() * 0.13) * (1 - i / 46 * 0.45), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, u = clamp(0.4 - Math.cos(a - 0.78) * d / 38 * 0.42 + (r() - 0.5) * 0.4 + i / 46 * 0.22, 0, 1), col = lo.map((v, j) => Math.round(lerp(v, hi[j], u))), al = 0.42 * (n ? 0.1 + 0.9 * u : 1), g = q.createRadialGradient(x - z * 0.25, y - z * 0.25, 0, x, y, z); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(0.5, `rgba(${col},${al * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.fillRect(0, 0, M, M); } return e; });
  const PUFF = [1, 2, 3, 4, 5, 6].map(billow);
  const puff = A.canvas(256, 256); { const x = puff.getContext('2d'), rnd = G.rng(9); for (let i = 0; i < 70; i++) { const X = rnd() * 256, Y = rnd() * 256, r = 18 + rnd() * 44, k = rnd() < 0.5 ? '18,16,15' : '96,92,88'; [-256, 0, 256].forEach((a) => [-256, 0, 256].forEach((b) => { const g = x.createRadialGradient(X + a, Y + b, 0, X + a, Y + b, r); g.addColorStop(0, `rgba(${k},.30)`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(X + a - r, Y + b - r, r * 2, r * 2); })); } }
  const scorch = (() => { const q = A.canvas(96, 96), g = q.getContext('2d'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 15 : 0, x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r, R = i ? 20 + i * 5 % 11 : 34, z = g.createRadialGradient(x, y, 0, x, y, R); z.addColorStop(0, 'rgba(12,10,8,.38)'); z.addColorStop(1, 'rgba(12,10,8,0)'); g.fillStyle = z; g.fillRect(0, 0, 96, 96); } return q; })();

  // ---- 연기층: 3D판과 같은 식. 짙을수록 층이 내려오고, 눈이 층 안에 들어가면 앞이 막힌다
  // 불이 꺼진 층은 연기가 식어 바닥까지 고르게 깔린다(murk). 서면 1m 앞, 낮추면 2~3m 앞까지만 보인다
  // 식은 site.js의 D.smog에 있다. 발에 걸리는 규칙도 같은 식을 써서, 보이는 것과 규칙이 어긋나지 않는다
  const layerAt = (k) => D.layerAt(Z, k), thick = (k, y) => D.smog(Z, k, y);
  const eff = new Float32Array(N); // 내 눈높이에서 한 칸을 지날 때 가려지는 정도
  // 낮추면 조금 더 보이지만 바닥이라고 훤하지는 않다. 선 눈높이에서 가려지는 정도의 0.62배까지만 줄어든다
  const veil = (k, eye) => { const v = thick(k, eye), l = Z.me.low; return l > 0.01 ? Math.max(v, thick(k, E.eye[0]) * lerp(1, 0.62, l)) : v; };
  const eyeOf = () => lerp(E.eye[0], E.eye[1], Z.me.low);

  // ---- 시야: 한 바퀴를 훑어, 방향마다 벽까지의 거리와 거기까지 지나온 연기를 적어 둔다
  const FRONT = 170, RN = 300, HALF = 0.95, FAR = 22, ST = 0.12, NS = Math.ceil(FAR / ST) + 6, TH = [0.65, 1.6, 3.2], rr = TH.map(() => new Float32Array(RN)), wall = new Float32Array(RN), ang = new Float32Array(RN), tau = new Float32Array(RN * NS), REST = (PI * 2 - HALF * 2) / (RN - FRONT + 1);
  const shut = (X, Y) => X < 0 || Y < 0 || X >= W || Y >= H || !Z.open[at(X, Y)];
  function cast() {
    const p = Z.me; for (let i = 0; i < RN; i++) {
      const a = ang[i] = i < FRONT ? p.a - HALF + i / (FRONT - 1) * HALF * 2 : p.a + HALF + (i - FRONT + 1) * REST, dx = Math.cos(a), dy = Math.sin(a), b = i * NS; let d = 0, o = 0, j = 0, n = 0, end = FAR; tau[b] = 0;
      while (d < FAR) { d += ST; const X = Math.floor(p.x + dx * d), Y = Math.floor(p.y + dy * d); if (shut(X, Y)) { let lo = d - ST, hi = d; for (let n = 0; n < 5; n++) { const m = (lo + hi) / 2; if (shut(Math.floor(p.x + dx * m), Math.floor(p.y + dy * m))) hi = m; else lo = m; } end = hi + 0.45; break; } o += eff[at(X, Y)] * ST; tau[b + ++n] = o; while (j < TH.length && o > TH[j]) rr[j++][i] = d; }
      while (++n < NS) tau[b + n] = o; wall[i] = end; for (; j < TH.length; j++) rr[j][i] = end;
    }
  }
  // 점 (방향 차이 q, 거리 d)까지 지나온 연기. 이웃한 두 광선 사이를 이어 읽는다
  function passed(q, d) { let u = Math.abs(q) <= HALF ? (q + HALF) / (HALF * 2) * (FRONT - 1) : FRONT - 1 + ((q < 0 ? q + PI * 2 : q) - HALF) / REST; const i = Math.floor(u), v = u - i, n = Math.min(NS - 1, d / ST | 0); return tau[(i % RN) * NS + n] * (1 - v) + tau[((i + 1) % RN) * NS + n] * v; }
  function poly(g, R, half, max) {
    const p = Z.me; g.beginPath(); if (half) g.moveTo(p.x * TS, p.y * TS); for (let i = 0; i < (half ? FRONT : RN); i++) { const a = ang[i]; if (half && Math.abs(a - p.a) > half) continue; const r = Math.min(max, R[i]); g.lineTo((p.x + Math.cos(a) * r) * TS, (p.y + Math.sin(a) * r) * TS); } g.closePath();
  }
  // 나에게서 그 점까지: 막히면 0, 아니면 연기를 뚫고 보이는 정도
  V.through = function (x, y, slack) { const p = Z.me, d = dist(p.x, p.y, x, y), n = Math.ceil(d / 0.25), u = Math.max(0, 1 - (slack || 0.7) / Math.max(d, 0.01)); let s = 0; for (let i = 1; i <= n; i++) { const q = i / n, X = Math.floor(p.x + (x - p.x) * q), Y = Math.floor(p.y + (y - p.y) * q); if (q < u && shut(X, Y)) return 0; if (X >= 0 && Y >= 0 && X < W && Y < H) s += eff[at(X, Y)] * d / n; } return Math.exp(-s); };

  // 불빛은 연기에 흩어지며 번진다. 그래서 물건이 안 보이는 짙은 연기 너머로도 불 쪽은 붉게 보인다. s는 지나온 연기
  const seep = (s) => 0.42 * (1.95 - 0.95 * Math.exp(-s / 4)) / (1 + 0.004 * s);

  // ---- 한 장면
  V.draw = function (z, dt) {
    Z = z; const { S, F, L } = Z, p = Z.me, t = Z.t; if (!floors[p.f]) { G.H = G.BH; floors[p.f] = A.floor(F); G.H = H; } /* 건물 그림은 앞마당을 뺀 28줄만 */ if (onF !== p.f) { if (V.cam && V.was) { V.cam.x += (p.x - V.was[0]) * TS; V.cam.y += (p.y - V.was[1]) * TS; } /* 계단 끝에서 다음 층 계단 앞으로 옮겨 설 때 화면이 미끄러지지 않게 같이 옮긴다 */ onF = p.f; parts = []; redT = -9; Z.steam.length = 0; V.veil = 1; } V.was = [p.x, p.y]; V.veil = Math.max(0, (V.veil || 0) - dt * 3.2);
    const low = LOW.low; c = main; dpr = LOW.full(); const look = 2 /* 쏠 때 화면을 더 밀면 조준점이 화면 가운데에 가까워져, 같은 손놀림에 방향이 1.5배쯤 더 돈다. 늘 똑같이 민다 (2026-12-30, 사용자가 찾음) */, tx = (p.x + Math.cos(p.a) * look) * TS, ty = (p.y + Math.sin(p.a) * look * 0.72) * TS, k = 1 - Math.exp(-dt * 5); if (!V.cam) V.cam = { x: tx, y: ty }; V.cam.x += (tx - V.cam.x) * k; V.cam.y += (ty - V.cam.y) * k;
    V.shake = Math.max(0, V.shake - dt * 2.2); const jig = (Z.spray === 1 ? 0.9 : 0) + V.shake * 6, sx = (Math.random() - 0.5) * jig, sy = (Math.random() - 0.5) * jig;
    const base = (q, m) => q.setTransform(dpr * zoom * m, 0, 0, dpr * zoom * m, (vw / 2 - (V.cam.x + sx) * zoom) * dpr * m, (vh / 2 - (V.cam.y + sy) * zoom) * dpr * m);
    const [ax, ay] = V.toWorld(0, 0), [bx, by] = V.toWorld(vw, vh); x0 = Math.max(0, Math.floor(ax) - 1); x1 = Math.min(W - 1, Math.ceil(bx) + 1); y0 = Math.max(0, Math.floor(ay) - 1); y1 = Math.min(H - 1, Math.ceil(by) + 1);
    const eye = eyeOf(); for (let i = 0; i < N; i++) eff[i] = Z.open[i] ? veil(i, eye) : 0; cast();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = low ? 'low' : 'high'; if (ax < 0.1 || ay < 0.1 || bx > W - 0.1 || by > (p.f === 1 ? H : G.BH) - 0.1) { c.fillStyle = '#08090a'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); } /* 바닥 그림이 화면을 다 덮으면 지울 필요가 없다 */ base(c, 1); c.drawImage(floors[p.f], 0, 0); Z.wins[p.f].forEach((w) => glass(w, t)); if (p.f === 1) { D.camp.ground(c, t, Z); if (!low) D.camp.lights(c, t); } c.imageSmoothingQuality = 'high';

    ground(t); F.guides.forEach((g) => guide(g, false)); F.doors.forEach(door); [...F.ext, ...F.descent, F.plan0].forEach((h) => A.fixture(c, h, S.taken[h.id])); F.hydrants.forEach((h) => A.fixture(c, h, false));
    hose(); if (p.f === 1) D.camp.people(c, Z, dt, borne); people(t); feed(dt);
    if (V.reveal) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'color-dodge'; c.fillStyle = '#5c5c5c'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.globalCompositeOperation = 'source-over'; base(c, 1); } /* B 세 번으로 켰을 때: 불을 켠 것처럼 밝게 */
    // 여기부터 불, 연기, 어둠. 저사양은 비워 둔 작은 그림에 그려서 끝에 한꺼번에 얹는다
    if (low) { c = LOW.scene(vw, vh); dpr = LOW.scale(vw, vh); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); base(c, 1); if (p.f === 1) D.camp.lights(c, t); }
    flames(t, null); step(dt, 0); smoke(t);

    // 눈에 보이는 불: 가까운 것부터 추린다. 불빛은 연기를 뚫고 어른거린다
    const lit = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const h = L.fire[at(x, y)]; if (h < 0.12) continue; const d = dist(x + 0.5, y + 0.5, p.x, p.y); lit.push({ x, y, h, d }); } lit.sort((a, b) => a.d - b.d); lit.length = Math.min(lit.length, 90);
    lit.forEach((q) => { const s = V.through(q.x + 0.5, q.y + 0.5), off = Math.abs(D.angle(Math.atan2(q.y + 0.5 - p.y, q.x + 0.5 - p.x) - p.a)); q.v = V.reveal ? 1 : s <= 0 ? 0 : Math.max(s, 0.9 / (1 - 0.05 * Math.log(s))) * (q.d < 2.5 ? 1 : clamp((1.9 - off) / 0.7, 0, 1)); });
    if (!V.reveal) { dark(lit, base, t); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(mask, 0, 0, mask.width / MS, mask.height / MS); base(c, 1); }

    F.guides.forEach((g) => guide(g, true)); redness(t); beam(); if (parts.some((o) => o.up === 3)) { c.save(); if (!V.reveal) { poly(c, wall, 0, FAR); c.clip(); } step(dt, 3); c.restore(); }
    treads(); lightline(); marks(); touches(dt); F.doors.forEach((d) => { if (d.kind === 'fire') sign(d.x + 0.5, d.y + 0.5, ...signAt(F, d)); });
    c.globalCompositeOperation = 'lighter'; lit.forEach(({ x, y, h, v }) => { if (!v) return; const q = (2.4 + Math.sin(t * 9 + x * 3 + y) * 0.2) * TS * 2; c.globalAlpha = 0.075 * h * v; c.drawImage(GL.orange, (x + 0.5) * TS - q / 2, (y + 0.5) * TS - q / 2, q, q); }); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    lit.filter((q) => q.v > 0.02).sort((a, b) => a.y - b.y).forEach((q) => flames(t, q));
    embers(t); shots().forEach(([o, k]) => water(t, o, k)); step(dt, 1);
    // 문 옆에 같이 붙은 대원은 연기와 어둠 속에서도 보인다. 누가 문을 여는지 알아야 한다
    if (Z.br) { c.globalAlpha = 0.78; me(); Z.pals.forEach((o) => { if (Z.br.men.has(o) && o.f === E.f && dist(o.x, o.y, p.x, p.y) < 4) crew(o, { hose: true }); }); c.globalAlpha = 1; } puffs();
    // 불꽃에 묻히지 않게 불 곁에서는 내 몸을 한 번 더 그린다
    const nearFire = Math.min(1, lit.reduce((m, q) => (q.d < 2.6 ? Math.max(m, q.h * q.v * 1.4) : m), 0) + (Z.burst > 0.1 && Z.burstAt && E.f === Z.ff && dist(Z.burstAt.x + 0.5, Z.burstAt.y + 0.5, p.x, p.y) < 4 ? Z.burst * 1.5 : 0)); if (nearFire > 0.05) { c.globalAlpha = 0.85 * nearFire; me(); c.globalAlpha = 1; }

    // 몸 상태: 열은 붉게, 공기가 모자라면 가장자리부터 어두워진다
    const state = () => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); const low = clamp((E.alarm - p.air) / E.alarm, 0, 1), hot = Math.max(clamp((p.skin - 0.1) * 1.05, 0, 0.85), clamp(((p.hot || 0) - 0.2) * 0.45, 0, 0.4), clamp((p.heat - 0.6) * 1.2, 0, 0.45)) /* 지금 뜨거운 정도, 불 곁에서 받는 열, 방화복 안에 쌓인 열(많이 쌓였을 때만) */, edge = (col, al, r) => { const g = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * r, vw / 2, vh / 2, Math.max(vw, vh) * 0.62); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${al})`); c.fillStyle = g; c.fillRect(0, 0, vw, vh); };
      if (V.veil > 0) { c.fillStyle = `rgba(3,4,5,${V.veil * 0.85})`; c.fillRect(0, 0, vw, vh); }
      if (hot > 0.01) edge('168,46,8', hot * (0.85 + Math.sin(t * 6) * 0.15), 0.55 - hot * 0.3); if (low > 0.3) edge('4,2,2', (low - 0.3) * 1.2 * (0.85 + Math.sin(t * 7) * 0.15), 0.6 - low * 0.35);
    };
    if (low) { state(); LOW.show(cv, main, true); c = main; dpr = LOW.full(); base(c, 1); tags(); voices(dt); } else { tags(); voices(dt); state(); }
  };

  // ---- 바닥: 물기, 탄 자국
  function ground(t) {
    const L = Z.L, F = Z.F; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = at(x, y); if (L.wet[k] > 0.05 && Z.open[k]) { c.fillStyle = `rgba(64,96,118,${L.wet[k] * 0.3})`; c.fillRect(x * TS, y * TS, TS, TS); } if (F.t[k] === T.FLOOR && L.fire[k] > 0) { c.fillStyle = `rgba(14,9,6,${0.35 + L.fire[k] * 0.4})`; c.fillRect(x * TS - 4, y * TS - 4, TS + 8, TS + 8); } }
    for (let k = 0; k < N; k++) { if (!Z.char[k] || L.fire[k] > 0.05) continue; c.globalAlpha = 0.55 + (k * 31 % 17) / 60; c.drawImage(scorch, (k % W + 0.5) * TS - TS * (1.05 + (k * 13 % 7) / 20), ((k / W | 0) + 0.5) * TS - TS * (1.05 + (k * 7 % 9) / 24), TS * 2.2, TS * 2.2); } c.globalAlpha = 1;
  }
  // 꺼진 자리에 남은 불씨. 적셔야 할 곳이라 어둠 위에 그린다
  function embers(t) { const L = Z.L; for (let k = 0; k < N; k++) { const e = L.hot[k]; if (e < 0.05 || L.fire[k] > 0.05) continue; const x = k % W + 0.5, y = (k / W | 0) + 0.5; if (x < x0 || x > x1 + 1 || y < y0 || y > y1 + 1 || dist(x, y, Z.me.x, Z.me.y) > 11) continue; const v = V.reveal ? 1 : V.through(x, y); if (v <= 0) continue; /* 벽 뒤. 연기 속에서는 불씨의 붉은 빛이 번져서, 짙을수록 넓게 비친다. 적실 곳을 못 찾으면 안 된다 (2026-12-27, 사용자가 정함) */ const g = Math.max(0.62, Math.min(1, Math.pow(v, 0.5))), far = 1 - g, q = TS * (0.8 + 0.9 * far); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.24 + 0.5 * far) * Math.min(1, 0.4 + e) * (0.8 + 0.2 * Math.sin(t * 2 + k)); c.drawImage(GL.red, x * TS - q, y * TS - q, q * 2, q * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = g; for (let i = 0; i < 5; i++) { const u = (k * 37 + i * 53) % 97 / 97 - 0.5, w = (k * 61 + i * 29) % 89 / 89 - 0.5; c.fillStyle = `rgba(255,${110 + i * 18},40,${Math.min(1, e) * (0.55 + 0.4 * Math.sin(t * 2.3 + k + i * 2))})`; c.beginPath(); c.arc((x + u * 0.9) * TS, (y + w * 0.9) * TS, 1.6 + i % 2, 0, 7); c.fill(); } } c.globalAlpha = 1; }

  // ---- 문
  function door(d) {
    if (d.bare) return; // 방화문이 없는 1, 2층 계단 앞은 그냥 트인 통로다
    if (d.gone) { c.fillStyle = 'rgba(16,10,7,.8)'; c.fillRect(d.x * TS, d.y * TS, TS, TS); return; } const F = Z.F, vert = F.t[at(d.x, d.y - 1)] === T.WALL && F.t[at(d.x, d.y + 1)] === T.WALL, hot = E.f === Z.ff && Z.felt[d.x + ',' + d.y] > 0.25; c.save(); c.translate((d.x + 0.5) * TS, (d.y + 0.5) * TS); if (vert) c.rotate(PI / 2);
    c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(-20, -20, 40, 40); d.swing = lerp(d.swing == null ? (d.open ? 1 : 0) : d.swing, d.open ? 1 : 0, 0.22); const an = -d.swing * 1.45;
    if (d.kind === 'fire') {
      const bar = (x, y, w, h, top, mid, low) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(0.35, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(x, y, w, h); };
      [-20, 15.5].forEach((x) => { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, -5, 5.5, 13); bar(x, -6.5, 4.5, 13, '#8b9390', '#6d7573', '#474d4c'); }); c.translate(-16, 0); c.rotate(an); c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(1, 2, 33, 7); if (d.prop) { c.save(); c.translate(24, 4); A.prop(c, d.prop); c.restore(); } c.fillStyle = '#2f3736'; c.beginPath(); c.roundRect(-0.9, -4.5, 34.8, 9, 0.8); c.fill(); bar(0, -3.6, 33, 7.2, '#d3dad7', '#9faba8', '#6f7b79');
      c.lineCap = c.lineJoin = 'round'; [-1, 1].forEach((q) => [['#2b3130', 3], ['#dfe4e1', 1.7]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(28, q * 4.6); c.lineTo(28, q * 6.9); c.lineTo(21, q * 6.9); c.stroke(); })); c.restore(); return;
    }
    c.fillStyle = '#6f5640'; c.fillRect(-20, -5, 4, 10); c.fillRect(16, -5, 4, 10); c.translate(-17, 0); c.rotate(an); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(2, 1, 34, 6); c.fillStyle = hot ? '#7a4a34' : '#a07a54'; c.fillRect(0, -3.5, 34, 7); c.fillStyle = hot ? '#b0502c' : '#c39a6e'; c.fillRect(0, -3.5, 34, 2); c.fillStyle = hot ? '#d6451f' : '#d9d3bf'; c.fillRect(27, -5, 4, 10); c.restore();
  }
  // 만져 본 문에는 잰 온도가 남는다
  function tags() {
    // 공기가 모자라면 정문 밖 공기용기를 짚어 준다
    if (E.f === 1 && Z.spare > 0 && (Z.me.air < E.air * 0.4 || Z.refill)) [E.rack].forEach(([x, y]) => { const u = Z.t * 0.9 % 1; c.save(); c.strokeStyle = '#ffd63c'; c.lineWidth = 3; c.globalAlpha = 1 - u; c.beginPath(); c.arc(x * TS, y * TS, 30 + u * 26, 0, 7); c.stroke(); c.restore(); label('공기용기', x * TS, y * TS - 38, '#8a6a10', 14); });
    if (E.f !== Z.ff) return; Z.F.doors.forEach((d) => { const h = D.doorTag(Z, d); if (h === null) return; label(`${D.doorDegrees(h)}도`, (d.x + 0.5) * TS, (d.y + 0.5) * TS - 25, h > 0.25 ? '#c23a20' : '#30566b', 12.5); }); }
  function label(text, x, y, bg, px) { c.save(); c.font = `700 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(text).width + 9; c.fillStyle = bg; c.fillRect(x - w / 2, y - px * 0.72, w, px * 1.44); c.fillStyle = '#f4efe2'; c.fillText(text, x, y + 0.5); c.restore(); }

  // ---- 유도등
  function signAt(F, d) {
    if (d.signAt) return d.signAt; const wl = (x, y) => F.t[at(x, y)] === T.WALL, vert = wl(d.x, d.y - 1) && wl(d.x, d.y + 1), busy = (x, y) => [...F.hydrants, ...F.ext, ...F.descent, F.plan0].some((h) => h.x === x && h.y === y) || F.doors.some((o) => o !== d && Math.abs(o.x - x) + Math.abs(o.y - y) < 2);
    const l = vert ? [[0, -1], [0, 1]] : [[1, 0], [-1, 0]], q = l.find(([a, b]) => wl(d.x + a, d.y + b) && !busy(d.x + a, d.y + b)) || l[0]; return d.signAt = [d.x + 0.5 + q[0] * 1.02, d.y + 0.5 + q[1] * 0.82];
  }
  const shine = (x, y, far, slack) => { if (V.reveal) return 1; const d = dist(Z.me.x, Z.me.y, x, y); return d > far ? 0 : Math.pow(V.through(x, y, slack), 0.6) * clamp(1.25 - d / far, 0.2, 1); };
  function sign(x, y, sx, sy) { const v = shine(x, y, 16, 1.1); if (v < 0.05) return; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.42 * v; c.drawImage(GL.green, sx * TS - 66, sy * TS - 66, 132, 132); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, v * 1.2); A.exitSign(c, sx * TS, sy * TS, false); c.globalAlpha = 1; }
  // 다 찾은 방: 문 앞 바닥에 초록 O. 야광이라 어둡고 연기가 있어도 가까우면 보인다
  function marks() {
    if (E.f === 1 && !Z.me.mask && !Z.inside) label('정문', ...G.turn(23, 27.5).map((v) => v * TS), '#8f2417', 15); // 위에서 보면 문인 줄 모른다
    const F = Z.F; F.doors.forEach((d) => { const exit = d.kind === 'fire'; if (exit && !Z.clearF[E.f]) return; G.DIR.forEach(([i, j]) => {
      const X = d.x + i, Y = d.y + j, r = X >= 0 && Y >= 0 && X < W && Y < H ? F.rooms[F.room[at(X, Y)]] : null; if (exit) { if (!r || r.type !== 'stair') return; [-0.95, 0.95].forEach((q) => ring(d.x + 0.5 + i * q, d.y + 0.5 + j * q, 17)); return; } if (!r || !r.w || r.type === 'hall' || r.type === 'stair' || !D.roomDone(Z, E.f, r)) return; ring(d.x + 0.5 - i * 0.95, d.y + 0.5 - j * 0.95, 14);
    }); });
  }
  // 다 본 층은 계단 방화문 앞뒤에 더 큰 O를 그린다. 계단실에서도 보인다
  function ring(x, y, r) {
      const near = dist(x, y, Z.me.x, Z.me.y), v = Math.max(shine(x, y, 13, 0.5), near < 3 && V.through(x, y) > 0 ? 0.6 : 0); if (v < 0.05) return;
      c.save(); c.translate(x * TS, y * TS); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 * v; c.drawImage(GL.green, -40, -40, 80, 80); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, v * 1.2); [['rgba(6,40,20,.7)', 10], ['#2fd673', 6]].forEach(([q, w]) => { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }); c.restore();
  }
  function guide(g, bright) {
    if (Z.L.fire[at(g.x, g.y)] > 0.05) return; const X = g.cx * TS, Y = g.cy * TS, v = bright ? shine(g.cx, g.cy - (g.floor ? 0 : g.ny * 0.8), 11, 0.7) : 1; if (v < 0.05) return; if (bright) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 * v; c.drawImage(GL.green, X - 46, Y - 46, 92, 92); c.globalCompositeOperation = 'source-over'; }
    if (g.floor && bright && [Z.me, ...Z.pals, ...Z.team].some((o) => !o.off && o.f === E.f && dist(o.x, o.y, g.cx, g.cy) < 0.95)) { c.globalAlpha = 1; return; } // 밟고 선 사람을 덮지 않는다
    c.save(); c.globalAlpha = v * 0.95; c.translate(X, Y); const dir = G.guideDir(Z.S, g); c.strokeStyle = c.fillStyle = '#e8fff2';
    if (g.floor || g.dirs && (g.dirs.length > 2 || g.two && (g.two[0] !== -g.dx || g.two[1] !== -g.dy))) { /* 벽 유도등도 꺾인 화살표나 셋 이상이면 네모난 판에 그린다 */ c.fillStyle = '#8b908c'; c.beginPath(); c.roundRect(-21, -21, 42, 42, 6); c.fill(); c.fillStyle = '#0d7d4a'; c.beginPath(); c.roundRect(-18, -18, 36, 36, 4); c.fill(); c.fillStyle = '#e8fff2'; c.lineWidth = 4.6; const l = g.dirs || [dir, g.two].filter(Boolean); l.forEach(([a, b]) => { c.save(); c.rotate(Math.atan2(b, a)); c.fillRect(l.length < 2 ? -13 : 0, -2.3, l.length < 2 ? 20 : 8, 4.6); c.beginPath(); c.moveTo(7, -7); c.lineTo(16, 0); c.lineTo(7, 7); c.closePath(); c.fill(); c.restore(); }); }
    else { c.rotate(Math.atan2(dir[1], dir[0])); c.fillStyle = '#5d625f'; c.fillRect(-17, -10, 34, 20); c.fillStyle = '#0d7d4a'; c.fillRect(-15, -8, 30, 16); c.fillStyle = '#e8fff2'; c.beginPath(); (g.two ? [[-12, 0], [-4, -6], [-4, -2.2], [4, -2.2], [4, -6], [12, 0], [4, 6], [4, 2.2], [-4, 2.2], [-4, 6]] : [[-10, -2.4], [1, -2.4], [1, -6.5], [11, 0], [1, 6.5], [1, 2.4], [-10, 2.4]]).forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fill(); }
    c.restore(); c.globalAlpha = 1;
  }

  // ---- 호스와 사람
  // 2팀이 호스를 끌기 전에 불이 꺼지면 2팀 호스는 없다. 그리면 입구에서 걷는 대원까지 벽을 뚫고 이어진다
  function hose() { const h = Z.hose2; line(Z.trail, Z.nozzle || Z.me, Z.nozzle, Z.wet); if (h.used && !h.o.off) line(h.trail, h.nozzle || h.o, h.nozzle, true, 0.6); }
  // 계단참에 ㄷ자로 접어 둔 여유 수관. 끌고 온 호스가 먼 줄부터 접혀 들어가 가까운 줄로 나온다. 처음 놓인 자리, 방향, 줄 수는 끝까지 그대로다
  // i: 호스가 접히러 빠지는 자리, j: 다시 이어지는 자리(지나온 길에서 수관에 가장 가까운 곳)
  function coil(l) {
    const q = Z.coil; if (!q || q.l !== l || q.f !== E.f) return null; const n = 5; let i = Math.min(q.i, l.length - 1); if (i < 0 || l[i][0] !== q.f) return null; if (!q.P) q.P = l[i].slice(); if (dist(l[i][1], l[i][2], q.P[1], q.P[2]) > 0.3) { let m = 1e9; l.forEach((p, k) => { const d = p[0] === q.f ? dist(p[1], p[2], q.P[1], q.P[2]) : 1e9; if (d < m) { m = d; i = k; } }); }
    const P = q.P, near = P[2] < q.y ? -1 : 1, side = P[1] < q.x ? -1 : 1, w = TS * 1.1, X = q.x * TS, Y = q.y * TS, row = (k) => Y + near * (23.75 - (n - k) * 9.5), end = side * (n % 2 ? 1 : -1), ex = X + end * w, ey = row(n); let j = i, m = 1e9; for (let k = i; k < l.length && l[k][0] === q.f; k++) { const d = dist(l[k][1] * TS, l[k][2] * TS, ex, ey); if (d < m) { m = d; j = k; } }
    const sees = (x, y) => { for (let u = 0; u <= 1; u += 0.05) if (shut(Math.floor(lerp(x, q.x, u)), Math.floor(lerp(y, q.y + near * 0.6, u)))) return false; return true; }, st = G.STAIRS.find((s) => dist(s.door[0] + 0.5, s.door[1] + 0.5, q.x, q.y) < 5), via = (x, y) => (st && !sees(x, y) ? [(st.door[0] + 0.5) * TS, (st.door[1] + 0.5) * TS] : null), J = l[j], v0 = via(P[1], P[2]), v1 = via(J[1], J[2]);
    return { i, j, draw(o) { const rx = X + side * (w + 19), far = row(0); c.lineTo(P[1] * TS + o, P[2] * TS + o); if (v0) c.lineTo(v0[0] + o, v0[1] + o); c.quadraticCurveTo(rx + o, (v0 ? v0[1] : P[2] * TS) + o, rx + o, ey + o); c.lineTo(rx + o, far + near * 7 + o); c.quadraticCurveTo(rx + o, far + o, X + side * w + o, far + o); for (let k = 0; k <= n; k++) { const s = (k % 2 ? 1 : -1) * side, y = row(k), y2 = row(k + 1); c.lineTo(X + s * w + o, y + o); if (k < n) c.bezierCurveTo(X + s * (w + 11) + o, y + o, X + s * (w + 11) + o, y2 + o, X + s * w + o, y2 + o); } const t = v1 || [J[1] * TS, J[2] * TS]; c.bezierCurveTo(ex + end * 26 + o, ey + o, lerp(ex + end * 20, t[0], 0.5) + o, t[1] + o, t[0] + o, t[1] + o); if (v1) c.lineTo(J[1] * TS + o, J[2] * TS + o); } };
  }
  // 계단참에서는 넓게 돌아 나가는 모양으로 휜다(swing.js). 여유 수관을 접어 둔 층은 수관 그림이 길을 잡으므로 크게 돌리지 않는다
  const swung = (l, inn, free) => D.swing(l, E.f, inn, free, (x, y) => shut(Math.floor(x), Math.floor(y)) || !!Z.S.B.floors[E.f].solid[at(Math.floor(x), Math.floor(y))], !!Z.coil && Z.coil.f === E.f);
  function line(l, p, noz, wet, inn) {
    const w = wet ? 7.5 : 8.5, cq = coil(l), way = E.f === 1 ? D.camp.outlet(l) : null, tail = p.f === E.f && (noz ? [p.x - Math.cos(p.a) * 0.24, p.y - Math.sin(p.a) * 0.24] : [p.x - Math.cos(p.a) * 0.42 - Math.sin(p.a) * 0.26, p.y - Math.sin(p.a) * 0.42 + Math.cos(p.a) * 0.26]); if (tail && shut(Math.floor(tail[0]), Math.floor(tail[1]))) { tail[0] = p.x; tail[1] = p.y; } // 벽에 붙어 서도 호스 끝이 벽 속으로 들어가지 않게
    if (!cq) l = swung(l, inn || 0, p.f === E.f);
    const run = (col, lw, o) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); let on = false; if (way) { c.moveTo(way.p[0] * TS + o, way.p[1] * TS + o); on = true; } l.forEach(([f, x, y], k) => { if (way && k < way.k) return; if (way && k === way.k) { c.bezierCurveTo(way.a[0] * TS + o, way.a[1] * TS + o, way.b[0] * TS + o, way.b[1] * TS + o, x * TS + o, y * TS + o); return; } if (f !== E.f) { on = false; return; } if (cq && k > cq.i && k < cq.j) return; c[on ? 'lineTo' : 'moveTo'](x * TS + o, y * TS + o); on = true; if (cq && k === cq.i) cq.draw(o); }); if (tail && on) c.lineTo(tail[0] * TS + o, tail[1] * TS + o); c.stroke(); }; c.lineJoin = c.lineCap = 'round';
    run('rgba(0,0,0,.4)', w + 2.5, 3); run(wet ? '#8c7f5e' : '#77705c', w + 1, 0); run(wet ? '#dcd2ae' : '#a89f86', w - 1, 0); run(wet ? 'rgba(255,252,235,.55)' : 'rgba(70,62,46,.45)', 1.5, wet ? -1.2 : 0); if (way) D.camp.valve(c, way.p, way.a); if (noz && p.f === E.f) { c.save(); c.translate(p.x * TS, p.y * TS); c.rotate(p.a); c.translate(-29, 0); tip(); c.restore(); }
  }
  // 라이트라인: 진압 2가 정문에서부터 끌고 오는 야광 줄(Z.lite). 어둠과 연기 위에 희미하게 그린다. 처음 구조한 자리에 내려놓으면 나가는 길이라 더 밝아지고, 끝에 감긴 줄이 빛난다. 놓아둔 관창 둘레도 빛난다
  function lightline() {
    if (V.reveal) return; (Z.lites || []).forEach((q) => glowline(q)); glowline(Z.lite); lone();
    const q = Z.spool; if (q && q.f === E.f) reelAt(q.col, q.x * TS, q.y * TS, -0.35);
  }
  // 사람 몸 위에는 그리지 않는다
  const offBody = () => { [Z.me, ...Z.pals, ...Z.team, ...Z.S.npcs].forEach((o) => { if (o.f !== E.f || o.stair || o.off || o.gone) return; c.beginPath(); c.rect(-1e4, -1e4, 3e4, 3e4); c.arc(o.x * TS, o.y * TS, 17, 0, 7); c.clip('evenodd'); }); };
  // 놓아둔 관창: 어둠 속에서도 찾게 둘레가 빛나고, 이어진 호스도 4칸쯤 같이 떠올라 멀수록 옅어진다. 관창만 떠 있으면 이상하다고 함 (2026-12-27)
  function lone() {
    const n = Z.nozzle, L = Z.trail; if (!n || n.f !== E.f) return; const cq = coil(L), X = n.x * TS, Y = n.y * TS, R = 4.2 * TS, pts = [[n.x - Math.cos(n.a) * 0.24, n.y - Math.sin(n.a) * 0.24]]; let far = 0; for (let i = L.length - 1; i >= 0 && far < 5 && L[i][0] === n.f && !(cq && i < cq.j); i--) { const e = pts[pts.length - 1]; far += dist(e[0], e[1], L[i][1], L[i][2]); pts.push([L[i][1], L[i][2]]); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.36; c.drawImage(GL.green, X - 40, Y - 40, 80, 80); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; offBody(); c.lineCap = c.lineJoin = 'round';
    const run = (rgb, v, w) => { const g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(${rgb},${v})`); g.addColorStop(0.3, `rgba(${rgb},${v * 0.7})`); g.addColorStop(1, `rgba(${rgb},0)`); c.strokeStyle = g; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * TS, y * TS)); c.stroke(); }; run('58,54,42', 0.9, 8.5); run(Z.wet ? '176,168,138' : '134,127,107', 0.8, 6);
    c.globalAlpha = 0.8; c.translate(X, Y); c.rotate(n.a); c.translate(-29, 0); tip(); c.restore();
  }
  // 바닥에 놓인 통: 둘레가 은은하게 빛나고, 어둠 속에서도 모양이 보인다
  function reelAt(i, X, Y, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.36; c.drawImage(GL['neon' + i], X - 52, Y - 52, 104, 104); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.95; offBody(); A.reel(c, i, X, Y, a, 46); c.restore(); }
  // 줄 위에 선 사람: 몸이 잘 보일 때만 몸 크기로 도려낸다. 연기나 어둠에 가려 안 보이는 사람 자리까지 비우면 줄이 끊겨 보인다 (2026-12-28, 사용자가 알려 줌)
  const under = () => { [Z.me, ...Z.pals, ...Z.team].forEach((o) => { if (o.f !== E.f || o.stair || o.off) return; const v = o === Z.me ? 1 : dist(o.x, o.y, Z.me.x, Z.me.y) < 1.5 || Math.abs(D.angle(Math.atan2(o.y - Z.me.y, o.x - Z.me.x) - Z.me.a)) < 1.2 ? V.through(o.x, o.y) : 0, r = 14 * clamp((v - 0.3) / 0.3, 0, 1); if (r < 2) return; c.beginPath(); c.rect(-1e4, -1e4, 3e4, 3e4); c.arc(o.x * TS, o.y * TS, r, 0, 7); c.clip('evenodd'); }); };
  // 줄: 그림자, 둘레 빛, 색 겉면, 밝은 심을 차례로 겹친다. 꺾이는 곳은 벽을 넘지 않을 만큼만 둥글린다
  function glowline(Q) {
    const p = Z.me, l = Q ? swung(Q.pts, 0.32, !Q.end && Z.mate.f === E.f) : [], done = Q && Q.end, i = Q && Q.col || 0, C = NEON[i], runs = []; let run = null;
    l.forEach(([f, x, y]) => { if (f !== E.f) { run = null; return; } if (!run) runs.push(run = []); run.push([x * TS + 4, y * TS + 4]); }); // 줄은 끊지 않는다. 몸 밑으로 지나가 보이게 몸 자리만 도려낸다(under)
    const path = (o) => { c.beginPath(); runs.forEach((r) => r.forEach(([x, y], k) => { x += o; y += o; if (!k) { c.moveTo(x, y); return; } const n = r[k + 1]; if (!n) { c.lineTo(x, y); return; } const [ax, ay] = r[k - 1], [bx, by] = n, u = Math.hypot(ax + o - x, ay + o - y) || 1, w = Math.hypot(bx + o - x, by + o - y) || 1, q = Math.min(9, u / 2, w / 2); c.lineTo(x + (ax + o - x) / u * q, y + (ay + o - y) / u * q); c.quadraticCurveTo(x, y, x + (bx + o - x) / w * q, y + (by + o - y) / w * q); })); };
    const ink = (rgb, near, far, w, o) => { const g = c.createRadialGradient(p.x * TS, p.y * TS, 1.5 * TS, p.x * TS, p.y * TS, 9.5 * TS); g.addColorStop(0, `rgba(${rgb},${near})`); g.addColorStop(1, `rgba(${rgb},${far})`); c.strokeStyle = g; c.lineWidth = w; path(o || 0); c.stroke(); }, k = done ? 1 : 0.8;
    c.save(); under(); c.lineCap = c.lineJoin = 'round'; ink('0,0,0', 0.42, 0.1, 5, 2); c.globalCompositeOperation = 'lighter'; ink(C, 0.1 * k, 0.05 * k, 17); ink(C, 0.16 * k, 0.07 * k, 9); c.globalCompositeOperation = 'source-over'; ink(C, 0.85 * k, 0.34 * k, 3.6); ink('255,255,226', 0.75 * k, 0.24 * k, 1.2, -0.5); c.restore();
    if (done && done[0] === E.f) reelAt(i, done[1] * TS + 4, done[2] * TS + 4, 0.3);
  }
  // 계단의 축광 표시: 연기가 바닥 글씨를 가릴수록 디딤판 끝 띠와 층 이름이 옅게 떠오른다. 가까이 있고 벽에 안 가릴 때만 보인다
  // 올라가는 쪽은 따뜻한 빛이 위로 갈수록 밝아지고, 내려가는 쪽은 푸른빛이 아래로 갈수록 사그라든다
  function treads() {
    if (V.reveal || Z.F.none) return; const p = Z.me, F = Z.F, f = p.f; if (p.stair) return;
    G.STAIRS.forEach((s) => [['up', T.UP, 1, '#f0e6b4'], ['down', T.DOWN, -1, '#9cc4d8']].forEach(([n, t, d, col]) => {
      const [sx, sy] = s[n]; if (F.t[at(sx, sy)] !== t) return; const near = sy < s.land, x = sx + 1, y = sy + (near ? 1.7 : 1.3), q = dist(p.x, p.y, x, y); if (q > 6) return; const see = V.through(x, sy + (near ? 2.6 : 0.4), 1.2); if (!see) return;
      const v = clamp((6 - q) / 2.5, 0, 1) * (0.12 + 0.88 * (1 - see)); c.save(); c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const Y = (near ? sy + 2.8 - i * 0.5 : sy + 0.2 + i * 0.5) * TS; if (Math.abs(Y - y * TS) < 12) continue; c.globalAlpha = v * (d > 0 ? 0.12 + i * 0.045 : 0.34 - i * 0.055); c.beginPath(); c.moveTo((sx + 0.22) * TS, Y); c.lineTo((sx + 1.78) * TS, Y); c.stroke(); }
      const X = x * TS, Y = y * TS; c.globalAlpha = v * (d > 0 ? 0.5 : 0.46); c.beginPath(); c.moveTo(X - 25, Y - 5 * d); c.lineTo(X - 19, Y + 4 * d); c.lineTo(X - 31, Y + 4 * d); c.closePath(); c.fill(); c.font = '700 14px "Malgun Gothic",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(G.FLOOR_NAME[f + d], X - 14, Y + 1, 46); c.restore();
    }));
  }
  // 창문과 송풍기. 열면 커튼이 밖으로 빨려 나간다
  function glass(w, t) {
    c.save(); c.translate((w.x + 0.5) * TS, (w.y + 0.5) * TS); c.rotate(Math.atan2(w.ny, w.nx));
    if (w.fan) { c.restore(); c.save(); c.translate(w.fx * TS, w.fy * TS); c.scale(w.nx < 0 ? -1 : 1, 1); A.blower(c, w.open ? t * 26 : 0.4, w.open); c.restore(); return; } /* 옆모습. 문 쪽으로 바람을 보낸다 (gear.js) */
    if (!w.open) c.globalAlpha = 0.24 + 0.4 * Math.exp(-eff[at(w.ax, w.ay)] * 3); /* 닫힌 창문은 창가 연기에 묻힌다. 벽에는 연기를 안 덮어서, 그냥 그리면 창문만 또렷하다 */ c.fillStyle = '#2a3036'; c.fillRect(TS * 0.5 - 15, -TS * 0.62, 15, TS * 1.24); if (w.open) { c.fillStyle = '#0d1a26'; c.fillRect(TS * 0.5 - 12, -TS * 0.55, 9, TS * 1.1); c.fillStyle = '#a9c8d6'; c.fillRect(TS * 0.5 - 3, -TS * 0.55, 15, 3); c.fillRect(TS * 0.5 - 3, TS * 0.55 - 3, 15, 3); c.strokeStyle = 'rgba(210,220,222,.5)'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { const u = (t * 0.7 + i * 0.37 + 1) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(TS * (1.5 - u), i * 15); c.quadraticCurveTo(TS * (1.25 - u), i * 15 + 5, TS * (1 - u), i * 13); c.stroke(); } } else { c.fillStyle = '#6d8792'; c.fillRect(TS * 0.5 - 12, -TS * 0.55, 9, TS * 1.1); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(TS * 0.5 - 12, -TS * 0.55, 3, TS * 1.1); c.fillStyle = '#2a3036'; c.fillRect(TS * 0.5 - 12, -1.5, 9, 3); }
    c.restore();
  }
  const shots = () => [[Z.me, Z.mist ? 3 : Z.spray], [Z.hose2.o, Z.hose2.spray]].filter(([o, k]) => k && o.f === E.f && !o.stair);
  // 관창: 은색 결합구, 검은 몸통, 붉은 앞테
  function tip() { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(20, 1, 20, 6); c.fillStyle = '#aab0b2'; c.fillRect(19, -3.4, 5, 6.8); c.fillStyle = '#202326'; c.fillRect(24, -4, 9, 8); c.fillStyle = '#3c4246'; c.fillRect(24, -4, 9, 2.4); c.fillStyle = '#b8301e'; c.fillRect(33, -5, 5, 10); c.fillStyle = '#e4573f'; c.fillRect(33, -5, 5, 2.6); c.fillStyle = '#15171a'; c.fillRect(38, -3.4, 1.6, 6.8); }
  // 소방관: 그림은 경종 게임 것. 위에서 보면 걷는 발은 몸에 가려 안 보인다
  function crew(o, k) {
    if (k.grip && haul(o, k)) return;
    const s = Math.sin(o.step * 3.1), kn = o.kneel || 0, br = o.brace || 0, low = lerp(o.low || 0, 0.15, kn), im = A.hat(k.free && A.img.crewfree ? 'crewfree' : k.hose ? 'crew0' : 'crew1', k.me ? 'nozzle' : A.hatOf(k.job)); c.save(); c.translate((o.x + (o.ox || 0)) * TS, (o.y + (o.oy || 0)) * TS); /* ox, oy: 옆으로 비켜선 만큼 (site.js의 dodge) */ c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(5 - low * 2, 6 - low * 2, 19, 16, 0, 0, 7); c.fill(); c.rotate(o.a); c.lineCap = 'round';
    // 문 옆에 한쪽 무릎을 꿇고 붙은 자세. 화염이 나오면(brace) 뒤로 웅크리고 팔로 얼굴을 가린다. 문을 여는 대원은 손잡이로 팔을 뻗는다
    const arm = (x0, y0, x, y, X, Y) => { [['#5f5236', 9], ['#94804f', 6.5]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x, y, X, Y); c.stroke(); }); c.fillStyle = '#25272a'; c.beginPath(); c.arc(X, Y, 4.6, 0, 7); c.fill(); };
    if (kn > 0.05) { c.translate(-5 * br, 0); [['#4d4229', 13], ['#7d6b43', 10]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-5, 8); c.lineTo(-5 - 19 * kn, 10); c.stroke(); }); c.fillStyle = '#1b1c1e'; c.beginPath(); c.ellipse(-27 * kn, 10, 6.5, 5.5, 0, 0, 7); c.fill(); c.scale(1 - 0.06 * kn, 1 - 0.06 * kn); }
    // 기는 자세는 crawl.js가 따로 그린다. 낮추는 동안에는 선 그림 위로 서서히 겹쳐 바뀐다
    const flat = clamp((low - 0.35) / 0.3, 0, 1), crawl = k.free && A.img.crewfree ? 'crewfree' : k.hose ? 'crew0' : 'crew1';
    if (k.me && k.hose) { c.strokeStyle = '#8c7f5e'; c.lineWidth = 7.5; c.beginPath(); c.moveTo(-16, 10); c.quadraticCurveTo(6, 13, 21, 2); c.stroke(); c.strokeStyle = Z.wet ? '#dcd2ae' : '#a89f86'; c.lineWidth = 5.5; c.stroke(); }
    const cry = k.me && Z.yell && Z.t - Z.yell.t < YELL ? Z.t - Z.yell.t : -1; if (cry >= 0 && k.free && flat < 0.5 && kn < 0.05) { c.save(); c.rotate(PI / 2); A.waver(c, 'nozzle', cry, YELL, Z.yell.far); c.restore(); }
    if (cry < 0 && k.reel >= 0 && kn < 0.05) A.reel(c, k.reel, 0, -20, PI / 2, 27); /* 진압 2가 한 손에 든 라이트라인 통. 몸에 조금 가린다 */
    if (cry >= 0 && k.free && flat < 0.5 && kn < 0.05) ; else if (im && flat < 1) { const w = k.free && A.img.crewfree ? 37 : k.hose ? 34 : 45, h = w * im.height / im.width; c.save(); c.rotate(PI / 2 + s * (o.gait === undefined ? k.moving ? 1 : 0 : o.gait) * (k.hose && !k.me ? 0.035 : 0.1)); /* 호스를 쥔 관창보조는 두 손이 호스에 있어 몸을 거의 흔들지 않는다 */ A.blit(c, im, -w / 2, -h * (k.free ? 0.5 : 0.56), w, h); c.restore(); } else if (!im) { c.fillStyle = '#8b7750'; c.beginPath(); c.ellipse(-1, 0, 9, 16, 0, 0, 7); c.fill(); c.fillStyle = '#e0a51e'; c.beginPath(); c.arc(3, 0, 8.5, 0, 7); c.fill(); }
    if (flat > 0) { const al = c.globalAlpha; c.save(); c.globalAlpha = al * flat; c.rotate(PI / 2); A.crawler(c, crawl, s, k.moving, k.me ? 'nozzle' : A.hatOf(k.job)); c.restore(); }
    if ((k.me || k.tip) && k.hose) tip(); if (br > 0.1) arm(3, -14, 17, -14, 14, 1); if (Z.br && Z.br.reach && o === Z.br.m) arm(3, 12, 14, 14, 27, 4);
    if (o.fan) { arm(3, -14, 17, -15, 21, -7); arm(3, 14, 17, 15, 21, 7); } else if (k.gear === 'axe') A.axe(c);
    c.restore(); if (o.fan) { c.save(); c.translate(o.x * TS + Math.cos(o.a) * 25, o.y * TS + Math.sin(o.a) * 25); c.scale(Math.cos(o.a) < 0 ? -0.82 : 0.82, 0.82); A.blower(c, 0.4, false, true); c.restore(); } /* 두 손으로 앞에 들고 간다 */
  }
  // 옮기는 사람: 자기 모습 그대로 하늘을 보고 눕는다. 머리가 앞사람 쪽이고 보조마스크를 썼다. 앞뒤에서 두 대원이 든다
  function borne(n, x, y, a, big) { // x, y, a를 주면 그 자리에 눕힌다. big이 없으면 들것에 맞춘 크기
    const im = A.img['up' + (1 + n.look % 8)]; if (!im) { A.person(c, x || n.x, y || n.y, x ? a : n.a, 0, 1 + n.look % 8, { down: true, hood: true }); return; } const h = TS * (big || !x ? 1.85 : 1.42), w = h * im.width / im.height; c.save(); c.translate((x || n.x) * TS, (y || n.y) * TS); if (!x) a = n.a; c.fillStyle = 'rgba(0,0,0,.34)'; c.save(); c.rotate(a); c.beginPath(); c.ellipse(-3, 4, h * 0.48, w * 0.42, 0, 0, 7); c.fill(); c.restore(); c.rotate(a + PI / 2); c.imageSmoothingQuality = 'high'; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  }
  // 둘이 드는 모습: 앞사람, 든 사람, 뒷사람이 한 줄이다(bear.js). 앞사람이 고개를 돌려도 몸은 조금만 따라 돌고 손은 든 사람을 놓지 않는다
  // 순서가 있다: 앞사람 몸, 든 사람, 앞사람 팔, 뒷사람. 그래서 뒷사람도 앞사람 차례에 같이 그린다
  function haul(o, k) {
    if (!A.img.crewfree) return false; const who = k.me ? 'nozzle' : A.hatOf(k.job), n = k.load, f = E.f, real = n && n.f === f && !k.onStair, m = real && n.aide && !n.aide.stair && n.aide.f === f ? n.aide : null, sway = k.moving ? Math.sin(o.step * 3.1) * 0.05 : 0;
    const shade = (x, y) => { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x * TS + 5, y * TS + 6, 19, 16, 0, 0, 7); c.fill(); }, at1 = (x, y, a, fn) => { c.save(); c.translate(x * TS, y * TS); c.rotate(a + PI / 2); fn(); c.restore(); };
    if (!real) { shade(o.x, o.y); at1(o.x, o.y, o.a + sway, () => { A.bearer(c, who, k.grip < 0, 0, 'body'); A.bearer(c, who, k.grip < 0, 0, 'arm'); }); return true; }
    const q = m || n, d = dist(q.x, q.y, o.x, o.y), to = Math.atan2(o.y - q.y, o.x - q.x), h = o.haul; // 끄는 방향. 뒷걸음으로 겹치는 동안은 앞의 방향을 지킨다
    if (!h || h.n !== n || h.f !== f || Z.t - h.t > 0.4) o.haul = { n, f, t: Z.t, a: d > 0.5 ? to : n.a }; else { if (d > 0.5) h.a = D.angle(h.a + D.angle(to - h.a) * (1 - Math.exp(-Math.max(0, Z.t - h.t) * 10))); h.t = Z.t; }
    const a = o.haul.a, C = Math.cos(a), Q = Math.sin(a), turn = clamp(D.angle(o.a - a), -0.55, 0.55), X = o.x - C * 1.22, Y = o.y - Q * 1.22; shade(o.x, o.y); at1(o.x, o.y, a + turn + sway, () => A.bearer(c, who, true, 0, 'body')); borne(n, X, Y, a, true); at1(o.x, o.y, a + turn, () => A.bearer(c, who, true, -turn, 'arm'));
    if (m) { const x = o.x - C * 2.33, y = o.y - Q * 2.33, w = A.hatOf(m.job), s = m.moving ? Math.sin(m.step * 3.1) * 0.05 : 0; shade(x, y); at1(x, y, a + s, () => A.bearer(c, m === Z.me ? 'nozzle' : w, false, 0, 'body')); at1(x, y, a, () => A.bearer(c, m === Z.me ? 'nozzle' : w, false, 0, 'arm')); }
    return true;
  }
  const NOZZLE = 1.0; // 관창 끝까지의 거리(칸)
  // 구석에 웅크려 숨은 사람: 무릎을 안고 떨다가, 부를 때는 한 팔을 들어 흔든다. 숨이 모자라면 팔이 처지고 기침한다
  const SKIN = '#d0a585';
  function huddle(n, t) {
    const weak = n.air < 30 ? 2 : n.air < 65 ? 1 : 0, call = Z.t - (n.cryAt === undefined ? -9 : n.cryAt) < 3.2, s = t * (weak ? 5 : 9) + n.id, shake = Math.sin(s * 2.3) * (weak ? 0.9 : 0.5), cough = weak && Math.sin(t * 2.1 + n.id) > 0.75 ? Math.sin(t * 26) * 2 : 0;
    c.save(); c.translate(n.x * TS, n.y * TS); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(3, 4, 18, 16, 0, 0, 7); c.fill(); c.rotate(n.a); c.translate(shake + cough, 0);
    c.lineCap = 'round'; [-1, 1].forEach((k) => { c.strokeStyle = '#2c3440'; c.lineWidth = 9; c.beginPath(); c.moveTo(-1, k * 7); c.quadraticCurveTo(13, k * 9, 15, k * 3.5); c.stroke(); c.fillStyle = '#1d2126'; c.beginPath(); c.ellipse(18, k * 4, 4.5, 3, 0, 0, 7); c.fill(); });
    c.restore(); c.save(); c.translate(n.x * TS, n.y * TS); c.scale(0.84, 0.84); c.translate((-Math.cos(n.a) * 3 + Math.cos(n.a) * cough), (-Math.sin(n.a) * 3 + Math.sin(n.a) * cough)); A.person(c, 0, 0, n.a + shake * 0.02, 0, 1 + n.look % 8, {}); c.restore();
    c.save(); c.translate(n.x * TS, n.y * TS); c.rotate(n.a); const w = call ? 0.55 + Math.sin(t * (weak ? 5 : 10)) * (weak ? 0.2 : 0.42) : 0.2, r = call ? weak ? 15 : 21 : 11, X = 3 + Math.cos(w) * r, Y = 10 + Math.sin(w) * r; /* 얼굴을 가리지 않게 어깨 바깥쪽에서 흔든다 */ c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 8; c.beginPath(); c.moveTo(3, 13); c.lineTo(X + 1, Y + 2); c.stroke(); c.strokeStyle = SKIN; c.lineWidth = 5.5; c.beginPath(); c.moveTo(2, 11); c.lineTo(X, Y); c.stroke(); c.fillStyle = SKIN; c.beginPath(); c.arc(X, Y, 3.8, 0, 7); c.fill();
    if (!call || weak) { c.fillStyle = SKIN; c.beginPath(); c.arc(9, -2, 3.6, 0, 7); c.fill(); } c.restore();
    if (call) { c.save(); c.translate(n.x * TS, n.y * TS); c.strokeStyle = 'rgba(255,236,170,.8)'; c.lineWidth = 2.4; for (let i = 0; i < 2 - (weak > 1 ? 1 : 0); i++) { const u = (t * 1.1 + i * 0.5) % 1; c.globalAlpha = (1 - u) * (weak ? 0.45 : 0.85); c.beginPath(); c.arc(0, 0, 20 + u * 22, n.a - 0.6, n.a + 0.6); c.stroke(); } c.restore(); }
  }
  function people(t) {
    const S = Z.S, f = E.f, dead = (n) => n.state === 'down' || (n.state === 'sleep' && !n.awake);
    S.npcs.forEach((n) => { if (n.stair && n.state === 'go') { const q = G.onStair(n, f); if (q) A.person(c, q[0], q[1], q[2], n.step + (G.C.stair - n.stair.t) * 2.2, 1 + n.look % 8, { moving: true, hood: n.hood }); return; } if (n.f !== f || n.state === 'out' || n.gone || n.stair || n.carried) return; const lie = dead(n); if (!lie && n.trapped && n.state === 'sleep') { huddle(n, t); return; } A.person(c, n.x, n.y, n.a, n.step, 1 + n.look % 8, { down: lie, mat: lie && n.state === 'sleep', moving: n.state === 'go' && !n.stuck, crouch: n.state === 'go' && !n.guide && Z.L.smoke[at(Math.floor(n.x), Math.floor(n.y))] > 0.35, hood: n.hood }); });
    // 보조마스크 줄: 대원 한 명에 한 줄
    [Z.me, ...Z.pals, ...Z.team].forEach((o) => { const n = o.led || (o.tow && o.tow.who[0]); if (!n || o.f !== f || o.stair || n.f !== f || !n.hood || dist(n.x, n.y, o.x, o.y) > 3.2) return; const X = (n.x + Math.cos(n.a) * 0.36) * TS, Y = (n.y + Math.sin(n.a) * 0.36) * TS; [['rgba(0,0,0,.4)', 5], ['#1d2023', 3], ['#5b6268', 1]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo((X + o.x * TS) / 2 + Math.sin(n.a) * 7, (Y + o.y * TS) / 2 - Math.cos(n.a) * 7, o.x * TS, o.y * TS); c.stroke(); }); });
    [Z.me, ...Z.pals, ...Z.team].forEach((o) => { if (o.load && !o.off && o.load.f === f && (o.f !== f || o.stair || !A.img.crewfree)) borne(o.load); }); // 옮기는 대원이 이 층에 있으면 haul이 같이 그린다
    const bare = { free: !!A.img.crewfree, hose: !A.img.crewfree }; const h2 = Z.hose2; Z.team.filter((m) => !m.off).map((m) => [m, m === h2.o && h2.on && !h2.nozzle ? { hose: true, tip: true } : m.i === 2 ? { gear: 'axe' } : m.i === 3 ? bare : {}]).concat(Z.pals.slice().reverse().map((m) => [m, Z.hands === 'hose' && !m.solo ? { hose: true } : bare])).forEach(([m, w]) => { if (m.aid && !m.stair && A.img.crewfree) { const o = [Z.me, ...Z.pals, ...Z.team].find((q) => q.load && q.load.aide === m); if (o && !o.off && !o.stair && o.f === f && m.f === f && o.load.f === f) return; } const k = Object.assign({}, m.load || m.aid ? Object.assign({ grip: m.load ? -1 : 1, load: m.load, onStair: !!m.stair }, bare) : w, { moving: m.moving, job: m.job, reel: m === Z.mate && Z.lite && !Z.lite.end && !m.load && !m.aid ? Z.lite.col || 0 : -1 }); if (m.stair) { const q = G.onStair(m, f); if (q) crew({ fan: m.fan, x: q[0], y: q[1], a: q[2], step: m.step + (G.C.stair - m.stair.t) * 2.2, low: 0 }, Object.assign(k, { moving: true })); } else if (m.f === f) crew(m, k); }); me();
  }
  // 도움을 부르는 동안 퍼지는 소리 물결. 무전이면 어깨에서 작게
  const YELL = 1.7; function rings() { const y = Z.yell, u = y ? Z.t - y.t : 9, p = Z.me; if (u > YELL || p.stair) return; c.save(); c.translate(p.x * TS, p.y * TS); c.lineWidth = 2.6; for (let i = 0; i < 3; i++) { const v = (u - i * 0.3) / 0.85; if (v <= 0 || v >= 1) continue; c.strokeStyle = y.far ? `rgba(150,215,255,${0.75 * (1 - v)})` : `rgba(255,226,120,${0.85 * (1 - v)})`; c.beginPath(); c.arc(0, 0, y.far ? 16 + v * 20 : 24 + v * 62, 0, 7); c.stroke(); } c.restore(); }
  const me = () => { rings(); body(); }, body = () => crew(Z.me, { hose: Z.hands === 'hose', grip: Z.me.load ? -1 : Z.me.aid ? 1 : 0, load: Z.me.load, free: Z.hands !== 'hose', me: true, moving: Z.me.v > 0.3 });

  // ---- 불꽃: 그림 두 장을 겹쳐 서서히 바꿔 넘실거리게 한다. q가 있으면 어둠 위에 다시 그리는 그 칸만
  function flames(t, q) {
    const L = Z.L; c.globalCompositeOperation = 'lighter'; const a = q ? [q.x, q.x, q.y, q.y] : [x0, x1, y0, y1], m = q ? 0.68 * q.v : 0.5;
    for (let y = a[2]; y <= a[3]; y++) for (let x = a[0]; x <= a[1]; x++) {
      const h = L.fire[at(x, y)]; if (h <= 0.01) continue; const s = x * 7.3 + y * 13.1, gq = TS * (1.5 + h); c.globalAlpha = (0.16 + h * 0.2) * m; c.drawImage(GL.orange, (x + 0.5) * TS - gq / 2, (y + 0.5) * TS - gq / 2, gq, gq);
      if (A.img.fire7) { const u0 = t * (5.2 + s % 1.6) + s, n = Math.floor(u0), u = u0 - n, w = TS * (0.95 + h), H2 = TS * (0.95 + h * 1.35) * (0.94 + Math.sin(t * 7 + s) * 0.06); c.save(); c.translate((x + 0.5 + Math.sin(s * 5) * 0.14) * TS, (y + 0.98 + Math.sin(s * 3) * 0.08) * TS); c.transform(Math.floor(s) % 2 ? -1 : 1, 0, Math.sin(t * 2.6 + s) * 0.1, 1, 0, 0); [[n, 1 - u], [n + 1, u]].forEach(([k, v]) => { c.globalAlpha = Math.sqrt(v) * (0.42 + h * 0.4) * m; c.drawImage(A.img['fire' + ((k * 3 + Math.floor(s)) % 8 + 8) % 8], -w / 2, -H2, w, H2); }); c.restore(); }
      if (h > 0.4 && Math.sin(t * 3 + s * 5) > 0.7) { c.globalAlpha = 0.9 * m; c.fillStyle = '#ffd48a'; const u = (t * 1.3 + s) % 1; c.fillRect((x + 0.5) * TS + Math.sin(s + t * 4) * 18, (y + 0.3 - u * 1.3) * TS, 2, 2); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  // ---- 연기 흐름: 불 쪽에서 밀려온다. 가까울수록 빠르다. 불이 없는 층에서는 천천히 떠돈다
  const gust = (k) => { const w = Z.draft; return w && w.d[k] < 900 ? (0.5 + 2.1 * Math.exp(-w.d[k] / 9)) * (1 - (Z.murk || 0)) : 0; }, air = { x: 0, y: 0, vx: 24, vy: 10, t: 0 };
  function wind(t) { const dt = clamp(t - air.t, 0, 0.1), k = at(Math.floor(Z.me.x), Math.floor(Z.me.y)), v = gust(k) * TS, u = 1 - Math.exp(-dt * 1.6); air.t = t; air.vx += ((v ? Z.draft.x[k] * v : 24) - air.vx) * u; air.vy += ((v ? Z.draft.y[k] * v : 10) - air.vy) * u; air.x += air.vx * dt; air.y += air.vy * dt; return [air.x, air.y]; }
  // 뭉게연기: 보이는 자리마다 피어올라 불에서 멀어지는 쪽으로 구르며 커진다. 불 가까운 열린 문에서는 울컥울컥 밀려 나온다
  let spots = [], spotT = -9; const vents = [];
  function billows(dt) {
    const w = Z.draft, t = Z.t; if (t - spotT > 0.3 || t < spotT) { spotT = t; spots = []; vents.length = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = at(x, y); if (Z.open[k] && Z.L.smoke[k] > 0.12 && !(Z.L.fire[k] > 0.3) && V.through(x + 0.5, y + 0.5, 0.9) > 0) for (let n = w && w.d[k] < 900 ? 1 + Math.round(7 * Math.exp(-w.d[k] / 4) * (1 - (Z.murk || 0))) : 1; n > 0; n--) spots.push(k); } /* 불 가까이는 빨리 흘러가 버리니 그만큼 자주 피운다 */ if (w) Z.F.doors.forEach((d) => { const k = at(d.x, d.y); if ((d.open || d.gone) && w.d[k] < 26 && w.d[k] > 0 && V.through(d.x + 0.5, d.y + 0.5, 0.9) > 0) vents.push(k); }); }
    const born = (k, o) => { const g = gust(k); add(Object.assign({ k: 'bil', x: k % W + rnd(0.1, 0.9), y: (k / W | 0) + rnd(0.1, 0.9), vx: g ? w.x[k] * g : rnd(-0.25, 0.25), vy: g ? w.y[k] * g : rnd(-0.25, 0.25), life: rnd(2.2, 3.4), s0: rnd(0.7, 0.95), s1: rnd(1.5, 2.1), al: Math.min(1, Z.L.smoke[k] * 1.6), spin: rnd(-0.5, 0.5), i: Math.floor(Math.random() * 6), up: 3 }, o)); };
    if (spots.length) for (let i = due('bil', Math.min(38, spots.length * 0.4) * (LOW.low ? 0.6 : 1), dt); i > 0; i--) born(spots[Math.floor(Math.random() * spots.length)], {});
    vents.forEach((k) => { const beat = Math.pow(Math.max(0, Math.sin(t * 4.4 + k)), 3), g = gust(k) * 1.7; for (let i = due('vent' + k, 16 * beat, dt); i > 0; i--) born(k, { vx: w.x[k] * g + rnd(-0.5, 0.5), vy: w.y[k] * g + rnd(-0.5, 0.5), life: rnd(1.6, 2.6), s0: 0.4, s1: rnd(1.5, 2.2), quick: true, spin: rnd(-1.2, 1.2) }); });
  }
  // 한 송이를 그린다. 불에 가까울수록 검고 빽빽하고, 멀수록 옅은 잿빛이다. 랜턴이 닿으면 밝은 면이, 불빛이 닿으면 붉은 면이 드러난다. 내 몸 곁에서는 옅어진다
  function puffAt(o, u) {
    const k = at(clamp(Math.floor(o.x), 0, W - 1), clamp(Math.floor(o.y), 0, H - 1)), deep = Z.draft && Z.draft.d[k] < 900 ? Math.exp(-Z.draft.d[k] / 9) * (1 - (Z.murk || 0)) : 0, red = rD[k] < 60 ? Math.exp(-rD[k] / 13) : 0, lamp = V.reveal ? 0.5 : drifting(o.x, o.y);
    const env = smooth(0, o.quick ? 0.08 : lerp(0.28, 0.1, deep), u) * (1 - smooth(0.5, 1, u)) * o.al * lerp(0.12, 1, smooth(0.6, 2.8, dist(o.x, o.y, Z.me.x, Z.me.y))), s = lerp(o.s0, o.s1, 1 - (1 - u) * (1 - u)) * TS, al = [lerp(0.4, 0.95, deep), lamp * lerp(0.75, 0.16, deep), red * lerp(0.5, 0.2, deep) * (1 - lamp * 0.6)]; if (env < 0.02) return;
    c.save(); c.translate(o.x * TS, o.y * TS); c.rotate(o.r + o.t * o.spin); al.forEach((v, i) => { if (v * env < 0.02) return; c.globalAlpha = v * env; c.drawImage(PUFF[o.i][i], -s, -s, s * 2, s * 2); }); c.restore();
  }

  // ---- 연기: 눈높이에서 앞을 가리는 만큼 짙게, 머리 위로 지나가는 연기는 옅게 덮는다
  function smoke(t) {
    const d = sImg.data, L = Z.L; let any = false; for (let k = 0; k < N; k++) { const r = L.smoke[k], o = k * 4, near = L.fire[k] > 0.1 ? 40 : 0, deep = clamp((r - 0.3) / 1.6, 0, 1); d[o] = 90 - deep * 52 + near * 1.6; d[o + 1] = 85 - deep * 51 + near * 0.5; d[o + 2] = 80 - deep * 49; d[o + 3] = Z.open[k] ? Math.min(250, (1 - Math.exp(-eff[k] * 1.15)) * 232 + Math.min(1, r) * 34) : 0; if (r > 0.03) any = true; }
    sc.putImageData(sImg, 0, 0); if (!any) return; c.globalAlpha = V.reveal ? 0.22 : 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = LOW.low ? 'low' : 'high'; c.drawImage(smokeC, 0, 0, W * TS, H * TS);
    const half = LOW.low ? 4 : 2, w2 = Math.ceil(vw / half), h2 = Math.ceil(vh / half), z = zoom / half; if (flow.width !== w2 || flow.height !== h2) { flow.width = w2; flow.height = h2; }
    const X0 = V.cam.x - vw / 2 / zoom, Y0 = V.cam.y - vh / 2 / zoom; fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, w2, h2); fc.setTransform(z, 0, 0, z, -X0 * z, -Y0 * z);
    const turn = (v, q) => ((v % q) + q) % q, [wx, wy] = wind(t); for (const [q, ox, oy, al] of [[430, turn(wx, 430), turn(wy, 430), 0.95], [270, turn(wx * 1.5, 270), turn(wy * 1.5 + t * 6, 270), 0.7]]) { fc.globalAlpha = al; for (let y = Math.floor(Y0 / q) - 1; y * q < Y0 + vh / zoom + q; y++) for (let x = Math.floor(X0 / q) - 1; x * q < X0 + vw / zoom + q; x++) fc.drawImage(puff, x * q + ox, y * q + oy, q, q); }
    fc.globalAlpha = 1; fc.globalCompositeOperation = 'destination-in'; fc.imageSmoothingEnabled = true; fc.drawImage(smokeC, 0, 0, W * TS, H * TS); c.drawImage(flow, X0, Y0, w2 / z, h2 / z); c.globalAlpha = 1;
    const sm = 1 - Math.exp(-eff[at(Math.floor(Z.me.x), Math.floor(Z.me.y))]); if (sm > 0.15) { c.globalAlpha = 0.6 * sm; me(); c.globalAlpha = 1; } // 짙은 연기 속에서도 내 몸은 보인다.
  }

  // ---- 어둠: 헤드랜턴이 비추는 앞쪽, 몸 둘레, 불빛, 동료의 랜턴만 뚫는다
  // 한 칸을 VP점으로 나눠 밝기를 셈한 작은 그림을 크게 늘려 쓴다. 연기에 부딪혀 뿌옇게 뜬 랜턴 빛(haze)도 같이 셈한다
  const VM = 6, seeC = A.canvas(W * VM, H * VM), sq = seeC.getContext('2d'), airC = A.canvas(W * VM, H * VM), aq = airC.getContext('2d'), warmC = A.canvas(W * VM, H * VM), wq = warmC.getContext('2d'), hazeC = A.canvas(W * VM, H * VM), hq = hazeC.getContext('2d'), smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const NZ = (() => { const r = G.rng(77), g = [16, 32].map((m) => ({ m, v: Array.from({ length: m * m }, () => r()) })), o = new Float32Array(256 * 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let s = 0; g.forEach(({ m, v }, i) => { const X = x * m / 256, Y = y * m / 256, a = X | 0, b = Y | 0, u = smooth(0, 1, X - a), w = smooth(0, 1, Y - b), q = (i, j) => v[(j % m) * m + i % m]; s += lerp(lerp(q(a, b), q(a + 1, b), u), lerp(q(a, b + 1), q(a + 1, b + 1), u), w) * (i ? 0.4 : 0.6); }); o[y * 256 + x] = s; } return o; })();
  function light(t) {
    const p = Z.me, w = (x1 - x0 + 1) * VP, h = (y1 - y0 + 1) * VP, I = sq.createImageData(w, h), J = hq.createImageData(w, h), Q = aq.createImageData(w, h), a = I.data, b = J.data, e = Q.data, o1 = (t * 9) | 0, o2 = (t * 5) | 0, nz = 24 / VP;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const X = x0 + (x + 0.5) / VP - p.x, Y = y0 + (y + 0.5) / VP - p.y, d = Math.hypot(X, Y), q = D.angle(Math.atan2(Y, X) - p.a), s = passed(q, d), T1 = Math.exp(-s * 0.85); e[k + 3] = 255 * seep(s); if (d > 15) continue; const cone = 1 - smooth(0.42, 0.88, Math.abs(q)), far = 1 - smooth(5, 14.5, d);
      const lamp = cone * far * T1, near = 0.5 * T1 * (1 - smooth(1, 4.6, d)), body = 0.86 * (1 - smooth(0.75, 1.75, d)) * (0.45 + 0.55 * T1); a[k + 3] = 255 * (1 - (1 - 0.985 * lamp) * (1 - near) * (1 - body));
      const c0 = (cone * 0.9 + 0.3) * smooth(0.2, 2.2, s) * Math.exp(-s * 0.13) * (1 - smooth(0.8, 5.4, d)) * (0.45 + 0.95 * NZ[((y0 * VP + y) * nz + o2 & 255) * 256 + ((x0 * VP + x) * nz + o1 & 255)]); b[k] = 176; b[k + 1] = 170; b[k + 2] = 160; b[k + 3] = Math.min(165, 205 * c0);
    }
    sq.clearRect(0, 0, seeC.width, seeC.height); sq.putImageData(I, 0, 0); hq.clearRect(0, 0, hazeC.width, hazeC.height); hq.putImageData(J, 0, 0); aq.clearRect(0, 0, airC.width, airC.height); aq.putImageData(Q, 0, 0);
  }
  const lay = (g, im) => { const w = (x1 - x0 + 1) * VP, h = (y1 - y0 + 1) * VP; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = LOW.low ? 'low' : 'high'; g.drawImage(im, 0, 0, w, h, x0 * TS, y0 * TS, (x1 - x0 + 1) * TS, (y1 - y0 + 1) * TS); };
  function dark(lit, base, t) {
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.globalCompositeOperation = 'source-over'; mc.globalAlpha = 1; mc.fillStyle = '#030405'; mc.fillRect(0, 0, mask.width, mask.height); mc.globalCompositeOperation = 'destination-out'; base(mc, MS);
    light(t); mc.save(); poly(mc, wall, 0, FAR); mc.clip(); lay(mc, seeC); mc.restore();
    if (E.f === 1) { mc.save(); if (!G.inYard(Z.me)) { poly(mc, wall, 0, FAR); mc.clip(); } D.camp.light(mc); mc.restore(); } /* 앞마당은 소방차 조명으로 밝다 */ if (E.f === 1) [[...G.turn(22.9, 25.8), 4.2, 0.55]].forEach(([x, y, r, al]) => { const v = V.through(x, y); mc.globalAlpha = al * (0.35 + 0.65 * Math.sqrt(v)); mc.drawImage(GL.dust, (x - r) * TS, (y - r) * TS, r * 2 * TS, r * 2 * TS); }); // 밖에서 비추는 조명
    [...Z.pals, ...Z.team].forEach((o) => { if (o.off || o.f !== E.f || o.stair) return; const v = V.through(o.x, o.y); if (v < 0.03) return; [[0, 1.5, 0.62], [1.4, 2.2, 0.4]].forEach(([u, r, al]) => { const x = o.x + Math.cos(o.a) * u, y = o.y + Math.sin(o.a) * u; if (u && V.through(x, y) <= 0) return; mc.globalAlpha = al * Math.sqrt(v); mc.drawImage(GL.dust, (x - r) * TS, (y - r) * TS, r * 2 * TS, r * 2 * TS); }); });
    lit.forEach(({ x, y, h, v }) => { if (!v) return; const q = (3.2 + Math.sin(t * 8 + x * 3 + y) * 0.25) * TS; mc.globalAlpha = 0.34 * h * v; mc.drawImage(GL.dust, (x + 0.5) * TS - q / 2, (y + 0.5) * TS - q / 2, q, q); }); mc.globalAlpha = 1;
  }
  // 랜턴 빛이 연기에 부딪혀 눈앞이 뿌옇게 뜬다
  function beam() { if (V.reveal) return; c.save(); poly(c, wall, 0, 7); c.clip(); lay(c, hazeC); c.restore(); }

  // ---- 불빛: 열린 문과 복도를 따라 번져, 멀리서도 불난 쪽이 붉게 어른거린다
  const redC = A.canvas(W, H), rc = redC.getContext('2d'), rImg = rc.createImageData(W, H), rD = new Float32Array(N); let redT = -9, redOn = false;
  function redness(t) {
    if (t - redT > 0.25 || t < redT) {
      redT = t; rD.fill(99); const q = []; let heat = 0; for (let k = 0; k < N; k++) if (Z.L.fire[k] > 0.12) { rD[k] = 0; q.push(k); heat += Z.L.fire[k]; } const d0 = Z.door; if (E.f === Z.ff && q.length && !d0.open && !d0.gone && Z.seep > 0.05) { const [a, b] = outward(d0), k = at(d0.x + a, d0.y + b); if (rD[k] > 9) { rD[k] = 9; q.push(k); } } /* 닫힌 문 틈으로 새는 불빛 */ redOn = q.length > 0; const pow = Math.min(1, 0.35 + heat / 14);
      for (let i = 0; i < q.length; i++) { const k = q[i], x = k % W, y = k / W | 0; if (rD[k] > 45) continue; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if ((!a && !b) || shut(x + a, y + b)) continue; const j = at(x + a, y + b), d = rD[k] + (a && b ? 1.41 : 1); if (d < rD[j] - 0.01) { rD[j] = d; q.push(j); } } }
      for (let k = 0; k < N; k++) { const v = rD[k] > 60 ? 0 : pow * Math.exp(-rD[k] / 15), o = k * 4; rImg.data[o] = 255; rImg.data[o + 1] = 40 + 80 * v; rImg.data[o + 2] = 22; rImg.data[o + 3] = v * 200; } rc.putImageData(rImg, 0, 0);
    }
    if (!redOn || V.reveal) return; const w = (x1 - x0 + 1) * VP, h = (y1 - y0 + 1) * VP; wq.globalCompositeOperation = 'source-over'; wq.clearRect(0, 0, warmC.width, warmC.height); wq.imageSmoothingEnabled = true; wq.drawImage(redC, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, w, h); wq.globalCompositeOperation = 'destination-in'; wq.drawImage(airC, 0, 0);
    c.save(); poly(c, wall, 0, FAR); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.65 + Math.sin(t * 7) * 0.05 + Math.sin(t * 11.3) * 0.04; lay(c, warmC); c.restore();
  }

  // ---- 물줄기: 직사는 굵고 곧게, 분무는 넓게 퍼진다. 연기 속에서도 눈에 띄어야 한다
  function water(t, p, kind, al) {
    if (kind === 3 && al === undefined) return; /* 문 열기 전 짧은 분무는 puffs가 그린다 */ const jet = kind === 1, q = jet ? E.jet : kind === 3 ? E.mistFog : E.fog, bright = kind === 3 ? 1.35 : 1 /* 잠깐이라 더 진해야 보인다 */, R = G.ray(Z.S, E.f, p.x, p.y, p.a, q.R, 0).d - (kind === 3 ? 0.05 : 0.3), see = V.reveal ? 1 : Math.max(0.5, Math.pow(V.through(p.x + Math.cos(p.a) * Math.min(R, 3), p.y + Math.sin(p.a) * Math.min(R, 3)), 0.4), kind === 3 ? 0.9 : 0), n0 = Math.min(NOZZLE, Math.max(0.3, R - 0.2)); c.save(); if (al !== undefined) c.globalAlpha *= al; c.translate(p.x * TS, p.y * TS); c.rotate(p.a);
    if (jet) { const L = Math.max(n0 + 0.1, R) * TS, a = n0 * TS, wob = (x, k) => Math.sin(x * 0.05 - t * 34 + k) * 0.9 + Math.sin(x * 0.13 - t * 51 + k * 2) * 0.6; [[3, 17, 'rgba(150,188,208,', 0.3, 0], [2.6, 9.5, 'rgba(205,228,238,', 0.62, 1], [1.8, 4.6, 'rgba(250,253,255,', 0.95, 2]].forEach(([w0, w1, col, al, k]) => { const g = c.createLinearGradient(a, 0, L, 0); g.addColorStop(0, col + al * see + ')'); g.addColorStop(0.6, col + al * 0.85 * see + ')'); g.addColorStop(1, col + (R > q.R - 0.5 ? 0 : al * 0.3) * see + ')'); c.fillStyle = g; c.beginPath(); for (let x = a; x < L; x += 9) c.lineTo(x, -lerp(w0, w1, (x - a) / (E.jet.R * TS)) + wob(x, k) * (x - a) / 130); for (let x = L; x > a; x -= 9) c.lineTo(x, lerp(w0, w1, (x - a) / (E.jet.R * TS)) + wob(x, k + 3) * (x - a) / 130); c.closePath(); c.fill(); }); }
    else { const L = R * TS, a = n0 * TS * 0.9, g = c.createRadialGradient(0, 0, a, 0, 0, Math.max(a + 4, L)); g.addColorStop(0, `rgba(228,240,246,${0.62 * see * bright})`); g.addColorStop(0.45, `rgba(206,224,233,${0.34 * see * bright * bright})`); g.addColorStop(1, 'rgba(200,218,228,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a, -4); for (let i = 0; i <= 18; i++) { const u = -q.wide + i / 18 * q.wide * 2, r = Math.max(a, (G.ray(Z.S, E.f, p.x, p.y, p.a + u, q.R, 0).d - (kind === 3 ? 0.05 : 0.3)) * TS); c.lineTo(Math.cos(u) * r, Math.sin(u) * r); } c.lineTo(a, 4); c.closePath(); c.fill(); }
    c.restore();
  }

  // ---- 튀는 것들: 물방울, 김, 문틈 연기, 문 열 때 밀려 나오는 불길. up이 1이면 어둠 위에 그린다
  const add = (o) => { if (parts.length < (LOW.low ? 320 : 620)) parts.push(Object.assign({ t: 0, r: Math.random() * 6.3, i: Math.floor(Math.random() * 4), vx: 0, vy: 0, al: 1 }, o)); };
  const due = (name, rate, dt) => { owe[name] = Math.min(20, (owe[name] || 0) + rate * dt); const n = Math.floor(owe[name]); owe[name] -= n; return n; }, rnd = (a, b) => a + Math.random() * (b - a);
  function outward(d) { const F = Z.F, side = F.t[at(d.x - 1, d.y)] === T.WALL ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]], home = E.f === Z.ff ? Z.room.id : -1, q = side.find(([a, b]) => F.room[at(d.x + a, d.y + b)] !== home) || side[0]; if (d === Z.door) return q; const m = Z.me; return side.slice().sort((a, b) => dist(d.x + 0.5 + a[0], d.y + 0.5 + a[1], m.x, m.y) - dist(d.x + 0.5 + b[0], d.y + 0.5 + b[1], m.x, m.y))[0]; }
  function feed(dt) {
    if (!dt) return; billows(dt);
    shots().forEach(([p, kind]) => { const jet = kind === 1, q = jet ? E.jet : kind === 3 ? E.mistFog : E.fog, see = Math.max(0.5, Math.pow(V.through(p.x + Math.cos(p.a), p.y + Math.sin(p.a)), 0.5)); for (let i = due('water', LOW.low ? jet ? 100 : 170 : jet ? 210 : 560, dt); i > 0; i--) { const a = p.a + (Math.random() + Math.random() - 1) * (jet ? 0.075 : q.wide * 1.05), v = jet ? rnd(17, 22) : rnd(8, 13), max = Math.max(0.2, G.ray(Z.S, E.f, p.x, p.y, a, q.R, 0).d - 0.4), n0 = Math.min(NOZZLE, max * 0.7); add({ k: jet ? 'drop' : 'mist', x: p.x + Math.cos(a) * n0, y: p.y + Math.sin(a) * n0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: Math.max(0.03, (max - n0) / v) * (jet ? 1 : rnd(0.55, 1)), al: see, up: 1 }); }
      if (jet) { const R = G.ray(Z.S, E.f, p.x, p.y, p.a, q.R, 0).d - 0.45, x = p.x + Math.cos(p.a) * R, y = p.y + Math.sin(p.a) * R, v = V.reveal ? 1 : Math.pow(V.through(x, y), 0.4); if (v > 0.15) { for (let i = due('splash', LOW.low ? 40 : 80, dt); i > 0; i--) { const a = rnd(0, 6.28), s = rnd(1.5, 6); add({ k: 'chip', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.12, 0.32), al: v, up: 1 }); } for (let i = due('spume', 16, dt); i > 0; i--) add({ k: 'steam', x, y, vx: rnd(-0.9, 0.9), vy: rnd(-0.9, 0.9), life: rnd(0.4, 0.8), s0: 0.3, s1: 0.95, al: 0.42 * v, up: 1 }); } } });
    if (E.f !== Z.ff) return; Z.steam.forEach(({ k, s }) => { const x = k % W + Math.random(), y = (k / W | 0) + Math.random(), v = V.reveal ? 1 : Math.pow(V.through(x, y), 0.45); if (v > 0.1) add({ k: 'steam', x, y, vx: rnd(-0.5, 0.5), vy: rnd(-1.1, -0.3), life: rnd(0.8, 1.6), s0: 0.45, s1: 1.7, al: 0.6 * s * v, up: 1 }); }); Z.steam.length = 0;
    const d = Z.door; if (Z.seep > 0.05 && !d.open && !d.gone) { const [a, b] = outward(d); for (let i = due('seep', 26 * Z.seep * Math.pow(Math.sin(Z.t * 2.1), 2), dt); i > 0; i--) { const u = rnd(-0.42, 0.42); add({ k: 'fume', x: d.x + 0.5 + a * 0.2 + b * u, y: d.y + 0.5 + b * 0.2 + a * u, vx: a * rnd(0.6, 1.9) + b * rnd(-0.5, 0.5), vy: b * rnd(0.6, 1.9) + a * rnd(-0.5, 0.5), life: rnd(1.6, 3.2), s0: 0.25, s1: 1.5, al: 0.9, up: 3, quick: true, spin: rnd(-0.8, 0.8), i: Math.floor(Math.random() * 6), from: at(d.x, d.y) }); } }
    if (Z.burst > 0.05 && Z.burstAt) { const q = Z.burstAt, [a, b] = outward(q); for (let i = due('burst', 62 * Z.burst, dt); i > 0; i--) { const u = rnd(-0.4, 0.4), v = rnd(2, 9) * (0.5 + Z.burst * 0.5), x = q.x + 0.5 + a * 0.3 + b * u, y = q.y + 0.5 + b * 0.3 + a * u; add({ k: Math.random() < 0.7 ? 'roll' : 'soot', x, y, vx: a * v + b * rnd(-3.4, 3.4), vy: b * v + a * rnd(-3.4, 3.4), life: rnd(0.35, 0.85), s0: 0.4, s1: 1.45, al: 0.42, up: 1 }); } }
  }
  // 연기 송이는 랜턴이 닿는 만큼 밝게 보인다
  const shone = (x, y) => { const p = Z.me, d = dist(p.x, p.y, x, y), v = V.through(x, y, 0.9); return Math.pow(v, 0.35) * (v > 0 ? 1 : 0) * (1 - smooth(4, 12, d)) * Math.max(1 - smooth(0.5, 1.1, Math.abs(D.angle(Math.atan2(y - p.y, x - p.x) - p.a))), 0.5 * (1 - smooth(1, 3.2, d))); };
  // 흐르는 연기는 랜턴을 비추지 않은 쪽도 몸 가까이면 어렴풋이 보인다. 벽 너머는 안 보인다
  const drifting = (x, y) => (V.through(x, y, 0.9) > 0 ? Math.max(shone(x, y), 0.6 * (1 - smooth(2, 6.5, dist(Z.me.x, Z.me.y, x, y)))) : 0);
  function step(dt, up) {
    const keep = []; for (const o of parts) { if ((o.up || 0) !== up) { keep.push(o); continue; } o.t += dt; const u = o.t / o.life; if (u >= 1) continue; keep.push(o); if (o.k === 'bil') { const X = Math.floor(o.x), Y = Math.floor(o.y); if (!shut(X, Y) && gust(at(X, Y))) { const k = at(X, Y), g = gust(k), q = 1 - Math.exp(-dt * (o.quick ? 1.4 : 4)); o.vx += (Z.draft.x[k] * g - o.vx) * q; o.vy += (Z.draft.y[k] * g - o.vy) * q; } } else if (o.k !== 'drop' && o.k !== 'mist') { const q = Math.exp(-dt * (o.k === 'chip' ? 5 : 1.7)); o.vx *= q; o.vy *= q; } o.x += o.vx * dt; o.y += o.vy * dt; if (o.k !== 'chip' && o.k !== 'drop' && shut(Math.floor(o.x), Math.floor(o.y)) && at(Math.floor(o.x), Math.floor(o.y)) !== o.from) { o.x -= o.vx * dt; o.y -= o.vy * dt; o.vx *= -0.2; o.vy *= -0.2; }
      if (o.k === 'bil' || o.k === 'fume') { puffAt(o, u); continue; } const X = o.x * TS, Y = o.y * TS; if (o.k === 'drop' || o.k === 'mist' || o.k === 'chip') { const m = o.k === 'mist', l = m ? 0.014 : o.k === 'chip' ? 0.03 : 0.024; c.strokeStyle = `rgba(228,241,248,${(m ? 0.62 : 0.8) * o.al * (1 - u * 0.75)})`; c.lineWidth = m ? 1.5 : 1.8; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - o.vx * l * TS, Y - o.vy * l * TS); c.stroke(); continue; }
      const s = lerp(o.s0, o.s1, 1 - (1 - u) * (1 - u)) * TS, fade = Math.min(1, u * 6) * Math.pow(1 - u, 0.9); if (fade < 0.01) continue; c.save(); c.globalAlpha = o.al * fade; if (o.k === 'roll') { c.globalCompositeOperation = 'lighter'; c.drawImage(u < 0.45 ? GL.orange : GL.red, X - s, Y - s, s * 2, s * 2); const im = A.img['fire' + (o.i * 2)]; if (im) { c.translate(X, Y); c.rotate(Math.atan2(o.vy, o.vx) + PI / 2); c.drawImage(im, -s * 0.7, -s * 1.1, s * 1.4, s * 2); } } else { c.translate(X, Y); c.rotate(o.r + o.t * 0.7); c.drawImage((o.k === 'soot' ? SOOT : STEAM)[o.i], -s, -s, s * 2, s * 2); } c.restore();
    }
    parts = keep; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  // ---- 말풍선: 보이지 않아도 가까우면 들린다. 내 몸, 다른 말풍선, 위쪽 무전 글자를 피해 놓는다
  const wrap = (text) => { if (text.length <= 19) return [text]; let b = -1, best = 1e9; for (let i = 3; i < text.length - 3; i++) if (text[i] === ' ') { const v = Math.abs(i - text.length / 2) - (/[.!?,]/.test(text[i - 1]) ? 7 : 0); if (v < best) { best = v; b = i; } } return b < 0 ? [text] : [text.slice(0, b), text.slice(b + 1)]; }; // 문장이 끝나는 곳에서 줄을 나눈다
  V.talk = (o, text, who, sec) => { V.talks = V.talks.filter((q) => q.o !== o); V.talks.push({ o, f: o.f, who, lines: wrap(text), left: sec || 2 + text.length * 0.075 }); }; // sec: 언제 지울지는 turns.js가 정한다
  // 손이 문에 닿은 자리: 문 가운데에 작은 고리가 번졌다 사라진다
  let taps = []; V.touch = (d) => { taps.push({ x: d.x + 0.5, y: d.y + 0.5, f: E.f, t: 0 }); };
  // 문 열기 전에 머리 위로 쏜 짧은 분무: 물안개가 둥글게 퍼지며 사라진다
  // 문 열기 전 짧은 분무 두 번: 오른쪽 단추 분무와 같은 그림을 짧고 좁게, 살짝 눌렀다 뗀 것처럼 확 나왔다가 스러지게 그린다
  function puffs() { (Z.puffs || []).forEach((q) => { const u = Z.t - q.t; const on = E.mist[0]; if (u < 0 || u > on + 0.45 || q.f !== E.f) return; water(Z.t, q, 3, Math.min(1, u / 0.08 + 0.2) * clamp(1 - (u - on) / 0.45, 0, 1)); }); }
  function touches(dt) { taps = taps.filter((q) => (q.t += dt) < 1.8); taps.forEach((q) => { if (q.f !== E.f) return; const a = Math.min(1, (1.8 - q.t) * 1.4), r = 13 + Math.min(1, q.t * 3) * 7; c.save(); c.globalAlpha = a; c.strokeStyle = '#f0e6b4'; c.lineWidth = 3; c.beginPath(); c.arc(q.x * TS, q.y * TS, r, 0, 7); c.stroke(); c.fillStyle = 'rgba(240,230,180,.35)'; c.beginPath(); c.arc(q.x * TS, q.y * TS, 8, 0, 7); c.fill(); c.restore(); }); }
  // 말풍선이 붙을 자리. 제 발로 정문을 나선 사람은 문턱에서 '나감'이 되고, 마당을 걷는 모습은 camp.js가 따로 그린다. 그 모습을 따라간다. 화면 밖으로 나가면 지운다 (2026-12-30, 사용자가 찾음)
  const headOf = V.headOf = (o) => { if (o.state !== 'out' || o.carried || o.gone) return o; const q = Z.crowd && Z.crowd.l.find((u) => u.n === o); if (!q) return Z.crowd && Z.crowd.seen.has(o) ? null : o; const [x, y] = G.turn(q.x, q.y); return { x, y }; };
  function voices(dt) {
    V.talks = V.talks.filter((q) => (q.left -= dt) > 0); const talks = V.talks.filter((q) => q.o.f === E.f && !q.o.stair || q.o === Z.me); const at0 = new Map(); talks.forEach((q) => at0.set(q, headOf(q.o))); const used = [], z = 1.04 / zoom; c.textAlign = 'center'; c.textBaseline = 'middle'; const [L0, T0] = V.toWorld(0, 0), [R0] = V.toWorld(vw, 0), [R1, B1] = V.toWorld(vw - 272, talks.length ? Math.max(270, todoBox.offsetTop + todoBox.offsetHeight + 8) : 270); // 오른쪽 위 할 일 칸에 가리지 않게
    const [, B2] = V.toWorld(0, vh); talks.filter((q) => { const p = at0.get(q); return p && !(q.who === '대피하는 사람' && (p.x < L0 || p.x > R0 || p.y < T0 || p.y > B2)); }).sort((a, b) => at0.get(b).y - at0.get(a).y).forEach((q) => { const P = at0.get(q), mine = q.o === Z.me; c.font = `600 ${14 * z}px ${FONT}`; const w = Math.max(...q.lines.map((s) => c.measureText(s).width)) + 18 * z, h = (q.lines.length * 19 + 8) * z, X = clamp(P.x * TS, L0 * TS + w / 2 + 8, (P.y - 1 < B1 ? R1 : R0) * TS - w / 2 - 8); let Y = P.y * TS - 36 - h / 2; (mine ? used : [[Z.me.x * TS, Z.me.y * TS, 56, 62], ...used]).forEach((u) => { if (Math.abs(u[0] - X) < (u[2] + w) / 2 && Math.abs(u[1] - Y) < (u[3] + h) / 2 + 3) Y = u[1] - (u[3] + h) / 2 - 16 * z; }); Y = Math.max(Y, T0 * TS + h / 2 + 14 * z + 92 / zoom); used.push([X, Y, w, h]);
      c.globalAlpha = Math.min(1, q.left * 2.5); c.fillStyle = mine ? 'rgba(140,34,22,.94)' : 'rgba(14,16,18,.9)'; c.fillRect(X - w / 2, Y - h / 2, w, h); c.beginPath(); c.moveTo(X - 5, Y + h / 2); c.lineTo(X + 5, Y + h / 2); c.lineTo(X, Y + h / 2 + 7); c.fill(); if (!mine) { c.fillStyle = '#e0b44a'; c.fillRect(X - w / 2, Y - h / 2, 3, h); c.font = `700 ${11 * z}px ${FONT}`; const nw = c.measureText(q.who).width + 8 * z; c.fillRect(X - w / 2, Y - h / 2 - 14 * z, nw, 15 * z); c.fillStyle = '#1c1a15'; c.fillText(q.who, X - w / 2 + nw / 2, Y - h / 2 - 6 * z); c.font = `600 ${14 * z}px ${FONT}`; } c.fillStyle = '#f0ebdd'; q.lines.forEach((s, i) => c.fillText(s, X, Y + (i - (q.lines.length - 1) / 2) * 19 * z + 1)); }); c.globalAlpha = 1;
  }

  // ---- 앞쪽 단면: 위에서 본 화면에서는 안 보이는 연기층 높이를 옆에서 본 모습으로 보여 준다
  const SN = 28, SLEN = 7, SEC = new Float32Array(SN * 3);
  V.section = function (g, w, h, dt) {
    const p = Z.me, top = 12, bot = h - 9, U = (bot - top) / D.CEIL, yy = (m) => bot - m * U, px = 30, sx = (w - px - 4) / SLEN, k = Math.min(1, dt * 7), eye = eyeOf(), i0 = FRONT >> 1; const end = Math.min(SLEN, wall[i0] - 0.45), t = Z.t; g.clearRect(0, 0, w, h); g.fillStyle = '#1c1f22'; g.fillRect(0, top, w, bot - top); g.fillStyle = 'rgba(236,231,217,.10)'; g.fillRect(0, yy(1), w, 1); g.fillRect(0, yy(2), w, 1);
    let s = 0; const X = (d) => px + d * sx, cols = []; for (let i = 0; i < SN; i++) { const d = i / (SN - 1) * (SLEN + 0.6) - 0.6, q = at(clamp(Math.floor(p.x + Math.cos(p.a) * Math.min(d, end - 0.05)), 0, W - 1), clamp(Math.floor(p.y + Math.sin(p.a) * Math.min(d, end - 0.05)), 0, H - 1)), sm = Z.L.smoke[q]; [layerAt(q), Math.min(1, sm / 1.6), Z.L.fire[q]].forEach((v, j) => { const o = i * 3 + j; SEC[o] = SEC[o] ? lerp(SEC[o], v, k) : v; }); if (d > 0 && d <= end) s += eff[q] * SLEN / SN; cols.push([d, SEC[i * 3], SEC[i * 3 + 1], SEC[i * 3 + 2], s]); }
    cols.forEach(([d, , , f, o], i) => { if (d > end || f < 0.1 || o > 3.2 || i % 2) return; const im = A.img['fire' + (Math.floor(t * 7 + i) % 8)], v = Math.exp(-o * 0.35); if (im) { g.globalAlpha = v; g.globalCompositeOperation = 'lighter'; const H2 = (0.7 + f * 1.3) * U; g.drawImage(im, X(d) - 9, bot - H2, 18, H2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } });
    const n = cols.filter(([d]) => d <= end + 0.3); if (n.some((q) => q[2] > 0.03)) for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(X(n[0][0]) - 24, top); n.forEach(([d, l], i) => g.lineTo(i ? X(d) : 0, yy(l) + (a - 1) * 5 + Math.sin(t * 1.7 + i * 0.8 + a) * 1.6)); g.lineTo(X(n[n.length - 1][0]), top); g.closePath(); const c0 = Math.max(...n.map((q) => q[2])); g.fillStyle = `rgba(${110 - a * 14},${104 - a * 14},${97 - a * 13},${0.42 * Math.min(1, c0 * 1.3)})`; g.fill(); }
    if (end < SLEN - 0.05) { g.fillStyle = '#5a564c'; g.fillRect(X(end), top, w - X(end), bot - top); g.fillStyle = '#8f8877'; g.fillRect(X(end), top, 2, bot - top); }
    g.fillStyle = '#4a4844'; g.fillRect(0, top - 3, w, 3); g.fillStyle = '#8f8877'; g.fillRect(0, bot, w, 3);
    // 나: 선 자세와 낮춘 자세
    const L = p.low, hd = yy(eye), hip = yy(lerp(0.95, 0.42, L)), bx = px - lerp(0, 7, L); g.strokeStyle = '#c9a55c'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(px, hd + 7); g.lineTo(bx - 2, hip); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(bx - 2, hip); g.lineTo(lerp(px + 2, px + 3, L), yy(lerp(0.5, 0.1, L))); g.lineTo(lerp(px, bx - 11, L), yy(0.05)); g.stroke(); g.fillStyle = '#b5862e'; g.fillRect(px - 9 - L * 3, hd + 7, 5, 13); g.fillStyle = A.HAT.nozzle; g.beginPath(); g.arc(px + 1, hd, 5.5, 0, 7); g.fill(); g.fillRect(px - 5, hd, 13, 2.2); g.strokeStyle = '#2b2d2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + 2, hd + 11); g.lineTo(px + 15, hd + 11); g.stroke();
    if (Z.spray) { g.strokeStyle = 'rgba(205,230,242,.9)'; g.lineWidth = Z.spray === 1 ? 2.4 : 1.2; (Z.spray === 1 ? [0] : [-14, -7, 0, 7]).forEach((q) => { g.beginPath(); g.moveTo(px + 15, hd + 11); if (Z.mist) g.lineTo(px + 24 + q * 1.4, Math.max(4, hd - 46)); else g.lineTo(Math.min(X(end), px + (Z.spray === 1 ? 150 : 72)), hd + 11 + q); g.stroke(); }); }
    const inIt = eye > layerAt(at(Math.floor(p.x), Math.floor(p.y))) - 0.05 && p.smoke > 0.25; g.strokeStyle = inIt ? '#ff8a6b' : '#9fd0b4'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px + 9, hd); g.lineTo(X(end), hd); g.stroke(); g.setLineDash([]); return inIt;
  };
  V.me = () => Z; V.eff = eff;
})(globalThis.D = globalThis.D || {});
