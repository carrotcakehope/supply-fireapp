// 골목에서 만나는 차: 도착지로 들어가는 좁은 골목에 하나펌프보다 한발 먼저 들어가는 차나 마주 나오는 차가 한 대 있다. 엔진사이렌을 울리면 벽에 붙어 길을 내준다 (2026-12-27, 사용자가 정함)
// 붙는 자리(pull)는 세워 둔 차나 좌판이 없는 곳 가운데, 옆에 승용차가 서 있어도 후진 없이 지나갈 수 있는 자리만 적었다. 시험은 tests/alley.js, 끝까지 몰아 보는 것은 tests/trip.js
(function (D) {
  'use strict';
  const T = D.TRUCK, NOSE = T.base + T.front, new0 = D.newGame, step0 = D.stepTraffic, CLOSE = 9, SEEN = 14 /* 소방차가 이만큼 붙거나, 이 안에서 멈추면 막힌 것이다(m) */, NEED = 10 /* 비켜서려면 이만큼은 움직여야 한다 */;
  // 길(route)을 따라 잰 m. from: 나타나는 자리, go: 소방차 앞이 여기 오면 움직인다, stop: 사이렌을 못 들으면 여기서 멈춘다, side: 붙는 쪽(1 오른쪽, -1 왼쪽)
  const PLAN = D.ALLEYCAR = {
    villa: [{ dir: 1, from: 296, go: 245, stop: 312, side: 1, pull: [320, 324] }, { dir: -1, from: 340, go: 230, stop: 309, side: -1, pull: [320, 324] }],
    market: [{ dir: -1, from: 484, go: 415, stop: 462, side: -1, pull: [472, 476] }],
    gosi: [{ dir: 1, from: 437, go: 385, stop: 459, side: 1, pull: [474] }, { dir: -1, from: 512, go: 440, stop: 488, side: -1, pull: [504, 508] }],
  };
  const KINDS = ['sedan', 'taxi', 'small', 'sedan'], smooth = (u) => { u = D.clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  // 길 가운데에서 양옆이 얼마나 비었는지 1m마다 재 둔다. 차는 빈 곳 한가운데로 다닌다
  function lanes(C, a, b) {
    const M = []; for (let s = a; s <= b; s++) { const p = C.route.pose(s), c = Math.cos(p.a), n = Math.sin(p.a), S = [...C.around([p.x - 6, p.y - 6, p.x + 6, p.y + 6], 0)].map((q) => q.poly), ray = (k) => { let d = 0.2; while (d < 3.8 && !S.some((q) => D.overlap(D.box(p.x - n * d * k, p.y + c * d * k, p.a, 0.7, 0.7, 0.05), q))) d += 0.1; return d; }; M.push([ray(-1), ray(1)]); }
    return M.map((_, i) => { const l = M.slice(Math.max(0, i - 3), i + 4), L = Math.min(...l.map((q) => q[0])), R = Math.min(...l.map((q) => q[1])); return [L, R, (R - L) / 2]; }).map((q, i, A) => { const l = A.slice(Math.max(0, i - 2), i + 3); return [q[0], q[1], l.reduce((x, y) => x + y[2], 0) / l.length]; });
  }
  function lat(c, s) {
    const at = (k) => c.map[D.clamp(k, 0, c.map.length - 1)], u = s - c.lo, i = Math.floor(u), mid = D.lerp(at(i)[2], at(i + 1)[2], u - i); if (c.pull === null) return mid;
    const q = at(Math.round(c.pull - c.lo)), wall = c.side * (q[c.side > 0 ? 1 : 0] - c.w / 2 - 0.25), d = Math.abs(s - c.pull) - 2.2; return D.lerp(mid, wall, smooth(1 - d / 8));
  }
  // 앞뒤 바퀴 두 점으로 자리와 방향을 정한다. 그래서 모퉁이와 벽으로 붙을 때 차처럼 돈다
  function pose(c, C) {
    const at = (s) => C.route.pose(s, lat(c, s)), f = at(c.s + 1.3), r = at(c.s - 1.3), k = c.dir > 0 ? 0 : Math.PI; c.x = (f.x + r.x) / 2; c.y = (f.y + r.y) / 2; c.a = Math.atan2(f.y - r.y, f.x - r.x) + k;
  }
  D.newGame = function (seed, id) {
    const G = new0(seed, id), l = PLAN[id]; if (!l) return G; const R = D.rng(seed + 4021), q = l[Math.floor(R() * l.length)], kind = KINDS[Math.floor(R() * KINDS.length)], C = G.city, lo = Math.min(q.from, ...q.pull) - 12, hi = Math.max(q.from, q.stop, ...q.pull) + 12;
    if (id === 'market') G.folk = G.folk.filter((p) => p.x < D.MARKET.x1 - 3); // 뒷골목은 차가 다니므로 짐 나르는 사람을 두지 않는다
    const c = G.lane = Object.assign({ id: 'alley', alley: true, kind, lane: { id: 'alley', axis: 'alley' }, color: (R() * 9) | 0, dir: q.dir, side: q.side, plan: q, s: q.from, v: 0, lat: 0, off: 0, hear: 0, react: R.range(0.5, 1.1), wait: 0, met: 0, pull: null, state: 'idle', map: lanes(C, lo, hi), lo }, D.KIND[kind]); pose(c, C); G.F.cars.push(c); return G;
  };
  D.stepTraffic = function (F, G, dt) {
    const c = G && G.lane; if (!c || !F.cars.includes(c)) { step0(F, G, dt); return; } F.cars = F.cars.filter((q) => q !== c); step0(F, G, dt); F.cars.push(c); if (G.truck && !G.S) drive(G, c, dt);
  };
  function drive(G, c, dt) {
    if (c.crash > 0) { c.crash -= dt; c.v = 0; return; } const t = G.truck, C = G.city, q = c.plan, n = C.route.near(t.x + Math.cos(t.a) * NOSE, t.y + Math.sin(t.a) * NOSE), on = n.d < 7, nose = n.s, gap = Math.abs(c.s - nose) - c.len / 2, blast = t.blast && t.spin > 0.45; c.nudge = 0;
    if (c.state === 'idle') { if (on && nose > q.go) c.state = 'go'; else { c.v = 0; return; } }
    if (c.state === 'go' || c.state === 'halt') {
      /* 멀리서 미리 울린 사이렌에는 안 비킨다. 소방차가 이 차에 한 번 막힌 뒤에 울려야(누르고 있어야) 그제야 알아챈다 (2026-12-27, 사용자가 정함) */
      const near = on && gap < SEEN && nose < c.s; if (near && (gap < CLOSE && Math.abs(t.v) < 4 || Math.abs(t.v) < 0.6)) c.met += dt; const met = c.met > 0.6; if (met && on && gap < SEEN + 6 && blast) c.hear += dt; c.wait = near ? c.wait + dt : 0;
      if (c.hear > c.react || c.wait > 25) { /* 스물다섯 초를 기다려도 안 울리면 스스로 비킨다. 길이 영영 막히지 않게 */ const l = q.pull.filter((s) => s - c.s >= NEED); c.pull = l.length ? l[0] : q.pull[q.pull.length - 1]; c.state = 'aside'; }
      else if (near && met && c.wait > 1.5 && !blast && G.time > (c.hint || 0)) { c.hint = G.time + 9; G.ev.push({ n: 'say', who: '조수석', text: '앞이 막혔네. 엔진사이렌 한번 울려 줘!', voice: 'mate', ok: () => c.state !== 'aside' && c.state !== 'park' }); }
    }
    const goal = c.state === 'aside' ? c.pull : c.state === 'park' ? c.s : q.stop, d = goal - c.s, top = c.state === 'aside' ? (c.dir > 0 ? 5 : 3.2) /* 뒤로 물러날 때는 천천히 */ : c.dir > 0 ? 2.6 : 4; let want = Math.sign(d) * Math.min(top, Math.sqrt(2 * 1.6 * Math.abs(d)));
    if (on && d * (nose - c.s) > 0 && gap < 7) want = 0; // 소방차 쪽으로 더 다가오지 않는다
    if (Math.abs(d) < 0.08) { want = 0; c.s = goal; if (c.state === 'aside') c.state = 'park'; }
    const v0 = c.go || 0, v = D.toward(v0, want, (Math.abs(want) < Math.abs(v0) ? 4 : 1.8) * dt); c.acc = (Math.abs(v) - Math.abs(v0)) / dt; c.go = v; c.s += v * dt; pose(c, C); c.v = v * c.dir;
  }
})(globalThis.D = globalThis.D || {});
