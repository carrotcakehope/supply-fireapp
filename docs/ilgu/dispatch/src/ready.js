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
  move(M.walls, [-12.6, 38.7, -6.2, 39], [-12.6, 38.7, -8.6, 39]); move(M.walls, [-4.7, 38.7, 1.1, 39], [-7.1, 38.7, -3.5, 39]); const wall = [[-2, 38.7, 1.1, 39], [-4.6, 39, -4.3, 45.7], [-9.2, 36.3, -8.9, 36.8], [-9.2, 38.2, -8.9, 38.7]].map((b) => ({ b, h: M.walls[0].h })); M.walls.push(...wall);
  M.gaps = M.gaps.filter((b) => b[0] !== -6.2 && b[0] !== 0.9).concat([[-9.2, 36.8, -8.9, 38.2], [-8.6, 38.7, -7.1, 39], [-3.5, 38.7, -2, 39]]); away('bunk'); away('sofa2'); away('locker');
  // 새로 놓은 물건. 러닝머신은 앞판만 막고 발판은 밟고 올라간다
  const RUN = [-11.9, -10.8, -9.7], HOOK = [-12.6, 26.6, -12.2, 29], FIT = RUN.map((x) => ({ b: [x - 0.42, 45.2, x + 0.42, 45.58], h: 1.3, kind: 'runner' })).concat([{ b: [-8.6, 45.25, -7.5, 45.65], h: 0.6, kind: 'bells' }, { b: [-6.55, 43.7, -5.55, 45.4], h: 1.2, kind: 'press' }, { b: [REST[0], 40.35, REST[0] + 0.55, 45.35], h: 1.9, kind: 'lockers' }, { b: [REST[2] - 0.42, 41.2, REST[2], 44.2], h: 0.45, kind: 'seat' }, { b: [REST[2] - 0.36, 39.05, REST[2], 40.05], h: 0.9, kind: 'shoes' }, { b: [WC[0], 36.3, WC[0] + 1.35, 37.5], h: 2, kind: 'stall' }, { b: [WC[0], 37.5, WC[0] + 1.35, 38.7], h: 2, kind: 'stall' }, { b: [-10.95, 36.3, -9.65, 36.85], h: 0.85, kind: 'basin' }, { b: HOOK, h: 1.8, kind: 'aidrack' }]); M.things.push(...FIT); const MORE = wall.concat(FIT);
  const out0 = D.keepOut; D.keepOut = function (p, rad) { out0(p, rad); for (const { b } of MORE) { const cx = clamp(p.x, b[0], b[2]), cy = clamp(p.y, b[1], b[3]), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d < rad && d > 1e-6) { p.x = cx + dx / d * rad; p.y = cy + dy / d * rad; } } };

  // 대기실은 장판 바닥이라 입구에서 신발을 벗는다. 이 줄(y)을 넘어 들어가면 신발이 문 앞에 남고, 나오면 다시 신는다. 누를 것은 없다
  const SILL = D.SILL = REST[1] + 1.05; D.barefoot = (p) => p.x > REST[0] && p.x < REST[2] && p.y > SILL;

  // 호스 말기: 동쪽 끝에서 서쪽으로 말면서 따라간다. k는 만 정도(0~1)
  const HOSE = { x0: 11.1, x1: 6.5, y: 33.9 }, rollAt = (k) => HOSE.x0 - (HOSE.x0 - HOSE.x1) * k;

  // stop: 벨이 울린 뒤 손을 멈추는 때, put: 내려놓기 시작하는 때(지령 "화재출동, 화재출동"은 1.6~3.3초), wait: 발을 떼는 때
  const CREW = [
    { job: '팀장', slot: 6.2, stop: -0.3, put: 2.4, wait: 3.5, v: 3.1, dress: 3.6, look: 4, at: [7.4, 43.85, -PI / 2], act: 'desk', path: [[5.3, 43.6], [1.95, 40.2], [1.9, 37.4], [8.7, 37.4], [8.75, 35.2], [6.4, 27.5]], out: [[5.4, 28.8], [2.1, 27.4], [1.95, 24.7]] },
    { job: '진압 1', slot: 9.6, stop: 0.1, put: 2.6, wait: 3.9, v: 3.2, dress: 4.4, look: 9, at: [rollAt(0) + 0.58, HOSE.y, PI], act: 'hose', path: [[9.6, 27.5]], out: [[6, 30.9], [3.4, 30.9], [2.3, 29.4], [1.95, 26.4]] },
    { job: '진압 2', slot: 11.3, stop: 0.5, put: 1.9, wait: 4.1, v: 3.6, dress: 3.7, look: 15, at: [RUN[1], 44.3, PI / 2], act: 'run', path: [[RUN[1], 43.1], [-7.85, 39.7], [-7.8, 37.7], [8.6, 37.2], [8.9, 35.2], [11.2, 27.5]], out: [[6, 31.1], [3.2, 31.6], [1.6, 32.1], [-1.6, 32.1], [-2.1, 30.6], [-2.0, 26.6]] },
  ];
  // 사무실에서 일하던 진압 4: 벨이 울리면 출동 스위치부터 누르고(to), 차고로 뛰어가 옷을 입고 탄다
  const SW = D.SWITCH; CREW.push({ job: '진압 4', slot: 10.45, stop: -0.5, put: 1.7, wait: 2.7, v: 3.5, dress: 3.6, look: 9, at: [7.05, 41.22, PI / 2], act: 'desk', to: [[6.1, 40.5], [SW.x + 0.05, SW.y + 0.62]], path: [[2, 40.1], [1.9, 37.5], [8.6, 37.5], [8.75, 35.2], [10.45, 27.5]], out: [[6, 31.3], [3.2, 31.3], [2.3, 29.9], [1.95, 27.7]] });
  // 구급대: 체력단련실에서 역기 드는 한 명, 마네킹으로 심폐소생술 훈련 두 명. hat: 헬멧을 쓰는 자리의 y
  const DOLL = D.DOLL = [-9.3, 31.85], AID = [
    { job: '구급 1', stop: 0.3, put: 2, wait: 4, v: 3.4, at: [-6.6, 41.9, -PI / 2], act: 'lift', hat: 28.6, path: [[-7.85, 40.4], [-7.8, 37.3], [8.5, 37], [8.7, 35.3], [1.6, 32.6], [-4.4, 32.3], [-9.6, 30.4], [-11.7, 28.6]], out: [[-9.4, 29.35], [-6.8, 29.2]] },
    { job: '구급 2', stop: 0, put: 2.7, wait: 3.8, v: 3.15, at: [DOLL[0], DOLL[1] + 0.44, -PI / 2], act: 'press', hat: 27.8, path: [[-8.2, 31.2], [-9.6, 30.2], [-11.7, 27.8]], out: [[-9.4, 29.35], [-5.4, 29.35], [-5.45, 25]] },
    { job: '구급 3', stop: -0.2, put: 2.3, wait: 3.6, v: 3.15, at: [DOLL[0] - 1.45, DOLL[1], 0], act: 'bag', hat: 27, path: [[-11.2, 30], [-11.7, 27]], out: [[-9, 25.8], [-8.12, 25]] },
  ];

  const new0 = D.newStation, step0 = D.stepStation, todo0 = D.stationTodo;
  D.newStation = function (seed) {
    const S = new0(seed); S.t = BELL - 6.5 - D.rng(seed + 57)() * 2; /* 시작부터 첫 지령(1.6초)까지 9~11초. 전에는 14~17초라 너무 길었다(3분의 2로 줄임) */ S.clk = 0;
    S.crew = CREW.map((c) => ({ c: Object.assign({}, c, c.to ? { wait: Infinity } : {}), from: c.wait, v: c.v, /* 스위치를 누를 때까지는 station.js가 움직이지 않는다 */ x: c.at[0], y: c.at[1], a: c.at[2], i: 0, stage: 'run', step: 0, t: 0, dressed: 0, moving: false }));
    S.aid = AID.map((c) => ({ c: Object.assign({}, c), from: c.wait, v: c.v, x: c.at[0], y: c.at[1], a: c.at[2], i: 0, stage: 'run', step: 0, hat: 0, moving: false })); return S;
  };
  D.resting = (S) => S.t < BELL; D.itemOf = (S) => (S.target ? M.items[S.target] : null);
  // 여러 번 하는 사람은 기다리지 않게 벨을 바로 울릴 수 있다
  D.ringNow = (S) => { if (S.t < BELL - 0.02) S.t = BELL - 0.02; };
  const NOSHEET = '지령서 안 가져왔어? 사무실에서 챙겨 와!';
  D.stepStation = function (S, inp, dt) {
    S.clk += dt; [...S.crew, ...S.aid].forEach((m) => { pace(S, m); if (S.t + dt >= BELL && S.t >= m.from) m.reach = 0; });
    // 지령서가 없으면 운전석에 못 탄다. 옷을 덜 입었을 때 하는 말은 station.js에 있다
    if (S.state === 'walk' && S.target === 'door' && S.has.helmet && !S.has.sheet && inp.use) { if (S.t > (S.deny || 0)) { S.deny = S.t + 4; S.ev.push({ n: 'deny', text: NOSHEET }); } inp = Object.assign({}, inp, { use: false }); }
    step0(S, inp, dt); [...S.crew, ...S.aid].forEach((m) => { if (S.t < m.from) before(S, m, dt); }); S.aid.forEach((m) => aid(S, m, dt)); S.crew.forEach((m) => { if (m.c.to) toSwitch(S, m, dt); }); S.me.bare = S.state === 'walk' && D.barefoot(S.me);
    if (S.state === 'walk') S.aid.forEach((m) => { if (m.stage === 'in') return; const p = S.me, dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 0.01) { p.x += dx / d * (0.5 - d) * 0.5; p.y += dy / d * (0.5 - d) * 0.5; D.keepOut(p, 0.27); } });
  };

  // 다른 사람들이 하는 일
  const roll = D.rollOf = (t) => { const q = t % 9; return q < 7 ? q / 7 : q < 7.8 ? 1 : 1 - (q - 7.8) / 1.2; }; // 다 말면 다시 편다
  const typing = (t, m) => 0.72 + Math.sin(t * 5 + m.c.at[0]) * 0.1;
  // 처음 몇 걸음은 걷다가 차츰 빨라진다
  const pace = (S, m) => { m.c.v = m.v * D.lerp(0.5, 1, clamp((S.t - m.from) / 1.6, 0, 1)); };
  const ease = (k) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  // 발을 떼기 전: 하던 일 → 손을 멈추고 듣기 → 내려놓기
  function before(S, m, dt) { if (S.t < m.c.stop) work(S, m, dt); else { if (!m.held) m.held = { x: m.x, y: m.y, a: m.a, reach: m.reach || 0, lift: m.lift || 0 }; settle(S, m, dt); } }
  // hear: 고개를 들고 듣는 정도, k: 내려놓은 정도(0~1)
  function settle(S, m, dt) {
    const c = m.c, w = c.act, h = m.held, k = ease((S.t - c.put) / (m.from - 0.25 - c.put)), hear = ease((S.t - c.stop) / 0.5) * (1 - k), hand = Math.sin(k * PI); m.moving = false; const turn = (d) => { m.a = h.a + d * hear; };
    if (w === 'desk') { turn(c.to ? 0.5 : -0.45); m.reach = lerp(h.reach, 0.35, hear) * (1 - k) + hand * 0.95; /* 서류를 밀어 놓고 일어선다 */ }
    else if (w === 'hose') { turn(0.55); m.reach = Math.max(h.reach * (1 - ease((S.t - c.stop) / 0.5)) + 0.45 * hear, hand); m.x = h.x + 0.2 * ease(k * 2 - 1); /* 말던 호스를 바닥에 놓고 물러선다 */ }
    else if (w === 'run') { S.belt = 1 - ease((S.t - c.stop) / 1.7); if (S.belt > 0.03) { m.moving = true; m.step += dt * 2.5 * S.belt; } m.reach = hand * 0.9; /* 정지 단추를 누르고 발판이 서면 내려선다 */ }
    else if (w === 'lift') { m.lift = lerp(h.lift, 0.12, ease((S.t - c.stop) / 0.8)) * (1 - ease(k * 1.5)); m.reach = 1 - ease((k - 0.65) / 0.35); }
    else if (w === 'press') { m.y = lerp(h.y, c.at[1], ease((S.t - c.stop) / 0.3)); turn(0.6); m.reach = lerp(h.reach, 0.4, hear) * (1 - k); S.dip = 0; }
    else { turn(-0.5); m.reach = 0.9 * (1 - ease((k - 0.5) / 0.5)); }
  }
  function work(S, m, dt) {
    { const w = m.c.act, t = S.clk; if (w === 'desk') m.reach = typing(t, m); else if (w === 'run') { S.belt = 1; m.moving = true; m.step += dt * 2.5; } else if (w === 'hose') { const k = S.hisRoll = roll(t); m.x = rollAt(k) + 0.58; m.reach = 0.85 + Math.sin(t * 7) * 0.15; } else if (w === 'lift') { m.reach = 1; m.lift = 0.5 - Math.cos(t * 2.2) * 0.5; } else if (w === 'press') { m.reach = 1; S.dip = Math.max(0, Math.sin(t * 11.5)); m.y = m.c.at[1] - S.dip * 0.07; /* 1분에 110번 */ } else if (w === 'bag') { m.reach = 0.9; m.x = m.c.at[0] + Math.max(0, Math.sin(t * 1.3)) * 0.04; } }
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
    if (m.stage === 'hat') { m.a = D.angle(m.a + D.angle(PI - m.a) * Math.min(1, dt * 9)); m.hat = Math.min(1, m.hat + dt / 1.5); m.reach = m.hat < 0.5 ? 1 : 0; if (m.hat >= 1) { m.stage = 'out'; m.i = 0; } return; }
    if (go(S, m, m.stage === 'run' ? c.path : c.out, c.v, dt)) { m.stage = m.stage === 'run' ? 'hat' : 'in'; if (m.stage === 'in') S.ev.push({ n: 'board', job: c.job }); }
  }
  D.aidReady = (S) => S.aid.every((m) => m.stage === 'in');

  const A = globalThis.G && globalThis.G.art; if (!A || typeof document === 'undefined') return;
  const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  // 바닥에 놓인 것과 돌아가는 발판. 사람보다 먼저 그린다
  const READY = D.ready = {};
  READY.floor = function (c, S) {
    // 호스: 아직 안 만 쪽은 납작하게 누워 있고, 만 쪽은 둥글게 커진다
    { const y = HOSE.y, k = S.hisRoll || 0, x = rollAt(k), r = 0.13 + 0.17 * Math.sqrt(k), end = HOSE.x1 - 0.5; c.lineCap = 'butt'; [['rgba(0,0,0,.35)', 0.15, 0.04], ['#a89a6c', 0.13, 0], ['#ddd1a6', 0.09, 0]].forEach(([f, w, o]) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(x, y + o); c.lineTo(end, y + o); c.stroke(); }); box(c, end - 0.14, y - 0.07, 0.17, 0.14, 0.03, '#8b9296'); box(c, end - 0.2, y - 0.055, 0.07, 0.11, 0.02, '#c9ced0');
      const im = A.img.hoseroll; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 0.03, y + 0.05, r, 0, 7); c.fill(); if (im) { c.save(); c.translate(x, y); c.rotate(-k * 14); c.imageSmoothingQuality = 'high'; c.drawImage(im, -r * 1.12, -r * 1.08, r * 2.24, r * 2.16); c.restore(); } else { c.fillStyle = '#ddd1a6'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
    // 러닝머신 발판이 흘러가는 줄
    S.belt = S.belt === undefined ? 1 : S.belt; S.flow = (S.flow || 0) + S.belt * Math.max(0, S.clk - (S.clk0 === undefined ? S.clk : S.clk0)); S.clk0 = S.clk; if (S.belt > 0.01) { const x = RUN[1], y0 = 43.55, y1 = 45.13; c.save(); c.beginPath(); c.rect(x - 0.27, y0, 0.54, y1 - y0); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; for (let y = y0 - (S.flow * 2.6 % 0.3); y < y1; y += 0.3) c.fillRect(x - 0.27, y, 0.54, 0.05); c.restore(); }
    // 심폐소생술 마네킹과 매트
    const [x, y] = DOLL, dip = S.dip || 0; box(c, x - 1.12, y - 0.4, 2.06, 0.84, 0.05, 'rgba(0,0,0,.35)'); box(c, x - 1.16, y - 0.44, 2.06, 0.84, 0.05, '#2f5f86'); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.02; c.strokeRect(x - 1.1, y - 0.38, 1.94, 0.72);
    box(c, x - 0.5, y - 0.26, 0.9, 0.52, 0.16, '#1c2a38'); box(c, x - 0.52, y - 0.28, 0.9, 0.52, 0.16, '#c9d3da'); box(c, x - 0.14, y - 0.12, 0.24, 0.2, 0.06, `rgba(60,80,96,${0.25 + dip * 0.4})`); c.strokeStyle = '#8fa0ab'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(x - 0.3, y - 0.02); c.lineTo(x + 0.34, y - 0.02); c.stroke();
    c.fillStyle = '#3b2c22'; c.beginPath(); c.ellipse(x - 0.78, y - 0.02, 0.15, 0.13, 0, 0, 7); c.fill(); c.fillStyle = '#e4b795'; c.beginPath(); c.ellipse(x - 0.72, y - 0.02, 0.15, 0.115, 0, 0, 7); c.fill(); box(c, x - 0.74, y - 0.07, 0.12, 0.1, 0.03, 'rgba(120,190,210,.85)');
    // 벗어 둔 내 신발. 방화복 바지를 입었으면 방화신발이다
    if (S.state === 'walk' && D.barefoot(S.me)) { const [x, y] = [-2.75, SILL - 0.42], w = S.has.pants; [-0.1, 0.1].forEach((d) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + d + 0.02, y + 0.03, 0.07, 0.15, 0, 0, 7); c.fill(); c.fillStyle = w ? '#2a2724' : '#15161a'; c.beginPath(); c.ellipse(x + d, y, 0.07, 0.15, 0, 0, 7); c.fill(); c.fillStyle = w ? '#d8d24a' : '#3b3d44'; c.beginPath(); c.ellipse(x + d, y + 0.05, 0.04, 0.06, 0, 0, 7); c.fill(); }); }
    // 걸이에 남은 흰 헬멧
    S.aid.forEach((m) => { if (m.hat < 0.5) A.whiteHat(c, -12.36, m.c.hat, 0.34, PI); });
  };
  // 역기: 들고 있을 때는 손 앞에서 오르내리고(들면 조금 커 보인다), 벨이 울리면 바닥에 놓여 있다
  function bar(c, S) {
    const m = S.aid.find((q) => q.c.act === 'lift'), up = S.t < m.from ? m.lift || 0 : 0, [x, y0] = m.c.at, y = y0 - 0.4, k = 1 + up * 0.13; c.save(); c.translate(x, y); [[0.04 + up * 0.1, 0.05 + up * 0.14, true], [0, 0, false]].forEach(([dx, dy, dark]) => { c.save(); c.translate(dx, dy); c.scale(k, k); box(c, -0.8, -0.022, 1.6, 0.044, 0.02, dark ? 'rgba(0,0,0,.35)' : '#c3c9cc'); [-1, 1].forEach((d) => [[0.6, 0.21], [0.68, 0.17]].forEach(([u, r]) => box(c, d * u - 0.032, -r, 0.064, r * 2, 0.025, dark ? 'rgba(0,0,0,.35)' : '#1a1c1e'))); c.restore(); }); c.restore();
  }
  READY.people = (c, S) => { const lifted = S.t < S.aid[0].c.put; if (!lifted) bar(c, S); S.aid.forEach((m) => { if (m.stage !== 'in') A.duty(c, m, m.moving, 0, m.reach, m.hat >= 0.5); }); if (lifted) bar(c, S); };
})(globalThis.D = globalThis.D || {});
