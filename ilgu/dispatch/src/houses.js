// 새 도착지의 건물 안: 시장 상가(1~3층)와 고시원(1~4층). 한빛빌딩 도면은 src/rescue/building.js 그대로 쓴다.
// 없는 층은 벽으로 막힌 빈 층으로 둔다. 불, 연기, 사람 규칙은 여섯 층짜리 건물을 바탕으로 짜여 있기 때문이다
(function (D) {
  'use strict';
  const G = globalThis.G, W = G.W, H = G.H, T = G.T, at = G.at, N = W * H;
  const TOILET = ['화장실', 'toilet', 6, 1, 6, 3, [[8, 4]]], EXT = [[25, 4, 0, 1], [40, 20, -1, 0]], HYD = [[13, 4, 0, 1], [38, 23, 0, -1]], OUT = [[22, 27], [23, 27], [0, 13], [0, 14]];
  // 작은 방 여러 개를 한 번에: 번호는 층마다 01호부터 이어 붙인다
  const tiny = (f, l) => { let n = 0; return l.map((q) => typeof q[0] === 'string' ? q : [`${f}${String(++n).padStart(2, '0')}호`, 'bed', q[0], q[1], q[2], q[3], [[q[4], q[5]]]]); };
  const row = (x0, n, y, h, dy, w) => Array.from({ length: n }, (_, i) => [x0 + i * 4, y, w || 3, h, x0 + 1 + i * 4, dy]);

  D.HOUSES = {
    // 시장 상가: 넓은 가게와 창고가 문 여러 개로 이어지고, 천과 상자가 많아 불이 빨리 번진다
    market: {
      fast: 1.15, lost: 260, wide: 38, people: [[1, ['생선 가게', '쌀가게', '반찬 가게', '청과 창고', '분식집'], 4, 6, 1], [2, ['봉제 공방', '원단 창고', '식당가', '상인회 사무실'], 4, 6, 1], [2, ['상인 휴게실'], 1, 2, 0], [3, 'bed', 8, 10, 0], [3, ['휴게실', '공용 주방'], 1, 2, 1]],
      floors: {
        1: {
          halls: [[6, 5, 34, 2], [1, 13, 39, 2], [18, 15, 10, 12], [12, 7, 2, 6], [28, 7, 2, 6], [38, 7, 2, 16], [28, 21, 10, 2]], exits: OUT,
          rooms: [
            ['화장실', 'toilet', 6, 1, 5, 3, [[8, 4]]], ['이불 가게', 'store', 12, 1, 8, 3, [[16, 4]]], ['그릇 가게', 'shop', 26, 1, 6, 3, [[29, 4]]], ['한약방', 'shop', 33, 1, 5, 3, [[35, 4]]], ['신발 가게', 'shop', 39, 1, 6, 3, [[39, 4]]],
            ['정육점', 'shop', 1, 8, 5, 4, [[4, 12]]], ['반찬 가게', 'food', 7, 8, 4, 4, [[8, 12], [9, 7]]], ['건어물 가게', 'store', 15, 8, 5, 4, [[17, 7], [17, 12]]], ['포목점', 'store', 21, 8, 6, 4, [[23, 7], [24, 12]]], ['잡화점', 'shop', 31, 8, 6, 4, [[33, 7], [33, 12]]],
            ['분식집', 'food', 41, 5, 4, 7, [[40, 8]]], ['방앗간', 'machine', 41, 13, 4, 7, [[40, 16]]], ['청과 창고', 'store', 1, 16, 8, 11, [[5, 15]]], ['쌀가게', 'shop', 10, 16, 7, 5, [[13, 15]]], ['관리사무실', 'office', 10, 22, 7, 5, [[17, 24]]],
            ['냉동 창고', 'machine', 29, 16, 8, 4, [[33, 15], [32, 20]]], ['생선 가게', 'food', 29, 24, 10, 3, [[32, 23]]],
          ],
          clutter: [[33, 21, 33, 22], [20, 13, 20, 14]], fires: ['이불 가게', '포목점', '건어물 가게', '청과 창고'],
        },
        2: {
          halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 21, 30, 2], [22, 7, 2, 14]],
          rooms: [
            TOILET, ['상인회 사무실', 'office', 13, 1, 7, 3, [[16, 4]]], ['수선집', 'shop', 26, 1, 8, 3, [[29, 4]]], ['미용실', 'shop', 35, 1, 10, 3, [[38, 4]]],
            ['한복 매장', 'shop', 9, 8, 12, 5, [[14, 7], [21, 10]]], ['원단 창고', 'store', 9, 14, 12, 6, [[8, 16], [14, 20]]], ['식당가', 'food', 25, 8, 12, 6, [[24, 10], [37, 11], [30, 7]]], ['식당가 주방', 'kitchen', 25, 15, 6, 5, [[27, 14], [28, 20]]], ['그릇 창고', 'store', 32, 15, 5, 5, [[37, 17]]],
            ['옷 창고', 'store', 1, 8, 4, 8, [[5, 11]]], ['상인 휴게실', 'lounge', 1, 17, 4, 10, [[5, 20]]], ['방송실', 'office', 41, 5, 4, 7, [[40, 8]]], ['포장재 창고', 'store', 41, 13, 4, 7, [[40, 16]]],
            ['봉제 공방', 'class', 6, 24, 12, 3, [[10, 23]]], ['커튼 가게', 'shop', 19, 24, 9, 3, [[23, 23]]], ['작은 식당', 'food', 29, 24, 10, 3, [[33, 23]]],
          ],
          clutter: [[32, 21, 32, 22], [6, 14, 7, 14]], fires: ['원단 창고', '식당가 주방', '옷 창고', '봉제 공방'],
        },
        3: {
          halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 13, 30, 2], [8, 21, 30, 2]],
          rooms: tiny(3, [
            TOILET, ['세탁실', 'laundry', 13, 1, 7, 3, [[16, 4]]], [26, 1, 4, 3, 27, 4], [31, 1, 3, 3, 32, 4], [35, 1, 3, 3, 36, 4], ['숙소 관리실', 'office', 39, 1, 6, 3, [[39, 4]]],
            ['재고 창고', 'store', 9, 8, 13, 4, [[12, 7], [18, 12]]], ['상인 교육장', 'class', 23, 8, 14, 4, [[28, 7], [33, 12]]],
            ...[9, 14, 19, 24, 29].map((x) => [x, 16, 4, 4, x + 1, 15]), [34, 16, 3, 4, 35, 15],
            ['공용 주방', 'kitchen', 1, 8, 4, 7, [[5, 10]]], ['포장재 창고', 'store', 1, 16, 4, 11, [[5, 19]]], [41, 5, 4, 3, 40, 6], [41, 9, 4, 3, 40, 10], ['휴게실', 'lounge', 41, 13, 4, 7, [[40, 16]]],
            ['천막 창고', 'store', 6, 24, 12, 3, [[10, 23]]], [19, 24, 4, 3, 20, 23], [24, 24, 4, 3, 25, 23], ['탁구장', 'meeting', 29, 24, 10, 3, [[33, 23]]],
          ]),
          descent: [[45, 18, -1, 0], [0, 22, 1, 0]], clutter: [[32, 21, 32, 22], [38, 12, 39, 12]], fires: ['공용 주방', '재고 창고', '포장재 창고', '세탁실'],
        },
      },
    },
    // 고시원: 3층과 4층은 한 사람이 겨우 눕는 방이 다닥다닥 붙어 있고, 안쪽 복도는 한 칸 너비다
    gosi: {
      fast: 1, people: [[1, ['편의점', '코인 세탁방'], 1, 2, 1], [2, ['큰 열람실'], 2, 4, 1], [2, 'bed', 4, 6, 0], [3, 'bed', 8, 11, 0], [4, 'bed', 7, 10, 0], [4, ['휴게실'], 0, 2, 1]],
      floors: {
        1: {
          halls: [[6, 5, 34, 2], [22, 7, 2, 6], [18, 13, 10, 14], [1, 13, 17, 2], [38, 7, 2, 16], [28, 21, 10, 2]], exits: OUT,
          rooms: [
            TOILET, ['공용 창고', 'store', 13, 1, 7, 3, [[16, 4]]], ['세탁소', 'shop', 21, 1, 8, 3, [[23, 4]]], ['도시락 가게', 'food', 30, 1, 15, 3, [[34, 4]]], ['분식집', 'food', 7, 8, 14, 4, [[12, 7], [12, 12]]], ['분식집 주방', 'kitchen', 1, 8, 5, 4, [[4, 12], [6, 10]]],
            ['코인 세탁방', 'laundry', 25, 8, 12, 4, [[24, 9], [31, 7]]], ['피시방', 'class', 29, 14, 8, 6, [[28, 17], [37, 16]]], ['복사 가게', 'office', 41, 5, 4, 7, [[40, 8]]], ['약국', 'shop', 41, 13, 4, 7, [[40, 16]]], ['편의점', 'shop', 29, 24, 10, 3, [[32, 23]]],
            ['카페', 'food', 1, 16, 8, 11, [[5, 15]]], ['관리실', 'office', 10, 16, 7, 5, [[13, 15]]], ['부동산', 'office', 10, 22, 7, 5, [[17, 24]]],
          ],
          clutter: [[33, 21, 33, 22], [9, 13, 9, 14]], fires: ['코인 세탁방', '분식집 주방', '공용 창고', '편의점'],
        },
        2: {
          halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 21, 30, 2], [22, 7, 2, 14], [24, 13, 14, 1]],
          rooms: tiny(2, [
            TOILET, ['휴게실', 'lounge', 13, 1, 7, 3, [[16, 4]]], ['총무실', 'office', 21, 1, 8, 3, [[23, 4]]], [30, 1, 3, 3, 31, 4], [34, 1, 3, 3, 35, 4], ['스터디실', 'meeting', 38, 1, 7, 3, [[39, 4]]],
            ['큰 열람실', 'class', 9, 8, 12, 12, [[8, 12], [21, 10], [14, 20]]], [25, 8, 3, 4, 26, 12], [29, 8, 3, 4, 30, 12], [33, 8, 4, 4, 34, 12], [25, 15, 3, 5, 26, 14], [29, 15, 3, 5, 30, 14], [33, 15, 4, 5, 34, 14],
            ['책 창고', 'store', 1, 8, 4, 7, [[5, 11]]], ['사물함실', 'store', 1, 16, 4, 11, [[5, 19]]], ['탕비실', 'lounge', 41, 5, 4, 7, [[40, 8]]], ['샤워실', 'toilet', 41, 13, 4, 7, [[40, 16]]], ...row(6, 8, 24, 3, 23),
          ]),
          clutter: [[32, 21, 32, 22], [6, 14, 7, 14]], fires: ['책 창고', '탕비실', '휴게실', '사물함실'],
        },
        3: {
          halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 21, 30, 2], [8, 13, 30, 1], [22, 7, 1, 14]],
          rooms: tiny(3, [
            ...row(6, 2, 1, 3, 4), [14, 1, 3, 3, 15, 4], [18, 1, 3, 3, 18, 4], ...row(22, 4, 1, 3, 4), ['공용 주방', 'kitchen', 38, 1, 7, 3, [[39, 4]]],
            ...row(9, 2, 8, 4, 12), [17, 8, 4, 4, 18, 12], [24, 8, 4, 4, 25, 12], [29, 8, 3, 4, 30, 12], [33, 8, 4, 4, 34, 12], ...row(9, 2, 15, 5, 14), [17, 15, 4, 5, 18, 14], [24, 15, 4, 5, 25, 14], [29, 15, 3, 5, 30, 14], [33, 15, 4, 5, 34, 14],
            [1, 8, 4, 3, 5, 9], [1, 12, 4, 3, 5, 13], ['이불 창고', 'store', 1, 16, 4, 3, [[5, 17]]], ['샤워실', 'toilet', 1, 20, 4, 7, [[5, 21]]], [41, 5, 4, 3, 40, 6], [41, 9, 4, 3, 40, 10], ['세탁실', 'laundry', 41, 13, 4, 3, [[40, 14]]], [41, 17, 4, 3, 40, 18], ...row(6, 8, 24, 3, 23),
          ]),
          descent: [[45, 18, -1, 0], [0, 13, 1, 0]], clutter: [[32, 21, 32, 22], [33, 5, 33, 6]], fires: ['공용 주방', '이불 창고', '세탁실'],
        },
        4: {
          halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 21, 30, 2], [15, 7, 1, 14], [30, 7, 1, 14]],
          rooms: tiny(4, [
            ...row(6, 2, 1, 3, 4), [14, 1, 3, 3, 15, 4], [18, 1, 3, 3, 18, 4], ...row(22, 4, 1, 3, 4), ['공용 주방', 'kitchen', 38, 1, 7, 3, [[39, 4]]],
            [9, 8, 5, 3, 14, 9], [9, 12, 5, 3, 14, 13], ['이불 창고', 'store', 9, 16, 5, 4, [[14, 17]]], ['휴게실', 'lounge', 17, 8, 5, 7, [[16, 11]]], [17, 16, 5, 4, 16, 17], [24, 8, 5, 3, 29, 9], [24, 12, 5, 3, 29, 13], ['세탁실', 'laundry', 24, 16, 5, 4, [[29, 17]]], [32, 8, 5, 3, 31, 9], [32, 12, 5, 3, 31, 13], [32, 16, 5, 4, 31, 17],
            [1, 8, 4, 3, 5, 9], [1, 12, 4, 3, 5, 13], ['안쪽 창고', 'store', 1, 16, 4, 11, [[5, 19]]], [41, 5, 4, 3, 40, 6], [41, 9, 4, 3, 40, 10], ['샤워실', 'toilet', 41, 13, 4, 7, [[40, 16]]], ...row(6, 8, 24, 3, 23),
          ]),
          descent: [[45, 10, -1, 0], [0, 13, 1, 0]], clutter: [[32, 21, 32, 22], [38, 12, 39, 12]], fires: ['공용 주방', '이불 창고', '휴게실', '세탁실'],
        },
      },
    },
  };
  D.floorsOf = (id) => { const h = D.HOUSES[id]; return h ? Object.keys(h.floors).map(Number) : [0, 1, 2, 3, 4, 5]; };

  // 방 종류마다 놓는 가구: [종류, 가로, 세로, 개수(넓이에 비례하면 r), 벽에 붙이는지]
  const DRESS = {
    office: [['desk', 2, 1, 'r12', 0], ['cabinet', 1, 1, 'r14', 1], ['plant', 1, 1, 1, 1]], meeting: [['table', 3, 2, 'r40', 0], ['cabinet', 1, 1, 1, 1]], class: [['desk', 2, 1, 'r9', 0], ['shelf', 2, 1, 1, 1]],
    store: [['shelf', 2, 1, 'r12', 1], ['boxes', 1, 1, 'r9', 1], ['boxes', 1, 1, 'r24', 0]], machine: [['tank', 2, 2, 'r30', 1], ['cabinet', 1, 1, 'r20', 1]], lounge: [['sofa', 2, 1, 1, 1], ['table', 2, 1, 'r30', 0], ['fridge', 1, 1, 1, 1], ['plant', 1, 1, 1, 1]],
    toilet: [['toilet', 1, 1, 'r7', 1], ['sink', 1, 1, 'r12', 1]], laundry: [['washer', 1, 1, 'r6', 1], ['shelf', 2, 1, 1, 1]], shop: [['shelf', 2, 1, 'r8', 1], ['counter', 2, 1, 1, 0], ['boxes', 1, 1, 'r20', 1]], food: [['table', 2, 1, 'r9', 0], ['counter', 2, 1, 1, 1], ['fridge', 1, 1, 1, 1]],
    kitchen: [['stove', 2, 1, 1, 1], ['sink', 1, 1, 2, 1], ['fridge', 1, 1, 1, 1], ['table', 2, 1, 1, 0]], bed: [['bed', 1, 2, 1, 1], ['desk', 1, 1, 1, 1], ['cabinet', 1, 1, 'r14', 1]],
  };
  // 방 안의 빈칸이 모두 이어져 있는지. 문 앞은 비워 두므로 문까지도 이어진다
  function whole(F, r) {
    const free = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!F.solid[at(x, y)]) free.push(at(x, y)); if (!free.length) return false;
    const seen = new Set([free[0]]), q = [free[0]]; while (q.length) { const k = q.pop(), x = k % W, y = k / W | 0; G.DIR.forEach(([i, j]) => { const X = x + i, Y = y + j, n = at(X, Y); if (X >= r.x && Y >= r.y && X < r.x + r.w && Y < r.y + r.h && !F.solid[n] && !seen.has(n)) { seen.add(n); q.push(n); } }); } return seen.size === free.length;
  }
  // 통로유도등: 두 칸 복도가 만나는 모퉁이 바닥과, 긴 복도의 벽. 화살표는 가까운 피난구 쪽
  function guides(F, f) {
    const hall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && F.t[at(x, y)] === T.FLOOR && F.room[at(x, y)] === 0, M = new Int16Array(N).fill(-1), q = [], o = [];
    (f === 1 ? F.exits : F.doors.filter((d) => d.kind === 'fire').map((d) => [d.x, d.y])).forEach(([x, y]) => { M[at(x, y)] = 0; q.push([x, y]); }); for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; G.DIR.forEach(([a, b]) => { if (hall(x + a, y + b) && M[at(x + a, y + b)] < 0) { M[at(x + a, y + b)] = M[at(x, y)] + 1; q.push([x + a, y + b]); } }); }
    F.dist = M; const way = (x, y) => { let best = null, v = M[at(x, y)]; G.DIR.forEach(([a, b]) => { const m = M[at(x + a, y + b)]; if (x + a >= 0 && m >= 0 && m < v) { v = m; best = [a, b]; } }); return best; }, near = (x, y, d) => o.some((g) => G.dist(g.cx, g.cy, x, y) < d);
    const wall = (x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([a, b]) => F.t[at(x + a, y + b)] === T.WALL && ![...F.doors, ...F.hydrants, ...F.ext, F.plan0].some((d) => G.dist(d.x, d.y, x + a, y + b) < 2)), add = (x, y, floor) => { const d = way(x, y), w = floor ? [0, 0] : wall(x, y); if (!d || !w) return; o.push({ id: 'guide' + f + '-' + o.length, f, x, y, cx: x + 0.5 + w[0] * 0.8 + (floor ? 0.5 : 0), cy: y + 0.5 + w[1] * 0.8 + (floor ? 0.5 : 0), dx: d[0], dy: d[1], nx: w[0], ny: w[1], two: null, floor, far: [M[at(x, y)], M[at(x, y)]] }); };
    for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) { if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => hall(x + a, y + b))) continue; const h = hall(x - 1, y) || hall(x + 2, y), v = hall(x, y - 1) || hall(x, y + 2), c = [[-1, -1], [2, -1], [-1, 2], [2, 2]].filter(([a, b]) => !hall(x + a, y + b)).length; if (h && v && c >= 3 && !near(x + 1, y + 1, 5) && !(f === 1 && y > 18 && x > 16 && x < 28)) add(x, y, true); }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (hall(x, y) && !near(x + 0.5, y + 0.5, 11) && M[at(x, y)] > 5) add(x, y, false); return o;
  }

  function build(id) {
    const rnd = G.rng(id === 'market' ? 20261226 : 20261227), house = D.HOUSES[id], floors = [];
    for (let f = 0; f < 6; f++) {
      const p = house.floors[f] || { halls: [], rooms: [], clutter: [], fires: [] }, t = new Uint8Array(N), room = new Int16Array(N).fill(-1), solid = new Uint8Array(N), F = { f, t, room, solid, none: !house.floors[f], rooms: [], doors: [], items: [], hydrants: [], ext: [], descent: [], guides: [], exits: p.exits || [], plan: p };
      floors.push(F); F.rooms.push({ id: 0, name: '복도', type: 'hall' }); if (F.none) continue; const carve = (x, y, w, h, v, r) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { t[at(i, j)] = v; room[at(i, j)] = r; } };
      p.halls.forEach((h) => carve(...h, T.FLOOR, 0));
      G.STAIRS.forEach((s) => { const r = F.rooms.length; F.rooms.push({ id: r, name: '계단 ' + s.id, type: 'stair', x: s.x, y: s.y, w: s.w, h: s.h }); carve(s.x, s.y, s.w, s.h, T.FLOOR, r); if (house.floors[f + 1]) carve(...s.up, 2, 3, T.UP, r); else carve(...s.up, 2, 3, T.WALL, -1); if (house.floors[f - 1]) carve(...s.down, 2, 3, T.DOWN, r); else carve(...s.down, 2, 3, T.WALL, -1); t[at(...s.door)] = T.DOOR; F.doors.push({ f, x: s.door[0], y: s.door[1], kind: 'fire', stair: s.id, open: false, propped: false }); });
      if (id === 'market') { carve(21, 1, 4, 3, T.LIFT, -1); t[at(22, 4)] = t[at(23, 4)] = T.LIFT; }
      p.rooms.forEach(([name, type, x, y, w, h, doors]) => { const r = F.rooms.length; F.rooms.push({ id: r, name, type, x, y, w, h, doors }); carve(x, y, w, h, T.FLOOR, r); doors.forEach(([X, Y]) => { t[at(X, Y)] = T.DOOR; F.doors.push({ f, x: X, y: Y, kind: 'wood', open: false, burn: 0 }); }); });
      F.exits.forEach(([x, y]) => { t[at(x, y)] = T.EXIT; }); const item = (l, kind) => l.map(([x, y, nx, ny], i) => ({ kind, id: kind + f + '-' + i, f, x, y, nx, ny, ax: x + nx, ay: y + ny })); F.hydrants = item(HYD, 'hydrant'); F.ext = item(EXT, 'ext'); F.descent = item(p.descent || [], 'descent'); F.plan0 = { kind: 'plan', f, x: 20, y: 4, nx: 0, ny: 1, ax: 20, ay: 5 }; F.guides = guides(F, f);
      const keep = new Uint8Array(N); F.doors.forEach((d) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) keep[at(G.clamp(d.x + i, 0, W - 1), G.clamp(d.y + j, 0, H - 1))] = 1; }); F.descent.forEach((d) => { for (let i = 0; i < 2; i++) keep[at(d.ax + d.nx * i, d.ay)] = 1; });
      const put = (r, kind, w, h, x, y) => { const c = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const k = at(i, j); if (i < r.x || j < r.y || i >= r.x + r.w || j >= r.y + r.h || solid[k] || keep[k] || t[k] !== T.FLOOR) return false; c.push(k); } c.forEach((k) => { solid[k] = 1; }); if (!whole(F, r)) { c.forEach((k) => { solid[k] = 0; }); return false; }
        const turn = y === r.y ? 0 : x + w === r.x + r.w && h >= w ? 1 : y + h === r.y + r.h ? 2 : x === r.x ? 3 : 0; F.items.push({ kind, x, y, w, h, room: r.id, v: rnd.int(1000), turn: kind === 'bed' && h > w ? (y + h === r.y + r.h && y !== r.y ? 2 : 0) : turn, food: r.type === 'food', book: r.type === 'class' || r.type === 'office', bed: r.type === 'bed' || /이불|포목|원단|옷/.test(r.name) }); return true; };
      F.rooms.forEach((r) => (DRESS[r.type] || []).forEach(([kind, w, h, n, wall]) => { let left = typeof n === 'string' ? Math.max(1, Math.round(r.w * r.h / +n.slice(1))) : n; for (let tries = 0; left > 0 && tries < 60; tries++) { const turn = w !== h && rnd() < 0.5, a = turn ? h : w, b = turn ? w : h; let x = r.x + rnd.int(Math.max(1, r.w - a + 1)), y = r.y + rnd.int(Math.max(1, r.h - b + 1)); if (wall) { const s = rnd.int(4); if (s === 0) y = r.y; else if (s === 1) y = r.y + r.h - b; else if (s === 2) x = r.x; else x = r.x + r.w - a; } if (put(r, kind, a, b, x, y)) left--; } }));
    }
    const home = { f: 1, x: 22.5, y: 24.5, bed: { x: 22, y: 24 }, name: '1층 입구' }; return G.addYard({ floors, receiver: { f: 1, x: 11, y: 22 }, homes: { evac: home, owner: home } });
  }
  // 경종 규칙의 newGame이 만드는 것과 같은 모양의 판을, 위반 없이 만든다
  D.newHouse = function (seed, id) {
    const B = build(id), house = D.HOUSES[id], home = B.homes.evac, pr = G.rng(seed + 7703), S = {
      seed, rnd: G.rng(seed), B, role: 'evac', practice: false, phase: 'day', t: 0, dayLeft: 0, nt: 0, floors: B.floors.map(() => ({ smoke: new Float32Array(N), next: new Float32Array(N), fire: new Float32Array(N), fuel: new Float32Array(N), wet: new Float32Array(N), hot: new Float32Array(N), block: new Uint8Array(N) })),
      viol: [], npcs: [], detected: [], ev: [], msg: [], tool: null, taken: {}, hold: null, trans: null, visited: new Set(), lines: [], home, p: { f: home.f, x: home.x, y: home.y, a: Math.PI / 2, air: 100, crouch: false, moving: false, step: 0, burn: 0 },
      log: { woke: 0, receiver: null, seenFire: null, call: null, callRight: false, broadcast: null, sprayed: 0, cleared: 0, clearTime: 0, saved: 0, doorsShut: 0, descent: false }, alarm: { at: null, bell: true, on: false, cast: true, broadcast: false }, brigadeAt: null, brigade: false, power: true, field: null, fieldT: 0, acc: 0, lock: null, scene: ['calm'], doorShut: false, origin: [1, house.floors[1].fires[0]],
    };
    B.floors.forEach((F, f) => { const fu = S.floors[f].fuel; for (let k = 0; k < N; k++) if (F.t[k] === T.FLOOR) { const r = F.rooms[F.room[k]]; fu[k] = r.type === 'stair' ? 0 : r.type === 'hall' ? 0.1 : 0.24; } F.items.forEach((i) => { for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) fu[at(x, y)] = G.FUEL[i.kind] || 0.15; }); });
    let who = 0; const add = (f, name, awake) => {
      const F = B.floors[f], r = F.rooms.find((q) => q.name === name), c = G.freeCells(F, r).filter(([x, y]) => !S.npcs.some((n) => n.f === f && G.dist(n.x, n.y, x + 0.5, y + 0.5) < 1.2)); if (!c.length) return; const [x, y] = pr.pick(c), deep = !awake && pr() < 0.07, u = pr(), jolt = (u < 0.45 ? 5 : u < 0.8 ? 10 : u < 0.95 ? 16 : 30) + pr.range(-1.3, 1.3), n = { id: S.npcs.length, f, x: x + 0.5, y: y + 0.5, a: pr() * 6.28, room: name, look: who++, state: 'sleep', awake: !!awake, wait: awake ? pr.range(2, 20) : Math.min(170, 7 - Math.log(1 - pr.range(0, 0.995)) * 40), deep, lost: !deep && pr() < 0.14, air: 100, step: 0, speed: pr.range(3, 4.3) };
      if (!awake) n.loud = Math.max(1, n.wait / jolt); S.npcs.push(n);
    };
    house.people.forEach(([f, names, lo, hi, awake]) => { const n = lo + pr.int(hi - lo + 1), beds = names === 'bed' ? pr.shuffle(B.floors[f].rooms.filter((r) => r.type === 'bed').map((r) => r.name)) : null; for (let i = 0; i < n; i++) add(f, beds ? beds[i % beds.length] : pr.pick(names), awake); });
    return S;
  };
})(globalThis.D = globalThis.D || {});
