// 도착지 셋: 빌라(원래 길), 시장 상가, 언덕 위 고시원. 원래 도시 도면(city.js)은 그대로 두고 길을 두 갈래 더 뚫는다
// 2D 운전은 원래 도시만 쓴다. 여기서 만든 도시는 3D 운전이 쓴다
(function (D) {
  'use strict';
  const K = D.K, A = D.ALLEY, X = K.cross, W = K.walk, base = D.makeCity;
  // 시장 골목: 벽과 벽 사이 7.6m, 양쪽 좌판 때문에 실제로 지날 폭은 4.2~4.4m. 언덕길: 벽 사이 6.8m, 세워 둔 차 옆은 4.0~4.2m
  const M = D.MARKET = { y1: -106, y2: -98.4, x0: 430.5, x1: 550, yard: [550, -128, 576, -98.4], depth: 13 };
  const H = D.HILL = { x1: 859.2, x2: 866, top: -113, yard: [859.2, -138, 886, -113], from: 14, on: 28, off: 92, to: 106, grade: 0.115 };
  // 언덕 높이. 큰길에서 14m 들어간 곳부터 서서히 가팔라져 11.5%로 오르고, 꼭대기 앞마당은 평평하다
  D.hill = function (x, y) {
    if (y > -H.from || x < 838 || x > 905) return 0; const u = -y, a = H.on - H.from, b = H.to - H.off, up = Math.min(u, H.on) - H.from; let h = H.grade * up * up / 2 / a; if (u > H.on) h += H.grade * (Math.min(u, H.off) - H.on); if (u > H.off) { const q = Math.min(u, H.to) - H.off; h += H.grade * (q - q * q / 2 / b); } return h;
  };
  const flat = D.ground; D.ground = (x, y) => flat(x, y) + D.hill(x, y); const walk0 = D.onWalk; D.onWalk = (x, y) => walk0(x, y) && !(D.placed && y < 0 && x > H.x1 && x < H.x2);
  const PARK0 = D.PARK;

  // 시장 좌판: [x0, x1, 북쪽 좌판 깊이, 남쪽 좌판 깊이, 북쪽 물건, 남쪽 물건]
  const STALL = [[442, 448.6, 1.7, 1.5, 'veg', 'fruit'], [452.4, 459, 2.4, 0.8, 'fish', 'box'], [463.6, 470.6, 0.8, 2.4, 'box', 'veg'], [475.4, 481.6, 1.6, 1.6, 'dry', 'cloth'], [486, 493, 2.5, 0.7, 'fruit', 'box'], [498, 505, 0.7, 2.5, 'box', 'fish'], [510, 516.5, 1.7, 1.5, 'cloth', 'dry'], [521.4, 528, 0.8, 2.4, 'box', 'fruit'], [533, 539, 2.2, 0.8, 'veg', 'box']];
  const GAP = [450.5, 461.3, 473, 483.8, 495.5, 507.5, 519, 530.6, 543];
  D.STALLS = STALL;

  const VILLA = { id: 'villa', addr: '중앙로 12', name: '한빛빌딩', kind: '빌라 골목', short: '좁은 골목을 두 번 꺾는다', top: 5, floors: [5, 4, 3, 2, 1, 0], near: '중앙로' };
  const MARKET = { id: 'market', addr: '시장길 8', name: '송현상가', kind: '시장 상가', short: '새벽 장을 준비하는 좌판과 사람 사이를 지난다', top: 3, floors: [3, 2, 1], near: '시장길', wrong: ['시장길 18 송현상가', '시장길 8 송현장여관'] };
  const GOSI = { id: 'gosi', addr: '언덕길 31', name: '푸른고시원', kind: '언덕 위 고시원', short: '차가 세워진 언덕길을 오른다. 멈추면 뒤로 밀린다', top: 4, floors: [4, 3, 2, 1], near: '언덕길', wrong: ['언덕길 13 푸른고시원', '언덕길 31 푸른여관'] };
  D.PLACES = { villa: VILLA, market: MARKET, gosi: GOSI }; D.PLACE_IDS = ['villa', 'market', 'gosi']; D.place = (id) => D.PLACES[id] || VILLA;

  const cache = {};
  D.makeTown = function (id) {
    D.placed = true; const P = D.place(id), C = cache.C ? Object.assign({}, cache.C) : (cache.C = town(), Object.assign({}, cache.C)); C.place = P; D.GOAL = P.id === 'villa' ? 120 : 130; D.LATE = D.GOAL + 40;
    if (P.id === 'villa') { D.PARK = PARK0; return C; } // 길과 안내는 원래 것 그대로
    const at = (x, y) => C.route.near(x, y).s; C.people = [];
    if (P.id === 'market') {
      const my = (M.y1 + M.y2) / 2, nx = 563; D.PARK = [560, -124.5, 566, -113.5]; C.goal = [563, -128]; C.target = C.targets.market;
      C.route = D.path([[0, 30], [0, 9], [6, 3.4], [X - 6, 3.4], [X + 3.4, -5], [X + 3.4, my + 6], [X + 9.5, my], [nx - 5, my], [nx, my - 6], [nx, -119]]);
      C.turns = [{ s: at(2, 6), turn: 1, text: '우회전', road: '중앙로' }, { s: at(X - 1, 0), turn: -1, text: '좌회전', road: '시장사거리', cross: true, far: '시장사거리에서 좌회전입니다.', near: '잠시 후 좌회전입니다. 맞은편 차를 살피세요.' }, { s: at(X + 6, my + 3), turn: 1, text: '우회전', road: '시장길', near: '잠시 후 우회전, 시장 골목입니다.', in: 45 }, { s: at(nx - 2, my - 2), turn: -1, text: '좌회전', road: '상가 앞마당', near: '골목 끝에서 좌회전입니다.', in: 24 }, { s: C.route.len, turn: 2, text: '도착', road: P.name, near: '목적지 부근입니다.', in: 22 }];
      C.left = { x: X, stop: X + K.stop }; C.clear = (c) => c.lane.id[0] === 'N' && c.y > -116 && c.y < -86; C.narrow = (x, y) => y < -90 && x > 434;
      [[570.6, -121.5, 1], [553.6, -120.2], [554.6, -118.4], [553.2, -116.6], [572.6, -117.4], [573.6, -115.8]].forEach(([x, y, w], i) => C.people.push({ x, y, wave: !!w, look: 5 + i * 11, a: w ? Math.PI * 0.6 : Math.atan2(-128 - y, 562 - x) }));
      C.folk = [ // 새벽 장을 준비하는 사람. deaf는 짐을 옮기느라 사이렌만으로는 못 듣는다
        { x: 456, y: -101.6, to: [[448, -102.4], [462, -101.4]], v: 1.0, react: 1.2 }, { x: 467, y: -103.4, to: [[467, -104.6], [466, -101.4]], v: 0.8, react: 0.9 }, { x: 478, y: -102, to: [[472, -102.5], [484, -101.8]], v: 0.9, react: 1.6, cart: true, deaf: true },
        { x: 490, y: -100.6, to: [[496, -101], [484, -101.4]], v: 1.2, react: 0.8 }, { x: 501, y: -103.8, to: [[501, -104.8], [500, -101.8]], v: 0.8, react: 1.1 }, { x: 513, y: -102.2, to: [[508, -102.6], [519, -101.8]], v: 0.9, react: 1.4, cart: true }, { x: 525, y: -103.6, to: [[530, -103.4], [520, -103.2]], v: 1.1, react: 2.2, deaf: true }, { x: 536, y: -100.8, to: [[541, -101], [531, -101.4]], v: 1.0, react: 1 },
      ];
      C.side = GAP.flatMap((x) => [[x, M.y1 + 0.55], [x, M.y2 - 0.55]]); C.nav = [[X, M.y1, M.x1, M.y2], M.yard];
    } else {
      const mx = (H.x1 + H.x2) / 2; D.PARK = [869.5, -128.5, 880.5, -122.5]; C.goal = [873, -138]; C.target = C.targets.gosi;
      C.route = D.path([[0, 30], [0, 9], [6, 3.4], [mx - 6, 3.4], [mx, -4], [mx, -119], [mx + 6, -125.5], [877, -125.5]]);
      C.turns = [{ s: at(2, 6), turn: 1, text: '우회전', road: '중앙로' }, { s: at(X, 3.4), turn: 0, text: '직진', road: '시장사거리', cross: true }, { s: at(mx - 3, 0), turn: -1, text: '좌회전', road: '언덕길', far: '좌회전입니다.', near: '잠시 후 좌회전, 언덕길입니다. 맞은편 차를 살피세요.' }, { s: at(mx + 2, -123), turn: 1, text: '우회전', road: '고시원 앞마당', near: '언덕 끝에서 우회전입니다.', in: 26 }, { s: C.route.len, turn: 2, text: '도착', road: P.name, near: '목적지 부근입니다.', in: 16 }];
      C.left = { x: mx, stop: H.x2 + 6 }; C.clear = (c) => c.lane.id[0] === 'E' && c.x > 846 && c.x < 876; C.narrow = (x, y) => y < -12 && x > 700;
      [[873.4, -131.4, 1], [866.4, -132.6], [867.8, -133.6], [865.2, -131], [882.8, -132.4], [883.6, -130.8]].forEach(([x, y, w], i) => C.people.push({ x, y, wave: !!w, look: 9 + i * 7, a: w ? Math.PI * 0.75 : Math.atan2(-138 - y, 873 - x) }));
      C.nav = [[H.x1, H.yard[1], H.x2, 0], H.yard];
    }
    return C;
  };

  function town() {
    const C = base(), R = D.rng(4471); let S = C.solids; const add = (poly, h, kind, o) => { const s = Object.assign({ poly, h, kind, b: D.bounds(poly) }, o); S.push(s); return s; };
    // 새 길이 지나는 자리의 건물을 자른다. 남은 쪽이 있으면 그만큼만 다시 세운다
    const cut = (x0, y0, x1, y1) => { S = S.flatMap((s) => { const b = s.b; if (b[0] >= x1 || b[2] <= x0 || b[1] >= y1 || b[3] <= y0) return [s]; if (s.kind !== 'house') return []; const out = [], put = (q) => { if (q[2] - q[0] > 3 && q[3] - q[1] > 3) out.push(Object.assign({}, s, { poly: D.rect(...q), b: q })); }; if (s.front === 's' || s.front === 'n') { put([b[0], b[1], Math.min(b[2], x0), b[3]]); put([Math.max(b[0], x1), b[1], b[2], b[3]]); } else { put([b[0], b[1], b[2], Math.min(b[3], y0)]); put([b[0], Math.max(b[1], y1), b[2], b[3]]); } return out; }); };
    cut(H.x1, -30, H.x2, -7.2); cut(X + 7.2, M.y1, X + 30, M.y2); C.lamps = C.lamps.filter(([x, y]) => !(y < 0 && Math.abs(x - 862.6) < 7) && !(x > X && Math.abs(y + 102) < 8)); C.trees = C.trees.filter(([x, y]) => !(y < 0 && Math.abs(x - 862.6) < 9)); S = S.filter((s) => !((s.kind === 'lamp' || s.kind === 'tree') && ((s.b[1] < 0 && Math.abs(s.b[0] - 862.6) < (s.kind === 'tree' ? 9 : 7) && s.b[1] > -9) || (s.kind === 'lamp' && s.b[0] > X && Math.abs(s.b[1] + 102) < 8 && s.b[0] < X + 9))));
    function row(side, a0, a1, front, o) {
      let p = a0; while (p < a1 - 0.01) { let w = R.range(...o.w); if (a1 - p - w < 6) w = a1 - p; const q = p + w, dep = o.dep || 13, h = R.range(...o.h) | 0, P = side === 'n' ? D.rect(p, front, q, front + dep) : side === 's' ? D.rect(p, front - dep, q, front) : side === 'w' ? D.rect(front, p, front + dep, q) : D.rect(front - dep, p, front, q), b = D.bounds(P); let z = 0; if (o.z) for (const y of [b[1], b[3]]) z = Math.max(z, D.hill(862, y)); add(P, h * 3.2 + 0.9, 'house', { floors: h, front: side, shop: !!o.shop, market: !!o.market, z, style: (R() * 6) | 0, seed: (R() * 1e6) | 0 }); p = q; }
    }
    // ---- 시장 골목: 낮은 가게가 두 줄로 마주 본다
    const low = { h: [2, 4], w: [8, 13], shop: true, market: true }; row('s', M.x0 + 13, M.x1, M.y1, low); row('n', M.x0 + 13, 589, M.y2, low); row('e', -142, M.y1 - 13, M.x1, Object.assign({}, low, { h: [2, 5] })); row('w', -142, M.y2, M.yard[2], Object.assign({}, low, { h: [2, 5] }));
    const stall = (x0, x1, y, d, s, goods) => { const y0 = s > 0 ? y : y - d; add(D.rect(x0, y0, x1, y0 + d), goods === 'box' ? 1.1 : 0.95, 'stall', { goods, side: s, wall: y, d }); }; for (const [a, b, n, s, g, h] of STALL) { stall(a, b, M.y1, n, 1, g); stall(a, b, M.y2, s, -1, h); }
    // ---- 언덕길: 다세대 주택. 비탈을 따라 한 채씩 올라앉는다
    const home = { h: [2, 5], w: [8, 12], z: true }; row('e', -152, -23.5, H.x1, home); row('w', H.top, -23.5, H.x2, home); row('n', H.x2 + 13, 899, H.top, home); row('w', -152, H.top, H.yard[2], home);
    C.parked = C.parked.slice(); const wide = H.x2 - H.x1, side = (kind, y, right, room, len, w) => { const off = wide - room - w, x = right ? H.x2 - off - w / 2 : H.x1 + off + w / 2, a = Math.PI / 2 + (R() < 0.5 ? Math.PI : 0); C.parked.push(add(D.box(x, y, a, len / 2, len / 2, w / 2), 1.5, 'parked', { x, y, a, car: kind, len, w, color: (R() * 7) | 0 })); };
    side('sedan', -32, false, 4.1, 4.7, 1.84); side('suv', -49, true, 4.1, 4.6, 1.88); side('van', -66, false, 4.0, 5.1, 1.94); side('small', -71.4, false, 4.2, 3.6, 1.6); side('truck', -89, true, 4.1, 5.1, 1.74);
    C.poles = C.poles.slice(); const pole = (x, y) => { C.poles.push([x, y]); add(D.box(x, y, 0, 0.17, 0.17, 0.17), 8.5, 'pole', { x, y }); }; C.alleyLamps = C.alleyLamps.slice(); [[H.x1 + 0.25, -28.6], [H.x2 - 0.25, -53.4], [H.x1 + 0.25, -74.6], [H.x2 - 0.25, -93], [H.x1 + 0.25, -108], [H.yard[2] - 0.3, -119]].forEach(([x, y]) => { C.alleyLamps.push([x, y]); pole(x, y); });
    // 시장 등은 기둥 없이 가게 벽에 달려 있다
    C.wallLamps = [[439, M.y2, -1], [450.5, M.y1, 1], [461.3, M.y2, -1], [473, M.y1, 1], [483.8, M.y2, -1], [495.5, M.y1, 1], [507.5, M.y2, -1], [519, M.y1, 1], [530.6, M.y2, -1], [543, M.y1, 1], [563, M.y2, -1]];
    C.targets = { villa: C.target, market: add(D.rect(550.6, -142, 575.4, -128), 3 * 3.3 + 0.8, 'target', { floors: 3, front: 's', id: 'market' }), gosi: add(D.rect(861.5, -152, 884.5, -138), 4 * 3.3 + 0.8, 'target', { floors: 4, front: 's', id: 'gosi', z: D.hill(862, -138) }) }; C.target.id = 'villa'; C.target.front = 'n';
    C.solids = S; const G = 20, grid = new Map(); S.forEach((s) => { const [x0, y0, x1, y1] = s.b; for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(y0 / G); j <= Math.floor(y1 / G); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } });
    C.around = function (b, pad) { const out = new Set(); for (let i = Math.floor((b[0] - pad) / G); i <= Math.floor((b[2] + pad) / G); i++) for (let j = Math.floor((b[1] - pad) / G); j <= Math.floor((b[3] + pad) / G); j++) (grid.get(i + ',' + j) || []).forEach((s) => { if (s.b[0] < b[2] + pad && s.b[2] > b[0] - pad && s.b[1] < b[3] + pad && s.b[3] > b[1] - pad) out.add(s); }); return out; };
    return C;
  }
})(globalThis.D = globalThis.D || {});
