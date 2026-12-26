// 복사본: fire-dispatch/src/rescue/building.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 복사본: fire-escape/src/building.js (tools/copy-rules.js가 만든다. 여기서 고치지 말 것)
// 건물 도면: 지하 1층 ~ 지상 5층. 구조와 가구는 언제나 같고, 위반과 불만 판마다 바뀐다
(function (G) {
  'use strict';
  const W = 46, H = 28;
  const T = { WALL: 0, FLOOR: 1, DOOR: 2, UP: 3, DOWN: 4, LIFT: 5, EXIT: 6 };
  G.W = W; G.H = H; G.T = T;
  G.at = (x, y) => y * W + x;
  G.FLOOR_NAME = ['지하 1층', '1층', '2층', '3층', '4층', '5층'];
  G.STAIRS = [
    { id: 'A', x: 1, y: 1, w: 4, h: 6, door: [5, 5], up: [1, 1], down: [3, 1], land: 4.6 },
    { id: 'B', x: 41, y: 21, w: 4, h: 6, door: [40, 22], up: [41, 24], down: [43, 24], land: 23.4 },
  ];

  // 옥내소화전 배관: 수직으로 올라가므로 어느 층이든 같은 벽 자리다. [x, y, {층: 함이 바라보는 쪽}]
  const U = [0, -1], D = [0, 1], L = [-1, 0], R = [1, 0];
  const PIPES = [
    [13, 4, { 0: D, 1: D, 2: D, 3: D, 4: D, 5: D }], [38, 23, { 0: U, 1: U, 2: U, 3: U, 4: U, 5: U }],
    [16, 15, { 0: U, 1: U, 2: U, 5: U }], [17, 20, { 2: D, 3: D, 4: D }], [23, 7, { 0: R, 2: U, 3: U, 4: U }], [28, 7, { 1: L, 5: U }],
  ];

  // 방: [이름, 종류, x, y, 가로, 세로, [문들]]   복도: [x, y, 가로, 세로]
  const PLAN = [
    { // 지하 1층
      halls: [[6, 5, 20, 2], [24, 7, 2, 16], [26, 21, 14, 2], [8, 13, 16, 2]],
      rooms: [
        ['청소도구실', 'store', 6, 1, 7, 3, [[9, 4]]], ['방재창고', 'store', 14, 1, 6, 3, [[16, 4]]],
        ['당직실', 'control', 27, 1, 9, 6, [[26, 5]]], ['소화펌프실', 'machine', 37, 1, 8, 6, [[40, 7]]], ['기계실', 'machine', 27, 8, 18, 4, [[26, 9]]], ['전기실', 'electric', 27, 13, 12, 7, [[26, 16]]],
        ['발전기실', 'machine', 40, 13, 5, 7, [[39, 16]]], ['공용 창고', 'store', 8, 8, 15, 4, [[15, 7]]],
        ['휴게실', 'lounge', 1, 8, 6, 7, [[7, 13]]], ['식자재 창고', 'store', 1, 16, 10, 11, [[9, 15]]],
        ['입주사 창고', 'store', 12, 16, 11, 11, [[23, 19]]], ['분리수거장', 'store', 24, 24, 15, 3, [[30, 23]]],
      ],
      ext: [[25, 4, 0, 1], [30, 20, 0, 1]],
      clutter: [[34, 21, 34, 22], [24, 11, 25, 11], [14, 13, 14, 14]], fires: ['전기실', '입주사 창고', '분리수거장', '공용 창고'], taps: ['휴게실', '공용 창고'],
    },
    { // 1층
      halls: [[6, 5, 34, 2], [18, 7, 10, 20], [38, 7, 2, 16], [28, 21, 10, 2], [1, 13, 17, 2]],
      rooms: [
        ['화장실', 'toilet', 6, 1, 7, 3, [[9, 4]]], ['택배 보관실', 'store', 14, 1, 6, 3, [[16, 4]]],
        ['꽃집', 'shop', 26, 1, 7, 3, [[29, 4]]], ['부동산', 'office', 34, 1, 11, 3, [[37, 4]]],
        ['관리사무실', 'office', 29, 8, 8, 5, [[28, 10]]], ['편의점', 'shop', 29, 14, 8, 6, [[28, 17]]],
        ['세탁소', 'shop', 29, 24, 10, 3, [[32, 23]]], ['식당', 'food', 8, 8, 9, 4, [[12, 7], [17, 9]]],
        ['식당 주방', 'kitchen', 1, 8, 6, 4, [[4, 12], [7, 10]]], ['카페', 'food', 1, 16, 8, 11, [[5, 15]]],
        ['미용실', 'shop', 10, 16, 7, 5, [[13, 15]]], ['약국', 'shop', 10, 22, 7, 5, [[17, 24]]],
        ['휴대폰 매장', 'shop', 41, 5, 4, 7, [[40, 8]]], ['안경점', 'shop', 41, 13, 4, 7, [[40, 16]]],
      ],
      exits: [[22, 27], [23, 27], [0, 13], [0, 14]],
      ext: [[25, 4, 0, 1], [40, 20, -1, 0]],
      clutter: [[33, 21, 33, 22], [33, 5, 33, 6], [9, 13, 9, 14]], fires: ['식당 주방', '세탁소', '편의점', '택배 보관실'], taps: ['편의점', '미용실'],
    },
    { // 2층 학원
      halls: [[6, 5, 34, 2], [6, 7, 2, 16], [38, 7, 2, 16], [8, 13, 30, 2], [8, 21, 13, 2]],
      rooms: [
        ['화장실', 'toilet', 6, 1, 7, 3, [[9, 4]]], ['상담실', 'office', 14, 1, 6, 3, [[16, 4]]],
        ['강의실 1', 'class', 26, 1, 9, 3, [[30, 4]]], ['교무실', 'office', 36, 1, 9, 3, [[38, 4]]],
        ['강의실 2', 'class', 9, 8, 8, 4, [[12, 7]]], ['강의실 3', 'class', 18, 8, 8, 4, [[21, 12]]],
        ['컴퓨터실', 'class', 27, 8, 10, 4, [[31, 7]]], ['강의실 4', 'class', 9, 16, 7, 4, [[12, 15]]],
        ['자료실', 'store', 17, 16, 4, 4, [[18, 15]]], ['자습실', 'class', 22, 16, 15, 11, [[28, 15], [37, 20], [21, 22]]],
        ['강의실 5', 'class', 6, 24, 7, 3, [[9, 23]]], ['강의실 6', 'class', 14, 24, 7, 3, [[17, 23]]],
        ['원장실', 'office', 1, 8, 4, 7, [[5, 11]]], ['교재 창고', 'store', 1, 16, 4, 11, [[5, 19]]],
        ['탕비실', 'lounge', 41, 5, 4, 7, [[40, 8]]], ['강의실 7', 'class', 41, 13, 4, 7, [[40, 16]]],
      ],
      ext: [[25, 4, 0, 1], [40, 20, -1, 0]],
      clutter: [[6, 10, 7, 10], [33, 5, 33, 6], [38, 14, 39, 14]], fires: ['자료실', '교재 창고', '탕비실', '컴퓨터실'], taps: ['컴퓨터실', '탕비실'],
    },
    { // 3층 사무실
      halls: [[6, 5, 25, 2], [29, 7, 2, 8], [31, 13, 9, 2], [38, 15, 2, 8], [12, 7, 2, 16], [14, 21, 24, 2]],
      rooms: [
        ['화장실', 'toilet', 6, 1, 7, 3, [[9, 4]]], ['세무사 사무실', 'office', 14, 1, 6, 3, [[16, 4]]],
        ['여행사', 'office', 26, 1, 5, 3, [[28, 4]]], ['설계사무소', 'office', 32, 1, 7, 11, [[31, 5], [36, 12]]],
        ['설계사무소 회의실', 'meeting', 40, 1, 5, 11, [[39, 6]]], ['법무사 사무실', 'office', 15, 8, 6, 6, [[17, 7]]],
        ['보험 대리점', 'office', 22, 8, 6, 6, [[28, 10]]], ['콜센터', 'office', 15, 15, 13, 5, [[20, 20]]],
        ['문서고', 'store', 30, 16, 7, 4, [[33, 15]]], ['광고 회사', 'office', 1, 8, 10, 6, [[11, 10]]],
        ['광고 회사 촬영실', 'meeting', 1, 15, 10, 5, [[11, 17]]], ['무역 회사', 'office', 1, 21, 10, 6, [[11, 22]]],
        ['탕비실', 'lounge', 12, 24, 7, 3, [[15, 23]]], ['공용 회의실', 'meeting', 20, 24, 8, 3, [[23, 23]]],
        ['무역 회사 창고', 'store', 29, 24, 10, 3, [[33, 23]]], ['상담실', 'office', 41, 13, 4, 7, [[40, 15]]],
      ],
      ext: [[25, 4, 0, 1], [40, 20, -1, 0]],
      descent: [[45, 5, -1, 0], [0, 17, 1, 0]],
      clutter: [[12, 14, 13, 14], [32, 21, 32, 22], [29, 9, 30, 9]], fires: ['문서고', '콜센터', '탕비실', '광고 회사 촬영실'], taps: ['광고 회사', '탕비실'],
    },
    { // 4층 사무실
      halls: [[6, 5, 34, 2], [38, 7, 2, 16], [20, 7, 2, 14], [8, 21, 30, 2]],
      rooms: [
        ['화장실', 'toilet', 6, 1, 6, 3, [[8, 4]]], ['회계 사무실', 'office', 13, 1, 7, 3, [[15, 4]]],
        ['인쇄소', 'store', 26, 1, 6, 3, [[28, 4]]], ['스튜디오', 'meeting', 33, 1, 12, 3, [[35, 4]]],
        ['소프트웨어 회사', 'office', 1, 8, 6, 12, [[6, 7]]], ['서버실', 'electric', 8, 8, 6, 6, [[10, 7]]],
        ['작은 회의실', 'meeting', 15, 8, 4, 6, [[19, 10]]], ['공유 사무실', 'office', 8, 15, 11, 5, [[12, 20]]],
        ['잡지사', 'office', 1, 21, 6, 6, [[7, 22]]], ['탕비실', 'lounge', 8, 24, 7, 3, [[10, 23]]],
        ['비품 창고', 'store', 16, 24, 7, 3, [[18, 23]]], ['번역 회사', 'office', 24, 24, 7, 3, [[26, 23]]],
        ['교육장', 'class', 32, 24, 7, 3, [[34, 23]]], ['건축 사무실', 'office', 23, 8, 7, 6, [[22, 11]]],
        ['의류 회사', 'store', 31, 8, 6, 6, [[33, 7]]], ['의류 회사 재단실', 'meeting', 23, 15, 7, 5, [[25, 20]]],
        ['원단 창고', 'store', 31, 15, 6, 5, [[37, 17]]], ['대표실', 'office', 41, 5, 4, 7, [[40, 9]]],
        ['상담실', 'office', 41, 13, 4, 7, [[40, 16]]],
      ],
      ext: [[25, 4, 0, 1], [40, 20, -1, 0]],
      descent: [[45, 8, -1, 0], [0, 14, 1, 0]],
      clutter: [[34, 5, 34, 6], [30, 21, 30, 22], [38, 13, 39, 13]], fires: ['원단 창고', '서버실', '인쇄소', '공유 사무실'], taps: ['공유 사무실', '탕비실'],
    },
    { // 5층 고시원
      halls: [[6, 5, 34, 2], [38, 7, 2, 16], [8, 13, 30, 2], [8, 7, 2, 6], [22, 15, 2, 11]],
      rooms: [
        ['501호', 'bed', 6, 1, 3, 3, [[7, 4]]], ['502호', 'bed', 10, 1, 3, 3, [[11, 4]]], ['503호', 'bed', 14, 1, 3, 3, [[15, 4]]],
        ['배관실', 'store', 18, 1, 2, 3, [[18, 4]]], ['504호', 'bed', 26, 1, 3, 3, [[27, 4]]], ['505호', 'bed', 30, 1, 3, 3, [[31, 4]]],
        ['506호', 'bed', 34, 1, 3, 3, [[35, 4]]], ['고시원 사무실', 'office', 38, 1, 7, 3, [[39, 4]]],
        ['507호', 'bed', 11, 8, 4, 4, [[12, 7]]], ['508호', 'bed', 16, 8, 4, 4, [[17, 12]]], ['509호', 'bed', 21, 8, 4, 4, [[22, 7]]],
        ['510호', 'bed', 26, 8, 4, 4, [[27, 12]]], ['공용 주방', 'kitchen', 31, 8, 6, 4, [[33, 12]]],
        ['세탁실', 'laundry', 1, 8, 6, 4, [[7, 9]]], ['휴게실', 'lounge', 1, 13, 6, 7, [[7, 14]]], ['샤워실', 'toilet', 1, 21, 6, 6, [[3, 20]]],
        ['511호', 'bed', 8, 16, 4, 5, [[9, 15]]], ['512호', 'bed', 13, 16, 4, 5, [[14, 15]]], ['513호', 'bed', 18, 16, 3, 5, [[19, 15]]],
        ['이불 창고', 'store', 16, 22, 5, 5, [[21, 24]]], ['안쪽 창고', 'store', 8, 22, 7, 5, [[15, 24]]],
        ['514호', 'home', 25, 16, 5, 5, [[24, 18]]], ['515호', 'bed', 31, 16, 6, 5, [[37, 18]]],
        ['516호', 'bed', 25, 22, 6, 5, [[24, 23]]], ['517호', 'bed', 32, 22, 5, 5, [[37, 22]]],
        ['열람실', 'class', 41, 5, 4, 7, [[40, 8]]], ['518호', 'bed', 41, 13, 4, 7, [[40, 15]]],
      ],
      ext: [[25, 4, 0, 1], [40, 20, -1, 0]],
      descent: [[45, 16, -1, 0], [0, 16, 1, 0]],
      clutter: [[33, 5, 33, 6], [38, 11, 39, 11], [18, 13, 18, 14]], fires: ['공용 주방', '세탁실', '이불 창고', '휴게실'], taps: ['휴게실', '512호'],
    },
  ];

  // 방 종류마다 놓는 가구: [종류, 가로, 세로, 개수(넓이에 비례하면 r), 벽에 붙이는지]
  const DRESS = {
    office: [['desk', 2, 1, 'r12', 0], ['cabinet', 1, 1, 'r14', 1], ['plant', 1, 1, 1, 1], ['copier', 1, 1, 'r40', 1]],
    meeting: [['table', 3, 2, 'r40', 0], ['cabinet', 1, 1, 1, 1], ['plant', 1, 1, 1, 1]],
    class: [['desk', 2, 1, 'r9', 0], ['shelf', 2, 1, 1, 1]],
    store: [['shelf', 2, 1, 'r12', 1], ['boxes', 1, 1, 'r10', 1], ['boxes', 1, 1, 'r40', 0]],
    machine: [['pump', 2, 2, 'r40', 1], ['tank', 2, 2, 'r60', 1], ['cabinet', 1, 1, 'r40', 1]],
    electric: [['rack', 1, 2, 'r12', 1], ['rack', 2, 1, 'r24', 1]],
    lounge: [['sofa', 2, 1, 1, 1], ['table', 2, 1, 'r30', 0], ['fridge', 1, 1, 1, 1], ['plant', 1, 1, 1, 1]],
    toilet: [['toilet', 1, 1, 'r7', 1], ['sink', 1, 1, 'r12', 1]],
    laundry: [['washer', 1, 1, 'r6', 1], ['shelf', 2, 1, 1, 1]],
    shop: [['shelf', 2, 1, 'r9', 1], ['counter', 2, 1, 1, 0], ['plant', 1, 1, 1, 1]],
    food: [['table', 2, 1, 'r9', 0], ['counter', 2, 1, 1, 1], ['fridge', 1, 1, 1, 1]],
    kitchen: [['stove', 2, 1, 1, 1], ['sink', 1, 1, 2, 1], ['fridge', 1, 1, 1, 1], ['table', 2, 1, 1, 0]],
    bed: [['bed', 1, 2, 1, 1], ['desk', 1, 1, 1, 1], ['cabinet', 1, 1, 'r12', 1]],
    home: [['desk', 2, 1, 1, 1], ['cabinet', 1, 1, 2, 1], ['plant', 1, 1, 1, 1]],
    control: [['desk', 2, 1, 1, 1], ['cabinet', 1, 1, 2, 1], ['plant', 1, 1, 1, 1]],
  };
  // 불에 타는 정도
  G.FUEL = { boxes: 1, shelf: 0.9, sofa: 1, bed: 1, desk: 0.6, table: 0.6, cabinet: 0.35, plant: 0.4, counter: 0.5, copier: 0.5, rack: 0.6, clutter: 1, stove: 0.5 };

  // 완강기를 달 수 있는 창가: 바깥벽에 붙고, 앞이 비어 있고, 문이나 다른 소방시설과 떨어진 곳
  G.windowSpots = function (F) {
    const out = [], ok = ['hall', 'lounge', 'office', 'class', 'meeting', 'kitchen', 'bed'], free = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && F.t[G.at(x, y)] === T.FLOOR && !F.solid[G.at(x, y)];
    const test = (x, y, nx, ny) => { const ax = x + nx, ay = y + ny, r = F.rooms[F.room[G.at(ax, ay)]]; if (!r || !ok.includes(r.type) || F.t[G.at(x, y)] !== T.WALL || !free(ax, ay) || !free(ax + nx, ay + ny) || !free(ax + ny, ay + nx) || !free(ax - ny, ay - nx)) return;
      if ([...F.doors, ...F.hydrants, ...F.ext].some((d) => G.dist(d.x, d.y, x, y) < 2.5) || F.plan.clutter.some(([a, b, c, d]) => G.dist(a, b, ax, ay) < 2 || G.dist(c, d, ax, ay) < 2)) return; out.push({ x, y, nx, ny, ax, ay }); };
    for (let y = 2; y < H - 2; y++) { test(0, y, 1, 0); test(W - 1, y, -1, 0); } for (let x = 2; x < W - 2; x++) { test(x, 0, 0, 1); test(x, H - 1, 0, -1); } return out;
  };
  G.makeBuilding = function () {
    const rnd = G.rng(20261224), floors = [];
    PLAN.forEach((p, f) => {
      const t = new Uint8Array(W * H), room = new Int16Array(W * H).fill(-1), solid = new Uint8Array(W * H);
      const F = { f, t, room, solid, rooms: [], doors: [], items: [], hydrants: [], ext: [], descent: [], exits: p.exits || [], plan: p };
      const carve = (x, y, w, h, v, id) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { t[G.at(i, j)] = v; room[G.at(i, j)] = id; } };
      F.rooms.push({ id: 0, name: '복도', type: 'hall' });
      p.halls.forEach((h) => carve(h[0], h[1], h[2], h[3], T.FLOOR, 0));
      G.STAIRS.forEach((s) => {
        const id = F.rooms.length; F.rooms.push({ id, name: '계단 ' + s.id, type: 'stair', x: s.x, y: s.y, w: s.w, h: s.h });
        carve(s.x, s.y, s.w, s.h, T.FLOOR, id);
        if (f < 5) carve(s.up[0], s.up[1], 2, 3, T.UP, id); else carve(s.up[0], s.up[1], 2, 3, T.WALL, -1);
        if (f > 0) carve(s.down[0], s.down[1], 2, 3, T.DOWN, id); else carve(s.down[0], s.down[1], 2, 3, T.WALL, -1);
        t[G.at(...s.door)] = T.DOOR; F.doors.push({ f, x: s.door[0], y: s.door[1], kind: 'fire', stair: s.id, open: false, propped: false });
      });
      carve(21, 1, 4, 3, T.LIFT, -1); t[G.at(22, 4)] = T.LIFT; t[G.at(23, 4)] = T.LIFT;
      p.rooms.forEach(([name, type, x, y, w, h, doors]) => {
        const id = F.rooms.length; F.rooms.push({ id, name, type, x, y, w, h, doors }); carve(x, y, w, h, T.FLOOR, id);
        doors.forEach(([dx, dy]) => { t[G.at(dx, dy)] = T.DOOR; F.doors.push({ f, x: dx, y: dy, kind: 'wood', open: false, burn: 0 }); });
      });
      F.exits.forEach(([x, y]) => { t[G.at(x, y)] = T.EXIT; });
      const wallItem = (arr, kind) => (arr || []).map(([x, y, nx, ny], i) => ({ kind, id: kind + f + '-' + i, f, x, y, nx, ny, ax: x + nx, ay: y + ny }));
      F.hydrants = wallItem(PIPES.filter((q) => q[2][f]).map((q) => [q[0], q[1], ...q[2][f]]), 'hydrant'); F.ext = wallItem(p.ext, 'ext'); F.descent = wallItem(p.descent, 'descent');
      F.plan0 = { kind: 'plan', f, x: 20, y: 4, nx: 0, ny: 1, ax: 20, ay: 5 };
      F.guides = guides(F, f); floors.push(F);
      // 가구: 문 앞과 소방시설 앞은 비우고, 방이 둘로 갈라지지 않게 놓는다
      const keep = new Uint8Array(W * H);
      F.doors.forEach((d) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) keep[G.at(G.clamp(d.x + i, 0, W - 1), G.clamp(d.y + j, 0, H - 1))] = 1; });
      F.descent.forEach((d) => { for (let j = -1; j <= 1; j++) for (let i = 0; i < 2; i++) keep[G.at(d.ax + d.nx * i, d.ay + j)] = 1; });
      if (f === 0) [[31, 2], [32, 2], [33, 2], [34, 4], [34, 5], [34, 6]].forEach(([x, y]) => { keep[G.at(x, y)] = 1; }); // 당직실 수신기 앞과 침대 옆
      const put = (r, kind, w, h, x, y) => {
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const k = G.at(i, j); if (i < r.x || j < r.y || i >= r.x + r.w || j >= r.y + r.h || solid[k] || keep[k] || t[k] !== T.FLOOR) return false; }
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[G.at(i, j)] = 1;
        if (!whole(F, r)) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[G.at(i, j)] = 0; return false; }
        const turn = y === r.y ? 0 : x + w === r.x + r.w && h >= w ? 1 : y + h === r.y + r.h ? 2 : x === r.x ? 3 : 0; F.items.push({ kind, x, y, w, h, room: r.id, v: rnd.int(1000), turn: ['bed', 'mybed'].includes(kind) && h > w ? (y + h === r.y + r.h && y !== r.y ? 2 : 0) : turn, food: r.type === 'food', book: r.type === 'class' || r.type === 'office', bed: r.type === 'bed' || /이불/.test(r.name) }); return true;
      };
      if (f === 5) { const r = F.rooms.find((q) => q.type === 'home'); put(r, 'mybed', 1, 2, 29, 16); }
      if (f === 0) { const r = F.rooms.find((q) => q.type === 'control'); put(r, 'receiver', 2, 1, 31, 1); put(r, 'mybed', 1, 2, 35, 5); }
      F.rooms.forEach((r) => {
        (DRESS[r.type] || []).forEach(([kind, w, h, n, wall]) => {
          let left = typeof n === 'string' ? Math.max(1, Math.round(r.w * r.h / +n.slice(1))) : n;
          for (let tries = 0; left > 0 && tries < 60; tries++) {
            const turn = w !== h && rnd() < 0.5, ww = turn ? h : w, hh = turn ? w : h;
            let x = r.x + rnd.int(Math.max(1, r.w - ww + 1)), y = r.y + rnd.int(Math.max(1, r.h - hh + 1));
            if (wall) { const s = rnd.int(4); if (s === 0) y = r.y; else if (s === 1) y = r.y + r.h - hh; else if (s === 2) x = r.x; else x = r.x + r.w - ww; }
            if (put(r, kind, ww, hh, x, y)) left--;
          }
        });
      });
    });
    return { floors, receiver: { f: 0, x: 31, y: 1 },
      // 역할마다 자는 곳: 대피자는 5층 514호, 관계인은 수신기가 있는 지하 1층 당직실
      homes: { evac: { f: 5, x: 28.5, y: 18.5, bed: { x: 29, y: 16 }, name: '5층 514호' }, owner: { f: 0, x: 34.5, y: 4.5, bed: { x: 35, y: 5 }, name: '지하 1층 당직실' } } };
  };

  // 통로유도등: 길이 꺾이거나 갈라지는 곳은 피난 경로 한가운데 바닥에, 긴 복도 중간은 벽에 단다. 불이 어디 났는지는 모른다
  // 규칙: 1) 양쪽 화살표는 두 피난구까지 거리가 비슷한 갈림길(12m 안쪽)이나 모퉁이(8m 안쪽)에만  2) 이미 한쪽으로 들어선 복도에서는 그쪽만  3) 어느 피난구로 가든 첫 방향이 같으면 하나만
  // 4) 같은 피난구로 가는 두 길의 거리가 같으면 둘 다  5) 복도 어디서든 12m 안에 유도등이나 피난구가 있게 벽에 더 단다
  // BEND는 네 칸이 만나는 꼭짓점(바닥 한가운데), LONG은 [복도 칸 x, y, 붙일 벽 쪽 x, y]
  const BEND = { 0: [[25, 6], [25, 14], [25, 22]], 1: [[23, 6], [23, 14], [23, 22], [39, 6]], 2: [[39, 6], [39, 14], [7, 14], [7, 22]], 3: [[13, 6], [30, 6], [30, 14], [39, 14], [13, 22]], 4: [[39, 6], [21, 6], [21, 22]], 5: [[39, 6], [39, 14], [9, 14], [23, 14]] };
  const LONG = { 0: [[14, 5, 0, -1], [13, 14, 0, 1]], 1: [[13, 5, 0, -1], [9, 14, 0, 1], [38, 12, -1, 0], [34, 22, 0, 1]], 2: [[22, 5, 0, -1], [22, 14, 0, 1], [16, 22, 0, 1]], 3: [[25, 22, 0, 1]], 4: [[30, 22, 0, 1], [13, 22, 0, 1]], 5: [[22, 5, 0, -1], [22, 20, -1, 0]] };
  function guides(F, f) {
    const D = new Int16Array(W * H).fill(-1), hall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && F.t[G.at(x, y)] === T.FLOOR && F.room[G.at(x, y)] === 0, q = [];
    (f === 1 ? F.exits : F.doors.filter((d) => d.kind === 'fire').map((d) => [d.x, d.y])).forEach(([x, y]) => { D[G.at(x, y)] = 0; q.push([x, y]); });
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = D[G.at(x, y)]; G.DIR.forEach(([a, b]) => { const k = G.at(x + a, y + b); if (hall(x + a, y + b) && D[k] < 0) { D[k] = d + 1; q.push([x + a, y + b]); } }); }
    const fan = (L) => { const M = new Int16Array(W * H).fill(-1), Q = []; L.forEach(([x, y]) => { M[G.at(x, y)] = 0; Q.push([x, y]); }); for (let i = 0; i < Q.length; i++) { const [x, y] = Q[i]; G.DIR.forEach(([a, b]) => { const k = G.at(x + a, y + b); if (hall(x + a, y + b) && M[k] < 0) { M[k] = M[G.at(x, y)] + 1; Q.push([x + a, y + b]); } }); } return M; };
    const ends = f === 1 ? [F.exits.filter(([x]) => x > 0), F.exits.filter(([x]) => x === 0)] : F.doors.filter((d) => d.kind === 'fire').map((d) => [[d.x, d.y]]), maps = ends.map(fan), o = [];
    // 네 칸짜리 갈림길에서 그 피난구로 가려면 어느 쪽으로 빠져나가는가
    const leave = (M, x, y) => { let d = [], v = 1e9; [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].forEach(([p, q]) => G.DIR.forEach(([a, b]) => { const X = p + a, Y = q + b; if (X >= x - 1 && X <= x && Y >= y - 1 && Y <= y) return; const m = M[G.at(X, Y)]; if (hall(X, Y) && m >= 0 && m <= v) { if (m < v) { v = m; d = []; } if (!d.some((e) => e[0] === a && e[1] === b)) d.push([a, b]); } })); return [d, v]; }, same = (p, q) => p[0] === q[0] && p[1] === q[1];
    const arms = (x, y) => G.DIR.filter(([a, b]) => [1, 2, 3].every((i) => [0, -1].every((j) => hall(a ? (a > 0 ? x - 1 : x) + a * i : x + j, b ? (b > 0 ? y - 1 : y) + b * i : y + j)))).length;
    BEND[f].forEach(([x, y]) => { const [A, B] = maps.map((M) => leave(M, x, y)).sort((p, q) => p[1] - q[1]), near = B[1] - A[1] <= (arms(x, y) > 2 ? 12 : 8) && B[1] <= A[1] * 1.7 + 4, both = near && A[0].find((p) => B[0].some((q) => same(p, q))), first = both || A[0][0], [dx, dy] = first, two = both ? null : A[0][1] || (near ? B[0][0] : null) || null, gx = dx > 0 ? x : x - 1, gy = dy > 0 ? y : y - 1; o.push({ id: 'guide' + f + '-' + o.length, f, x: gx, y: gy, cx: x, cy: y, dx, dy, nx: 0, ny: 0, two, floor: true, far: [A[1], B[1]] }); });
    const used = [...F.hydrants, ...F.ext, ...F.descent, ...(F.plan0 ? [F.plan0] : [])]; LONG[f].forEach(([x, y, nx, ny]) => { for (const s of [0, 1, -1, 2, -2, 3, -3, 10, 11, 9, 12, 8, 13, 7, 14, 6, 15, 5].map((v) => v < 5 ? [v, 1] : [v - 10, 0])) { // 가까이에 문과 문패(문 오른쪽)에서 떨어진 자리가 있으면 거기, 없으면 문 옆이라도
      const X = x + (ny ? s[0] : 0), Y = y + (nx ? s[0] : 0), w = G.at(X + nx, Y + ny), gap = (a, b) => ny ? Math.abs(a - X) < 2 && b === Y + ny : Math.abs(b - Y) < 2 && a === X + nx, by = (a, b) => ny ? Math.abs(a - X) < 2 && b === Y : Math.abs(b - Y) < 2 && a === X; if (F.t[w] !== T.WALL || !hall(X, Y) || used.some((h) => gap(h.x, h.y) || by(h.ax, h.ay)) || (s[1] && F.doors.some((d) => gap(d.x, d.y) || (ny && d.y === Y + ny && d.x === X - 2)))) continue;
      const go = maps.map((M) => { const [d, v] = [[ny ? -1 : 0, nx ? -1 : 0], [ny ? 1 : 0, nx ? 1 : 0]].map((d) => [d, M[G.at(X + d[0], Y + d[1])]]).sort((p, q) => p[1] - q[1])[0]; return [d, v]; }).sort((p, q) => p[1] - q[1]), [dx, dy] = go[0][0], two = go[1][1] - go[0][1] <= 4 && !same(go[0][0], go[1][0]) ? go[1][0] : null;
      o.push({ id: 'guide' + f + '-' + o.length, f, x: X, y: Y, cx: X + 0.5 + nx * 0.8, cy: Y + 0.5 + ny * 0.8, dx, dy, nx, ny, two, far: [go[0][1], go[1][1]] }); break; } });
    F.dist = D; return o;
  }
  // 방 안의 빈칸이 모두 이어져 있는지
  function whole(F, r) {
    let first = -1, n = 0;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = G.at(x, y); if (!F.solid[k]) { n++; if (first < 0) first = k; } }
    if (first < 0) return false;
    const seen = new Set([first]), q = [first];
    while (q.length) { const k = q.pop(), x = k % W, y = k / W | 0; G.DIR.forEach(([dx, dy]) => { const X = x + dx, Y = y + dy, j = G.at(X, Y); if (X >= r.x && Y >= r.y && X < r.x + r.w && Y < r.y + r.h && !F.solid[j] && !seen.has(j)) { seen.add(j); q.push(j); } }); }
    return seen.size === n;
  }
  G.roomAt = (F, x, y) => { const i = F.room[G.at(Math.floor(x), Math.floor(y))]; return i >= 0 ? F.rooms[i] : null; };
  G.freeCells = (F, r) => { const o = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!F.solid[G.at(x, y)] && F.t[G.at(x, y)] === T.FLOOR) o.push([x, y]); return o; };
})(typeof window !== 'undefined' ? (window.G = window.G || {}) : (globalThis.G = globalThis.G || {}));
