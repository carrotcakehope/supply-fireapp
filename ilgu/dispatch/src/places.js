// 도착지 셋: 빌라(원래 길), 시장 상가, 언덕 위 고시원. 원래 도시 도면(city.js)은 그대로 두고 길을 두 갈래 더 뚫는다
(function (D) {
  'use strict';
  const K = D.K, A = D.ALLEY, X = K.cross, W = K.walk, base = D.makeCity;
  // 시장 골목: 벽과 벽 사이 7.6m, 양쪽 좌판 때문에 실제로 지날 폭은 4.2~4.4m. 끝에서 북쪽 뒷골목(x1~x2, 7.2m)으로 꺾어 상가 앞마당으로 들어간다
  // 언덕길: 벽 사이 6.8m, 세워 둔 차 옆은 4.0~4.2m. 중턱의 평평한 길(y1~y2)에서 옆으로 옮겨 다시 오른다
  const M = D.MARKET = { y1: -106, y2: -98.4, x0: X + W, x1: 330, x2: 337.2, top: -134, yard: [330, -160, 357, -134], depth: 13 }, MX = M.x0 - 430.5; // MX: 좌판과 사람을 옛 도면에서 옮긴 만큼
  const H = D.HILL = { x1: 392.2, x2: 399, y1: -68.8, y2: -62, x3: 430, x4: 436.8, top: -113, yard: [430, -138, 456.8, -113], from: 14, to: 106, grade: 0.115 }, HX = H.x3 - 859.2;
  D.ROADS = { villa: [[A.x0, A.e1, A.x2, A.e2], [A.x1, A.e1, A.x2, A.y2], [A.x1, A.y1, A.x4, A.y2], [A.x3, A.y1, A.x4, A.yard[1]], A.yard], market: [[M.x0, M.y1, M.x2, M.y2], [M.x1, M.top, M.x2, M.y2], M.yard], gosi: [[H.x1, H.y1, H.x2, -W], [H.x1, H.y1, H.x4, H.y2], [H.x3, H.top, H.x4, H.y2], H.yard] };
  // 언덕 높이. 큰길에서 14m 들어간 곳부터 11.5%로 오르고, 중턱 60~70m는 평평하고, 다시 올라 꼭대기 앞마당은 평평하다
  const ramp = (u, a, b) => (u <= a ? 0 : u >= b ? (b - a) / 2 + u - b : (u - a) * (u - a) / 2 / (b - a)), rise = (y) => H.grade * (ramp(-y, 14, 28) - ramp(-y, 48, 60) + ramp(-y, 70, 80) - ramp(-y, 94, 106)); D.hillAt = rise;
  D.hill = function (x, y) {
    return y > -H.from || x < H.x1 - 21 || x > H.yard[2] + 19 ? 0 : rise(y);
  };
  const flat = D.ground; D.ground = (x, y) => flat(x, y) + D.hill(x, y); const walk0 = D.onWalk; D.onWalk = (x, y) => walk0(x, y) && !(D.placed && y < 0 && x > H.x1 && x < H.x2);
  const PARK0 = D.PARK;

  // 시장 좌판: [x0, x1, 북쪽 좌판 깊이, 남쪽 좌판 깊이, 북쪽 물건, 남쪽 물건]
  const STALL = [[442, 448.6, 1.7, 1.5, 'veg', 'fruit'], [452.4, 459, 2.4, 0.8, 'fish', 'box'], [463.6, 470.6, 0.8, 2.4, 'box', 'veg'], [475.4, 481.6, 1.6, 1.6, 'dry', 'cloth'], [486, 493, 2.5, 0.7, 'fruit', 'box'], [498, 505, 0.7, 2.5, 'box', 'fish'], [510, 516.5, 1.7, 1.5, 'cloth', 'dry'], [521.4, 528, 0.8, 2.4, 'box', 'fruit'], [533, 539, 2.2, 0.8, 'veg', 'box']].map(([a, b, ...r]) => [a + MX, b + MX, ...r]);
  const GAP = [450.5, 461.3, 473, 483.8, 495.5, 507.5, 519, 530.6, 543].map((x) => x + MX);
  D.STALLS = STALL;

  const VILLA = { id: 'villa', addr: '행복로 12', name: '불꽃빌딩', kind: '지하 노래방, 5층 독서실이 있는 상가 건물', short: '사거리에서 우회전, 좁은 골목을 세 번 꺾는다', top: 5, floors: [5, 4, 3, 2, 1, 0], near: '행복로', wrong: ['행복로 21 불꽃빌딩', '행복로 12 불빛빌딩'] };
  const MARKET = { id: 'market', addr: '시장길 8', name: '노을재상가', kind: '시장 안 3층 상가, 계단이 하나뿐이다', short: '사거리에서 좌회전, 새벽 장을 준비하는 사람 사이를 지난다', top: 3, floors: [3, 2, 1], near: '시장길', wrong: ['시장길 18 노을재상가', '시장길 8 노을장여관'] };
  const GOSI = { id: 'gosi', addr: '언덕길 31', name: '투혼고시원', kind: '언덕 위 4층 고시원, 좁은 방이 다닥다닥 붙어 있다', short: '사거리 지나 좌회전, 차가 세워진 언덕길을 꺾어 오른다', top: 4, floors: [4, 3, 2, 1], near: '언덕길', wrong: ['언덕길 13 투혼고시원', '언덕길 31 투혼여관'] };
  D.PLACES = { villa: VILLA, market: MARKET, gosi: GOSI }; D.PLACE_IDS = ['villa', 'market', 'gosi']; D.place = (id) => D.PLACES[id] || VILLA;

  const cache = {};
  D.makeTown = function (id) {
    D.placed = true; const P = D.place(id), C = cache.C ? Object.assign({}, cache.C) : (cache.C = town(), Object.assign({}, cache.C)); C.place = P; D.GOAL = 200 /* 골든타임: 시계로 5분 */; D.EARLY = 120; D.LATE = 180; D.TURNOUT = 30;
    C.nav = D.ROADS[P.id];
    if (P.id === 'villa') { D.PARK = PARK0; C.goal = [(A.yard[0] + A.yard[2]) / 2, A.yard[3]]; C.left = { id: 'N', y: (A.e1 + A.e2) / 2, stop: A.e2 + 6 }; C.clear = (c) => c.lane.id[0] === 'N' && c.y > A.e1 - 8 && c.y < A.e2 + 10; C.narrow = (x, y) => x > X + 9 && y > 40; return C; } // 길과 안내는 city.js에 있다
    const at = (x, y) => C.route.near(x, y).s; C.people = [];
    if (P.id === 'market') {
      const my = (M.y1 + M.y2) / 2, nx = (M.x1 + M.x2) / 2, ty = M.top - 12.5; D.PARK = [M.x1 + 10.3, M.top - 15.5, M.x1 + 21.3, M.top - 9.5]; C.goal = [M.x1 + 13.8, M.yard[1]]; C.target = C.targets.market;
      C.route = D.path([[0, 30], [0, 9], [6, 3.4], [X - 6, 3.4], [X + 3.4, -5], [X + 3.4, my + 6], [X + 9.5, my], [nx - 5, my], [nx, my - 6], [nx, M.top - 6], [nx + 6, ty], [M.x1 + 17.8, ty]]);
      C.turns = [{ s: at(2, 6), turn: 1, text: '우회전', road: '행복로' }, { s: at(X - 1, 0), turn: -1, text: '좌회전', road: '시장사거리', cross: true, far: '시장사거리에서 좌회전입니다.', near: '잠시 후 좌회전입니다. 맞은편 차를 살피세요.' }, { s: at(X + 6, my + 3), turn: 1, text: '우회전', road: '시장길', near: '잠시 후 우회전, 시장 골목입니다.', in: 45 }, { s: at(nx - 2, my - 2), turn: -1, text: '좌회전', road: '시장 뒷골목', near: '골목 끝에서 좌회전입니다.', in: 24 }, { s: at(nx + 2, M.top - 10), turn: 1, text: '우회전', road: '상가 앞마당', near: '골목 끝에서 우회전입니다.', in: 20 }, { s: C.route.len, turn: 2, text: '도착', road: P.name, near: '목적지 부근입니다.', in: 22 }];
      C.left = { id: 'W', x: X, stop: X + K.stop }; C.clear = (c) => c.lane.id[0] === 'N' && c.y > -116 && c.y < -86; C.narrow = (x, y) => y < -90 && x > M.x0 + 3.5;
      [[14.2, -18.4, 1], [7.2, -19.6], [8.6, -20.6], [6, -18], [23.6, -19.4], [24.4, -17.8]].forEach(([x, y, w], i) => C.people.push({ x: M.x1 + x, y: M.top + y, wave: !!w, look: 5 + i * 11, a: w ? Math.PI * 0.75 : Math.atan2(-25 - y, 13.8 - x) }));
      C.folk = [ // 새벽 장을 준비하는 사람. deaf는 짐을 옮기느라 사이렌만으로는 못 듣는다
        { x: 456, y: -101.6, to: [[448, -102.4], [462, -101.4]], v: 1.0, react: 1.2 }, { x: 467, y: -103.4, to: [[467, -104.6], [466, -101.4]], v: 0.8, react: 0.9 }, { x: 478, y: -102, to: [[472, -102.5], [484, -101.8]], v: 0.9, react: 1.6, cart: true, deaf: true },
        { x: 490, y: -100.6, to: [[496, -101], [484, -101.4]], v: 1.2, react: 0.8 }, { x: 501, y: -103.8, to: [[501, -104.8], [500, -101.8]], v: 0.8, react: 1.1 }, { x: 513, y: -102.2, to: [[508, -102.6], [519, -101.8]], v: 0.9, react: 1.4, cart: true }, { x: 525, y: -103.6, to: [[530, -103.4], [520, -103.2]], v: 1.1, react: 2.2, deaf: true }, { x: 536, y: -100.8, to: [[541, -101], [531, -101.4]], v: 1.0, react: 1 },
        { x: 552.8, y: -119, to: [[552.6, -113], [552.8, -126]], v: 0.9, react: 1.3 },
      ].map((p) => Object.assign(p, { x: p.x + MX, to: p.to.map(([x, y]) => [x + MX, y]) }));
      C.side = GAP.flatMap((x) => [[x, M.y1 + 0.55], [x, M.y2 - 0.55]]).concat([[M.x1 + 0.6, -112], [M.x1 + 0.6, -120], [M.x1 + 0.6, -127]]);
    } else {
      const mx = (H.x1 + H.x2) / 2, my = (H.y1 + H.y2) / 2, nx = (H.x3 + H.x4) / 2; D.PARK = [H.x3 + 10.3, -128.5, H.x3 + 21.3, -122.5]; C.goal = [H.x3 + 13.8, -138]; C.target = C.targets.gosi;
      C.route = D.path([[0, 30], [0, 9], [6, 3.4], [mx - 6, 3.4], [mx, -4], [mx, my + 6], [mx + 6, my], [nx - 6, my], [nx, my - 6], [nx, -119], [nx + 6, -125.5], [H.x3 + 17.8, -125.5]]);
      C.turns = [{ s: at(2, 6), turn: 1, text: '우회전', road: '행복로' }, { s: at(X, 3.4), turn: 0, text: '직진', road: '시장사거리', cross: true }, { s: at(mx - 3, 0), turn: -1, text: '좌회전', road: '언덕길', far: '좌회전입니다.', near: '잠시 후 좌회전, 언덕길입니다. 맞은편 차를 살피세요.' }, { s: at(mx + 2, my + 2), turn: 1, text: '우회전', road: '언덕 중턱', near: '골목 끝에서 우회전입니다.', in: 24 }, { s: at(nx - 2, my - 2), turn: -1, text: '좌회전', road: '언덕길', near: '골목 끝에서 좌회전입니다.', in: 22 }, { s: at(nx + 2, -123), turn: 1, text: '우회전', road: '고시원 앞마당', near: '언덕 끝에서 우회전입니다.', in: 26 }, { s: C.route.len, turn: 2, text: '도착', road: P.name, near: '목적지 부근입니다.', in: 16 }];
      C.left = { id: 'W', x: mx, stop: H.x2 + 6 }; C.clear = (c) => c.lane.id[0] === 'E' && c.x > mx - 16 && c.x < mx + 14; C.narrow = (x, y) => y < -12 && x > 300;
      [[873.4, -131.4, 1], [866.4, -132.6], [867.8, -133.6], [865.2, -131], [882.8, -132.4], [883.6, -130.8]].forEach(([x, y, w], i) => C.people.push({ x: x + HX, y, wave: !!w, look: 9 + i * 7, a: w ? Math.PI * 0.75 : Math.atan2(-138 - y, 873 - x) }));
    }
    return C;
  };

  function town() {
    const C = base(), R = D.rng(4471), HM = (H.x1 + H.x2) / 2; let S = C.solids; const add = (poly, h, kind, o) => { const s = Object.assign({ poly, h, kind, b: D.bounds(poly) }, o); S.push(s); return s; };
    // 새 길이 지나는 자리의 건물을 자른다. 남은 쪽이 있으면 그만큼만 다시 세운다
    const cut = (x0, y0, x1, y1) => { S = S.flatMap((s) => { const b = s.b; if (b[0] >= x1 || b[2] <= x0 || b[1] >= y1 || b[3] <= y0) return [s]; if (s.kind !== 'house') return []; const out = [], put = (q) => { if (q[2] - q[0] > 3 && q[3] - q[1] > 3) out.push(Object.assign({}, s, { poly: D.rect(...q), b: q })); }; if (s.front === 's' || s.front === 'n') { put([b[0], b[1], Math.min(b[2], x0), b[3]]); put([Math.max(b[0], x1), b[1], b[2], b[3]]); } else { put([b[0], b[1], b[2], Math.min(b[3], y0)]); put([b[0], Math.max(b[1], y1), b[2], b[3]]); } return out; }); };
    cut(H.x1, -30, H.x2, -7.2); cut(X + 7.2, M.y1, X + 30, M.y2); C.lamps = C.lamps.filter(([x, y]) => !(y < 0 && Math.abs(x - HM) < 7) && !(x > X && Math.abs(y + 102) < 8)); C.trees = C.trees.filter(([x, y]) => !(y < 0 && Math.abs(x - HM) < 9)); S = S.filter((s) => !((s.kind === 'lamp' || s.kind === 'tree') && ((s.b[1] < 0 && Math.abs(s.b[0] - HM) < (s.kind === 'tree' ? 9 : 7) && s.b[1] > -9) || (s.kind === 'lamp' && s.b[0] > X && Math.abs(s.b[1] + 102) < 8 && s.b[0] < X + 9))));
    // 모서리를 비스듬히 자른다. 골목을 꺾을 때 안쪽 벽이다
    const chamfer = (P, cx, cy, r) => { const i = P.findIndex(([x, y]) => Math.abs(x - cx) < 0.02 && Math.abs(y - cy) < 0.02); if (i < 0) return P; const to = ([x, y]) => { const d = Math.hypot(x - cx, y - cy); return [cx + (x - cx) / d * r, cy + (y - cy) / d * r]; }, n = P.length; return [...P.slice(0, i), to(P[(i + n - 1) % n]), to(P[(i + 1) % n]), ...P.slice(i + 1)]; };
    function row(side, a0, a1, front, o) {
      let p = a0; while (p < a1 - 0.01) { let w = R.range(...o.w); if (a1 - p - w < 6) w = a1 - p; const q = p + w, dep = o.dep || 13, h = R.range(...o.h) | 0, P0 = side === 'n' ? D.rect(p, front, q, front + dep) : side === 's' ? D.rect(p, front - dep, q, front) : side === 'w' ? D.rect(front, p, front + dep, q) : D.rect(front - dep, p, front, q), P = (o.cut || []).reduce((l, k) => chamfer(l, ...k), P0), b = D.bounds(P); let z = 0; if (o.z) for (const y of [b[1], b[3]]) z = Math.max(z, rise(y)); add(P, h * 3.2 + 0.9, 'house', { floors: h, front: side, shop: !!o.shop, market: !!o.market, z, style: (R() * 6) | 0, seed: (R() * 1e6) | 0 }); p = q; }
    }
    // ---- 시장 골목: 낮은 가게가 두 줄로 마주 본다
    const low = { h: [2, 4], w: [8, 13], shop: true, market: true }; row('s', M.x0 + 13, M.x1, M.y1, Object.assign({ cut: [[M.x1, M.y1, 4]] }, low)); row('n', M.x0 + 13, M.x2 + 13, M.y2, low); const tall = Object.assign({}, low, { h: [2, 5] }); row('e', M.yard[1] - 14, M.y1 - 13, M.x1, tall); row('w', M.top, M.y2, M.x2, Object.assign({ cut: [[M.x2, M.top, 2]] }, tall)); row('n', M.x2 + 13, M.yard[2] + 13, M.top, tall); row('w', M.yard[1] - 14, M.top, M.yard[2], tall);
    const stall = (x0, x1, y, d, s, goods) => { const y0 = s > 0 ? y : y - d; add(D.rect(x0, y0, x1, y0 + d), goods === 'box' ? 1.1 : 0.95, 'stall', { goods, side: s, wall: y, d }); }; for (const [a, b, n, s, g, h] of STALL) { stall(a, b, M.y1, n, 1, g); stall(a, b, M.y2, s, -1, h); }
    // ---- 언덕길: 다세대 주택. 비탈을 따라 한 채씩 올라앉는다
    const home = { h: [2, 5], w: [8, 12], z: true }; row('e', H.y1, -23.5, H.x1, home); row('w', H.y2, -23.5, H.x2, Object.assign({ cut: [[H.x2, H.y2, 4]] }, home)); row('s', H.x1 - 13, H.x3, H.y1, Object.assign({ cut: [[H.x3, H.y1, 4]] }, home)); row('n', H.x2 + 13, H.x4 + 13, H.y2, home); row('e', -152, H.y1 - 13, H.x3, home); row('w', H.top, H.y2, H.x4, home); row('n', H.x4 + 13, H.yard[2] + 13, H.top, home); row('w', -152, H.top, H.yard[2], home);
    C.parked = C.parked.slice(); const wide = H.x2 - H.x1, side = (kind, y, right, room, len, w, up) => { const off = wide - room - w, x = (up ? H.x3 - H.x1 : 0) + (right ? H.x2 - off - w / 2 : H.x1 + off + w / 2), a = Math.PI / 2 + (R() < 0.5 ? Math.PI : 0); C.parked.push(add(D.box(x, y, a, len / 2, len / 2, w / 2), 1.5, 'parked', { x, y, a, car: kind, len, w, color: (R() * 7) | 0 })); };
    side('sedan', -26.5, false, 4.1, 4.7, 1.84); side('suv', -43, true, 4.1, 4.6, 1.88); side('van', -80.5, false, 4.0, 5.1, 1.94, true); side('truck', -98.5, true, 4.1, 5.1, 1.74, true);
    C.poles = C.poles.slice(); const pole = (x, y) => { C.poles.push([x, y]); add(D.box(x, y, 0, 0.17, 0.17, 0.17), 8.5, 'pole', { x, y }); }; C.alleyLamps = C.alleyLamps.slice(); [[H.x1 + 0.25, -30.2, 1, 0], [H.x2 - 0.25, -46.4, -1, 0], [414, H.y1 + 0.25, 0, 1], [H.x3 + 0.25, -84.4, 1, 0], [H.x4 - 0.25, -102.2, -1, 0], [H.yard[2] - 0.3, -119, -1, 0], [M.x1 + 0.25, -116, 1, 0], [M.x2 - 0.25, -131, -1, 0]].forEach((p) => { C.alleyLamps.push(p); pole(p[0], p[1]); });
    // 시장 등은 기둥 없이 가게 벽에 달려 있다
    C.wallLamps = [[439, M.y2, -1], [450.5, M.y1, 1], [461.3, M.y2, -1], [473, M.y1, 1], [483.8, M.y2, -1], [495.5, M.y1, 1], [507.5, M.y2, -1], [519, M.y1, 1], [530.6, M.y2, -1], [543, M.y1, 1], [553, M.y2, -1]].map(([x, y, s]) => [x + MX, y, s]);
    C.targets = { villa: C.target, market: add(D.rect(M.x1 + 2.3, M.yard[1] - 14, M.x1 + 25.3, M.yard[1]), 3 * 3.3 + 0.8, 'target', { floors: 3, front: 's', id: 'market' }), gosi: add(D.rect(H.x3 + 2.3, -152, H.x3 + 25.3, -138), 4 * 3.3 + 0.8, 'target', { floors: 4, front: 's', id: 'gosi', z: rise(-138) }) }; C.target.id = 'villa'; C.target.front = 'n';
    C.solids = S; const G = 20, grid = new Map(); S.forEach((s) => { const [x0, y0, x1, y1] = s.b; for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(y0 / G); j <= Math.floor(y1 / G); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } });
    C.around = function (b, pad) { const out = new Set(); for (let i = Math.floor((b[0] - pad) / G); i <= Math.floor((b[2] + pad) / G); i++) for (let j = Math.floor((b[1] - pad) / G); j <= Math.floor((b[3] + pad) / G); j++) (grid.get(i + ',' + j) || []).forEach((s) => { if (s.b[0] < b[2] + pad && s.b[2] > b[0] - pad && s.b[1] < b[3] + pad && s.b[3] > b[1] - pad) out.add(s); }); return out; };
    return C;
  }
})(globalThis.D = globalThis.D || {});
