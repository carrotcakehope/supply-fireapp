// 새 도착지의 건물 안: 시장 상가(1~3층)와 고시원(1~4층). 불꽃빌딩은 src/rescue/building.js 도면을 쓰되, 5층(독서실)과 지하 1층(노래방)만 여기 것으로 바꿔 끼운다.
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
    // 시장 상가: 정문이 북쪽이고, 계단은 건물 한가운데 하나뿐이다. 돌아갈 길이 없어 계단에 연기가 차면 위층이 통째로 갇힌다. 세 건물 가운데 가장 어렵게 둔다 (2026-12-27, 사용자가 정함). 위쪽 일곱 줄은 앞마당이라 건물은 y 7부터다
    market: {
      side: 'north', stairs: [{ id: 'A', x: 21, y: 11, w: 4, h: 6, door: [25, 15], up: [21, 11], down: [23, 11], land: 14.6 }], home: [23, 9], plan0: [22, 10, 0, -1],
      hyd: [[28, 13, -1, 0], [17, 14, 1, 0]], ext: [[20, 13, -1, 0], [34, 20, 0, -1]],
      fast: 1.15, lost: 260, wide: 38, people: [[1, ['생선 가게', '쌀가게', '반찬 가게', '청과 창고', '분식집'], 4, 6, 1], [2, ['봉제 공방', '원단 창고', '식당가', '상인회 사무실'], 4, 6, 1], [2, ['상인 휴게실'], 1, 2, 0], [3, 'bed', 8, 10, 0], [3, ['휴게실', '공용 주방'], 1, 2, 1]],
      floors: {
        1: {
          halls: [[1, 8, 44, 2], [26, 10, 2, 8], [18, 10, 2, 8], [1, 18, 44, 2]], exits: [[22, 7], [23, 7], [0, 18], [0, 19]],
          rooms: [
            ['정육점', 'shop', 1, 11, 5, 6, [[3, 10]]], ['반찬 가게', 'food', 7, 11, 5, 6, [[9, 10], [9, 17]]], ['건어물 가게', 'store', 13, 11, 4, 6, [[15, 17]]], ['이불 가게', 'store', 29, 11, 5, 6, [[31, 10]]], ['포목점', 'store', 35, 11, 4, 6, [[36, 10], [37, 17]]], ['신발 가게', 'shop', 40, 11, 5, 6, [[42, 10]]],
            ['청과 창고', 'store', 1, 21, 7, 6, [[4, 20]]], ['쌀가게', 'shop', 9, 21, 7, 6, [[12, 20]]], ['분식집', 'food', 17, 21, 6, 6, [[19, 20]]], ['생선 가게', 'food', 24, 21, 6, 6, [[26, 20]]], ['그릇 가게', 'shop', 31, 21, 6, 6, [[33, 20]]], ['화장실', 'toilet', 38, 21, 3, 6, [[39, 20]]], ['관리사무실', 'office', 42, 21, 3, 6, [[43, 20]]],
          ],
          clutter: [[10, 18, 10, 19], [34, 8, 34, 9]], fires: ['이불 가게', '포목점', '건어물 가게', '청과 창고'],
        },
        2: {
          halls: [[1, 18, 44, 2], [18, 8, 2, 10], [26, 8, 2, 10], [20, 8, 6, 2]],
          rooms: [
            ['옷 창고', 'store', 1, 8, 6, 9, [[4, 17]]], ['한복 매장', 'shop', 8, 8, 9, 5, [[17, 10]]], ['그릇 창고', 'store', 8, 14, 9, 3, [[12, 17]]], ['식당가', 'food', 29, 8, 9, 9, [[28, 9], [28, 15], [33, 17]]], ['식당가 주방', 'kitchen', 39, 8, 6, 4, [[38, 10]]], ['방송실', 'office', 39, 13, 6, 4, [[41, 17]]],
            ['상인 휴게실', 'lounge', 1, 21, 6, 6, [[4, 20]]], ['원단 창고', 'store', 8, 21, 8, 6, [[11, 20]]], ['봉제 공방', 'class', 17, 21, 10, 6, [[19, 20], [25, 20]]], ['상인회 사무실', 'office', 28, 21, 7, 6, [[31, 20]]], ['화장실', 'toilet', 36, 21, 3, 6, [[37, 20]]], ['커튼 가게', 'shop', 40, 21, 5, 6, [[42, 20]]],
          ],
          clutter: [[33, 18, 33, 19], [12, 18, 12, 19]], fires: ['원단 창고', '식당가 주방', '옷 창고', '봉제 공방'],
        },
        3: {
          halls: [[1, 18, 44, 2], [18, 8, 2, 10], [26, 8, 2, 10], [20, 8, 6, 2], [1, 12, 17, 1], [28, 12, 17, 1], [1, 13, 1, 5], [44, 13, 1, 5]], // 한 칸 복도는 양 끝이 뒷복도로 이어진다. 막다른 복도면 가운데 방에 불이 났을 때 끝방 사람에게 갈 길이 없다
          rooms: tiny(3, [
            [1, 8, 4, 3, 2, 11], [6, 8, 3, 3, 7, 11], [10, 8, 3, 3, 11, 11], [14, 8, 3, 3, 15, 11], [3, 14, 2, 3, 3, 17], [6, 14, 3, 3, 7, 13], [10, 14, 3, 3, 11, 17], [14, 14, 3, 3, 15, 13],
            ['공용 주방', 'kitchen', 29, 8, 5, 3, [[31, 11]]], ['세탁실', 'laundry', 35, 8, 4, 3, [[36, 11]]], [40, 8, 5, 3, 42, 11], ['휴게실', 'lounge', 29, 14, 6, 3, [[31, 13], [33, 17]]], [36, 14, 4, 3, 37, 13], [41, 14, 2, 3, 41, 17],
            ['포장재 창고', 'store', 1, 21, 6, 6, [[3, 20]]], [8, 21, 4, 6, 9, 20], [13, 21, 4, 6, 14, 20], ['상인 교육장', 'class', 18, 21, 9, 6, [[20, 20], [25, 20]]], ['재고 창고', 'store', 28, 21, 6, 6, [[30, 20]]], [35, 21, 4, 6, 36, 20], ['화장실', 'toilet', 40, 21, 5, 6, [[42, 20]]],
          ]),
          descent: [[45, 18, -1, 0], [0, 19, 1, 0]], clutter: [[33, 18, 33, 19], [12, 18, 12, 19]], fires: ['공용 주방', '재고 창고', '포장재 창고', '세탁실'],
        },
      },
    },
    // 고시원: 정문이 서쪽이고, 계단 A는 정문 바로 옆, 계단 B는 건물 반대쪽 끝 뒷문 옆이다. 다중이용업소라 계단과 출입구가 둘씩이다 (2026-12-27, 사용자가 정함). 왼쪽 여섯 칸은 앞마당이라 건물은 x 7부터다
    // 3층과 4층은 한 사람이 겨우 눕는 방이 다닥다닥 붙어 있고, 안쪽 복도는 한 칸 너비다
    gosi: {
      side: 'west', stairs: [{ id: 'A', x: 8, y: 9, w: 4, h: 6, door: [12, 13], up: [8, 9], down: [10, 9], land: 12.6 }, { id: 'B', x: 41, y: 8, w: 4, h: 6, door: [40, 9], up: [41, 11], down: [43, 11], land: 10.4 }],
      hyd: [[12, 10, 1, 0], [40, 12, -1, 0]], ext: [[15, 12, -1, 0], [37, 12, 1, 0]],
      fast: 1, people: [[1, ['편의점', '코인 세탁방'], 1, 2, 1], [2, ['큰 열람실'], 2, 4, 1], [2, 'bed', 4, 6, 0], [3, 'bed', 8, 11, 0], [4, 'bed', 7, 10, 0], [4, ['휴게실'], 0, 2, 1]],
      floors: {
        1: {
          halls: [[8, 16, 37, 2], [8, 18, 7, 3], [13, 5, 2, 11], [38, 5, 2, 11], [15, 5, 23, 2]], exits: [[7, 16], [7, 17], [45, 16], [45, 17]],
          rooms: [
            ['화장실', 'toilet', 8, 1, 6, 3, [[13, 4]]], ['공용 창고', 'store', 15, 1, 5, 3, [[17, 4]]], ['세탁소', 'shop', 21, 1, 8, 3, [[24, 4]]], ['도시락 가게', 'food', 30, 1, 10, 3, [[34, 4]]], ['약국', 'shop', 41, 1, 4, 6, [[40, 5]]], ['청소도구실', 'store', 8, 5, 4, 3, [[12, 6]]],
            ['분식집', 'food', 16, 8, 10, 7, [[19, 7], [21, 15]]], ['분식집 주방', 'kitchen', 27, 8, 4, 7, [[26, 11], [28, 7]]], ['코인 세탁방', 'laundry', 32, 8, 5, 7, [[34, 7], [34, 15]]],
            ['관리실', 'office', 8, 22, 7, 5, [[10, 21]]], ['부동산', 'office', 16, 19, 6, 8, [[18, 18]]], ['카페', 'food', 23, 19, 8, 8, [[26, 18]]], ['피시방', 'class', 32, 19, 7, 8, [[35, 18]]], ['편의점', 'shop', 40, 19, 5, 8, [[42, 18]]],
          ],
          clutter: [[30, 16, 30, 17], [29, 5, 29, 6]], fires: ['코인 세탁방', '분식집 주방', '공용 창고', '편의점'],
        },
        2: {
          halls: [[13, 5, 27, 2], [13, 7, 2, 16], [38, 7, 2, 16], [15, 21, 23, 2], [26, 7, 2, 14], [28, 13, 10, 2]],
          rooms: tiny(2, [
            ['화장실', 'toilet', 8, 1, 6, 3, [[13, 4]]], ['휴게실', 'lounge', 15, 1, 5, 3, [[17, 4]]], ['총무실', 'office', 21, 1, 6, 3, [[23, 4]]], [28, 1, 3, 3, 29, 4], [32, 1, 3, 3, 33, 4], ['스터디실', 'meeting', 36, 1, 4, 3, [[38, 4]]], ['탕비실', 'lounge', 41, 1, 4, 6, [[40, 5]]],
            [8, 5, 4, 3, 12, 6], ['책 창고', 'store', 8, 16, 4, 5, [[12, 18]]], ['사물함실', 'store', 8, 22, 4, 5, [[12, 22]]], ['큰 열람실', 'class', 16, 8, 9, 12, [[15, 15], [20, 7], [25, 14], [20, 20]]],
            [29, 8, 3, 4, 30, 12], [33, 8, 4, 4, 34, 12], [29, 16, 3, 4, 30, 15], [33, 16, 4, 4, 34, 15], ['샤워실', 'toilet', 41, 15, 4, 6, [[40, 17]]], [41, 22, 4, 5, 40, 22], ...row(14, 6, 24, 3, 23),
          ]),
          clutter: [[33, 21, 33, 22], [38, 15, 39, 15]], fires: ['책 창고', '탕비실', '휴게실', '사물함실'],
        },
        3: {
          halls: [[13, 5, 27, 2], [13, 7, 2, 16], [38, 7, 2, 16], [15, 21, 23, 2], [15, 14, 23, 1], [26, 7, 1, 14]],
          rooms: tiny(3, [
            ['공용 주방', 'kitchen', 8, 1, 6, 3, [[13, 4]]], [15, 1, 4, 3, 16, 4], [20, 1, 4, 3, 22, 4], [25, 1, 3, 3, 26, 4], [29, 1, 3, 3, 30, 4], [33, 1, 3, 3, 34, 4], [37, 1, 3, 3, 38, 4], [41, 1, 4, 6, 40, 5],
            [8, 5, 4, 3, 12, 6], [16, 8, 4, 5, 17, 13], [21, 8, 4, 5, 22, 13], [28, 8, 4, 5, 29, 13], [33, 8, 4, 5, 34, 13], [16, 16, 4, 4, 17, 15], [21, 16, 4, 4, 22, 15], [28, 16, 4, 4, 29, 15], [33, 16, 4, 4, 34, 15],
            [8, 16, 4, 3, 12, 17], ['이불 창고', 'store', 8, 20, 4, 3, [[12, 21]]], ['세탁실', 'laundry', 41, 15, 4, 3, [[40, 16]]], ['샤워실', 'toilet', 41, 19, 4, 4, [[40, 20]]], [8, 24, 6, 3, 13, 23], ...row(15, 6, 24, 3, 23), [39, 24, 6, 3, 39, 23],
          ]),
          descent: [[45, 25, -1, 0], [7, 17, 1, 0]], clutter: [[33, 21, 33, 22], [32, 5, 32, 6]], fires: ['공용 주방', '이불 창고', '세탁실'],
        },
        4: {
          halls: [[13, 5, 27, 2], [13, 7, 2, 16], [38, 7, 2, 16], [15, 21, 23, 2], [20, 7, 1, 14], [32, 7, 1, 14]],
          rooms: tiny(4, [
            [8, 1, 6, 3, 13, 4], [15, 1, 4, 3, 16, 4], [20, 1, 4, 3, 22, 4], [25, 1, 3, 3, 26, 4], [29, 1, 3, 3, 30, 4], [33, 1, 3, 3, 34, 4], [37, 1, 3, 3, 38, 4], ['공용 주방', 'kitchen', 41, 1, 4, 6, [[40, 5]]],
            [8, 5, 4, 3, 12, 6], [16, 8, 3, 3, 19, 9], [16, 12, 3, 3, 19, 13], ['이불 창고', 'store', 16, 16, 3, 4, [[19, 17]]], ['휴게실', 'lounge', 22, 8, 4, 5, [[21, 10]]], [27, 8, 4, 5, 31, 10], [22, 14, 4, 6, 21, 16], ['세탁실', 'laundry', 27, 14, 4, 6, [[31, 16]]], [34, 8, 3, 3, 33, 9], [34, 12, 3, 3, 33, 13], [34, 16, 3, 4, 33, 17],
            ['안쪽 창고', 'store', 8, 16, 4, 7, [[12, 19]]], [41, 15, 4, 3, 40, 16], ['샤워실', 'toilet', 41, 19, 4, 4, [[40, 20]]], [8, 24, 6, 3, 13, 23], ...row(15, 6, 24, 3, 23), [39, 24, 6, 3, 39, 23],
          ]),
          descent: [[45, 16, -1, 0], [7, 25, 1, 0]], clutter: [[33, 21, 33, 22], [38, 14, 39, 14]], fires: ['공용 주방', '이불 창고', '휴게실', '세탁실'],
        },
      },
    },
  };
  // 건물마다 다른 계단 자리와 앞마당 쪽을 지금 건물에 맞춘다. 규칙과 그림이 모두 G.STAIRS와 G.YARD를 본다
  const STD = G.STAIRS.map((s) => Object.assign({}, s)), POOL = G.STAIRS.slice(); D.house = 'villa';
  D.useHouse = (id) => { const h = D.HOUSES[id] || {}; D.house = id; const l = h.stairs || STD; G.STAIRS.length = 0; l.forEach((s, i) => G.STAIRS.push(Object.assign(POOL[i], s))); G.setYard(h.side); if (D.aimEnter) D.aimEnter(); };
  D.floorsOf = (id) => { const h = D.HOUSES[id]; return h ? Object.keys(h.floors).map(Number) : [0, 1, 2, 3, 4, 5]; };

  // 방 종류마다 놓는 가구: [종류, 가로, 세로, 개수(넓이에 비례하면 r), 벽에 붙이는지]
  const DRESS = {
    office: [['desk', 2, 1, 'r12', 0], ['cabinet', 1, 1, 'r14', 1], ['plant', 1, 1, 1, 1]], meeting: [['table', 3, 2, 'r40', 0], ['cabinet', 1, 1, 1, 1]], class: [['desk', 2, 1, 'r9', 0], ['shelf', 2, 1, 1, 1]],
    store: [['shelf', 2, 1, 'r12', 1], ['boxes', 1, 1, 'r9', 1], ['boxes', 1, 1, 'r24', 0]], machine: [['tank', 2, 2, 'r30', 1], ['cabinet', 1, 1, 'r20', 1]], lounge: [['sofa', 2, 1, 1, 1], ['table', 2, 1, 'r30', 0], ['fridge', 1, 1, 1, 1], ['plant', 1, 1, 1, 1]],
    toilet: [['toilet', 1, 1, 'r7', 1], ['sink', 1, 1, 'r12', 1]], laundry: [['washer', 1, 1, 'r6', 1], ['shelf', 2, 1, 1, 1]], shop: [['shelf', 2, 1, 'r8', 1], ['counter', 2, 1, 1, 0], ['boxes', 1, 1, 'r20', 1]], food: [['table', 2, 1, 'r9', 0], ['counter', 2, 1, 1, 1], ['fridge', 1, 1, 1, 1]],
    kitchen: [['stove', 2, 1, 1, 1], ['sink', 1, 1, 2, 1], ['fridge', 1, 1, 1, 1], ['table', 2, 1, 1, 0]], bed: [['bed', 1, 2, 1, 1], ['desk', 1, 1, 1, 1], ['cabinet', 1, 1, 'r14', 1]],
  };
  // 불꽃빌딩의 가구: 1인실은 책상 하나, 열람실은 책상이 빽빽하고, 노래방 방마다 소파와 탁자와 노래 기계가 있다
  Object.assign(DRESS, { control: [['desk', 2, 1, 1, 1], ['cabinet', 1, 1, 2, 1], ['plant', 1, 1, 1, 1]], electric: [['rack', 1, 2, 'r12', 1], ['rack', 2, 1, 'r24', 1]], pump: [['pump', 2, 2, 'r40', 1], ['tank', 2, 2, 'r60', 1], ['cabinet', 1, 1, 'r40', 1]], solo: [['desk', 2, 1, 1, 1]], read: [['desk', 2, 1, 'r7', 0], ['shelf', 2, 1, 3, 1]], song: [['song', 2, 1, 1, 1], ['sofa', 2, 1, 'r12', 1], ['table', 2, 1, 1, 0]] }); G.FUEL.song = 0.6;
  // 불꽃빌딩에서 바뀐 두 층 (2026-12-27, 사용자가 정함): 5층은 고시원이었던 방 칸을 살려 24시간 독서실로, 지하 1층은 노래방으로. 당직실, 소화펌프실, 전기실 같은 건물 시설은 지하 오른쪽에 모아 둔다
  const OLD5 = { '공용 주방': '탕비실' }, solo = (n, x, y, w, h, dx, dy) => ['1인실 ' + n, 'class', x, y, w, h, [[dx, dy]], 'solo'], sing = (n, x, y, w, h, dx, dy) => [n + '번 방', 'lounge', x, y, w, h, [[dx, dy]], 'song'];
  const VILLA = D.VILLA = {
    0: {
      halls: [[6, 5, 20, 2], [24, 7, 2, 16], [26, 21, 14, 2], [7, 13, 17, 2], [7, 15, 2, 12]],
      rooms: [
        ['화장실', 'toilet', 6, 1, 7, 3, [[9, 4]]], ['음료 창고', 'store', 14, 1, 6, 3, [[16, 4]]], ['노래방 카운터', 'food', 14, 8, 9, 4, [[18, 7], [18, 12]]], ['휴게실', 'lounge', 1, 8, 5, 7, [[6, 13]]],
        sing(1, 8, 8, 5, 4, 10, 12), sing(2, 1, 16, 5, 3, 6, 17), sing(3, 1, 20, 5, 3, 6, 21), sing(5, 1, 24, 5, 3, 6, 25), sing(6, 10, 16, 5, 3, 9, 17), sing(7, 10, 20, 5, 3, 9, 21), sing(8, 10, 24, 5, 3, 9, 25), sing(9, 16, 16, 7, 4, 23, 18), ['단체방', 'lounge', 16, 21, 7, 6, [[23, 22]], 'song'],
        ['당직실', 'control', 27, 1, 9, 6, [[26, 5]]], ['소화펌프실', 'machine', 37, 1, 8, 6, [[40, 7]], 'pump'], ['기계실', 'machine', 27, 8, 18, 4, [[26, 9]], 'pump'], ['전기실', 'electric', 27, 13, 6, 7, [[26, 16]]], ['발전기실', 'machine', 34, 13, 11, 7, [[36, 20]], 'pump'], ['분리수거장', 'store', 24, 24, 15, 3, [[30, 23]]],
      ],
      hyd: [[13, 4, 0, 1], [38, 23, 0, -1], [16, 15, 0, -1], [23, 7, 1, 0]], ext: [[25, 4, 0, 1], [31, 20, 0, 1]], clutter: [[34, 21, 34, 22], [24, 11, 25, 11], [14, 13, 14, 14]], fires: ['3번 방', '단체방', '전기실', '음료 창고', '분리수거장'], taps: ['휴게실', '노래방 카운터'],
      fixed: [['당직실', 'receiver', 2, 1, 31, 1], ['당직실', 'mybed', 1, 2, 35, 5]], keep: [[31, 2], [32, 2], [33, 2], [34, 4], [34, 5], [34, 6]],
    },
    5: {
      halls: [[6, 5, 34, 2], [38, 7, 2, 16], [8, 13, 30, 2], [8, 7, 2, 6], [22, 15, 2, 11]],
      rooms: [
        solo(1, 6, 1, 3, 3, 7, 4), solo(2, 10, 1, 3, 3, 11, 4), solo(3, 14, 1, 3, 3, 15, 4), ['배관실', 'store', 18, 1, 2, 3, [[18, 4]]], solo(4, 26, 1, 3, 3, 27, 4), solo(5, 30, 1, 3, 3, 31, 4), solo(6, 34, 1, 3, 3, 35, 4), ['접수실', 'office', 38, 1, 7, 3, [[39, 4]]],
        solo(7, 11, 8, 4, 4, 12, 7), solo(8, 16, 8, 4, 4, 17, 12), solo(9, 21, 8, 4, 4, 22, 7), solo(10, 26, 8, 4, 4, 27, 12), ['공용 주방', 'lounge', 31, 8, 6, 4, [[33, 12]]], ['사물함실', 'store', 1, 8, 6, 4, [[7, 9]]], ['휴게실', 'lounge', 1, 13, 6, 7, [[7, 14]]], ['화장실', 'toilet', 1, 21, 6, 6, [[3, 20]]],
        ['스터디룸 1', 'meeting', 8, 16, 4, 5, [[9, 15]]], ['스터디룸 2', 'meeting', 13, 16, 4, 5, [[14, 15]]], ['스터디룸 3', 'meeting', 18, 16, 3, 5, [[19, 15]]], ['책 창고', 'store', 16, 22, 5, 5, [[21, 24]]], ['안쪽 창고', 'store', 8, 22, 7, 5, [[15, 24]]],
        ['열람실', 'class', 25, 16, 12, 11, [[24, 18], [24, 23], [37, 18], [37, 22]], 'read'], ['노트북실', 'class', 41, 5, 4, 7, [[40, 8]]], ['집중실', 'class', 41, 13, 4, 7, [[40, 15]]],
      ],
      hyd: [[13, 4, 0, 1], [38, 23, 0, -1], [16, 15, 0, -1], [28, 7, 0, -1]], ext: EXT, descent: [[45, 16, -1, 0], [0, 16, 1, 0]], clutter: [[33, 5, 33, 6], [38, 11, 39, 11], [18, 13, 18, 14]], fires: ['공용 주방', '사물함실', '책 창고', '휴게실'], taps: ['휴게실', '스터디룸 2'],
    },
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
    F.dist = M; const way = (x, y) => { let best = null, v = M[at(x, y)]; G.DIR.forEach(([a, b]) => { const m = M[at(x + a, y + b)]; if (x + a >= 0 && m >= 0 && m < v) { v = m; best = [a, b]; } }); return best; }, /* 모퉁이 바닥은 네 칸을 한 덩이로 보고 거기서 빠져나가는 쪽을 가리킨다. 한 칸만 보면 옆 칸을 거쳐 가는 길이라 벽을 가리켰다 (2026-12-28) */ leave = (x, y) => { let best = null, v = 1e9; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => G.DIR.forEach(([a, b]) => { const p = i + a, q = j + b; if (p >= 0 && p <= 1 && q >= 0 && q <= 1 || x + p < 0) return; const m = M[at(x + p, y + q)]; if (m >= 0 && m < v) { v = m; best = [a, b]; } })); return best; }, near = (x, y, d) => o.some((g) => G.dist(g.cx, g.cy, x, y) < d);
    const wall = (x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([a, b]) => F.t[at(x + a, y + b)] === T.WALL && ![...F.doors, ...F.hydrants, ...F.ext, F.plan0].some((d) => G.dist(d.x, d.y, x + a, y + b) < 2)), add = (x, y, floor) => { const d = floor ? leave(x, y) : way(x, y), w = floor ? [0, 0] : wall(x, y); if (!d || !w) return; o.push({ id: 'guide' + f + '-' + o.length, f, x, y, cx: x + 0.5 + w[0] * 0.8 + (floor ? 0.5 : 0), cy: y + 0.5 + w[1] * 0.8 + (floor ? 0.5 : 0), dx: d[0], dy: d[1], nx: w[0], ny: w[1], two: null, floor, far: [M[at(x, y)], M[at(x, y)]] }); };
    for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) { if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => hall(x + a, y + b))) continue; const h = hall(x - 1, y) || hall(x + 2, y), v = hall(x, y - 1) || hall(x, y + 2), c = [[-1, -1], [2, -1], [-1, 2], [2, 2]].filter(([a, b]) => !hall(x + a, y + b)).length; if (h && v && c >= 3 && !near(x + 1, y + 1, 5) && !(f === 1 && F.exits.some(([a, b]) => G.isGate(a, b) && G.dist(a, b, x, y) < 9))) add(x, y, true); }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (hall(x, y) && !near(x + 0.5, y + 0.5, 11) && M[at(x, y)] > 5) add(x, y, false); return o;
  }

  // 한 층 짓기. o.up, o.down: 위아래 층이 있는지, o.lift: 승강기가 있는지, o.none: 없는 층
  function level(rnd, f, p, o) {
      const t = new Uint8Array(N), room = new Int16Array(N).fill(-1), solid = new Uint8Array(N), F = { f, t, room, solid, none: !!o.none, rooms: [], doors: [], items: [], hydrants: [], ext: [], descent: [], guides: [], exits: p.exits || [], plan: p };
      F.rooms.push({ id: 0, name: '복도', type: 'hall' }); if (F.none) return F; const carve = (x, y, w, h, v, r) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { t[at(i, j)] = v; room[at(i, j)] = r; } };
      p.halls.forEach((h) => carve(...h, T.FLOOR, 0));
      G.STAIRS.forEach((s) => { const r = F.rooms.length; F.rooms.push({ id: r, name: '계단 ' + s.id, type: 'stair', x: s.x, y: s.y, w: s.w, h: s.h }); carve(s.x, s.y, s.w, s.h, T.FLOOR, r); if (o.up) carve(...s.up, 2, 3, T.UP, r); else carve(...s.up, 2, 3, T.WALL, -1); if (o.down) carve(...s.down, 2, 3, T.DOWN, r); else carve(...s.down, 2, 3, T.WALL, -1); t[at(...s.door)] = T.DOOR; F.doors.push({ f, x: s.door[0], y: s.door[1], kind: 'fire', stair: s.id, open: false, propped: false }); });
      if (o.lift) { carve(21, 1, 4, 3, T.LIFT, -1); t[at(22, 4)] = t[at(23, 4)] = T.LIFT; }
      p.rooms.forEach(([name, type, x, y, w, h, doors, dress]) => { const r = F.rooms.length; F.rooms.push({ id: r, name, type, x, y, w, h, doors, dress }); carve(x, y, w, h, T.FLOOR, r); doors.forEach(([X, Y]) => { t[at(X, Y)] = T.DOOR; F.doors.push({ f, x: X, y: Y, kind: 'wood', open: false, burn: 0 }); }); });
      F.exits.forEach(([x, y]) => { t[at(x, y)] = T.EXIT; }); const item = (l, kind) => l.map(([x, y, nx, ny], i) => ({ kind, id: kind + f + '-' + i, f, x, y, nx, ny, ax: x + nx, ay: y + ny })); F.hydrants = item(p.hyd || o.hyd || HYD, 'hydrant'); F.ext = item(p.ext || o.ext || EXT, 'ext'); F.descent = item(p.descent || [], 'descent'); const [bx, by, bi, bj] = o.plan0 || [20, 4, 0, 1]; F.plan0 = { kind: 'plan', f, x: bx, y: by, nx: bi, ny: bj, ax: bx + bi, ay: by + bj }; F.guides = guides(F, f);
      const keep = new Uint8Array(N); F.doors.forEach((d) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) keep[at(G.clamp(d.x + i, 0, W - 1), G.clamp(d.y + j, 0, H - 1))] = 1; }); F.descent.forEach((d) => { for (let i = 0; i < 2; i++) keep[at(d.ax + d.nx * i, d.ay)] = 1; }); (p.keep || []).forEach(([x, y]) => { keep[at(x, y)] = 1; });
      const put = (r, kind, w, h, x, y) => { const c = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const k = at(i, j); if (i < r.x || j < r.y || i >= r.x + r.w || j >= r.y + r.h || solid[k] || keep[k] || t[k] !== T.FLOOR) return false; c.push(k); } c.forEach((k) => { solid[k] = 1; }); if (!whole(F, r)) { c.forEach((k) => { solid[k] = 0; }); return false; }
        const turn = y === r.y ? 0 : x + w === r.x + r.w && h >= w ? 1 : y + h === r.y + r.h ? 2 : x === r.x ? 3 : 0; F.items.push({ kind, x, y, w, h, room: r.id, v: rnd.int(1000), turn: ['bed', 'mybed'].includes(kind) && h > w ? (y + h === r.y + r.h && y !== r.y ? 2 : 0) : turn, food: r.type === 'food', book: r.type === 'class' || r.type === 'office', bed: r.type === 'bed' || /이불|포목|원단|옷/.test(r.name) }); return true; };
      (p.fixed || []).forEach(([name, kind, w, h, x, y]) => { const own = [], r = F.rooms.find((q) => q.name === name); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (keep[at(i, j)]) { keep[at(i, j)] = 0; own.push(at(i, j)); } if (!put(r, kind, w, h, x, y)) throw new Error('고정 가구를 못 놓음 ' + kind); own.forEach((k) => { keep[k] = 1; }); });
      F.rooms.forEach((r) => (DRESS[r.dress || r.type] || []).forEach(([kind, w, h, n, wall]) => { let left = typeof n === 'string' ? Math.max(1, Math.round(r.w * r.h / +n.slice(1))) : n; for (let tries = 0; left > 0 && tries < 60; tries++) { const turn = w !== h && rnd() < 0.5, a = turn ? h : w, b = turn ? w : h; let x = r.x + rnd.int(Math.max(1, r.w - a + 1)), y = r.y + rnd.int(Math.max(1, r.h - b + 1)); if (wall) { const s = rnd.int(4); if (s === 0) y = r.y; else if (s === 1) y = r.y + r.h - b; else if (s === 2) x = r.x; else x = r.x + r.w - a; } if (put(r, kind, a, b, x, y)) left--; } })); return F;
  }
  // 맵 메이커에서 바꾼 문, 창문, 유도등을 끼운다(maps.js)
  const fitted = (id, B, edit) => (D.applyMap ? D.applyMap(id, B, edit) : B);
  function build(id, edit) {
    const rnd = G.rng(id === 'market' ? 20261226 : 20261227), house = D.HOUSES[id], floors = []; for (let f = 0; f < 6; f++) floors.push(level(rnd, f, house.floors[f] || { halls: [], rooms: [], clutter: [], fires: [] }, { none: !house.floors[f], up: !!house.floors[f + 1], down: !!house.floors[f - 1], lift: !!house.lift, plan0: house.plan0, hyd: house.hyd, ext: house.ext }));
    const home = { f: 1, x: 22.5, y: 24.5, bed: { x: 22, y: 24 }, name: '1층 입구' }; [home.x, home.y] = D.HOUSES[id].home || G.turn(22.5, 24.5); return fitted(id, G.addYard({ floors, receiver: { f: 1, x: 11, y: 22 }, homes: { evac: home, owner: home } }), edit);
  }
  // 불꽃빌딩: 원래 건물을 짓고 두 층만 바꿔 끼운다. 경종 규칙의 newGame은 5층에서 침대방과 '공용 주방'을 이름으로 찾아 사람을 넣으므로, 판을 만드는 동안만 공부방을 침대방이라고 불러 준다
  const make0 = G.makeBuilding, game0 = G.newGame, SEAT = /^(1인실|스터디룸|집중실)/;
  const tower = (edit) => { const B = make0(), rnd = G.rng(20261228); [0, 5].forEach((f) => { B.floors[f] = level(rnd, f, VILLA[f], { up: f < 5, down: f > 0, lift: true }); }); return fitted('villa', B, edit); };
  G.makeBuilding = () => tower(); D.buildHouse = (id, edit) => (D.HOUSES[id] ? build(id, edit) : tower(edit));
  if (game0) G.newGame = function (opt) {
    D.useHouse('villa');
    const make1 = G.makeBuilding; G.makeBuilding = () => { const B = make1(); B.floors[5].rooms.forEach((r) => { if (SEAT.test(r.name)) { r.real = r.type; r.type = 'bed'; } }); return B; }; let S; try { S = game0(opt); } finally { G.makeBuilding = make1; }
    const F = S.B.floors[5], now = (n) => OLD5[n] || n; F.rooms.forEach((r) => { if (r.real) r.type = r.real; r.name = now(r.name); }); F.plan = Object.assign({}, F.plan, { fires: F.plan.fires.map(now) }); S.npcs.forEach((n) => { if (n.f === 5) n.room = now(n.room); }); S.origin[1] = now(S.origin[1]);
    // 노래방 손님: 방마다 둘씩 두세 방. 노랫소리에 경종을 늦게 듣는다
    const q = G.rng(opt.seed + 4127), B0 = S.B.floors[0]; q.shuffle(B0.rooms.filter((r) => r.dress === 'song')).slice(0, 2 + q.int(2)).forEach((r) => { for (let i = 0; i < 2; i++) { const c = G.freeCells(B0, r).filter(([x, y]) => !S.floors[0].block[at(x, y)] && !S.npcs.some((n) => n.f === 0 && G.dist(n.x, n.y, x + 0.5, y + 0.5) < 1.2)); if (!c.length) return; const [x, y] = q.pick(c); S.npcs.push({ id: S.npcs.length, f: 0, x: x + 0.5, y: y + 0.5, a: q() * 6.28, room: r.name, look: S.npcs.length, state: 'sleep', awake: true, wait: q.range(25, 70), deep: false, lost: q() < 0.14, air: 100, step: 0, speed: q.range(3, 4.3) }); } });
    return S;
  };
  // 경종 규칙의 newGame이 만드는 것과 같은 모양의 판을, 위반 없이 만든다
  D.newHouse = function (seed, id) {
    D.useHouse(id);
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
