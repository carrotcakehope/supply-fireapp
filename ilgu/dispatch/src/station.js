// 복사본: fire-dispatch/src/station.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 1페이즈: 소방서 안. 도면, 걷기, 지령, 방화복, 동료, 탑승. 그림은 없고 규칙만 있다
(function (D) {
  'use strict';
  D.TURNOUT = 60; // 지령부터 차고를 나설 때까지의 목표(게임에서 정한 값). 넘긴 만큼 불이 먼저 자란다
  const r = (x0, y0, x1, y1, h, kind) => ({ b: [x0, y0, x1, y1], h, kind });
  const M = D.STATION = {
    x0: -13, y0: 22, x1: 13, y1: 46, low: 3, high: 4.7, door: [-2.6, 2.6], truck: { x: 0, y: 27.2, a: -Math.PI / 2 },
    rooms: { bay: [-12.6, 22.5, 4.4, 36], gear: [4.7, 26.1, 12.6, 36], store: [4.7, 22.5, 12.6, 25.9], hall: [-12.6, 36.3, 12.6, 38.7], rest: [-12.6, 39, -1.3, 45.7], office: [-1, 39, 12.6, 45.7] },
    walls: [
      r(-13, 22, -9.3, 22.5), r(-4.3, 22, -2.6, 22.5), r(2.6, 22, 13, 22.5), r(-13, 22.5, -12.6, 46), r(12.6, 22.5, 13, 46), r(-12.6, 45.7, 12.6, 46),
      r(4.4, 22.5, 4.7, 29.5), r(4.4, 32, 4.7, 36), r(4.7, 25.9, 12.6, 26.1),
      r(-12.6, 36, 0.9, 36.3), r(2.5, 36, 8, 36.3), r(9.5, 36, 12.6, 36.3), r(-12.6, 38.7, -6.2, 39), r(-4.7, 38.7, 1.1, 39), r(2.7, 38.7, 12.6, 39), r(-1.3, 39, -1, 45.7),
    ],
    // 문이 뚫린 자리: [x0, y0, x1, y1]. 문 위쪽 벽은 그림에서 채운다
    gaps: [[4.4, 29.5, 4.7, 32], [0.9, 36, 2.5, 36.3], [8, 36, 9.5, 36.3], [-6.2, 38.7, -4.7, 39], [1.1, 38.7, 2.7, 39]],
    shut: [r(-9.3, 22.1, -4.3, 22.4, 4.2, 'shut'), r(-2.6, 22.1, 2.6, 22.4, 4.2, 'shut')],
    things: [
      r(6.4, 41.6, 11.2, 43.1, 0.74, 'desks'), r(3.3, 39, 4.6, 39.62, 0.78, 'printer'), r(11.95, 39, 12.6, 41.2, 1.9, 'cabinet'), r(4.4, 44.9, 7.2, 45.7, 0.8, 'sofa'), r(0.1, 43.2, 2.3, 44.6, 0.74, 'table'),
      r(5.4, 26.1, 12.2, 26.75, 2.2, 'rack'), r(12, 28.4, 12.6, 33.6, 1.7, 'air'), r(4.9, 35.2, 6.9, 36, 0.95, 'wash'),
      r(-7.8, 23.3, -5.8, 28.7, 2.4, 'ambulance'), r(-12.6, 30, -11.85, 35.4, 2.3, 'hose'), r(-9.4, 35.25, -4.6, 36, 0.9, 'bench'), r(-1.3, 23.2, 1.3, 31.2, 3, 'truck'),
      r(-12.6, 43.5, -10.5, 45.7, 1.7, 'bunk'), r(-9.5, 43.5, -7.4, 45.7, 1.7, 'bunk'), r(-12.6, 39, -9.4, 39.55, 1.9, 'locker'), r(-3.2, 41, -1.3, 43.4, 0.75, 'sofa2'),
    ],
    // 손댈 수 있는 것
    items: {
      sheet: { x: 3.95, y: 39.35, h: 1.0, hold: 0.35, name: '지령서 챙기기' }, pants: { x: 7.9, y: 26.75, h: 0.45, hold: 1.5, name: '방화복 바지와 장화 신기' }, coat: { x: 7.9, y: 26.75, h: 1.35, hold: 1.7, name: '방화복 상의 입기' }, helmet: { x: 7.9, y: 26.75, h: 2.0, hold: 0.9, name: '헬멧 쓰기' },
      button: { x: 4.38, y: 28.6, h: 1.35, hold: 0.25, name: '출동 스위치 누르기' }, door: { x: -1.3, y: 24.5, h: 1.6, hold: 0.5, name: '운전석에 타기' },
    },
    start: { x: 10.2, y: 43.85, a: -Math.PI / 2 - 0.25 },
  };
  const solids = M.walls.concat(M.shut, M.things);
  // 운전할 때 부딪히는 소방서 벽
  M.drive = [[-13, 22, -2.65, 22.5], [2.65, 22, 13, 22.5], [4.4, 22.5, 13, 46], [-13, 22.5, -12.6, 46], [-7.8, 23.3, -5.8, 28.7], [-12.6, 36, 4.4, 46]];

  const CREW = [
    { job: '팀장', slot: 6.2, wait: 0.9, v: 3.5, dress: 4.4, look: 4, path: [[7.4, 43.85], [5.3, 43.6], [1.95, 40.2], [1.9, 37.4], [8.7, 37.4], [8.75, 35.2], [6.4, 27.5]], out: [[5.6, 30.6], [3.9, 30.4], [3.7, 28.6], [2.1, 27.4], [1.95, 24.7]], push: 2 },
    { job: '진압 1', slot: 9.6, wait: 2.4, v: 3.9, dress: 4.8, look: 9, path: [[-8.4, 42.6], [-5.45, 40.6], [-5.4, 37.8], [8.5, 37.8], [8.75, 35.2], [9.6, 27.5]], out: [[6, 30.9], [3.4, 30.9], [2.3, 29.4], [1.95, 26.4]] },
    { job: '진압 2', slot: 11.3, wait: 3.3, v: 3.8, dress: 5, look: 15, path: [[-6.6, 43.2], [-5.45, 40.6], [-5.4, 37.2], [8.6, 37.2], [8.9, 35.2], [11.2, 27.5]], out: [[6, 31.1], [3.2, 31.6], [1.6, 32.1], [-1.6, 32.1], [-2.1, 30.6], [-2.0, 26.6]] },
  ];
  // 지령: [벨이 울린 뒤 시간, 누가, 말, 목소리]
  const CALL = [
    [1.6, '상황실', '출동 예고. 신고자 통화를 연결합니다.', 'radio'],
    [5, '신고자', '불났어요! 3층에서 연기가 막 나와요. 안에 사람이 있어요!', 'caller'],
    [10.6, '상황실', '화재출동, 화재출동. 중앙로 12, 한빛빌딩 3층. 송현펌프, 구급차 출동.', 'radio'],
    [19, '상황실', '다시 알립니다. 중앙로 12, 한빛빌딩 3층 화재. 구조대상자 있음.', 'radio'],
  ];
  D.ADDRESS = ['중앙로 12 한빛빌딩', '중앙로 21 한빛빌딩', '중앙로 12 한길빌딩'];

  D.newStation = function (seed) {
    const R = D.rng(seed + 31), order = [0, 1, 2]; for (let i = 2; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
    const S = { state: 'walk', t: -4.5, me: Object.assign({ v: 0, vx: 0, vy: 0, pitch: -0.02, step: 0 }, M.start), has: {}, hold: 0, target: null, call: 0, ev: [], shutter: 0, pressed: false, seat: 0, order, asked: null, delay: 0, nag: 0, lost: 0,
      crew: CREW.map((c) => ({ c, x: c.path[0][0], y: c.path[0][1], a: c.job === '팀장' ? -Math.PI / 2 : 0, i: 1, stage: 'run', step: 0, t: 0, dressed: 0, moving: false })) };
    return S;
  };
  const say = (S, who, text, voice) => S.ev.push({ n: 'say', who, text, voice });
  S_check(D);
  function S_check(d) { d.stationTodo = (S) => { const h = S.has; return [['지령서', !!h.sheet, '챙기면 빨라짐'], ['바지와 장화', !!h.pants], ['상의', !!h.coat], ['헬멧', !!h.helmet], ['출동 스위치', S.pressed, '누르면 빨라짐'], ['운전석', S.state !== 'walk']]; }; }

  // 원(사람)을 벽 밖으로 밀어낸다
  D.keepOut = function (p, rad) {
    for (let k = 0; k < 3; k++) for (const s of solids) {
      const [x0, y0, x1, y1] = s.b, cx = D.clamp(p.x, x0, x1), cy = D.clamp(p.y, y0, y1), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d >= rad) continue;
      if (d > 1e-6) { p.x = cx + dx / d * rad; p.y = cy + dy / d * rad; } else { const l = p.x - x0, q = x1 - p.x, u = p.y - y0, w = y1 - p.y, m = Math.min(l, q, u, w); if (m === l) p.x = x0 - rad; else if (m === q) p.x = x1 + rad; else if (m === u) p.y = y0 - rad; else p.y = y1 + rad; }
    }
  };
  D.roomAt = (x, y) => Object.keys(M.rooms).find((k) => { const b = M.rooms[k]; return x > b[0] - 0.2 && x < b[2] + 0.2 && y > b[1] - 0.2 && y < b[3] + 0.2; }) || 'bay';

  const can = { sheet: (S) => S.t > 11.8, pants: () => true, coat: (S) => S.has.pants, helmet: (S) => S.has.coat, button: (S) => !S.pressed, door: () => true };
  const press = (S, who) => { if (S.pressed) return; S.pressed = true; S.ev.push({ n: 'press', who }); };

  // inp: go(앞뒤), side(좌우), turn(좌우 돌기), use(누르고 있기), pick(1~3)
  D.stepStation = function (S, inp, dt) {
    const p = S.me, before = S.t; S.t += dt; const alarm = S.t >= 0;
    if (before < 0 && alarm) S.ev.push({ n: 'alarm' });
    while (S.call < CALL.length && S.t >= CALL[S.call][0]) { const [, who, text, v] = CALL[S.call++]; say(S, who, text, v); if (S.call === 3) S.ev.push({ n: 'print' }); }
    if (S.pressed) S.shutter = Math.min(1, S.shutter + dt / 7);
    S.crew.forEach((m) => crew(S, m, dt, alarm));
    if (S.state === 'walk') {
      const top = alarm ? (S.has.coat ? 4.0 : 4.5) : 1.7, l = Math.hypot(inp.go, inp.side) || 1, g = inp.go / Math.max(1, l), s = inp.side / Math.max(1, l) * 0.8; p.a = D.angle(p.a + (inp.turn || 0) * 2.5 * dt);
      const busy = S.hold > 0 ? 0.15 : 1, back = g < 0 ? 0.6 : 1, wx = (Math.cos(p.a) * g * back - Math.sin(p.a) * s) * top * busy, wy = (Math.sin(p.a) * g * back + Math.cos(p.a) * s) * top * busy, k = 1 - Math.exp(-dt * 9); p.vx += (wx - p.vx) * k; p.vy += (wy - p.vy) * k;
      const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      for (const m of S.crew) if (m.stage !== 'in') { const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 0.01) { p.x += dx / d * (0.5 - d) * 0.5; p.y += dy / d * (0.5 - d) * 0.5; } }
      D.keepOut(p, 0.27); p.v = Math.hypot(p.x - ox, p.y - oy) / dt; const was = Math.floor(p.step); p.step += p.v * dt / (p.v > 2.5 ? 1.15 : 0.75); if (Math.floor(p.step) !== was && p.v > 0.5) S.ev.push({ n: 'foot', run: p.v > 2.5 });
      reach(S, inp, dt); hurry(S);
    } else if (S.state === 'seat') {
      S.seat += dt; if (S.seat > 0.9 && !S.told) { S.told = true; S.ev.push({ n: 'engine' }); if (!S.has.sheet) { S.asked = { wrong: null }; say(S, '팀장', '지령서 없어? 주소 뭐였지?', 'mate'); } }
      if (S.asked && inp.pick) { const k = S.order[inp.pick - 1]; if (k === 0) say(S, '팀장', '그래, 중앙로 12. 내비 찍었다.', 'mate'); else { S.delay = 5; say(S, '상황실', '주소 다시 확인합니다. 중앙로 12, 한빛빌딩.', 'radio'); } S.missed = k !== 0; S.asked = null; S.has.sheet = 'told'; }
      S.delay = Math.max(0, S.delay - dt); S.all = S.crew.every((m) => m.stage === 'in');
      if (!S.pressed && S.seat > 4) { say(S, '팀장', '셔터 안 열렸어. 내가 누를게.', 'mate'); press(S, '팀장'); }
      if (S.seat > 1.3 && !S.asked && !S.delay && S.all && S.shutter > 0.97) { S.state = 'go'; S.ev.push({ n: 'go' }); say(S, '팀장', '전원 탑승. 출발!', 'mate'); }
    }
  };

  function reach(S, inp, dt) {
    const p = S.me, fx = Math.cos(p.a), fy = Math.sin(p.a); let best = null, score = 0.62;
    if (S.t > 0) for (const id in M.items) {
      if (S.has[id] || !can[id](S)) continue; const q = M.items[id], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > (id === 'door' ? 1.5 : 1.35)) continue;
      const c = d < 0.3 ? 1 : (dx * fx + dy * fy) / d; if (c > score) { score = c; best = id; }
    }
    if (best !== S.target) { S.target = best; S.hold = 0; } if (!best || !inp.use) { S.hold = 0; if (!inp.use) S.free = true; return; } if (!S.free) return;
    if (best === 'door' && !S.has.helmet) { if (S.t > (S.deny || 0)) { S.deny = S.t + 4; say(S, '팀장', '방화복부터 입어! 장비실로!', 'mate'); } return; }
    if (S.hold === 0) S.ev.push({ n: 'take', id: best }); S.hold += dt; if (S.hold < M.items[best].hold) return;
    S.hold = 0; S.target = null; S.free = best === 'pants' || best === 'coat'; // 옷은 누른 채로 이어서 입는다
    S.ev.push({ n: 'got', id: best }); if (best === 'button') press(S, '나'); else if (best === 'door') { S.state = 'seat'; S.boarded = S.t; } else S.has[best] = true;
  }

  function hurry(S) {
    const n = S.nag, h = S.has, line = (t) => { S.nag++; say(S, '팀장', t, 'mate'); };
    if (n === 0 && S.t > 1) line('화재다! 뛰어!'); else if (n === 1 && S.t > 34 && !h.pants) line('뭐 해, 장비실로 와! 방화복 입어!'); else if (n <= 2 && S.t > 48) { S.nag = 2; line(h.helmet ? '운전석! 다 탔어!' : '다들 탔어. 서둘러!'); } else if (n === 3 && S.t > 75) line('불 번진다! 빨리!');
  }

  // 동료: 정해진 길을 뛰고, 제 옷 앞에서 입고, 차에 탄다
  function crew(S, m, dt, alarm) {
    const c = m.c; m.moving = false; if (m.stage === 'in' || !alarm || S.t < c.wait) return; m.t += dt;
    if (m.stage === 'dress') { m.dressed = Math.min(1, m.dressed + dt / c.dress); m.a = D.angle(m.a + D.angle(-Math.PI / 2 - m.a) * Math.min(1, dt * 8)); if (m.dressed >= 1) { m.stage = 'out'; m.i = 0; } return; }
    const L = m.stage === 'run' ? c.path : c.out, [gx, gy] = L[m.i], dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy), v = c.v * (m.stage === 'out' ? 0.92 : 1);
    const q = S.me, ahead = S.state === 'walk' && (q.x - m.x) * dx + (q.y - m.y) * dy > 0 && Math.hypot(q.x - m.x, q.y - m.y) < 0.62; if (ahead && (m.block = (m.block || 0) + dt) < 0.8) return; if (!ahead) m.block = 0;
    m.moving = true; m.a = D.angle(m.a + D.angle(Math.atan2(dy, dx) - m.a) * Math.min(1, dt * 10)); m.step += v * dt; const k = Math.min(d, v * dt); if (d > 1e-4) { m.x += dx / d * k; m.y += dy / d * k; }
    if (d - k < 0.12) { if (m.stage === 'out' && c.push === m.i) press(S, c.job); m.i++; if (m.i >= L.length) { m.stage = m.stage === 'run' ? 'dress' : 'in'; if (m.stage === 'in') S.ev.push({ n: 'board', job: c.job }); } }
  }
})(globalThis.D = globalThis.D || {});
