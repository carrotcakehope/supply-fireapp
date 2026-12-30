// 골목에서 만나는 차: 도착지로 들어가는 좁은 골목에 하나펌프보다 한발 먼저 들어가는 차나 마주 나오는 차가 한 대 있다. 모터사이렌을 울리면 벽에 붙어 길을 내준다 (2026-12-27, 사용자가 정함)
// 붙는 자리(pull)는 세워 둔 차나 좌판이 없는 곳 가운데, 옆에 승용차가 서 있어도 후진 없이 지나갈 수 있는 자리만 적었다. 시험은 tests/alley.js, 끝까지 몰아 보는 것은 tests/trip.js
(function (D) {
  'use strict';
  const T = D.TRUCK, NOSE = T.base + T.front, new0 = D.newGame, step0 = D.stepTraffic, CLOSE = 9, SEEN = 14 /* 소방차가 이만큼 붙거나, 이 안에서 멈추면 막힌 것이다(m) */, HEAR = 20 /* 이 안에서 울린 모터사이렌은 막히기 전이라도 알아듣는다. 바로 앞까지 붙어서 멈춰야만 들어서 너무 굼떴다 (2026-12-30, 사용자가 정함) */, NEED = 10 /* 비켜서려면 이만큼은 움직여야 한다 */;
  // 같이 들어가는 차(dir 1)는 까닭 없이 서지 않는다. 천천히 계속 가다가 모터사이렌을 들으면 다음 붙는 자리에서 비키고, 끝까지 안 울리면 마지막 자리에서 스스로 비킨다 (2026-12-28, 사용자가 정함)
  // 비켜설 때는 한 번에 딱 붙지 못한다. 뒤로 앞으로 몇 번 왔다 갔다 하며 붙이고, 벽에서 조금 띄워 선다. LEGS: [움직일 거리(m, +는 소방차에서 멀어지는 쪽), 다 붙은 정도] (2026-12-28, 사용자가 정함)
  const LEGS = [[-1.6, 0.92], [2.1, 0.96], [-1.4, 0.98], [1.3, 1]], FIRST = 0.76, WALL = 0.55; // FIRST: 처음 설 때 붙은 정도. 0.5였는데 벽에서 너무 멀다고 해서 첫 후진에 거의 다 붙인다 (2026-12-28, 사용자가 정함)
  // 길(route)을 따라 잰 m. from: 나타나는 자리, go: 소방차 앞이 여기 오면 움직인다, stop: 사이렌을 못 들으면 여기서 멈춘다, side: 붙는 쪽(1 오른쪽, -1 왼쪽)
  const PLAN = D.ALLEYCAR = {
    villa: [{ dir: 1, from: 296, go: 245, stop: 441, side: 1, pull: [320, 324, 410, 416, 422, 441] }, { dir: -1, from: 340, go: 230, stop: 309, side: -1, pull: [320, 324] }],
    market: [{ dir: -1, from: 484, go: 415, stop: 462, side: -1, pull: [472, 476] }],
    gosi: [{ dir: 1, from: 437, go: 385, stop: 559, side: 1, pull: [474, 496, 508, 559] }, { dir: -1, from: 512, go: 440, stop: 488, side: -1, pull: [504, 508] }],
  };
  const KINDS = ['sedan', 'taxi', 'small', 'sedan'], smooth = (u) => { u = D.clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  // 길 가운데에서 양옆이 얼마나 비었는지 1m마다 재 둔다. 차는 빈 곳 한가운데로 다닌다
  function lanes(C, a, b) {
    const M = []; for (let s = a; s <= b; s++) { const p = C.route.pose(s), c = Math.cos(p.a), n = Math.sin(p.a), S = [...C.around([p.x - 6, p.y - 6, p.x + 6, p.y + 6], 0)].map((q) => q.poly), ray = (k) => { let d = 0.2; while (d < 3.8 && !S.some((q) => D.overlap(D.box(p.x - n * d * k, p.y + c * d * k, p.a, 0.7, 0.7, 0.05), q))) d += 0.1; return d; }; M.push([ray(-1), ray(1)]); }
    return M.map((_, i) => { const l = M.slice(Math.max(0, i - 3), i + 4), L = Math.min(...l.map((q) => q[0])), R = Math.min(...l.map((q) => q[1])); return [L, R, (R - L) / 2]; }).map((q, i, A) => { const l = A.slice(Math.max(0, i - 2), i + 3); return [q[0], q[1], l.reduce((x, y) => x + y[2], 0) / l.length]; });
  }
  function lat(c, s) {
    const at = (k) => c.map[D.clamp(k, 0, c.map.length - 1)], u = s - c.lo, i = Math.floor(u), mid = D.lerp(at(i)[2], at(i + 1)[2], u - i); if (c.pull === null) return mid;
    const q = at(Math.round(c.pull - c.lo)), wall = c.side * (q[c.side > 0 ? 1 : 0] - c.w / 2 - WALL), d = Math.abs(s - c.pull) - 3; return D.lerp(mid, wall, smooth(1 - d / 7) * c.tuck);
  }
  // 앞뒤 바퀴 두 점으로 자리와 방향을 정한다. 그래서 모퉁이와 벽으로 붙을 때 차처럼 돈다
  function pose(c, C) {
    const at = (s) => C.route.pose(s, lat(c, s)), f = at(c.s + 1.3), r = at(c.s - 1.3), k = c.dir > 0 ? 0 : Math.PI; c.x = (f.x + r.x) / 2; c.y = (f.y + r.y) / 2; c.a = Math.atan2(f.y - r.y, f.x - r.x) + k + c.yaw;
  }
  D.newGame = function (seed, id) {
    const G = new0(seed, id), l = PLAN[id]; if (!l) return G; const R = D.rng(seed + 4021), q = l[Math.floor(R() * l.length)], kind = KINDS[Math.floor(R() * KINDS.length)], C = G.city, lo = Math.min(q.from, ...q.pull) - 12, hi = Math.max(q.from, q.stop, ...q.pull) + 12;
    if (id === 'market') G.folk = G.folk.filter((p) => p.x < D.MARKET.x1 - 3); // 뒷골목은 차가 다니므로 짐 나르는 사람을 두지 않는다
    const c = G.lane = Object.assign({ id: 'alley', alley: true, kind, lane: { id: 'alley', axis: 'alley' }, color: (R() * 9) | 0, dir: q.dir, side: q.side, plan: q, s: q.from, v: 0, lat: 0, off: 0, hear: 0, react: R.range(0.5, 1.1), wait: 0, met: 0, pull: null, tuck: FIRST, yaw: 0, leg: 0, state: 'idle', map: lanes(C, lo, hi), lo }, D.KIND[kind]); pose(c, C); G.F.cars.push(c); return G;
  };
  D.stepTraffic = function (F, G, dt) {
    const c = G && G.lane; if (!c || !F.cars.includes(c)) { step0(F, G, dt); return; } F.cars = F.cars.filter((q) => q !== c); step0(F, G, dt); F.cars.push(c); if (G.truck && !G.S) drive(G, c, dt);
  };
  function drive(G, c, dt) {
    if (c.crash > 0) { c.crash -= dt; c.v = 0; return; } const t = G.truck, C = G.city, q = c.plan, n = C.route.near(t.x + Math.cos(t.a) * NOSE, t.y + Math.sin(t.a) * NOSE), on = n.d < 7, nose = n.s, gap = Math.abs(c.s - nose) - c.len / 2, blast = t.blast && t.spin > 0.45; c.nudge = 0;
    if (c.state === 'idle') { if (on && nose > q.go) c.state = 'go'; else { c.v = 0; return; } }
    if (c.state === 'go' || c.state === 'halt') {
      /* 멀리서(HEAR 밖) 미리 울린 사이렌에는 안 비킨다 (2026-12-27, 사용자가 정함). met: 막혔는지. 조수석이 사이렌을 울리라고 할 때만 쓴다 */
      const near = on && gap < SEEN && nose < c.s; if (near && (gap < CLOSE && Math.abs(t.v) < 4 || Math.abs(t.v) < 0.6)) c.met += dt; const met = c.met > 0.6; if (on && nose < c.s && gap < HEAR && blast) c.hear += dt; c.wait = near ? c.wait + dt : 0;
      if (c.hear > c.react || c.wait > 25) { /* 스물다섯 초를 기다려도 안 울리면 스스로 비킨다. 길이 영영 막히지 않게 */ const l = q.pull.filter((s) => s - c.s >= NEED); c.pull = l.length ? l[0] : q.pull[q.pull.length - 1]; c.state = 'aside'; }
      else if (near && met && c.wait > 1.5 && !blast && G.time > (c.hint || 0)) { c.hint = G.time + 9; G.ev.push({ n: 'say', who: '조수석', text: '앞이 막혔네. 모터사이렌 한번 울려 줘!', voice: 'mate', ok: () => c.state === 'go' || c.state === 'halt' }); }
      if (c.dir > 0 && c.state !== 'aside' && q.stop - c.s <= NEED) { c.pull = q.stop; c.state = 'aside'; } // 마지막 자리까지 왔으면 스스로 비킨다
    }
    if (c.state === 'tuck') { nestle(c, C, gap, nose, dt); return; }
    const goal = c.state === 'aside' ? c.pull : c.state === 'park' ? c.s : q.stop, d = goal - c.s, top = c.state === 'aside' ? (c.dir > 0 ? 5 : 3.2) /* 뒤로 물러날 때는 천천히 */ : c.dir > 0 ? (gap > 16 ? 1.3 : 2.2) /* 천천히 계속 간다. 하나펌프가 따라붙으면 조금 서두른다 */ : 4; let want = Math.sign(d) * Math.min(top, Math.sqrt(2 * 1.6 * Math.abs(d)));
    if (on && d * (nose - c.s) > 0 && gap < 7) want = 0; // 소방차 쪽으로 더 다가오지 않는다
    if (Math.abs(d) < 0.08) { want = 0; c.s = goal; if (c.state === 'aside') { c.state = 'tuck'; c.rest = 0.4; c.at0 = null; } }
    const v0 = c.go || 0, v = D.toward(v0, want, (Math.abs(want) < Math.abs(v0) ? 4 : 1.8) * dt); c.acc = (Math.abs(v) - Math.abs(v0)) / dt; c.go = v; c.s += v * dt; pose(c, C); c.v = v * c.dir;
  }
  // 벽 쪽으로 조금씩 붙인다. 앞으로 갈 때는 코부터, 뒤로 갈 때는 꽁무니부터 들어가게 몸이 틀어진다
  function nestle(c, C, gap, nose, dt) {
    const L = LEGS[c.leg]; if (!L) { c.state = 'park'; c.go = c.v = 0; return; } if (c.rest > 0) { c.rest -= dt; c.acc = -1; c.go = c.v = 0; return; } if (c.at0 === null) { c.at0 = c.s; c.t0 = c.tuck; }
    const back = L[0] < 0, k = Math.abs(c.s - c.at0) / Math.abs(L[0]), shut = back && (nose > c.s || gap < 1.6) /* 하나펌프가 바로 뒤에 있으면 그쪽으로는 안 간다 */; if (k > 0.985 || shut) { c.leg++; c.rest = 0.3; c.at0 = null; c.go = c.v = 0; return; }
    const v0 = Math.abs(c.go || 0), v = Math.max(0.15, D.toward(v0, Math.min(1.2, Math.sqrt(2 * 1.2 * Math.abs(L[0]) * (1 - k))), 1.5 * dt)), ds = Math.sign(L[0]) * v * dt, t0 = c.tuck; c.acc = (v - v0) / dt; c.go = Math.sign(L[0]) * v; c.s += ds; c.tuck = D.lerp(c.t0, Math.max(c.t0, L[1]), smooth(Math.min(1, Math.abs(c.s - c.at0) / Math.abs(L[0]))));
    const now = c.tuck; c.tuck = t0; const y1 = lat(c, c.s); c.tuck = now; const slide = (lat(c, c.s) - y1) / ds, last = c.leg === LEGS.length - 1 && k > 0.5; c.yaw = D.toward(c.yaw, last ? 0.03 * c.side : D.clamp(slide, -0.16, 0.16), 0.3 * v * dt); pose(c, C); c.v = c.go * c.dir;
  }
})(globalThis.D = globalThis.D || {});
