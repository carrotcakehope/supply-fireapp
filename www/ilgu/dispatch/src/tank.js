// 하나탱크: 펌프차를 뒤따르는 물탱크차. 탱크 운전원과 진압 3이 타고, 현장에서 진압 3이 우리 조에 합류한다 (2026-12-31, 사용자가 정함): node tests/tank.js
// 거리에서는 차고를 나와 펌프차 뒤에 붙는 데까지만 보여 준다. 펌프차보다 느려서 차츰 뒤처지고, 화면 밖으로 멀어지면 사라진다. 골목까지 따라오면 길이 막힌다
// 우리 앞길은 절대 막지 않는다. 뒤에 있을 때만 단단하고(후진하면 닿는다), 닿아도 부딪힌 것으로 세지 않는다
(function (D) {
  'use strict';
  const PI = Math.PI, { clamp } = D, N = D.TANK = { x: -5.1, y: 27.45, len: 8.5, width: 2.5, fore: 2.9 /* 가운데에서 앞바퀴까지 */, base: 4.8, top: 8.5, slow: 2, late: 28, part: 110, end: 150 /* 탱크차는 여기(x)를 넘지 않는다 */ /* 28초가 지나거나 펌프차가 여기(x)를 지나면 천천히 처진다. 사거리와 골목까지는 안 따라간다 */, gap: 13, gone: 70, line: 15.4 /* 앞바퀴가 서는 줄. 길에 나서기 전에 기다린다 */ };
  D.newTank = () => ({ x: N.x, y: N.y, a: -PI / 2, v: 0, way: [], i: 0, path: null, state: 'in', wait: 0 });
  const mid = (k) => [k.fx - Math.cos(k.a) * N.fore, k.fy - Math.sin(k.a) * N.fore], half = N.len / 2;
  D.tankBox = (k, pad) => D.box(k.x, k.y, k.a, half + (pad || 0), half + (pad || 0), N.width / 2 + (pad || 0));
  // 길에 들어선 펌프차의 자국에서 이어 붙을 점: 자국이 길을 따라 곧게 뻗고, 내 자리에서 9m는 옆으로 간 곳
  function joinAt(way) { for (let i = 4; i < way.length; i++) { const p = way[i], q = way[i - 4], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy); if (l > 0.5 && Math.abs(dy) / l < 0.3 && (p[0] - N.x) * Math.sign(dx) > 9) return { i, a: Math.atan2(dy, dx) }; } return null; }
  // 길에 들어서도 되는지: 달려오는 차가 있거나, 들어설 자리에 선 차가 있으면 앞마당에서 기다린다
  let cars = []; const busy = (k) => cars.some((o) => Math.abs(o.y) < 9 && (o.v > 1 && Math.cos(o.a) > 0.5 && o.x > N.x - 7 - o.v * o.v / 9 && o.x < N.x + (o.v > 5 ? 2 : 12) && o.y > -0.5 || k.path.some(([x, y]) => Math.abs(x - o.x) < o.len / 2 + 3 && Math.abs(y - o.y) < 2.6)));
  function plan(k) {
    const j = joinAt(k.way); if (!j) return false; const [x1, y1] = k.way[j.i], x0 = k.fx, y0 = k.fy, l = Math.hypot(x1 - x0, y1 - y0) * 0.55, a = [x0, y0 - l], b = [x1 - Math.cos(j.a) * l, y1 - Math.sin(j.a) * l], n = 28; k.path = [];
    for (let i = 1; i <= n; i++) { const u = i / n, w = 1 - u, f = (p, q, r, s) => w * w * w * p + 3 * w * w * u * q + 3 * w * u * u * r + u * u * u * s; k.path.push([f(x0, a[0], b[0], x1), f(y0, a[1], b[1], y1)]); } k.i = 0; k.from = j.i + 1; if (busy(k)) { k.path = null; return false; } return true;
  }
  // 앞바퀴가 [x, y] 쪽으로 굴러가고 뒷바퀴는 끌려온다
  function roll(k, x, y, m) { const d = Math.hypot(x - k.fx, y - k.fy); if (d < 1e-6) return 0; const s = Math.min(m, d), rx = k.fx - Math.cos(k.a) * N.base, ry = k.fy - Math.sin(k.a) * N.base; k.fx += (x - k.fx) / d * s; k.fy += (y - k.fy) / d * s; k.a = Math.atan2(k.fy - ry, k.fx - rx); return s; }
  D.stepTank = function (G, dt) {
    const k = G.tank, t = G.truck; if (!k || k.state === 'gone') return; const [px, py] = D.truckMid(t), last = k.way[k.way.length - 1]; if (!last || Math.hypot(px - last[0], py - last[1]) > 0.6) k.way.push([px, py]);
    if (k.state === 'in') { if (py < 14) k.wait += dt; if (k.wait > 1.2) { k.state = 'out'; k.fx = N.x; k.fy = N.y - N.fore; } else return; }
    const far = Math.hypot(px - k.x, py - k.y); if (far > N.gone) { k.state = 'gone'; return; }
    // 다음 갈 곳: 앞마당을 곧게 나와, 펌프차 자국으로 휘어 들어가고, 그 뒤로는 자국을 밟는다
    const goal = () => { if (!k.path) { if (k.fy > N.line + 0.01) return [N.x, N.line]; return plan(k) ? k.path[0] : null; } return k.i < k.path.length ? k.path[k.i] : k.way[k.from + k.i - k.path.length] || null; };
    // 앞이 막히면 선다: 펌프차, 다른 차
    cars = G.F.cars; const c = Math.cos(k.a), s = Math.sin(k.a), clear = (P) => { let m = 99; for (const d of [-1.15, 0, 1.15]) m = D.ray(k.x + c * half - s * d, k.y + s * half + c * d, c, s, P, m); return m; };
    let room = Math.min(N.end - k.x, far - N.gap, clear(D.truckBox(t)) - 2.5); for (const o of G.F.cars) if (Math.abs(o.x - k.x) + Math.abs(o.y - k.y) < 30) room = Math.min(room, clear(D.carBox(o)) - 2);
    const want = clamp(room * 0.7, 0, G.time > N.late || px > N.part ? N.slow : k.path ? N.top : 4); k.v = want > k.v ? Math.min(want, k.v + 1.7 * dt) : Math.max(want, k.v - 6 * dt);
    let m = k.v * dt; for (let n = 0; n < 6 && m > 1e-5; n++) { const g = goal(); if (!g) { k.v = Math.max(0, k.v - 6 * dt); break; } m -= roll(k, g[0], g[1], m); if (k.path && Math.hypot(g[0] - k.fx, g[1] - k.fy) < 1e-4) k.i++; else if (!k.path && k.fy <= N.line + 0.01) { if (!plan(k)) { k.v = 0; break; } } }
    [k.x, k.y] = mid(k);
    // 앞마당에 나와 있으면 사이렌을 들은 뒤쪽 차들이 앞마당 앞에서 서 준다. 서기에 너무 가까운 차는 그냥 지나간다
    if (k.fy < N.line + 3 && !(k.path && k.i > k.path.length)) for (const o of G.F.cars) { const d = N.x - 5 - o.x - o.len / 2; if (d > 0 && d < 45 && o.y > -0.5 && o.y < 9 && Math.cos(o.a) > 0.5 && o.v * o.v / 9 < d + 0.5) o.v = Math.min(o.v, Math.sqrt(d * 9)); }
    // 다른 차는 탱크차 앞에서 늦춘다
    const B = D.tankBox(k), wide = k.path && k.i < k.path.length + 12 ? D.box(k.x, k.y, k.a, half, half + 5, N.width / 2 + 0.5) : B; for (const o of G.F.cars) { if (Math.abs(o.x - k.x) + Math.abs(o.y - k.y) > 26) continue; const q = Math.cos(o.a), w = Math.sin(o.a); let d = 14; for (const e of [-0.8, 0, 0.8]) d = D.ray(o.x + q * o.len / 2 - w * e, o.y + w * o.len / 2 + q * e, q, w, wide, d); if (d < 14) o.v = Math.min(o.v, Math.sqrt(Math.max(0, d - 1.2) * 9)); }
    if ((k.x - t.x) * Math.cos(t.a) + (k.y - t.y) * Math.sin(t.a) < 0 && far < 12) D.pushTruck(t, B);
  };
  const new0 = D.newGame, step0 = D.step;
  D.newGame = function (seed, id) { const G = new0(seed, id); if (id) G.tank = D.newTank(); return G; };
  D.step = function (G, inp, dt) { step0(G, inp, dt); if (G.place && G.state === 'drive') D.stepTank(G, dt); };
})(globalThis.D = globalThis.D || {});
