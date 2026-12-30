// 벨이 울리기 전 소방서, 방 배치, 구급대, 스위치를 누르는 진압 4 (2D판만, 2026-12-27 사용자가 정함). station.js는 복사본이라 그대로 두고 duty.js 다음에 덧댄다
// 1) 벨 전에는 직원들이 행정업무, 훈련, 운동을 한다. 플레이어에게는 아무 일도 시키지 않는다
// 2) 체력단련실은 따로 있고, 대기실은 옷 갈아입는 작은 방이다. 침대는 두지 않는다
// 3) 구급대 세 명은 일반 직원과 똑같은 활동복 차림이고, 흰 헬멧만 쓰고 구급차에 탄다. 구급차는 아직 따라 나가지 않는다
// 5) 벨이 울려도 바로 뛰지 않는다. 하던 손을 멈추고 지령을 듣다가, 하던 일을 대충 내려놓고 움직인다 (2026-12-27, 사용자가 정함: "듣고 바로 움직이는게 너무 빠르다")
// 4) 출동 스위치는 사무실에서 일하던 진압 4가 누르고 같이 탄다. 사무실에는 아무도 안 남고, 펌프차에는 나까지 다섯 명이 탄다. 지령서를 안 챙기면 타려고 할 때 팀장이 막는다
(function (D) {
  'use strict';
  const M = D.STATION, PI = Math.PI, { clamp, lerp } = D, BELL = -1; // 벨은 지령 1초 전에 울린다 (duty.js)
  // 방 나누기: 예전 대기실(11.3칸)을 체력단련실과 작은 대기실로 가른다. 벽 상자는 station.js의 부딪힘 계산과 같은 물건이라 그 자리에서 값만 바꾼다
  const GYM = M.rooms.gym = [-12.6, 39, -4.6, 45.7], REST = M.rooms.rest = [-4.3, 39, -1.3, 45.7], move = (list, was, b) => { const o = list.find((q) => was.every((v, i) => q.b[i] === v)); b.forEach((v, i) => { o.b[i] = v; }); return o; }, away = (kind) => { M.things.filter((t) => t.kind === kind).forEach((t) => t.b.fill(-99)); M.things = M.things.filter((t) => t.kind !== kind); };
  // 차고로 나가는 문은 오른쪽 하나뿐이다. 차고 벽의 세면대를 치우고, 복도 서쪽 끝을 막아 화장실로 쓴다
  const WC = M.rooms.wc = [-12.6, 36.3, -9.2, 38.7]; M.rooms.hall[0] = -8.9; move(M.walls, [-12.6, 36, 0.9, 36.3], [-12.6, 36, 8, 36.3]); { const b = move(M.walls, [2.5, 36, 8, 36.3], [-99, -99, -99, -99]); M.walls = M.walls.filter((w) => w !== b); } away('wash');
  move(M.walls, [-12.6, 38.7, -6.2, 39], [-12.6, 38.7, -8.6, 39]); move(M.walls, [-4.7, 38.7, 1.1, 39], [-7.1, 38.7, -3.5, 39]); const wall = [[-2, 38.7, 1.1, 39], [-4.6, 39, -4.3, 45.7], [-9.2, 36.3, -8.9, 36.8], [-9.2, 38.2, -8.9, 38.7], /* 샤워실: 체력단련실 왼쪽 위 (2026-12-28, 사용자가 정함) */ [-10.4, 39, -10.1, 39.35], [-10.4, 40.35, -10.1, 41.2], [-12.6, 40.9, -10.1, 41.2]].map((b) => ({ b, h: M.walls[0].h })); M.walls.push(...wall);
  M.rooms.shower = [-12.6, 39, -10.4, 40.9]; M.gaps = M.gaps.filter((b) => b[0] !== -6.2 && b[0] !== 0.9).concat([[-9.2, 36.8, -8.9, 38.2], [-8.6, 38.7, -7.1, 39], [-3.5, 38.7, -2, 39], [-10.4, 39.35, -10.1, 40.35]]); away('bunk'); away('sofa2'); away('locker');
  // 새로 놓은 물건. 러닝머신은 앞판만 막고 발판은 밟고 올라간다
  const RUN = [-11.9, -10.8, -9.7], HOOK = [-12.6, 26.6, -12.2, 29], FIT = RUN.map((x) => ({ b: [x - 0.42, 45.2, x + 0.42, 45.58], h: 1.3, kind: 'runner' })).concat([{ b: [-8.6, 45.25, -7.5, 45.65], h: 0.6, kind: 'bells' }, { b: [-6.55, 43.7, -5.55, 45.4], h: 1.2, kind: 'press' }, { b: [REST[0], 40.35, REST[0] + 0.55, 45.35], h: 1.9, kind: 'lockers' }, { b: [REST[2] - 0.42, 41.2, REST[2], 44.2], h: 0.45, kind: 'seat' }, { b: [REST[2] - 0.36, 39.05, REST[2], 40.05], h: 0.9, kind: 'shoes' }, { b: [WC[0], 36.3, WC[0] + 1.35, 37.5], h: 2, kind: 'stall' }, { b: [WC[0], 37.5, WC[0] + 1.35, 38.7], h: 2, kind: 'stall' }, { b: [-10.95, 36.3, -9.65, 36.85], h: 0.85, kind: 'basin' }, { b: HOOK, h: 1.8, kind: 'aidrack' }, { b: [-12.6, 39.3, -12.42, 40.6], h: 2, kind: 'shower' }]); M.things.push(...FIT); const MORE = wall.concat(FIT);
  const out0 = D.keepOut; D.keepOut = function (p, rad) { out0(p, rad); for (const { b } of MORE) { const cx = clamp(p.x, b[0], b[2]), cy = clamp(p.y, b[1], b[3]), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d < rad && d > 1e-6) { p.x = cx + dx / d * rad; p.y = cy + dy / d * rad; } } };

  // 대기실은 장판 바닥이라 입구에서 신발을 벗는다. 이 줄(y)을 넘어 들어가면 신발이 문 앞에 남고, 나오면 다시 신는다. 누를 것은 없다
  const SILL = D.SILL = REST[1] + 1.05; D.barefoot = (p) => p.x > REST[0] && p.x < REST[2] && p.y > SILL;

  // 하나탱크: 구급차를 왼쪽으로 옮기고 펌프차와의 사이에 세운다. 셔터도 하나씩 따로 있다 (2026-12-31, 사용자가 정함). 자리는 tank.js의 D.TANK와 같다
  { const TANK = [-6.35, 23.2, -3.85, 31.7], h = M.walls[0].h; move(M.things, [-7.8, 23.3, -5.8, 28.7], [-10.9, 23.3, -8.9, 28.7]); { const d = M.drive.find((b) => b[0] === -7.8); d[0] = -10.9; d[2] = -8.9; } move(M.walls, [-13, 22, -9.3, 22.5], [-13, 22, -12.2, 22.5]); move(M.walls, [-4.3, 22, -2.6, 22.5], [-2.9, 22, -2.6, 22.5]); move(M.shut, [-9.3, 22.1, -4.3, 22.4], [-12.2, 22.1, -7.7, 22.4]);
    const post = { b: [-7.7, 22, -7.4, 22.5], h }, gate = { b: [-7.4, 22.1, -2.9, 22.4], h: 4.2, kind: 'shut' }, tank = { b: TANK, h: 3, kind: 'tank' }; M.walls.push(post); M.shut.push(gate); M.things.push(tank); MORE.push(post, gate, tank); }

  // 호스 말기: 동쪽 끝에서 서쪽으로 말면서 따라간다. k는 만 정도(0~1)
  const HOSE = { x0: 11.1, x1: 6.5, y: 33.9 }, rollAt = (k) => HOSE.x0 - (HOSE.x0 - HOSE.x1) * k;

  // stop: 벨이 울린 뒤 손을 멈추는 때, put: 내려놓기 시작하는 때(지령 "화재출동, 화재출동"은 1.6~3.3초), wait: 발을 떼는 때
  // 진압 1이 관창수다. 하늘색 헬멧을 쓰고 왼쪽 뒷문으로 타서, 현장에서도 왼쪽 뒤에서 내린다 (2026-12-31, 사용자가 정함)
  const CREW = [
    { job: '팀장', slot: 6.2, stop: -0.3, put: 2.4, wait: 3.5, v: 3.1, dress: 3.6, look: 4, at: [7.4, 43.58, -PI / 2], act: 'desk', path: [[5.3, 43.6], [1.95, 40.2], [1.9, 37.4], [8.7, 37.4], [8.75, 35.2], [6.4, 27.5]], out: [[5.4, 28.8], [2.1, 27.4], [1.95, 24.7]] },
    { job: '진압 1', slot: 9.6, stop: 0.1, put: 2.6, wait: 3.9, v: 3.2, dress: 4.4, look: 9, at: [rollAt(0) + 0.58, HOSE.y, PI], act: 'hose', path: [[9.6, 27.5]], out: [[6, 31.1], [3.2, 31.6], [1.6, 32.1], [-1.6, 32.1], [-2.1, 30.6], [-2.0, 26.6]] },
    { job: '진압 2', slot: 11.3, stop: 0.5, put: 1.9, wait: 4.1, v: 3.6, dress: 5.3, look: 15, at: [RUN[1], 44.3, PI / 2], act: 'run', path: [[RUN[1], 43.1], [-7.85, 39.7], [-7.8, 37.7], [8.6, 37.2], [8.9, 35.2], [11.2, 27.5]], out: [[6, 30.9], [3.4, 30.9], [2.3, 29.4], [1.95, 26.4]] },
  ];
  // 사무실에서 일하던 진압 4: 벨이 울리면 출동 스위치부터 누르고(to), 차고로 뛰어가 옷을 입고 탄다
  const SW = D.SWITCH; CREW.push({ job: '진압 4', slot: 10.45, stop: -0.5, put: 1.7, wait: 2.7, v: 3.5, dress: 3.6, look: 9, at: [7.05, 41.22, PI / 2], act: 'desk', to: [[6.1, 40.5], [SW.x + 0.05, SW.y + 0.62]], path: [[2, 40.1], [1.9, 37.5], [8.6, 37.5], [8.75, 35.2], [10.45, 27.5]], out: [[6, 31.3], [3.2, 31.3], [2.3, 29.9], [1.95, 27.7]] });
  // 구급대: 체력단련실에서 역기 드는 한 명, 마네킹으로 심폐소생술 훈련 두 명. hat: 헬멧을 쓰는 자리의 y
  D.CHEST = -9.3 - 0.43; /* 애니인형 가슴 한가운데 x */ const DOLL = D.DOLL = [-9.3, 31.85], AID = [
    { job: '구급 1', stop: 0.3, put: 2, wait: 4, v: 3.4, at: [-6.6, 41.9, -PI / 2], act: 'lift', hat: 28.6, path: [[-7.85, 40.4], [-7.8, 37.3], [8.5, 37], [8.7, 35.3], [1.6, 32.6], [-4.4, 32.3], [-7.1, 32.2], [-9.8, 30.2], [-11.5, 29.7], [-11.7, 28.6]], out: [[-11.5, 29.6], [-9.9, 29.45], [-9.9, 29.2]] },
    { job: '구급 2', stop: 0, put: 2.7, wait: 3.8, v: 3.15, at: [D.CHEST, DOLL[1] + 0.44, -PI / 2], act: 'press', hat: 27.8, path: [[-8.2, 31.2], [-9.8, 30.1], [-11.5, 29.7], [-11.7, 27.8]], out: [[-11.5, 29.5], [-9.4, 29.35], [-8.45, 29.35], [-8.5, 25]] },
    { job: '구급 3', stop: -0.2, put: 2.3, wait: 3.6, v: 3.15, at: [DOLL[0] - 1.45, DOLL[1], 0], act: 'bag', hat: 27, path: [[-11.2, 30], [-11.7, 27]], out: [[-11.4, 25.8], [-11.25, 25]] },
  ];

  // 탱크차: 운전원(주황 헬멧)과 진압 3(관창보조). 펌프차 뒤쪽으로 돌아 양쪽 문으로 탄다. 우리 출발은 이 둘을 기다리지 않는다 (2026-12-31, 사용자가 정함)
  const CHECK = { at: [-6.85, 27, 0], act: 'check', prop: 'board', path: [[-7, 32.2], [1.6, 32.6], [5, 30.4], [12, 27.5]] }, WASH = { at: [-3.4, 27.2, PI], act: 'wash', prop: undefined, v: 3.1, path: [[-3.2, 32.2], [1.6, 32.6], [5, 30.4], [12, 27.5]] }, OFFICE = [[8.9, 40.4], [2, 40.1], [1.9, 37.5], [8.6, 37.4], [8.75, 35.2], [8.75, 27.5]];
  const TANKER = [
    { job: '진압 3', slot: 8.75, stop: 0.2, put: 2.1, wait: 3.6, v: 3.4, dress: 3.7, at: [11.55, 40.1, 0], act: 'check' /* 의자에 앉히면 내가 쓸 의자가 줄어든다 */, path: OFFICE, out: [[6, 31], [3.2, 32.2], [-2.6, 32.3], [-3.3, 31.6], [-3.35, 24.9]] },
    Object.assign({ job: '탱크 운전원', slot: 12.05, stop: -0.1, put: 2.2, wait: 3.4, v: 3.4, dress: 3.7, out: [[6.4, 31.4], [3.2, 32.5], [-6.7, 32.3], [-6.85, 31.6], [-6.85, 24.9]] }, CHECK),
  ];

  // 너무 빨리 다 준비한다고 해서 모두 조금씩 늦춘다: 뛰는 빠르기 0.9배, 방화복 입는 시간 1.2배, 구급대 헬멧 쓰는 시간 1.9초(전에는 1.5초). 목표 0:30 안에 출발할 수는 있어야 한다 (2026-12-27, 사용자가 정함)
  const HAT = 1.9; [...CREW, ...AID, ...TANKER].forEach((c) => { c.v *= 0.9; if (c.dress) c.dress *= 1.2; });

  // 출동마다 직원들이 하던 일이 다르다: 0 훈련, 1 쉬는 시간, 2 장비 점검, 3 청소, 4 회의와 운동. 자리와 하던 일과 뛰는 길만 바뀌고, 옷 입고 타는 순서는 같다 (2026-12-27, 사용자가 정함)
  // up: 앉았다가 일어서는 자리. 자는 사람은 두지 않는다(침대를 뺀 것과 같은 까닭). 진압 4는 스위치를 눌러야 해서 늘 사무실에 있다
  const HALL = [8.6, 37.3], BAY = [8.75, 35.2], REST_OUT = [[-2.65, 40.4], [-2.75, 37.6], HALL, BAY], GYM_OUT = [[-7.85, 40.2], [-7.8, 37.5], HALL, BAY], WEST = [[1.6, 32.6], [-4.4, 32.3], [-7.1, 32.2], [-9.8, 30.2], [-11.5, 29.7]], AMB = [[-8.3, 29.7], [-9.8, 30], [-11.5, 29.7]], sit = (y) => ({ at: [REST[2] - 0.28, y, PI], act: 'sit', prop: 'phone', up: [REST[2] - 0.85, y] });
  const PLANS = D.PLANS = [
    {},
    { '탱크 운전원': Object.assign({}, WASH), '진압 1': Object.assign(sit(41.6), { path: [...REST_OUT, [9.6, 27.5]] }), '진압 2': Object.assign(sit(42.7), { prop: 'cup', path: [...REST_OUT, [11.2, 27.5]] }), '구급 2': { at: [-8.4, 42.4, -PI / 2], act: 'stretch', path: [...GYM_OUT, ...WEST, [-11.7, 27.8]] }, '구급 3': { at: [RUN[2], 44.3, PI / 2], act: 'run', path: [[RUN[2], 43.1], ...GYM_OUT, ...WEST, [-11.7, 27]] } },
    { '진압 3': { at: [-5.1, 32.15, -PI / 2], act: 'check', v: 2.7, path: [[1.6, 32.6], [5, 30.4], [8.75, 27.5]] }, '팀장': { at: [1.78, 25.4, PI], act: 'check', prop: 'board', path: [[2.2, 27.6], [6.4, 27.5]] }, '진압 1': { at: [11.6, 31, 0], act: 'check', v: 2.7, dress: 5.6, path: [[10.2, 28.6], [9.6, 27.5]] }, '진압 2': { at: [-11.5, 34, PI], act: 'check', dress: 7, path: [[-7, 32.4], [1.9, 32.6], [5, 29.6], [11.2, 27.5]] }, '구급 1': { at: [-8.45, 26, PI], act: 'check', v: 2.6, prop: 'board', path: [...AMB, [-11.7, 28.6]] }, '구급 2': { at: [-9.9, 29.1, -PI / 2], act: 'check', v: 2.6, path: [[-11.5, 29.7], [-11.7, 27.8]] }, '구급 3': { at: [-11.5, 30.9, PI], act: 'check', v: 2.6, path: [[-11.2, 29.6], [-11.7, 27]] } },
    { '탱크 운전원': Object.assign({}, WASH), '진압 3': { at: [5.4, 37.5, -PI / 2], act: 'mop', v: 3, path: [[8.6, 37.4], [8.75, 35.2], [8.75, 27.5]] }, '팀장': { at: [11.55, 40.1, 0], act: 'check', path: [[1.95, 40.15], [1.9, 37.4], [8.7, 37.4], BAY, [6.4, 27.5]] }, '진압 1': { at: [6.6, 32, -PI / 2], act: 'mop', v: 2.7, dress: 5.6, path: [[9.6, 27.5]] }, '진압 2': { at: [1.76, 28.4, PI], act: 'wash', v: 2.7, dress: 8.6, path: [[3, 28.8], [11.2, 27.5]] }, '진압 4': { at: [3.7, 41.9, -PI / 2], act: 'mop' }, '구급 1': { at: [-8.42, 26, PI], act: 'wash', path: [...AMB, [-11.7, 28.6]] }, '구급 2': { at: [-8.2, 42.6, -PI / 2], act: 'mop', path: [...GYM_OUT, ...WEST, [-11.7, 27.8]] }, '구급 3': Object.assign(sit(42.6), { path: [...REST_OUT, ...WEST, [-11.7, 27]] }) },
    { '진압 3': { at: [3.3, 42.9, 2.6], act: 'stand', path: [[1.95, 40.2], [1.9, 37.4], HALL, BAY, [8.75, 27.5]] }, '팀장': { at: [1.2, 45.1, -PI / 2], act: 'stand', prop: 'board', path: [[2.8, 45], [2.8, 42.6], [1.95, 40.2], [1.9, 37.4], [8.7, 37.4], BAY, [6.4, 27.5]] }, '진압 1': { at: [0.8, 42.8, PI / 2], act: 'stand', path: [[1.9, 40.2], [1.9, 37.5], HALL, BAY, [9.6, 27.5]] }, '진압 4': { at: [2.75, 43.7, PI], act: 'stand', put: 1.4, wait: 2.3 }, '구급 2': { at: [-9.6, 42, -PI / 2], act: 'stretch', path: [...GYM_OUT, ...WEST, [-11.7, 27.8]] }, '구급 3': Object.assign(sit(42.6), { path: [...REST_OUT, ...WEST, [-11.7, 27]] }) },
  ];
  // 판마다 따로 적은 빠르기와 옷 입는 시간도 똑같이 늦춘다
  PLANS.forEach((p) => Object.values(p).forEach((c) => { if (c.v) c.v *= 0.9; if (c.dress) c.dress *= 1.2; }));
  // 쉬는 사람은 나까지 많아도 두 명이다. 내가 대기실에서 시작하면 앉아 쉬는 사람은 한 명만 두고, 나머지는 장비를 점검한다 (2026-12-28, 사용자가 정함)
  const cast = (k, start) => (k === 1 && start === 2 ? Object.assign({}, PLANS[1], { '진압 2': PLANS[2]['진압 2'] }) : PLANS[k]);
  // 다음 판에 할 일: 바로 앞 판과는 겹치지 않는다
  let last = -1; D.nextPlan = (seed) => { let k = Math.floor(D.rng(seed + 911)() * (last < 0 ? PLANS.length : PLANS.length - 1)); if (last >= 0 && k >= last) k++; return (last = k); };

  // 내가 시작하는 자리: 사무실, 화장실(늘 변기칸), 대기실(옷장 앞), 체력단련실(비어 있는 러닝머신), 가끔 샤워실. 출동마다 바뀌고 바로 앞 판과 안 겹친다 (2026-12-27, 사용자가 정함)
  // 하던 모습일 뿐이라 시키는 일은 없다. 움직이는 키를 누르거나 벨이 울리면 그만둔다
  const STARTS = D.STARTS = [null, { name: '화장실', at: [-12.02, 38.1, 0], act: 'toilet', out: [-10.92, 38.1] }, { name: '대기실', at: [-3.4, 43.3, PI], act: 'locker' }, { name: '체력단련실', at: [RUN[0], 44.3, PI / 2], act: 'run' }, { name: '샤워실', at: [-11.8, 39.95, PI], act: 'shower' }];
  const ODDS = [2, 2, 2, 2, 1]; // 샤워실은 10초가 걸려서 반만 나온다
  // 하던 일을 끝내야 나갈 수 있는 자리. 움직이는 키를 누르면 차례로 저절로 한다 (2026-12-28, 사용자가 정함)
  const SLOW = D.SLOW = { toilet: { think: '하필 화장실에 있는데!', do: [['나갈 준비 하는 중', 3], ['바지 올리는 중', 2]] }, shower: { think: '샤워 중인데 출동이라니!', do: [['물 잠그는 중', 1.5], ['몸 닦는 중', 4], ['옷 입는 중', 4.5]] } };
  // 화면에 띄울 말과 끝난 정도: 신발, 변기칸, 샤워실
  D.busyOf = (S) => { if (S.state !== 'walk') return null; if (S.shoe > 0) return { name: S.sock ? '신발 신는 중' : '신발 벗는 중', k: 1 - S.shoe / D.SHOE }; const w = S.mine, L = w && SLOW[w.act]; if (!L) return null; if (!w.quit) return S.t >= BELL ? { name: '이동 키를 누르면 나갈 준비를 한다', k: 0 } : null; const q = L.do[w.at1 || 0]; return { name: q[0], k: clamp(w.in / q[1], 0, 1) }; };
  let lastAt = -1; D.nextStart = (seed) => { const o = ODDS.map((v, i) => (i === lastAt ? 0 : v)); let r = D.rng(seed + 613)() * o.reduce((a, v) => a + v, 0), k = 0; while ((r -= o[k]) >= 0 && k < o.length - 1) k++; return (lastAt = k); };
  // 샤워실에서 몸에 걸친 것. 글과 같은 차례로 바뀐다: 'towel' 수건, 'pants' 수건에 바지, 'shirt' 검은 티셔츠, 'coat' 활동복 상의, 0 모자까지 다 입음 (2026-12-28, 사용자가 찾음: 닦는 중에 물이 나오고 옷은 입기도 전에 다 입고 있었다)
  const wearOf = D.wearOf = (w) => { if (!w || w.act !== 'shower') return 0; if (!w.quit || !(w.at1 >= 1)) return 'wet'; if (w.at1 < 2) return 'towel'; const u = w.in / SLOW.shower.do[2][1]; return u < 0.12 ? 'towel' : u < 0.36 ? 'pants' : u < 0.62 ? 'shirt' : u < 0.9 ? 'coat' : 0; };
  // 물줄기 세기(0~1): 물 잠그는 중에 줄어서 다 잠그기 전에 멎는다
  const flowOf = D.flowOf = (w) => (!w || w.act !== 'shower' ? 0 : !w.quit ? 1 : w.at1 ? 0 : clamp(1 - w.in / (SLOW.shower.do[0][1] * 0.8), 0, 1));
  function idle(S, inp, dt) {
    const w = S.mine, p = S.me; if (!w) return; const end = () => { S.mine = null; p.pose = null; p.hands = null; p.wear = 0; }; if (S.state !== 'walk') return void end(); const L = SLOW[w.act], t = S.clk; p.wear = wearOf(w); if (w.act === 'step') { w.k = Math.min(1, w.k + dt / 0.35); p.x = lerp(w.from[0], w.at[0], w.k); p.y = lerp(w.from[1], w.at[1], w.k); p.vx = p.vy = p.v = 0; p.step += dt * 2; w.reach = 0; if (w.k >= 1) end(); return; } if (!L && (inp.go || inp.side || S.t >= BELL)) return void end();
    p.vx = p.vy = p.v = 0; if (w.k < 1) { w.k = Math.min(1, w.k + dt / 0.25); p.x = lerp(w.from[0], w.at[0], w.k); p.y = lerp(w.from[1], w.at[1], w.k); p.a = D.angle(w.from[2] + D.angle(w.at[2] - w.from[2]) * w.k); } else [p.x, p.y, p.a] = w.at; // 걸어와서 기구에 설 때는 잠깐 사이에 자리를 잡는다
    if (L) {
      if (w.act === 'toilet') p.pose = w.at1 ? null : 'sit'; w.reach = 0.35 + Math.sin(t * 1.3) * 0.06; if (S.t >= 1.8 && !w.sighed && !w.quit) { w.sighed = true; S.ev.push({ n: 'think', text: L.think }); }
      if (!w.quit) { if (S.t < BELL || !(inp.go || inp.side)) return; /* 벨이 울리기 전에는 못 나온다. 하필 이때 출동이 걸려 늦어지는 자리다 (2026-12-28, 사용자가 정함) */ w.quit = true; w.at1 = 0; w.in = 0; S.ev.push({ n: 'shoe' }); } w.in += dt; w.reach = 0.6 + Math.sin(t * 9) * 0.3;
      if (w.at1 < L.do.length) { if (w.in >= L.do[w.at1][1]) { w.at1++; w.in = 0; if (w.at1 < L.do.length) S.ev.push({ n: 'shoe' }); } if (w.at1 < L.do.length) return; if (!w.out) return void end(); w.from = w.at; w.at = [...w.out, 0]; w.k = 0; w.act = 'step'; }
      return;
    }
    if (w.act === 'type' || w.act === 'write') { const q = DESK(w.act, t); p.pose = 'sit'; p.hands = q.hands.map((v) => v * w.k); w.reach = Math.min(1, q.hands[1]) * w.k; if (w.k >= 1) p.a = w.at[2] + q.turn; return; }
    w.run = w.act === 'run'; if (w.run) p.step += dt * 2.5; if (w.act === 'lift') w.lift = (0.5 - Math.cos(t * 2.2) * 0.5) * w.k; w.reach = w.run ? 0 : w.act === 'lift' ? 1 : 0.6 + Math.sin(t * 1.7) * 0.3;
  }
  // 체력단련실: 비어 있는 러닝머신이나 역기 앞에 서면 바로 운동한다. 움직이면 그만두고, 다시 서면 또 한다 (2026-12-28, 사용자가 정함)
  const SPOTS = D.SPOTS = [...RUN.map((x) => ({ act: 'run', at: [x, 44.3, PI / 2], b: [x - 0.45, 43.5, x + 0.45, 45.3] })), { act: 'lift', at: AID[0].at, b: [-7.45, 41, -5.75, 42.7] },
    // 사무실: 의자에 가면 앉아서 일한다. 컴퓨터 앞이면 자판을 치고(type), 서류 앞이면 적는다(write) (2026-12-30, 사용자가 정함). 의자 자리는 depot.js의 그림과 같다
    ...[[7.1, 0, 'type'], [8.9, 0, 'write'], [7.4, 1, 'write'], [9, 1, 'type'], [10.3, 1, 'write']].map(([x, low, act]) => ({ act, at: [x, low ? 43.56 : 41.14, low ? -PI / 2 : PI / 2], b: low ? [x - 0.5, 43.1, x + 0.5, 44.15] : [x - 0.5, 40.55, x + 0.5, 41.6] }))];
  // 책상에서 두 손이 하는 일 [왼손, 오른손]과 고개가 도는 정도. 자판은 두 손이 번갈아, 적을 때는 오른손만 움직이고 가끔 멈춰 읽는다
  const DESK = D.deskWork = (act, t) => { if (act === 'type') { const on = Math.sin(t * 0.7) > -0.75 ? 1 : 0; return { hands: [1.4 + Math.sin(t * 13) * 0.09 * on, 1.4 - Math.sin(t * 13 + 0.6) * 0.09 * on] /* 1이면 가슴 앞, 1.4면 책상 위 */, turn: Math.sin(t * 0.5) * 0.06 }; } const on = clamp(Math.sin(t * 0.8) * 4 + 2.2, 0, 1); return { hands: [1.3, 1.42 + (Math.sin(t * 9) * 0.07 + Math.sin(t * 1.6) * 0.07) * on], turn: Math.sin(t * 0.6) * 0.09 }; };
  function gym(S, inp, dt) { const p = S.me; if (S.mine || S.state !== 'walk' || S.t >= BELL - 0.3 || inp.go || inp.side) return; const q = SPOTS.find((o) => p.x > o.b[0] && p.x < o.b[2] && p.y > o.b[1] && p.y < o.b[3] && ![...S.crew, ...S.aid, ...S.tank].some((m) => Math.hypot(m.x - o.at[0], m.y - o.at[1]) < 0.7)); if (q) S.mine = { act: q.act, at: q.at, k: 0, from: [p.x, p.y, p.a] }; }

  const new0 = D.newStation, step0 = D.stepStation, todo0 = D.stationTodo;
  D.newStation = function (seed, plan, start) {
    const S = new0(seed), P = cast(S.plan = plan || 0, start); S.t = BELL - 6.5 - D.rng(seed + 57)() * 2; /* 시작부터 첫 지령(1.6초)까지 9~11초. 전에는 14~17초라 너무 길었다(3분의 2로 줄임) */ S.clk = 0;
    S.crew = CREW.map((c) => Object.assign({}, c, P[c.job])).map((c) => ({ c: Object.assign({}, c, c.to ? { wait: Infinity } : {}), prop: c.prop, from: c.wait, v: c.v, /* 스위치를 누를 때까지는 station.js가 움직이지 않는다 */ x: c.at[0], y: c.at[1], a: c.at[2], i: 0, stage: 'run', step: 0, t: 0, dressed: 0, moving: false }));
    S.aid = AID.map((c) => Object.assign({}, c, P[c.job])).map((c) => ({ c, prop: c.prop, from: c.wait, v: c.v, x: c.at[0], y: c.at[1], a: c.at[2], i: 0, stage: 'run', step: 0, hat: 0, moving: false })); S.tank = TANKER.map((c) => Object.assign({}, c, P[c.job])).map((c) => ({ c, prop: c.prop, from: c.wait, v: c.v, x: c.at[0], y: c.at[1], a: c.at[2], i: 0, stage: 'run', step: 0, dressed: 0, moving: false })); if (![...S.crew, ...S.aid].some((m) => m.c.act === 'run')) S.belt = 0; [...S.crew, ...S.aid, ...S.tank].forEach((m) => { if (m.c.act !== 'hose') work(S, m, 0); }); /* 첫 장면부터 하던 자리에 있다 */ if (STARTS[start || 0]) { S.mine = Object.assign({ k: 1 }, STARTS[start]); idle(S, {}, 0); } else { gym(S, {}, 0); if (S.mine) { S.mine.k = 1; idle(S, {}, 0); } } /* 사무실에서는 의자에 앉아 일하던 모습으로 시작한다. 서 있다가 미끄러지듯 앉지 않게 (2026-12-30) */ return S;
  };
  D.resting = (S) => S.t < BELL; D.itemOf = (S) => (S.target ? M.items[S.target] : null);
  // 여러 번 하는 사람은 기다리지 않게 벨을 바로 울릴 수 있다
  D.ringNow = (S) => { if (S.t < BELL - 0.02) S.t = BELL - 0.02; };
  // 복도에서는 모두 같은 활동복 차림이라 방화복 말을 하면 구급대원이 한 말처럼 보인다. 방화복을 실제로 입는 대원이 걸이 앞에서 입기 시작할 때 말한다 (2026-12-27, 사용자가 정함)
  const DRESS = '방화복부터 입겠습니다!';
  const NOSHEET = '지령서 안 가져왔어? 사무실에서 챙겨 와!';
  // 지령이 떨어진 뒤 지령서 없이 차고에 들어서면 혼잣말로 깨닫는다. 한 판에 한 번 (2026-12-27, 사용자가 정함)
  const FORGOT = '아 맞다 지령서 안 챙겼다', inBay = (p) => p.y < M.rooms.bay[3];
  // 벨이 울린 뒤 내가 뛰는 빠르기. station.js 값(초당 4.5m, 방화복을 입으면 4.0m)에 곱한다. 동료보다 혼자 너무 빨랐다 (2026-12-27, 사용자가 정함)
  const PACE = D.MYPACE = 0.8; D.SHOE = 1;
  D.stepStation = function (S, inp, dt) {
    const was = inBay(S.me), raw = inp; S.clk += dt; if (S.mine && (SLOW[S.mine.act] || S.mine.act === 'step')) inp = Object.assign({}, inp, { go: 0, side: 0, turn: 0, use: false }); [...S.crew, ...S.aid, ...S.tank].forEach((m) => { pace(S, m); if (S.t + dt >= BELL && S.t >= m.from) m.reach = 0; });
    // 지령서가 없으면 운전석에 못 탄다. 옷을 덜 입었을 때 하는 말은 station.js에 있다
    if (S.state === 'walk' && S.target === 'door' && S.has.helmet && !S.has.sheet && inp.use) { if (S.t > (S.deny || 0)) { S.deny = S.t + 4; S.ev.push({ n: 'deny', text: NOSHEET }); } inp = Object.assign({}, inp, { use: false }); }
    if (S.state === 'walk' && S.t >= 0) { const k = PACE / Math.max(1, Math.hypot(inp.go, inp.side)); inp = Object.assign({}, inp, { go: inp.go * k, side: inp.side * k }); }
    // 대기실 장판을 드나들 때 신발을 벗고 신는 데 1초씩 걸린다. 그동안은 그 자리에 선다 (2026-12-28, 사용자가 정함)
    if (S.state === 'walk') { const on = D.barefoot(S.me); if (S.sock === undefined) S.sock = on; if (on !== S.sock && !S.shoe) { S.shoe = D.SHOE; S.ev.push({ n: 'shoe', off: on }); } if (S.shoe) { S.shoe = Math.max(0, S.shoe - dt); S.me.vx = S.me.vy = 0; inp = Object.assign({}, inp, { go: 0, side: 0, use: false }); if (S.shoe < 1e-6) { S.shoe = 0; S.sock = on; } } }
    step0(S, inp, dt); idle(S, raw, dt); gym(S, raw, dt); if (S.t > 0 && !was && inBay(S.me)) S.entered = true; if (S.entered && !S.forgot && S.state === 'walk' && !S.has.sheet && D.sheetReady(S) && inBay(S.me)) { S.forgot = true; S.ev.push({ n: 'think', text: FORGOT }); }
    [...S.crew, ...S.aid, ...S.tank].forEach((m) => { if (S.t < m.from) before(S, m, dt); }); S.aid.forEach((m) => aid(S, m, dt)); S.tank.forEach((m) => tanker(S, m, dt)); S.crew.forEach((m) => { if (!m.c.to) return; toSwitch(S, m, dt); if (m.stage === 'dress' && !m.told) { m.told = true; if (S.pickChat % 2 === 0 && !(S.nth >= 2)) S.ev.push({ n: 'chat', who: m.c.job, m, text: DRESS }); } }); S.me.bare = S.state === 'walk' && !!S.sock; [...S.crew, ...S.aid, ...S.tank].forEach((m) => { m.bare = m.stage === 'run' && D.barefoot(m); if (S.t >= m.from) { m.pose = null; if (m.prop && !m.drop) { m.drop = m.prop; m.prop = null; } } });
    if (S.state === 'walk') [...S.aid, ...S.tank].forEach((m) => { if (m.stage === 'in') return; const p = S.me, dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 0.01) { p.x += dx / d * (0.5 - d) * 0.5; p.y += dy / d * (0.5 - d) * 0.5; D.keepOut(p, 0.27); } });
  };

  // 다른 사람들이 하는 일
  const roll = D.rollOf = (t) => { const q = t % 9; return q < 7 ? q / 7 : q < 7.8 ? 1 : 1 - (q - 7.8) / 1.2; }; // 다 말면 다시 편다
  const typing = (t, m) => 0.72 + Math.sin(t * 5 + m.c.at[0]) * 0.1;
  // 처음 몇 걸음은 걷다가 차츰 빨라진다
  const pace = (S, m) => { m.c.v = m.v * D.lerp(0.5, 1, clamp((S.t - m.from) / 1.6, 0, 1)); };
  const ease = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  // 발을 떼기 전: 하던 일 → 손을 멈추고 듣기 → 내려놓기
  function before(S, m, dt) { if (S.t < m.c.stop) work(S, m, dt); else { if (!m.held) m.held = { x: m.x, y: m.y, a: m.a, reach: m.reach || 0, lift: m.lift || 0 }; if (m.hands) m.hands = m.pose = null; settle(S, m, dt); } }
  // hear: 고개를 들고 듣는 정도, k: 내려놓은 정도(0~1)
  function settle(S, m, dt) {
    const c = m.c, w = c.act, h = m.held, k = ease((S.t - c.put) / (m.from - 0.25 - c.put)), hear = ease((S.t - c.stop) / 0.5) * (1 - k), hand = Math.sin(k * PI); m.moving = false; const turn = (d) => { m.a = h.a + d * hear; };
    if (w === 'sit') { const up = ease(k * 1.6 - 0.6); m.pose = k < 0.55 ? 'sit' : null; m.x = lerp(h.x, c.up[0], up); m.y = lerp(h.y, c.up[1], up); turn(0.4); m.reach = lerp(h.reach, 0.25, hear) * (1 - k); if (k > 0.35) stow(m); /* 화면을 끄거나 잔을 놓고 일어선다 */ }
    else if (NEAR.includes(w)) { turn(0.6); m.reach = lerp(h.reach, 0.3, hear) * (1 - k) + hand * 0.8; if (k > 0.5) stow(m); /* 들고 있던 것을 내려놓는다 */ }
    else if (w === 'desk') { turn(c.to ? 0.5 : -0.45); m.reach = lerp(h.reach, 0.35, hear) * (1 - k) + hand * 0.95; /* 서류를 밀어 놓고 일어선다 */ }
    else if (w === 'hose') { turn(0.55); m.reach = Math.max(h.reach * (1 - ease((S.t - c.stop) / 0.5)) + 0.45 * hear, hand); m.x = h.x + 0.2 * ease(k * 2 - 1); /* 말던 호스를 바닥에 놓고 물러선다 */ }
    else if (w === 'run') { S.belt = 1 - ease((S.t - c.stop) / 1.7); if (S.belt > 0.03) { m.moving = true; m.step += dt * 2.5 * S.belt; } m.reach = hand * 0.9; /* 정지 단추를 누르고 발판이 서면 내려선다 */ }
    else if (w === 'lift') { m.lift = lerp(h.lift, 0.12, ease((S.t - c.stop) / 0.8)) * (1 - ease(k * 1.5)); m.reach = 1 - ease((k - 0.65) / 0.35); }
    else if (w === 'press') { m.y = lerp(h.y, c.at[1], ease((S.t - c.stop) / 0.3)); turn(0.6); m.reach = lerp(h.reach, 0.4, hear) * (1 - k); S.dip = 0; }
    else { turn(-0.5); m.reach = 0.9 * (1 - ease((k - 0.5) / 0.5)); }
  }
  // 앉아 있거나 닦거나 살펴보는 일. 손에 든 것(prop)은 그림에서 붙인다
  const NEAR = ['stand', 'check', 'mop', 'wash', 'stretch'], stow = (m) => { if (m.prop) { m.drop = m.prop; m.prop = null; m.put = [m.x, m.y, m.a]; } };
  function work(S, m, dt) {
    { const w = m.c.act, [x, y, a] = m.c.at, t = S.clk + m.c.at[1] * 3; m.moving = false;
      if (w === 'sit') { m.pose = w; m.reach = m.c.prop === 'cup' ? 0.45 + 0.35 * ease(Math.sin(t * 0.9) * 3 - 1.6) : 0.6 + Math.sin(t * 2.3) * 0.04; }
      else if (w === 'stand') { m.a = a + Math.sin(t * 0.7) * 0.22; m.reach = m.c.prop === 'board' ? 0.7 : m.c.prop ? 0.45 + 0.35 * ease(Math.sin(t * 0.9) * 3 - 1.6) : 0.12; }
      else if (w === 'check') { const s = Math.sin(t * 0.55) * 0.55, v = Math.cos(t * 0.55); m.x = x - Math.sin(a) * s; m.y = y + Math.cos(a) * s; m.moving = Math.abs(v) > 0.35; m.step += dt * Math.abs(v) * 0.8; m.a = a + Math.sin(t * 1.3) * 0.2; m.reach = 0.6 + Math.sin(t * 2) * 0.3; }
      else if (w === 'mop') { const s = Math.sin(t * 0.4) * 0.8; m.prop = 'mop'; m.x = x + s; m.moving = Math.abs(Math.cos(t * 0.4)) > 0.3; m.step += dt * 0.7; m.a = a + Math.sin(t * 3) * 0.28; m.reach = 0.75 + Math.sin(t * 3) * 0.2; }
      else if (w === 'wash') { const s = Math.sin(t * 0.35) * 0.9; m.prop = 'sponge'; m.x = x; m.y = y + s; m.a = a + Math.sin(t * 5) * 0.16; m.reach = 0.85 + Math.sin(t * 5) * 0.15; m.moving = Math.abs(Math.cos(t * 0.35)) > 0.5; m.step += dt * 0.6; }
      else if (w === 'stretch') { m.a = a + Math.sin(t * 1.6) * 0.7; m.reach = 0.5 + 0.5 * Math.sin(t * 0.8); } }
    { const w = m.c.act, t = S.clk; if (w === 'desk') { m.reach = typing(t, m); const q = DESK(m.c.job === '팀장' ? 'write' : 'type', t + m.c.at[0]); m.pose = 'sit'; m.hands = q.hands; m.a = m.c.at[2] + q.turn; } else if (w === 'run') { S.belt = 1; m.moving = true; m.step += dt * 2.5; } else if (w === 'hose') { const k = S.hisRoll = roll(t); m.x = rollAt(k) + 0.58; m.reach = 0.85 + Math.sin(t * 7) * 0.15; } else if (w === 'lift') { m.reach = 1; m.lift = 0.5 - Math.cos(t * 2.2) * 0.5; } else if (w === 'press') { m.reach = 1; S.dip = Math.max(0, Math.sin(t * 11.5)); m.y = m.c.at[1] - S.dip * 0.07; /* 1분에 110번 */ } else if (w === 'bag') { m.reach = 0.9; m.x = m.c.at[0] + Math.max(0, Math.sin(t * 1.3)) * 0.04; } }
  }
  // 길을 따라 한 걸음. 다 왔으면 true. 내가 앞을 막으면 잠깐 기다린다
  function go(S, m, L, v, dt) {
    const [gx, gy] = L[m.i], dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy), k = Math.min(d, v * dt), q = S.me;
    if (S.state === 'walk' && (q.x - m.x) * dx + (q.y - m.y) * dy > 0 && Math.hypot(q.x - m.x, q.y - m.y) < 0.62) { if ((m.block = (m.block || 0) + dt) < 0.8) return false; } else m.block = 0;
    m.moving = true; m.step += v * dt; face(m, Math.atan2(dy, dx), dt); if (d > 1e-4) { m.x += dx / d * k; m.y += dy / d * k; } return d - k < 0.12 && ++m.i >= L.length;
  }
  const face = (m, a, dt) => { m.a = D.angle(m.a + D.angle(a - m.a) * Math.min(1, dt * 10)); };
  // 진압 4: 스위치로 뛰어가 누르고 나면 다른 대원과 똑같이 station.js가 움직인다
  function toSwitch(S, m, dt) {
    const c = m.c; if (c.wait !== Infinity || S.t < m.from) return; m.moving = false;
    if (!m.at) { if (go(S, m, c.to, c.v, dt)) { m.at = true; m.push = 0; } return; }
    face(m, -PI / 2, dt); m.push += dt; m.reach = Math.min(1, m.push * 4); if (m.push > 0.35 && !S.pressed) { S.pressed = true; S.ev.push({ n: 'press', who: c.job }, { n: 'chat', who: c.job, m, text: '셔터 엽니다!' }); } if (m.push > 0.7) { c.wait = S.t; m.i = 0; m.reach = 0; }
  }
  // 구급대: 헬멧 걸이까지 뛰어가 흰 헬멧을 쓰고 구급차에 탄다
  function aid(S, m, dt) {
    const c = m.c; if (S.t < BELL) return; m.moving = false; if (m.stage === 'in' || S.t < c.wait) return;
    if (m.stage === 'hat') { m.a = D.angle(m.a + D.angle(PI - m.a) * Math.min(1, dt * 9)); m.hat = Math.min(1, m.hat + dt / HAT); m.reach = m.hat < 0.5 ? 1 : 0; if (m.hat >= 1) { m.stage = 'out'; m.i = 0; } return; }
    if (go(S, m, m.stage === 'run' ? c.path : c.out, c.v, dt)) { m.stage = m.stage === 'run' ? 'hat' : 'in'; if (m.stage === 'in') S.ev.push({ n: 'board', job: c.job }); }
  }
  // 탱크차에 타는 둘: 걸이에서 방화복을 입고 탄다
  function tanker(S, m, dt) {
    const c = m.c; if (S.t < BELL) return; m.moving = false; if (m.stage === 'in' || S.t < c.wait) return;
    if (m.stage === 'dress') { face(m, -PI / 2, dt); m.dressed = Math.min(1, m.dressed + dt / c.dress); if (m.dressed >= 1) { m.stage = 'out'; m.i = 0; } return; }
    if (go(S, m, m.stage === 'run' ? c.path : c.out, c.v * (m.stage === 'out' ? 0.92 : 1), dt)) { m.stage = m.stage === 'run' ? 'dress' : 'in'; if (m.stage === 'in') S.ev.push({ n: 'board', job: c.job }); }
  }
  D.tankReady = (S) => S.tank.every((m) => m.stage === 'in');
  D.aidReady = (S) => S.aid.every((m) => m.stage === 'in');

  const A = globalThis.G && globalThis.G.art; if (!A || typeof document === 'undefined') return;
  const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  // 바닥에 놓인 것과 돌아가는 발판. 사람보다 먼저 그린다
  const READY = D.ready = {};
  READY.floor = function (c, S) {
    const all = [...S.crew, ...S.aid, ...S.tank];
    // 호스: 아직 안 만 쪽은 납작하게 누워 있고, 만 쪽은 둥글게 커진다
    if (S.crew.some((m) => m.c.act === 'hose')) { const y = HOSE.y, k = S.hisRoll || 0, x = rollAt(k), r = 0.13 + 0.17 * Math.sqrt(k), end = HOSE.x1 - 0.5; c.lineCap = 'butt'; [['rgba(0,0,0,.35)', 0.15, 0.04], ['#a89a6c', 0.13, 0], ['#ddd1a6', 0.09, 0]].forEach(([f, w, o]) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(x, y + o); c.lineTo(end, y + o); c.stroke(); }); box(c, end - 0.14, y - 0.07, 0.17, 0.14, 0.03, '#8b9296'); box(c, end - 0.2, y - 0.055, 0.07, 0.11, 0.02, '#c9ced0');
      const im = A.img.hoseroll; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 0.03, y + 0.05, r, 0, 7); c.fill(); if (im) { c.save(); c.translate(x, y); c.rotate(-k * 14); c.imageSmoothingQuality = 'high'; c.drawImage(im, -r * 1.12, -r * 1.08, r * 2.24, r * 2.16); c.restore(); } else { c.fillStyle = '#ddd1a6'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
    // 러닝머신 발판이 흘러가는 줄
    S.belt = S.belt === undefined ? 1 : S.belt; S.flow = (S.flow || 0) + S.belt * Math.max(0, S.clk - (S.clk0 === undefined ? S.clk : S.clk0)); S.clk0 = S.clk; if (S.belt > 0.01) for (const m of all) { if (m.c.act !== 'run') continue; const x = m.c.at[0], y0 = 43.55, y1 = 45.13; c.save(); c.beginPath(); c.rect(x - 0.27, y0, 0.54, y1 - y0); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; for (let y = y0 - (S.flow * 2.6 % 0.3); y < y1; y += 0.3) c.fillRect(x - 0.27, y, 0.54, 0.05); c.restore(); }
    if (S.mine && S.mine.run) { const x = S.mine.at[0], y0 = 43.55, y1 = 45.13; c.save(); c.beginPath(); c.rect(x - 0.27, y0, 0.54, y1 - y0); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; for (let y = y0 - (S.clk * 2.6 % 0.3); y < y1; y += 0.3) c.fillRect(x - 0.27, y, 0.54, 0.05); c.restore(); } // 내가 뛰는 러닝머신
    // 심폐소생술 마네킹과 매트
    const [x, y] = DOLL, dip = S.dip || 0; box(c, x - 1.12, y - 0.4, 2.06, 0.84, 0.05, 'rgba(0,0,0,.35)'); box(c, x - 1.16, y - 0.44, 2.06, 0.84, 0.05, '#2f5f86'); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.02; c.strokeRect(x - 1.1, y - 0.38, 1.94, 0.72);
    // 애니인형: 회색과 자주색 지퍼 윗옷, 남색 바지, 맨발 (2026-12-27, 사용자가 정함. 사진을 보고 제미나이로 그림). 누를 때 가슴이 눌려 어두워진다. 그림이 없으면 아래 옛 그림이 나온다
    const anne = A.img.anne; if (anne) { const w = 1.78, h = w * anne.height / anne.width, X = x - 1.04, Y = y - 0.02 - h / 2; c.save(); c.imageSmoothingQuality = 'high'; c.filter = 'brightness(0) opacity(.35)'; c.drawImage(anne, X + 0.03, Y + 0.045, w, h); c.filter = 'none'; c.drawImage(anne, X, Y, w, h); const g = c.createRadialGradient(D.CHEST, y - 0.02, 0.02, D.CHEST, y - 0.02, 0.17); g.addColorStop(0, `rgba(10,14,20,${dip * 0.55})`); g.addColorStop(1, 'rgba(10,14,20,0)'); c.fillStyle = g; c.fillRect(D.CHEST - 0.2, y - 0.22, 0.4, 0.4); c.restore(); } else {
    box(c, x - 0.5, y - 0.26, 0.9, 0.52, 0.16, '#1c2a38'); box(c, x - 0.52, y - 0.28, 0.9, 0.52, 0.16, '#c9d3da'); box(c, x - 0.14, y - 0.12, 0.24, 0.2, 0.06, `rgba(60,80,96,${0.25 + dip * 0.4})`); c.strokeStyle = '#8fa0ab'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(x - 0.3, y - 0.02); c.lineTo(x + 0.34, y - 0.02); c.stroke();
    c.fillStyle = '#3b2c22'; c.beginPath(); c.ellipse(x - 0.78, y - 0.02, 0.15, 0.13, 0, 0, 7); c.fill(); c.fillStyle = '#e4b795'; c.beginPath(); c.ellipse(x - 0.72, y - 0.02, 0.15, 0.115, 0, 0, 7); c.fill(); box(c, x - 0.74, y - 0.07, 0.12, 0.1, 0.03, 'rgba(120,190,210,.85)'); }
    // 벗어 둔 내 신발. 방화복 바지를 입었으면 방화신발이다
    const shoes = (x, w) => { const y = SILL - 0.42; [-0.1, 0.1].forEach((d) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + d + 0.02, y + 0.03, 0.07, 0.15, 0, 0, 7); c.fill(); c.fillStyle = w ? '#2a2724' : '#15161a'; c.beginPath(); c.ellipse(x + d, y, 0.07, 0.15, 0, 0, 7); c.fill(); c.fillStyle = w ? '#d8d24a' : '#3b3d44'; c.beginPath(); c.ellipse(x + d, y + 0.05, 0.04, 0.06, 0, 0, 7); c.fill(); }); }; if (S.state === 'walk' && S.sock) shoes(-2.75, S.has.pants); all.filter((m) => m.c.act === 'sit').forEach((m, i) => { if (m.bare) shoes([-3.2, -2.32, -3.62][i % 3], false); });
    all.forEach((m) => left(c, S, m));
    // 걸이에 남은 흰 헬멧
    S.aid.forEach((m) => { if (m.hat < 0.5) A.whiteHat(c, -12.36, m.c.hat, 0.34, PI); });
  };
  // 물통, 벨이 울려 놓고 간 것. 사람보다 먼저 그린다
  const line = (c, a, b, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }, disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const TOOL = {
    phone(c) { box(c, -0.045, -0.47, 0.09, 0.16, 0.02, '#101216'); box(c, -0.035, -0.455, 0.07, 0.13, 0.01, '#9fd0f2'); },
    cup(c) { disc(c, 0.02, -0.4, 0.055, '#f4f1ea'); disc(c, 0.02, -0.4, 0.038, '#6b4327'); },
    board(c) { box(c, -0.12, -0.53, 0.24, 0.3, 0.02, '#7a5632'); box(c, -0.1, -0.5, 0.2, 0.25, 0.01, '#f3f3ec'); for (let i = 0; i < 4; i++) box(c, -0.075, -0.46 + i * 0.05, 0.15, 0.012, 0, '#9aa2a8'); },
    mop(c) { line(c, [0.16, -0.12], [0, -1], 0.035, '#b98b4e'); for (let i = -3; i <= 3; i++) line(c, [0, -0.98], [i * 0.055, -1.17], 0.05, i % 2 ? '#d9dcd8' : '#f0f1ec'); },
    sponge(c) { box(c, -0.02, -0.5, 0.18, 0.11, 0.03, '#f2c838'); [[-0.06, -0.52], [0.2, -0.5], [0.08, -0.55]].forEach(([x, y]) => disc(c, x, y, 0.035, 'rgba(255,255,255,.75)')); },
  };
  const held = (c, o, what) => { c.save(); c.translate(o.x !== undefined ? o.x : o[0], o.y !== undefined ? o.y : o[1]); c.rotate((o.a !== undefined ? o.a : o[2]) + PI / 2); TOOL[what](c); c.restore(); };
  function left(c, S, m) {
    const [x, y, a] = m.c.at, w = m.c.act; if (w === 'mop' || w === 'wash') { const bx = w === 'mop' ? x + 1.3 : x + 0.55, by = w === 'mop' ? y + 0.35 : y - 1.2; disc(c, bx + 0.03, by + 0.04, 0.2, 'rgba(0,0,0,.35)'); disc(c, bx, by, 0.19, w === 'mop' ? '#2f6fa8' : '#b5372b'); disc(c, bx, by, 0.15, '#a9cfe0'); disc(c, bx - 0.04, by - 0.05, 0.05, 'rgba(255,255,255,.6)'); }
    if (m.drop && m.put && ['cup', 'mop', 'sponge', 'board'].includes(m.drop)) held(c, m.put, m.drop);
  }
  const duty0 = A.duty; A.duty = function (c, o, ...rest) { duty0(c, o, ...rest); if (o.prop) held(c, o, o.prop); };
  // 역기: 들고 있을 때는 손 앞에서 오르내리고(들면 조금 커 보인다), 벨이 울리면 바닥에 놓여 있다
  function bar(c, S) {
    const m = S.aid.find((q) => q.c.act === 'lift'), me = S.mine && S.mine.act === 'lift', up = me ? S.mine.lift || 0 : m && S.t < m.from ? m.lift || 0 : 0, [x, y0] = AID[0].at, /* 드는 사람이 없으면 바닥에 놓여 있다 */ y = y0 - 0.4, k = 1 + up * 0.13; c.save(); c.translate(x, y); [[0.04 + up * 0.1, 0.05 + up * 0.14, true], [0, 0, false]].forEach(([dx, dy, dark]) => { c.save(); c.translate(dx, dy); c.scale(k, k); box(c, -0.8, -0.022, 1.6, 0.044, 0.02, dark ? 'rgba(0,0,0,.35)' : '#c3c9cc'); [-1, 1].forEach((d) => [[0.6, 0.21], [0.68, 0.17]].forEach(([u, r]) => box(c, d * u - 0.032, -r, 0.064, r * 2, 0.025, dark ? 'rgba(0,0,0,.35)' : '#1a1c1e'))); c.restore(); }); c.restore();
  }
  // 내가 든 역기와 샤워 물줄기, 김. 내 몸보다 나중에 그린다
  const puff = (c, x, y, r, al) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(226,236,240,${al})`); g.addColorStop(0.55, `rgba(222,232,237,${al * 0.8})`); g.addColorStop(1, 'rgba(222,232,237,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  READY.hidden = (S) => wearOf(S.mine) === 'wet'; // 수건을 두르기 전에는 김에 가려 머리만 보인다
  READY.steam = (c, S, k = 1) => { const [x, y] = S.mine.at, t = S.clk; for (let i = 0; i < 9; i++) puff(c, x + Math.sin(i * 2.4 + t * 0.5) * 0.24, y + Math.cos(i * 1.9 + t * 0.4) * 0.24, 0.55, 0.62 * k); };
  READY.over = (c, S) => { const w = S.mine; if (!w) return; if (w.act === 'lift') bar(c, S); if (w.act !== 'shower') return; const [x, y] = w.at, t = S.clk, flow = flowOf(w), dry = !w.quit || !w.at1 ? 0 : w.at1 < 2 ? w.in / SLOW.shower.do[1][1] : 1, fade = 1 - clamp(dry, 0, 1) /* 닦는 동안 김이 걷힌다 */; if (dry > 0 && w.at1 < 2 && w.in < 0.7) READY.steam(c, S, 1 - w.in / 0.7); for (let i = 0; i < Math.round(26 * flow); i++) { const u = (i * 0.37 + t * 2.6) % 1, a = (i * 2.399) % (PI * 2), r = 0.08 + u * 0.34; line(c, [x - 0.2 + Math.cos(a) * r, y + Math.sin(a) * r], [x - 0.2 + Math.cos(a) * (r + 0.07), y + Math.sin(a) * (r + 0.07)], 0.014, `rgba(190,226,244,${0.75 * (1 - u)})`); } for (let i = 0; i < 6; i++) puff(c, x + Math.sin(i * 1.7 + t * 0.35) * 0.55, y + Math.cos(i * 2.3 + t * 0.3) * 0.5, 0.5, 0.2 * fade); };
  READY.people = (c, S) => { const mine = S.mine && S.mine.act === 'lift', lifted = mine || S.aid[0].c.act === 'lift' && S.t < S.aid[0].c.put; if (!lifted) bar(c, S); S.aid.forEach((m) => { if (m.stage !== 'in') A.duty(c, m, m.moving, 0, m.reach, m.hat >= 0.5); }); if (lifted && !mine) bar(c, S); };
})(globalThis.D = globalThis.D || {});
