// 도시 도면: 큰길(중앙로) 하나, 신호 교차로 하나, 교차 도로에서 들어가는 빌라 골목 하나. 그림은 없고 치수만 있다
// 처음에는 fire-dispatch/src/city.js를 복사해 썼다. 사거리를 가깝게 당기고 골목을 더 꺾으면서 이 폴더 것이 되었다
(function (D) {
  'use strict';
  const K = D.K = {
    lane: 3.25, half: 7, walk: 10.5,        // 큰길: 한쪽 두 차로, 차도 끝 7m, 건물 앞줄 10.5m
    x0: -230, x1: 640, cross: 200, cy: 250, // 큰길의 양 끝, 교차로 자리, 교차 도로 끝
    stop: 14.5,                              // 교차로 한가운데에서 정지선까지
  };
  // 골목 벽 자리. 교차 도로에서 동쪽으로 들어가(e1~e2) 남, 동, 남으로 꺾는다. 벽과 벽 사이는 6.2m, 마지막 길은 6.8m
  const A = D.ALLEY = { x0: K.cross + K.walk, e1: 64, e2: 70.2, x1: 252, x2: 258.2, y1: 112.2, y2: 118.4, x3: 304.7, x4: 311.5, yard: [296.1, 165.6, 319.6, 181.6] }, DX = A.x1 - 696.9, DY = A.y1 - 58.6; // DX, DY: 골목 안 물건을 옛 도면에서 옮긴 만큼

  // 방지턱: 가운데 자리, 넘어가는 방향, 길이, 높이, 반폭, 부드럽게 넘을 수 있는 빠르기(km/h)
  D.BUMPS = [
    { x: 104, y: 0, a: 0, len: 3.6, h: 0.1, half: 6.6, soft: 30, main: true }, { x: 300, y: 0, a: 0, len: 3.6, h: 0.1, half: 6.6, soft: 30, main: true },
    { x: 700 + DX, y: 39 + DY, a: Math.PI / 2, len: 2, h: 0.075, half: 3.1, soft: 14 }, { x: 753 + DX, y: 97 + DY, a: Math.PI / 2, len: 2, h: 0.075, half: 3.4, soft: 14 },
  ];
  D.bumpAt = (x, y) => D.BUMPS.find((b) => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return Math.abs(dx * c + dy * s) < b.len / 2 && Math.abs(-dx * s + dy * c) < b.half; });
  D.ground = (x, y) => { const b = D.bumpAt(x, y); if (!b) return 0; const u = ((x - b.x) * Math.cos(b.a) + (y - b.y) * Math.sin(b.a)) / (b.len / 2); return b.h * (1 - u * u); };
  // 소방차가 설 노란 칸 (불난 건물 바로 앞, 6m x 11m)
  D.PARK = [750 + DX, 115 + DY, 756 + DX, 126 + DY];

  D.makeCity = function () {
    const R = D.rng(1190), solids = [], C = { solids, lamps: [], trees: [], parked: [], poles: [], people: [] };
    const add = (poly, h, kind, o) => { const s = Object.assign({ poly, h, kind, b: D.bounds(poly) }, o); solids.push(s); return s; };

    // ---- 건물 줄: 앞면 선을 따라 폭이 다른 건물을 세운다
    // side: 앞면이 보는 쪽 (n, s, e, w). cut은 모서리를 잘라 낼 자리
    function row(side, a0, a1, front, o) {
      o = o || {}; let p = a0;
      while (p < a1 - 0.01) {
        let w = R.range(...(o.w || [9, 17])); if (a1 - p - w < 7) w = a1 - p; const q = p + w, dep = o.dep || 13;
        const g = o.gap ? R.range(0, o.gap) : 0, h = (o.h ? R.range(...o.h) : R.range(2, 6)) | 0;
        let P = side === 'n' ? D.rect(p, front, q - g, front + dep) : side === 's' ? D.rect(p, front - dep, q - g, front) : side === 'w' ? D.rect(front, p, front + dep, q - g) : D.rect(front - dep, p, front, q - g);
        (o.cut || []).forEach(([cx, cy, r]) => { P = chamfer(P, cx, cy, r); });
        add(P, h * 3.2 + 0.9, 'house', { floors: h, front: side, shop: !!o.shop, style: (R() * 6) | 0, seed: (R() * 1e6) | 0 });
        p = q;
      }
    }
    function chamfer(P, cx, cy, r) {
      const i = P.findIndex(([x, y]) => Math.abs(x - cx) < 0.02 && Math.abs(y - cy) < 0.02); if (i < 0) return P;
      const cutTo = ([x, y]) => { const d = Math.hypot(x - cx, y - cy); return [cx + (x - cx) / d * r, cy + (y - cy) / d * r]; }, n = P.length;
      return [...P.slice(0, i), cutTo(P[(i + n - 1) % n]), cutTo(P[(i + 1) % n]), ...P.slice(i + 1)];
    }

    const W = K.walk, X = K.cross, tall = { shop: true, h: [3, 9] };
    row('s', K.x0, X - W, -W, tall); row('s', X + W, K.x1, -W, tall);
    row('n', K.x0, -13, W, tall); row('n', 13, X - W, W, tall);
    row('n', X + W, K.x1, W, tall);
    for (const [y0, y1] of [[-K.cy, -W - 13], [W + 13, K.cy]]) { row('e', y0, y1, X - W, { h: [2, 7], shop: true }); if (y0 < 0) row('w', y0, y1, X + W, { h: [2, 7], shop: true }); }
    row('w', W + 13, A.e1, X + W, { h: [2, 7], shop: true, cut: [[X + W, A.e1, 3]] }); row('w', A.e2, K.cy, X + W, { h: [2, 7], shop: true, cut: [[X + W, A.e2, 2]] });
    // 골목: 낮은 빌라와 주택
    const low = { h: [2, 5], w: [8, 13] };
    row('s', A.x0 + 13, A.x2 + 13, A.e1, low); row('n', A.x0 + 13, A.x1, A.e2, Object.assign({ cut: [[A.x1, A.e2, 4]] }, low));
    row('e', A.e2 + 13, A.y2, A.x1, low); row('w', A.e1, A.y1, A.x2, Object.assign({ cut: [[A.x2, A.y1, 4]] }, low));
    // 마지막 코너 바깥쪽 벽은 0.8m 물러나 있다. 크게 돌 때 뒤꽁무니가 바깥으로 밀려나기 때문이다
    const bx = A.x3 - 18, by = A.y1 - 0.8; row('s', A.x2 + 13, bx, A.y1, low); row('s', bx, A.x4 + 13, by, low);
    row('n', A.x1 - 13, A.x3, A.y2, Object.assign({ cut: [[A.x3, A.y2, 3.2]] }, low));
    row('e', A.y2 + 13, A.yard[1], A.x3, low);
    row('w', by, A.yard[1], A.x4, low);
    row('e', A.yard[1], 146 + DY, A.yard[0], low); row('w', A.yard[1], 146 + DY, A.yard[2], low);
    // 불난 건물과 소방서
    C.target = add(D.rect(741.2 + DX, 128 + DY, 764.2 + DX, 142 + DY), 5 * 3.3 + 0.8, 'target', { floors: 5 });
    D.STATION.drive.forEach((b) => add(D.rect(...b), 9, 'station'));


    // ---- 골목에 세워 둔 차. 가장 좁은 곳도 4m가 남는다. 소방차 진입로로 흔히 말하는 최소 폭과 같다 (소방차 폭 2.5m)
    const side = (kind, along, wall, dir, vertical, len, w, room) => {
      const left = room || 4, off = 6.2 - left - w, c = wall + dir * (off + w / 2), x = vertical ? c : along, y = vertical ? along : c;
      const a = (vertical ? Math.PI / 2 : 0) + (R() < 0.5 ? Math.PI : 0), poly = D.box(x, y, a, len / 2, len / 2, w / 2);
      C.parked.push(add(poly, 1.5, 'parked', { x, y, a, car: kind, len, w, color: (R() * 7) | 0 }));
    };
    side('sedan', 34 + DY, A.x1, 1, true, 4.6, 1.82);
    side('small', 49 + DY, A.x2, -1, true, 3.6, 1.6, 4.2);
    side('van', 718.5 + DX, A.y2, -1, false, 5.1, 1.94); // 여기서부터 마지막 코너까지는 비워 둔다. 벽에 붙어 크게 돌 자리다
    side('sedan', 84 + DY, A.x4, -1, true, 4.6, 1.82); side('truck', 89.9 + DY, A.x4, -1, true, 5.1, 1.74);
    side('small', 105 + DY, A.x3, 1, true, 3.6, 1.6, 4.2);
    // 전봇대: 벽에 붙어 있어도 폭을 먹는다
    const pole = (x, y) => { C.poles.push([x, y]); add(D.box(x, y, 0, 0.17, 0.17, 0.17), 8.5, 'pole', { x, y }); };
    // 세워 둔 차와 같은 쪽에만 세운다. 마주 보면 틈이 4m보다 좁아진다
    C.alleyLamps = [[228, A.e1 + 0.25, 0, 1], [A.x1 + 0.25, 37.6 + DY, 1, 0], [A.x2 - 0.25, 52.4 + DY, -1, 0], [722.4 + DX, A.y2 - 0.25, 0, -1], [A.x4 - 0.25, 80.6 + DY, -1, 0], [A.x3 + 0.25, 107.8 + DY, 1, 0]]; /* 자리와 등이 뻗은 쪽 */ C.alleyLamps.forEach(([x, y]) => pole(x, y));

    // ---- 가로등과 가로수 (보도 위)
    for (let x = K.x0 + 20; x < K.x1; x += 34) {
      [1, -1].forEach((s) => {
        const px = x + (s < 0 ? 17 : 0); if (Math.abs(px - X) < 19 || (s > 0 && Math.abs(px) < 18)) return;
        C.lamps.push([px, s * 7.7, s]); add(D.box(px, s * 7.7, 0, 0.12, 0.12, 0.12), 8, 'lamp');
      });
      [1, -1].forEach((s) => {
        const px = x + 11 + (s < 0 ? 17 : 0); if (Math.abs(px - X) < 21 || (s > 0 && Math.abs(px) < 20)) return;
        C.trees.push([px, s * 7.9, R.range(0.85, 1.2)]); add(D.box(px, s * 7.9, 0, 0.16, 0.16, 0.16), 5, 'tree');
      });
    }
    for (let y = -K.cy + 14; y < K.cy; y += 34) if (Math.abs(y) > 24) { C.lamps.push([X - 7.7, y, 'e']); if (y + 15 < A.e1 - 3 || y + 15 > A.e2 + 3) C.lamps.push([X + 7.7, y + 15, 'w']); }

    // ---- 큰길 방지턱 앞의 표지판
    C.signs = [[75.5, 7.75, 0], [266, 7.75, 0], [138, -7.75, 1], [334, -7.75, 1]]; C.signs.forEach(([x, y]) => add(D.box(x, y, 0, 0.06, 0.06, 0.06), 3, 'sign'));

    // ---- 불난 건물 앞마당의 사람들. 소방차가 설 자리는 비켜 서 있다. wave는 손을 흔들어 부르는 신고자
    [[759.4, 116.5, 1], [743.6, 114.6], [744.6, 116.2], [743.2, 118.4], [761.4, 114.4], [762.4, 115.6]].forEach(([x, y, wave], i) => C.people.push({ x: x + DX, y: y + DY, wave: !!wave, look: 7 + i * 13, a: wave ? -Math.PI * 0.7 : Math.atan2(128 - y, 752 - x) }));

    // ---- 차가 다니는 길. 오른쪽 통행. stop은 앞범퍼가 설 자리
    const L = K.lane, lanes = C.lanes = {}, lane = (id, pts, axis, stop, o) => { lanes[id] = Object.assign(D.path(pts), { id, axis, stop }, o); };
    const c1 = 1.75, c2 = 4.95, sE = X - K.stop - K.x0, sW = K.x1 - X - K.stop, sS = K.cy - K.stop;
    lane('E1', [[K.x0, c1], [K.x1, c1]], 'main', sE, { inner: true, right: 'E2' }); lane('E2', [[K.x0, c2], [K.x1, c2]], 'main', sE);
    lane('W1', [[K.x1, -c1], [K.x0, -c1]], 'main', sW, { inner: true, right: 'W2' }); lane('W2', [[K.x1, -c2], [K.x0, -c2]], 'main', sW);
    lane('S1', [[X - c1, -K.cy], [X - c1, K.cy]], 'cross', sS, { inner: true, right: 'S2' }); lane('S2', [[X - c2, -K.cy], [X - c2, K.cy]], 'cross', sS);
    lane('N1', [[X + c1, K.cy], [X + c1, -K.cy]], 'cross', sS, { inner: true, right: 'N2' }); lane('N2', [[X + c2, K.cy], [X + c2, -K.cy]], 'cross', sS);
    const turn = (from, cx, cy, a0, to) => { const r = 4, q = []; for (let i = 0; i <= 6; i++) { const a = a0 + Math.PI / 2 * i / 6; q.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return [from, ...q, to]; };
    lane('E2R', turn([K.x0, c2], X - c2 - 4, c2 + 4, -Math.PI / 2, [X - c2, K.cy]), 'main', sE, { turn: true });
    lane('W2R', turn([K.x1, -c2], X + c2 + 4, -c2 - 4, Math.PI / 2, [X + c2, -K.cy]), 'main', sW, { turn: true });
    lane('S2R', turn([X - c2, -K.cy], X - c2 - 4, -c2 - 4, 0, [K.x0, -c2]), 'cross', sS, { turn: true });
    lane('N2R', turn([X + c2, K.cy], X + c2 + 4, c2 + 4, Math.PI, [K.x1, c2]), 'cross', sS, { turn: true });

    // ---- 내비게이션 길과 안내할 곳
    const mx = (A.x1 + A.x2) / 2, my = (A.y1 + A.y2) / 2, nx = (A.x3 + A.x4) / 2, ey = (A.e1 + A.e2) / 2;
    C.route = D.path([[0, 30], [0, 9], [6, 3.4], [X - 9.4, 3.4], [X - 3.4, 9.4], [X - 3.4, ey - 6], [X + 3, ey], [mx - 3, ey], [mx, ey + 3], [mx, my - 3], [mx + 3, my], [nx - 3, my], [nx, my + 3], [nx, 120 + DY]]);
    const at = (x, y) => C.route.near(x, y).s;
    C.turns = [
      { s: at(2, 6), turn: 1, text: '우회전', road: '중앙로' }, { s: at(X - 6, 6), turn: 1, text: '우회전', road: '시장사거리', cross: true, far: '우회전입니다.' },
      { s: at(X - 1, ey - 2), turn: -1, text: '좌회전', road: '중앙로12길', near: '잠시 후 좌회전입니다. 맞은편 차를 살피세요.', in: 45 }, { s: at(mx - 1, ey + 1), turn: 1, text: '우회전', road: '골목 안', near: '골목 끝에서 우회전입니다.', in: 24 }, { s: at(mx + 1, my - 1), turn: -1, text: '좌회전', road: '골목 안', near: '골목 끝에서 좌회전입니다.', in: 24 },
      { s: at(nx - 1, my + 1), turn: 1, text: '우회전', road: '골목 안', near: '골목 끝에서 우회전입니다.', in: 24 }, { s: C.route.len, turn: 2, text: '도착', road: '한빛빌딩', near: '목적지 부근입니다.', in: 34 },
    ];
    C.start = D.STATION.truck;

    // ---- 가까운 것만 부딪힘을 보도록 칸에 나눠 담기
    const G = 20, grid = new Map(); solids.forEach((s) => { const [x0, y0, x1, y1] = s.b; for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(y0 / G); j <= Math.floor(y1 / G); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } });
    C.around = function (b, pad) {
      const out = new Set(); for (let i = Math.floor((b[0] - pad) / G); i <= Math.floor((b[2] + pad) / G); i++) for (let j = Math.floor((b[1] - pad) / G); j <= Math.floor((b[3] + pad) / G); j++) (grid.get(i + ',' + j) || []).forEach((s) => { if (s.b[0] < b[2] + pad && s.b[2] > b[0] - pad && s.b[1] < b[3] + pad && s.b[3] > b[1] - pad) out.add(s); });
      return out;
    };
    return C;
  };
  // 보도 위인가 (연석을 넘으면 덜컹거린다)
  D.onWalk = (x, y) => { const X = K.cross, main = Math.abs(y) > K.half && Math.abs(y) < K.walk && Math.abs(x - X) > K.half; return main && !(y > 0 && (Math.abs(x) < 9)); };
})(globalThis.D = globalThis.D || {});
