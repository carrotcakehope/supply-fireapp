// 현장 규칙(3페이즈 진압, 4페이즈 인명 구조): 지하 1층부터 5층까지 건물 전체.
// 불, 연기, 문, 사람은 경종 게임의 규칙(src/rescue)을 그대로 돌리고, 여기서는 소방대원의 일만 더한다.
// 자리 단위는 칸이다. 한 칸은 D.CELL m. 그림은 없고 규칙만 있어 화면 없이도 돈다
(function (D) {
  'use strict';
  const E = D.ENTER = {
    nearOut: 20, // 의료소까지 이만큼(칸), 그러니까 정문까지 열두 칸쯤 남았으면 공기가 모자라도 대신 들 대원을 부르라고 하지 않는다
    brew: [100, 0.8], // 도착하고 이만큼(초) 지나도록 아무도 물을 안 쏘면, 닫힌 방 안에서 이 빠르기로 차오른다
    fill: 0.9, // 불난 방 칸 가운데 이만큼 타면 꽉 찬 것으로 치고 문이 뚫린다
    f: 1, stand: 2.7, low: 1.1, puff: 1.25, r: 0.24, eye: [1.6, 0.78], hose: 160, more: 50, link: 10, // 지금 있는 층, 걷는 빠르기와 기는 빠르기(칸/초), 기는 동안 공기가 닳는 배수, 몸 반지름(칸), 눈높이(m), 호스 길이(칸), 다 됐을 때 한 번에 잇는 길이(칸)와 잇는 데 걸리는 초
    air: 300, last: 380, alarm: 95, spare: 4, pair: 2, refill: 0.6, haul: [1.2, 1.4], // refill: 사람을 인계했을 때 공기가 이만큼(0.6이면 3분 48초)도 안 남았으면 할 일에 공기용기 바꾸기가 뜬다. pair: 한 번 갈 때 쓰는 통 수(나와 진압 2). haul: 사람을 둘이 들 때, 혼자 끌 때 공기가 닳는 배수. 공기: 면체를 쓰고부터 6분 20초(last초)면 바닥난다. 2분어치(95바)가 남으면 탈출 경보. 바꿀 공기용기 수
    slack: 20, snag: 3.5, flame: 0.25, prop: 0.4, sense: [40, 9, 3], // 여유 수관 길이(칸), 여유 수관 없이 계단참을 벗어날 수 있는 거리(칸), 이보다 센 불길은 뚫고 지나갈 수 없다, 3층부터 방화문에 물건이 걸쳐 있을 확률, 불난 층에서 이만큼 헤매면 느낌 말이 나온다(초)와 다음 말까지(초), 몇 초 전 자리와 견줄지
    soak: 0.6, leak: 0.25, push: 4, // 닫힌 나무 문 틈으로 새는 정도, 불난 방 압력으로 밀려 나오는 연기(초마다)
    jet: { R: 10, wide: 0.1, power: 0.24 }, fog: { R: 5, wide: 0.5, power: 0.09 }, // 직사는 멀리 한곳에, 분무는 가까이 넓게
    early: 165, full: 330, rage: 3, wide: 45, seat: 6, calm: 0.12, // seat와 calm: 2분 안에 오면 불은 이만큼(칸)에서 멈춰 있고, 들어간 뒤에도 이 배수로만 번진다. 2분 안에 오면 연기가 찬 시간(초), 3분을 넘겨 오면 자란 시간. 그 사이는 고르게 늘고, 3분을 넘기면 문이 열린 채 번져 있다
    feel: 1.15, dim: 1.15, junk: [3, 45, 14, 26, 4, 25], trip: [0.75, 0.95] /* 서 있을 때 사람을 알아채는 거리: 앉은 사람, 쓰러진 사람 */, stairs: 0.5, carry: 0.5, drag: 0.2, lead: 0.8, leg: 0.6, gate: 28.4, wetUp: 0.85, clean: 0.2, thick: 0.5, full1: 0.6, sink: 0.000003, helper: 0.5, touch: 1.2, // 계단에서, 둘이 들 때, 혼자 끌 때, 걷는 사람을 데리고 갈 때, 부축할 때 빠르기. 면체 없이는 이 줄(y)보다 안으로 못 들어간다. 물이 찬 호스를 끌고 계단을 오를 때 곱하는 값, 연기 없는 곳으로 치는 짙기, 지하 화재 때 1층 계단이 다 찬 것으로 치는 짙기, 불난 층 아래로 내려오는 연기(0.1초마다. 연기는 맨 위층부터 쌓이고 아래로는 거의 안 내려온다). 벽을 짚고 문틀을 알아채는 거리(칸)
    // 열은 둘로 나눈다 (2026-12-28, 사용자가 정함). heat: 방화복 안에 쌓인 열. 거의 안 빠지고 다 차면 쓰러진다. skin: 지금 뜨거운 정도. 뜨거운 곳을 벗어나면 금방 가라앉는다
    burn: [0.2, 0.16, 0.003, 0.012], sting: [0.18, 0.05], gust: [2.2, 0.4], glow: [1.5, 0.75], roof: [0.6, 0.08, 14], duck: [0.75, 0.5], // burn: 이보다 뜨거우면 넘친 만큼 초마다 이 배수로 쌓인다, 건물 안에서 식는 빠르기, 밖에서 식는 빠르기. sting: skin이 오르고 가라앉는 빠르기. gust, glow, roof: 뜨거운 공기, 불에서 바로 오는 열, 천장에 깔린 열을 [서서, 낮춰서] 받는 배수(roof 끝은 다 찬 것으로 치는 불 넓이). duck: 서 있기에 이보다 뜨거우면 저절로 엎드리고, 이보다 식으면 일어설 수 있다
    murk: 6, // 불이 꺼지고 이만큼(초) 지나면 식은 연기가 바닥까지 다 깔린다. 길면(20이었다) 그사이 방 안이 훤히 보였다
    alone: 0.85, helper2: 0.7, life: 180, vent: 0.3, blow: 0.012, stuffy: 0.0032, choke: 4, feed: 0.35, spread: 4.5, warn: 34, lost: 220, crowd: [30, 100, 0.2], // crowd: 불이 30칸을 넘으면 100칸에 걸쳐 번지는 속도가 0.2배까지 준다(공기가 모자라 더디게 번진다).
    // helper는 2팀 관창의 솜씨, alone은 1번 관창이 불을 치지 않을 때 거기에 곱하는 값, helper2는 다른 대원이 남을 옮기는 빠르기에 곱하는 값, 연기 속에 쓰러진 사람이 버티는 초, 열린 창가에서 초마다 빠지는 연기, 갇힌 사람의 숨(100)이 초마다 줄어드는 한도. 안 끈 불은 탈 것이 남아(feed) 도착한 뒤에도 빨리 번진다(spread배). 불이 이만큼(칸) 늘면 팀장이 부르고, lost칸을 넘으면 층을 포기하고 철수한다
    hold: [150, 420], reserve: 240, careful: 2.2, lagging: [2, 35], // careful: 화점층 아래처럼 급하지 않은 층에서 방마다 살피는 시간의 배수. lagging: 불난 층부터 위로 [0]층 이하면 3, 4, 5팀이 [1]초 늦게 온다 (둘 다 2026-12-31, 사용자가 정함)
    // hold: 화점에서 먼 방에 숨은 사람이 의식을 잃기까지(초, 화점에 가까운 사람부터). 위층을 맡은 팀은 완진하고 이만큼(초) 지나야 화점층도 거든다
    swap: [20, 30], medic: [28.6, 30.6], tent: 27.7, chiefAt: [18.6, 31.7], board: [17.2, 31.5], sill: 1.15, /* 창문 한가운데에서 이만큼 안에 서야 연다(m). 벽에 붙어 서면 0.85 */ door: [23, 28.4], // 정문 밖 앞마당: 공기용기, 구급대(임시응급의료소 안), 앞장선 내가 이 줄(x)을 넘으면 의료소에 들어선 것으로 친다, 지휘소, 건물 도면이 붙은 상황판, 문 앞
  };
  // 위의 자리(swap, medic, chiefAt, board, door)는 남쪽 마당 기준이다. 정문이 서쪽인 건물이면 돌린 자리로 바꾼다. gate와 tent는 남쪽 기준 값을 그대로 두고 fx, fy로 견준다
  const E0 = D.ENTER0 = { swap: E.swap, medic: E.medic, chiefAt: E.chiefAt, board: E.board, door: E.door, rack: [19, 29.5] }; D.aimEnter = () => { const g = globalThis.G; Object.keys(E0).forEach((k) => { E[k] = g.turn(...E0[k]); }); if (g.YARD.side === 'west') E.board = [2.4, 11.4]; if (g.YARD.side === 'north') { E.board = [27.9, 2.4]; E.chiefAt = [29.55, 2.5]; } /* 상황판은 글자가 바로 보이게 돌리지 않고 세워 둔다 */ }; D.aimEnter();
  E.back = 1 / 3; E.gone = 600; // 심장이 멎은 채 나온 사람이 살아날 확률, 불난 때부터 이만큼(초) 넘으면 못 살린다
  // 체력(0~1, 2026-12-28, 사용자가 정함). lift: 둘이 들 때, 혼자 끌 때 초마다 줄어드는 만큼. climb: 한 층 올라갈 때마다. scorch: 뜨거운 데서 버틸 때. rest: 밖에서 가만히 있을 때 초마다 찬다(걸으면 절반). low: 이 밑이면 지친다. ready: 바닥난 뒤 이만큼 차야 다시 들어간다. weak: 지쳤을 때와 바닥났을 때 빠르기, puff: 그때 공기가 닳는 배수
  E.vim = { lift: [0.0035, 0.006], climb: 0.03, scorch: 0.005, rest: 0.0167, low: 0.3, ready: 0.5, weak: [0.88, 0.75], puff: [1.15, 1.3], start: 0.7 };
  // 물러나기, 한 번, 쉬고 또 한 번, 벽에 붙기, 문 열기가 하나씩 보이게 천천히 한다 (2026-12-30, 사용자가 정함)
  E.mist = [0.4, 0.7, 2]; // 문 열기 전 짧은 분무: 한 번 쏘는 초, 사이 초, 첫 분무부터 벽으로 돌아가기까지
  E.mistFog = { R: 2.9, wide: 0.36 }; // 그 분무의 모양: 오른쪽 단추 분무(E.fog)보다 짧고 좁다 (2026-12-30, 사용자가 정함)
  E.hear = 6.5; // 살려 달라는 말이 들리는 거리(칸). 옆방쯤이다. 13칸이면 멀리서도 계속 들려 다른 말이 묻혔다 (2026-12-27, 사용자가 정함)
  D.CELL = 0.85; D.CEIL = 2.6;
  const G = globalThis.G, W = G.W, H = G.H, BH = G.BH, T = G.T, at = G.at, N = W * H, K = G.core, out = G.inYard, dist = G.dist, NAME = G.FLOOR_NAME, { turn, face, fx, fy } = G;
  const SPREAD = G.C.spread, yard = (fn) => { const Y = G.YARD; for (let y = Y.y; y < Y.y + Y.h; y++) for (let x = Y.x; x < Y.x + Y.w; x++) fn(at(x, y)); };
  const say = (Z, who, text, voice, more) => { Z.ev.push(Object.assign({ n: 'say', who, text, voice: voice || 'mate' }, more)); }; // more: ok(아직 할 말인지), done(말이 끝나면), soft(구석에 글자만). 차례는 turns.js
  const cell = (o) => at(Math.floor(o.x), Math.floor(o.y)), key = (f, id) => f * 100 + id, fits = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  // 불나는 층: 판마다 다르다. 지령, 운전, 현장이 같은 층을 쓴다
  const FIRE = { market: [1, 1, 1, 2, 2, 2, 3], gosi: [4, 4, 4, 3, 3, 3, 2, 2, 1] };
  D.fireFloor = (seed, id) => G.rng(seed * 7 + 501).pick(FIRE[id] || [3, 3, 3, 4, 4, 5, 5, 2, 2, 1, 0]);

  // 한 판의 처음 모습: 건물, 불난 방, 갇힌 사람들. 신고 전화(calls.js)도 이것을 읽으므로 seed와 도착지가 같으면 늘 같아야 한다
  function opening(seed, opt) {
    if (D.useHouse) D.useHouse(opt && D.HOUSES[opt.place] ? opt.place : 'villa'); G.C.leakWood = E.leak; G.C.sink = E.sink; G.C.lifeTime = E.life; const o = opt || {}, house = D.HOUSES && D.HOUSES[o.place], quick = SPREAD * (house ? house.fast : 1); G.C.spread = SPREAD; const R = G.rng(seed + 77), S = house ? D.newHouse(seed % 100000 + 1, o.place) : G.newGame({ seed: seed % 100000 + 1, role: 'evac' }), ff = o.floor === undefined || o.floor === null ? D.fireFloor(seed, o.place) : o.floor, F = S.B.floors[ff];
    S.viol = []; S.lock = null; S.alarm.bell = S.alarm.cast = true; S.scene = ['calm']; S.doorShut = false; S.floors.forEach((L) => L.block.fill(0)); S.B.floors.forEach((q) => q.doors.forEach((d) => { d.open = d.propped = false; d.prop = undefined; /* 판을 짤 때 붙은 옛 표시가 남으면 닫힌 문에 물건이 걸친 것으로 보인다 (2026-12-30) */ })); wedge(S, seed, o.prop);
    const room = o.room || R.pick(F.plan.fires); S.origin = [ff, room]; const r = F.rooms.find((q) => q.name === room), door = G.doorAt(S, ff, ...r.doors[0]);
    const tips = victims(S, ff, room, R);
    return { o, house, quick, R, S, ff, F, room, r, door, tips };
  }
  // 신고에 쓸 사실만 뽑는다: 불난 층과 방, 화점층에 갇힌 사람의 방, 다리를 다친 사람의 방, 위층에 남은 사람의 층
  // 지령부터 도착까지의 시계는 실제보다 1.5배 빨리 간다. 한 판을 짧게 하면서 골든타임(지령 뒤 5분)을 그대로 쓰려는 것이다. 건물 안의 시간은 그대로다 (2026-12-28, 사용자가 정함)
  // 속의 규칙(불 크기, 도착 목표)은 모두 실제 초로 세고, 화면에 보일 때만 D.shown으로 바꾼다
  D.RATE = 1.5; D.shown = (t) => t * D.RATE;
  D.sceneOf = (seed, id) => { const q = opening(seed, { place: id }), key = q.S.npcs.filter((n) => n.key), on = key.filter((n) => n.f === q.ff), leg = on.find((n) => n.help === 'leg'), t = q.tips.map((e) => e.n).find((n) => n.f === q.ff && n !== leg) || on.find((n) => n !== leg), up = key.find((n) => n.f > q.ff); return { ff: q.ff, room: q.room, name: D.place(id).name, trapped: t ? t.room : '', leg: leg ? leg.room : '', up: up ? up.f : 0 }; };

  D.newEntry = function (seed, opt) {
    const { o, house, quick, R, S, ff, F, room, r, door, tips } = opening(seed, opt);
    // 불난 방 문은 나오면서 닫아 둔다. 닫힌 문은 뜨겁고, 열면 불길이 밀려 나온다. 방이 불로 꽉 차면 문이 뚫리고, 그때부터 밖으로 번진다. 늦게 올수록 이미 뚫려 있다 (2026-12-27, 사용자가 정함)
    const late = o.late === undefined ? 100 : o.late, chance = R() /* 안 쓰지만 빼면 뒤의 무작위가 모두 밀린다 */, closed = o.closed !== undefined ? o.closed : true, grown = D.clamp((late - 120) / 60, 0, 1), until = D.lerp(E.early, E.full, grown);
    G.sleep(S); S.ev.length = S.msg.length = 0; S.p.f = 1; [S.p.x, S.p.y] = turn(22.5, 26); yard((k) => { S.floors[1].fuel[k] = 0; }); // 앞마당에는 탈 것이 없다
    S.p.smoke = 0;
    const hall = () => { const L = S.floors[ff]; let a = 0, n = 0; for (let k = 0; k < N; k++) if (F.room[k] === 0 && F.t[k] === T.FLOOR) { a += L.smoke[k]; n++; } return a / n; }; let shut = false; const exits = r.doors.map((q) => G.doorAt(S, ff, ...q)).filter(Boolean), brk = { t: 0 };
    // 불난 층에서 불과 떨어진 방에 갇힌 사람은 문을 닫고 버티고 있다. 소리 나는 방이 판마다 있게 한다
    const calms = S.npcs.filter((n) => n.f === ff && n.trapped && Math.hypot(Math.max(r.x - n.x, n.x - r.x - r.w, 0), Math.max(r.y - n.y, n.y - r.y - r.h, 0)) >= 4), hush = () => calms.forEach((calm) => { const nook = F.rooms[F.room[cell(calm)]]; if (!nook) return; (nook.doors || []).forEach(([x, y]) => { const d = G.doorAt(S, ff, x, y); if (d && !d.gone) d.open = d.force = false; }); for (let y = nook.y; y < nook.y + nook.h; y++) for (let x = nook.x; x < nook.x + nook.w; x++) { const k = at(x, y); S.floors[ff].smoke[k] = Math.min(S.floors[ff].smoke[k], 0.25); } if (calm.state === 'sleep') calm.air = Math.max(calm.air, 60); });
    // 늦게 올수록 번지는 속도를 올리고, 타던 자리가 다 타서 꺼지지 않게 한다. 정해 둔 크기까지 번지면 거기서 멈추고 시작한다
    const rage = () => { const L = S.floors[ff]; let n = 0; for (let k = 0; k < N; k++) if (L.fire[k] > 0.05) n++; const top = D.lerp(E.seat, (house && house.wide) || E.wide, grown); G.C.spread = n >= top ? 0 : SPREAD * (1 + E.rage * grown); const keep = E.feed * Math.max(0.4, grown); for (let k = 0; k < N; k++) if (L.fire[k] > 0.05 && L.fuel[k] < keep) L.fuel[k] = keep; return S.nt > E.early && n >= top; };
    while (S.nt < until) { if (rage()) break; world(S); K.npcStep(S, 0.1); K.swing(S, 0.1); hush(); if (closed && !shut && (hall() > 0.75 || S.nt > until - 35 || filled(S.floors[ff], F, r) > 0.4)) { shut = true; exits.forEach((d) => { d.open = d.force = false; }); } if (shut) { exits.forEach((d) => { d.burn = 0; }); if (!burst(S, ff, r, exits, brk, 0.1)) press(S, ff, r, door, 0.1); } }
    G.C.spread = SPREAD; S.power = false; S.ev.length = S.msg.length = 0; faint(S, ff, r, R); hushed(S, ff, r); S.npcs.forEach((n) => { if (n.state === 'down') n.life = D.clamp(1.45 - S.floors[n.f].smoke[cell(n)] * 0.3, 0.7, 1.45) + R() * 0.2 - 0.1; });
    const per = S.floors.map(() => ({ temp: new Float32Array(N), tnext: new Float32Array(N), lift: new Float32Array(N), lnext: new Float32Array(N), char: new Uint8Array(N), known: new Float32Array(N), open: new Uint8Array(N), seen: new Uint8Array(N) }));
    const Z = { seed, S, ff, name: NAME[ff], room: r, door, exits, brk, closedAt: shut, per, state: 'enter', t: 0, ev: [], hold: 0, target: null, lock: false, wet: false, fill: 0, spray: 0, water: 0, burst: 0, steam: [], felt: {}, searched: {}, saved: 0, mine: 0, lost: 0, mineLost: 0, back: 0, pre: 60, came: o.late === undefined ? 100 : o.late, jetT: 0, acc: 0, slow: 0, start: 0, found: 0, out: 0, done: 0, rekindle: 0, late: until, R, alarm: true, said: {}, hands: 'hose', nozzle: null, hoseMax: E.hose, link: 0, swept: {}, spare: E.spare, swaps: 0, tips, calls: [], top: 0, nt0: S.nt, spread0: quick, push: D.lerp(E.calm, E.spread, grown), limit: (house && house.lost) || E.lost, place: house ? o.place : 'villa', levels: S.B.floors.map((q, i) => i).filter((i) => !S.B.floors[i].none) };
    // 화면과 도면은 늘 내가 있는 층을 본다
    const here = (n, get) => Object.defineProperty(Z, n, { get }); here('F', () => S.B.floors[Z.me.f]); here('L', () => S.floors[Z.me.f]); ['temp', 'lift', 'char', 'known', 'open'].forEach((n) => here(n, () => per[Z.me.f][n]));
    Z.fireF = F; Z.fireL = S.floors[ff]; Z.start = Z.fireL.fire.reduce((n, h) => n + (h > 0.05 ? 1 : 0), 0);
    const [x0, y0] = turn(23, 31); Z.me = { f: 1, x: x0, y: y0, a: face(-Math.PI / 2), pitch: 0, low: 0, crouch: false, v: 0, vx: 0, vy: 0, step: 0, air: E.air, heat: 0, skin: 0, hot: 0, smoke: 0, vim: o.vim === undefined ? 1 : o.vim, toil: 0, spent: false, mask: false, stair: null, led: null, load: null }; E.f = 1;
    Z.trail = []; for (let y = 34.8; y > 31; y -= 0.2) Z.trail.push([1, ...turn(23, y)]); Z.walk = Z.trail.map((q) => q.slice());
    // 관창수인 내가 1번으로 맨 앞이다. 진압 2, 3, 4는 내 뒤에서 호스를 잡는다. 팀장 빼고 네 명이 들어간다. led는 보조마스크를 씌워 데려가는 사람, load는 옮기는 사람(aide는 같이 드는 대원), aid는 내가 거드는 대원
    const man = (job, X, Y) => { const [x, y] = turn(X, Y); return { job, f: 1, x, y, a: face(-Math.PI / 2), step: 0, low: 0, moving: false, speed: 2.6, led: null, load: null, solo: false }; }; Z.mate = man('진압 2', 23.1, 32.2); Z.mate2 = man('진압 3', 18.3, 34.4) /* 탱크차에서 내려 합류한다. 줄까지 6m 안이라야 걸어온다(tail) (2026-12-31, 사용자가 정함) */; Z.mate3 = man('진압 4', 23.1, 33.8); Z.chief = man('팀장', 0, 0); [Z.chief.x, Z.chief.y] = E.chiefAt; Z.pals = [Z.mate, Z.mate2, Z.mate3]; // 팀장은 앞마당 지휘소에서 무전으로 지휘한다
    // 우리가 1팀. 나머지 다섯 팀은 네 명씩 차례로 도착한다. 두 명이 한 조로 움직인다(lead가 앞사람)
    // 수색 순서: 화점층, 바로 위층, 꼭대기 층, 그 사이 층. 아래층은 찾지 않는다
    const over = Z.levels.filter((f) => f > ff).sort((a, b) => a - b); Z.order = [ff, ...new Set([...over.slice(0, 1), ...over.slice(-1), ...over])];
    // 화점층은 우리 조와 구조대 두 팀이 찾는다. 뒤에 오는 2, 3, 4, 5팀은 위층만 한 층씩 나눠 맡는다(위 차례대로, 2026-12-27, 사용자가 정함). 위층이 다 끝나면 앞마당에서 기다리다가, 부르면 오고, 완진하고 reserve초가 지나도 못 나온 사람이 있으면 화점층도 거든다
    // 맨 위층 불이면 맡을 위층이 없으니 2팀만 화점층에 들어가고, 3, 4, 5팀은 바로 아래층부터 내려가며 한 층씩 나눠 찾는다(below). 아래층을 다 보면 끝이고, 부르지 않으면 화점층에는 안 올라간다 (2026-12-27, 사용자가 정함)
    const up = Z.order.slice(1), below = Z.below = up.length ? [] : Z.levels.filter((f) => f < ff).sort((a, b) => b - a), rota = (l, n) => { const k = l.length ? n % l.length : 0; return [...l.slice(k), ...l.slice(0, k)]; }, share = (i) => (!i || below.length && i === 1 ? Z.order : below.length ? rota(below, i - 2) : rota(up, i - 1));
    // 플레이어가 불을 끄고 직접 구할 사람이 남게 첫 팀은 4분에 온다. 2팀은 구조대 바로 뒤에 붙어 오고, 그 뒤로 1분마다 온다. 뒤 팀은 위층만 찾아 일찍 와도 화점층 사람을 가로채지 않으므로 1분씩 당겼다(2026-12-27, 사용자가 정함). 위치를 모르고 방을 뒤지는 봇으로 재면 직접 구한 사람이 한 판 평균 0.9명(첫 팀 2분)에서 1.9명이 된다
    Z.squads = [['구조대', 240], ['2팀', 240], ['3팀', 300], ['4팀', 360], ['5팀', 420]].map(([job, at0], n) => {
      const men = [0, 1, 2, 3].map((i) => Object.assign(man(job, 24.5 + i % 2, 33.4), { i, off: true, wait: i * 0.7 + (n === 1 ? 4 : 0) /* 구조대가 문을 비킨 뒤 */, path: [], lv: 0, plan: share(n), late: n > 0, join: i % 2 === 1 })); men[1].lead = men[0]; men[3].lead = men[2]; return { job, at: at0 + (n > 1 && Z.order.length <= E.lagging[0] ? E.lagging[1] : 0), here: false, men }; });
    Z.did = { win: 0, fan: 0, felt: 0 }; Z.team = Z.squads.flatMap((q) => q.men); Z.hose2 = { o: Z.squads[1].men[0], on: true, spray: 0, trail: [[1, ...turn(24.5, 34.8)]], nozzle: null }; S.crewT = 0; S.crewSaved = 0; Z.murk = 0; Z.clearF = {}; Z.saidF = {}; Z.groped = {}; Z.care = []; Z.looked = {}; Z.kept = {}; Z.wins = S.B.floors.map((q) => windows(q)); blower(Z);
    S.npcs.filter((n) => n.f === ff && n.trapped && n.state === 'sleep').sort((a, b) => dist(a.x, a.y, r.x + r.w / 2, r.y + r.h / 2) - dist(b.x, b.y, r.x + r.w / 2, r.y + r.h / 2)).forEach((n, i, l) => { n.hold0 = n.holds = D.lerp(...E.hold, (i + R()) / l.length); });
    for (let k = 0; k < N; k++) if (Z.fireL.hot[k] > 0.02) per[ff].char[k] = 1; for (let i = 0; i < 120; i++) heatStep(Z, ff); gaps(Z, 1); Z.left = left(Z).length; return Z;
  };
  // 예전 건물이라 1, 2층은 층마다 방화구획이 안 되어 계단에 방화문이 없다(bare). 3층부터는 방화문이 있지만 물건을 걸쳐 놓아 안 닫히는 문이 섞여 있다(prop).
  // 불난 층 문이 열려 있으면 연기가 계단으로 나가고, 위층도 문이 열린 곳으로 연기가 들어온다. 지하 방화문도 같은 비율로 가끔 열려 있다 (2026-12-30, 사용자가 정함)
  // 문에 잰 온도 글자를 띄울까: 재고 나서 그 문 앞에 있는 동안만. 문을 열거나 지나가면 사라지고, 다시 지나가도 안 나온다 (2026-12-30, 사용자가 정함)
  const TAG = 3.2; D.doorTag = (Z, d) => { const h = Z.felt[d.x + ',' + d.y]; if (h === undefined || d.untag) return null; if (d.open || d.gone || Z.me.f !== Z.ff || dist(d.x + 0.5, d.y + 0.5, Z.me.x, Z.me.y) > TAG) { d.untag = true; return null; } return h; };
  const PROP = D.PROP = { brick: '벽돌로', jug: '생수통으로', ext: '소화기로', pot: '화분으로', wedge: '나무 쐐기로' };
  function wedge(S, seed, rate) { const R = G.rng(seed + 4409), R0 = G.rng(seed + 6151) /* 지하는 따로 뽑아 다른 층의 뽑기가 안 바뀌게 한다 */, many = rate === undefined ? E.prop : rate; S.B.floors.forEach((F, f) => F.doors.forEach((d) => { if (d.kind !== 'fire') return; const Q = f ? R : R0, hit = Q() < many, kind = Q.pick(Object.keys(PROP)); if (f && f < 3) d.open = d.propped = d.gone = d.bare = true; else if (hit) { d.open = d.propped = true; d.prop = kind; } })); }
  // 연기는 경종 규칙대로 흐르지만, 소방대가 왔다고 저절로 사라지지는 않는다. 창문을 열어야 빠진다
  function world(S) { const o = S.out, c = S.crew; S.out = 0; S.crew = null; K.world(S, 0.1); S.out = o; S.crew = c; S.floors.forEach((L) => { const a = L.smoke; for (let k = 0; k < N; k++) if (a[k] > 0.1) a[k] *= 1.0005; }); const a = S.floors[1].smoke; yard((k) => { a[k] *= 0.8; }); } // 문밖으로 나온 연기는 금방 흩어진다
  // 물을 맞지 않은 불은 사그라들지 않고 옆으로 번진다. 천장 밑 열기로 가구와 바닥재가 차례로 붙는다. 물로 거의 잡은 불은 남은 것만 타고 만다
  function feed(Z) { const L = Z.fireL, base = Z.spread0; if (Z.out || (Z.fires < 7 && Z.fought > 4)) { G.C.spread = base; if (!Z.out) for (let k = 0; k < N; k++) if (L.fire[k] > 0) L.fuel[k] = Math.max(0, L.fuel[k] - 0.002); return; } for (let k = 0; k < N; k++) if (L.fire[k] > 0.1 && L.wet[k] < 0.2 && L.fuel[k] < E.feed) L.fuel[k] = E.feed; G.C.spread = base * (Z.t > E.brew[0] && !(Z.fought > 0.5) && !Z.hose2.used && Z.exits.every((d) => !d.open && !d.gone) ? Math.max(Z.push, E.brew[1]) : Z.push) * D.clamp(1 - (Z.fires - E.crowd[0]) / E.crowd[1], E.crowd[2], 1); }
  // 물로 끈 복도와 호스가 지나온 길에는 다시 불이 붙지 않는다. 돌아 나갈 길이 막히지 않게 한다(2026-12-27, 사용자가 정함). 방 안의 불씨는 그대로 두어 덜 끄면 되살아난다
  function quell(Z) {
    const L = Z.fireL, F = Z.fireF, lit = Z.lit = Z.lit || new Uint8Array(N), hall = (k) => { const r = F.rooms[F.room[k]]; return F.t[k] === T.DOOR || !!r && r.type === 'hall'; };
    for (let k = 0; k < N; k++) { if (lit[k] && hall(k) && (L.fire[k] <= 0 || L.wet[k] > 0.05 && L.fire[k] < 0.1)) { L.fire[k] = 0; L.fuel[k] = 0; for (const [i, j] of G.DIR) { const q = k + i + j * W; if (hall(q) && L.fire[q] <= 0) L.fuel[q] = 0; } } lit[k] = L.fire[k] > 0 ? 1 : 0; }
    // 물로 복도 불을 다 껐거나 불길을 잡았으면 그 뒤로 복도에는 아예 불이 안 붙는다. 방은 꺼졌는데 복도에서 재발화해 퇴로가 막히는 것은 맞지 않다 (2026-12-30, 사용자가 정함)
    if (!Z.hallSafe) { let n = 0; for (let k = 0; k < N; k++) if (L.fire[k] > 0 && F.t[k] === T.FLOOR && hall(k)) n++; if (n) Z.hallLit = true; Z.hallSafe = !!Z.out || !n && !!Z.hallLit && (Z.fought > 0 || !!Z.hose2.fought); }
    if (Z.hallSafe) for (let k = 0; k < N; k++) if (hall(k)) { L.fuel[k] = 0; if (Z.out) L.fire[k] = 0; }
    [Z.trail, Z.hose2.trail].forEach((l) => { for (const [f, x, y] of l || []) if (f === Z.ff) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = at(Math.floor(x) + i, Math.floor(y) + j); if (L.fire[q] <= 0) L.fuel[q] = 0; } });
  }
  // 바깥벽 창문. 지하에는 창문이 없어 계단 문마다 송풍기 자리만 적어 둔다(blower)
  D.windowsOf = windows;
  function windows(F) {
    if (F.f && F.wins) return F.wins.map((w) => Object.assign({ open: false }, w)); // 맵 메이커에서 놓은 창문(maps.js)
    const l = [], open = (x, y) => F.t[at(x, y)] === T.FLOOR && !F.solid[at(x, y)], add = (x, y, nx, ny) => { const ax = x + nx, ay = y + ny, r = F.rooms[F.room[at(ax, ay)]]; if (!r || r.type === 'stair' || F.t[at(x, y)] !== T.WALL || !open(ax, ay) || [...F.exits.map(([a, b]) => ({ x: a, y: b })), ...F.hydrants, ...F.ext, ...F.descent].some((d) => dist(d.x, d.y, x, y) < 2) || l.some((w) => dist(w.x, w.y, x, y) < 4.5)) return; l.push({ x, y, nx, ny, ax, ay, room: r.id, open: false }); };
    if (!F.f) { F.doors.forEach((d) => { if (d.kind !== 'fire') return; const q = G.DIR.map(([i, j]) => [d.x + i, d.y + j, i, j]).find(([a, b]) => open(a, b) && F.room[at(a, b)] === 0); if (q) l.push({ x: d.x, y: d.y, nx: q[2], ny: q[3], ax: q[0], ay: q[1], room: 0, fan: true, open: false }); }); return l; }
    for (let y = G.YARD.top + 1; y < BH - 1; y++) { add(G.YARD.left, y, 1, 0); add(W - 1, y, -1, 0); } for (let x = G.YARD.left + 1; x < W - 1; x++) { add(x, G.YARD.top, 0, 1); add(x, BH - 1, 0, -1); } return l;
  }
  // 지하 송풍기는 처음부터 있지 않다. 지하에 불이 나면 구조대 다음 팀(2팀)의 뒷조가 들고 내려와, 계단 방화문 밖에서 안쪽으로 바람을 넣게 세워 둔다 (2026-12-30, 사용자가 정함)
  function blower(Z) {
    const l = Z.wins[0] || [], F = Z.S.B.floors[0]; Z.wins[0] = []; if (Z.ff !== 0 || !l.length) return; const free = (x, y) => F.t[at(x, y)] === T.FLOOR && !F.solid[at(x, y)];
    Z.fan = { at: l.map((w) => { const s = [1, -1].filter((j) => free(w.x - w.nx, w.y + j) && free(w.x - 2 * w.nx, w.y + j)).sort((a, b) => (F.t[at(w.x - 2 * w.nx, w.y + 2 * b)] === T.WALL) - (F.t[at(w.x - 2 * w.nx, w.y + 2 * a)] === T.WALL))[0] || 0; /* 문길 옆, 계단 반대쪽 */ return Object.assign(w, { fx: w.x + 0.5 - w.nx * 1.65, fy: w.y + 0.5 + s * 0.8 }); }), o: Z.squads[1].men[2], w: null, t: 0, set: 0 }; Z.fan.o.fan = true;
  }
  // 들고 가서 세운다. 불길이 이미 잡혔으면 바로 켜고, 아니면 세워만 두고 제 할 일을 하러 간다. 켜는 것은 창문처럼 나나 다른 대원이 한다
  function carryFan(Z, o, dt) {
    const S = Z.S, q = Z.fan, way = () => { o.D = K.route(S, [[0, Math.floor(q.w.fx), Math.floor(q.w.fy)]], null, true); q.t = 0; }; if (!q.w) { const D0 = K.route(S, [[o.f, Math.floor(o.x), Math.floor(o.y)]], null, true), far = (w) => D0[at(Math.floor(w.fx), Math.floor(w.fy))]; q.w = q.at.reduce((a, b) => (far(b) < far(a) ? b : a)); o.goal = o.toN = null; way(); }
    if (q.set) { q.set += dt; if (Z.out && !q.w.open) { o.a = q.w.nx > 0 ? 0 : Math.PI; if (q.set < 1.8) return; openWindow(Z, 0, q.w); } o.fan = false; o.D = o.goal = null; return; }
    if (o.stair) { K.follow(S, o, o.D, o.speed * 0.8, dt); return; } if (offSteps(Z, o, o.speed * 0.5, dt)) return; if ((q.t += dt) > 90) { q.w = q.at[(q.at.indexOf(q.w) + 1) % q.at.length]; way(); } // 길이 막혔으면 다른 계단으로
    if (o.f === 0 && dist(o.x, o.y, q.w.fx, q.w.fy) < 1.1 && clear(Z, 0, o.x, o.y, q.w.fx, q.w.fy)) { q.set = 0.01; Z.wins[0] = [q.w]; if (Z.me.f === 0) Z.ev.push({ n: 'grab' }); return; } K.follow(S, o, o.D, o.speed * 0.8, dt);
  }
  // 지하에는 창문이 없다. 창문을 열라는 말 대신 송풍기 이야기를 한다 (2026-12-30, 사용자가 정함)
  const fanSay = (Z) => (Z.wins[0].length ? '계단 앞 송풍기도 켜고!' : '입구 쪽 후착대에 송풍기 요청하겠다!');
  // 창문을 여는 일은 무전으로 알리지 않는다(무전이 너무 많아져서).
  // 창문을 열면 그 방 문도 받쳐 둔다. 복도 연기가 그쪽으로 천천히 빠진다
  function openWindow(Z, f, w) {
    w.open = true; Z.vents = (Z.vents || 0) + 1; const F = Z.S.B.floors[f]; (F.rooms[w.room].doors || []).forEach(([x, y]) => { const d = G.doorAt(Z.S, f, x, y); if (d) prop(d); }); if (w.fan) prop(G.doorAt(Z.S, f, w.x, w.y)); /* 바람이 들어가게 방화문도 받쳐 둔다 */ if (f === Z.me.f) Z.ev.push({ n: 'door' });
  }
  // 지하는 창문이 없어 불을 꺼도 연기가 거의 안 빠진다. 송풍기를 켜면 온 층의 연기가 밀려 나간다 (2026-12-30, 사용자가 정함)
  function stuffy(Z, dt) { if (Z.ff !== 0 || !Z.out) return; const a = Z.S.floors[0].smoke, v = 1 + (Z.wins[0].some((w) => w.open) ? -E.blow : E.stuffy) * dt; for (let k = 0; k < N; k++) if (a[k] > 0.05) a[k] *= v; }
  function vent(Z, dt) { stuffy(Z, dt); Z.wins.forEach((l, f) => { const L = Z.S.floors[f], F = Z.S.B.floors[f]; l.forEach((w) => { if (!w.open) return; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = w.ax + i, y = w.ay + j, d = Math.hypot(i, j); if (!fits(x, y) || d > 3 || F.room[at(x, y)] !== w.room) continue; L.smoke[at(x, y)] *= 1 - E.vent * (1 - d / 4) * dt; } }); }); }
  // 소리 없이 기절한 사람. 도착했을 때 이미 쓰러져 있다. 불난 층에 셋, 위층에 하나(위층이 없으면 불난 층). 연기가 안 가는 아래층에는 두지 않는다. 살려 달라는 말도, 들어온 정보도 없다
  function faint(S, ff, room, R) {
    const kept = new Set(S.npcs.filter((n) => n.trapped && n.state === 'sleep').map((n) => n.f * 100 + S.B.floors[n.f].room[cell(n)])), used = [], put = (n, f, hall) => { const F = S.B.floors[f], L = S.floors[f], c = []; for (let k = 0; k < N; k++) { const x = k % W, y = k / W | 0, r = F.rooms[F.room[k]]; if (F.t[k] !== T.FLOOR || F.solid[k] || !r || r.type === 'stair' || L.fire[k] > 0 || (f === ff && F.room[k] === room.id) || kept.has(f * 100 + F.room[k]) || (hall ? r.type !== 'hall' : r.type === 'hall')) continue; if (f === ff && dist(x, y, room.x + room.w / 2, room.y + room.h / 2) < 6) continue; if (f === 1 && fy({ x, y }) > 18 && r.type === 'hall') continue; if (used.some((q) => q[0] === f && dist(q[1], q[2], x, y) < 5)) continue; c.push([x, y]); }
      if (!c.length) return; const [x, y] = R.pick(c); used.push([f, x, y]); Object.assign(n, { f, x: x + 0.5, y: y + 0.5, a: R() * 6.28, state: 'down', fell: true, faint: true, key: true, lost: false, life: 1, dead: false, gone: false, carried: false, guide: null, air: 0, panic: 0, halt: 0, help: null, stair: null, trapped: false, awake: false, astray: null, doubt: null, flee: null, follow: false, room: F.rooms[F.room[at(x, y)]].name, downAt: { f, x: x + 0.5, y: y + 0.5 } }); };
    S.npcs.forEach((n) => { if (n.f < ff && n.state === 'sleep' && !n.key) { n.state = 'out'; n.gone = true; } if (n.f < ff && !n.key) { n.panic = 0; n.lost = false; n.doubt = null; } }); // 아래층은 연기가 없으니 헤매지 않고 걸어 나간다. 아래층에서 자던 사람은 소방대가 오기 전에 걸어 나갔다
    const l = R.shuffle(S.npcs.filter((n) => !n.key && !n.carried && !(n.gone && n.f < ff))), up = R.shuffle([ff + 1, ff + 2].filter((f) => S.B.floors[f] && !S.B.floors[f].none)); if (l[0]) put(l[0], ff, R() < 0.5); if (l[1]) put(l[1], ff, false); if (l[2]) put(l[2], ff, false); if (l[3]) put(l[3], up.length ? up[0] : ff, R() < 0.4);
    if (ff < 5) R.shuffle(S.npcs.filter((n) => n.f > ff && !n.key && !n.gone && !n.stair && n.state !== 'out' && n.state !== 'down')).slice(1).forEach((n) => { n.state = 'out'; n.gone = true; }); // 위층에서 제 발로 나올 수 있던 사람은 한 명만 남고 먼저 나갔다 S.npcs.forEach((n) => { if (n.state === 'down') { n.life = 1; n.dead = false; } }); // hushed가 연기에 맞춰 다시 정한다
  }
  // 화점층의 먼 방에 숨은 사람: 처음에는 또렷하게 부르다가 차츰 목소리가 약해지고, 버틸 시간(holds)이 다 되면 그 자리에서 기절한다. 방에 연기가 차면 빨라지고, 불이 꺼지면 더뎌진다
  function fade(Z, dt) {
    Z.S.npcs.forEach((n) => { if (!n.holds || n.state !== 'sleep' || !n.trapped || n.guide || n.gone) return; const L = Z.S.floors[n.f], k = cell(n); if (L.fire[k] > 0.12) return; n.holds -= dt * (Z.done ? 0.5 : 1) * (1 + 2 * D.clamp((L.smoke[k] - 0.3) / 0.6, 0, 1)); n.air = Math.max(1, 100 * n.holds / n.hold0); if (n.holds > 0) return; Object.assign(n, { state: 'down', fell: true, faint: true, life: 1.4, dead: false, air: 0, holds: 0, trapped: false, awake: false, hid: false, panic: 0, halt: 0, help: null, downT: Z.S.nt, downAt: { f: n.f, x: n.x, y: n.y } }); });
  }
  // 불난 방에서 가깝거나 연기가 들어온 방인데 문이 열려 있으면, 도착했을 때 벌써 기절해 있다. 소리치는 사람은 닫힌 문이 연기를 늦춰 준 방에만 남는다. 조용히 쓰러진 사람의 방은 문이 닫혀 있기도 하다. 틈으로 든 연기에 당한 것이다
  const ajar = (S, f, r) => (r.doors || []).map(([x, y]) => G.doorAt(S, f, x, y)).filter((d) => d && (d.open || d.gone));
  function hushed(S, ff, room) {
    const F = S.B.floors[ff], L = S.floors[ff]; S.npcs.forEach((n) => {
      if (n.f !== ff || !n.key || n.stair) return; const r = F.rooms[F.room[cell(n)]]; if (!r || r.type === 'hall' || r.type === 'stair') return;
      if (n.state === 'down') { if (n.id % 3 === 0) (r.doors || []).forEach(([x, y]) => { const d = G.doorAt(S, ff, x, y); if (d) prop(d); }); const open = ajar(S, ff, r).length > 0; let s = 0; (r.doors || []).map(([x, y]) => G.doorAt(S, ff, x, y)).filter((d) => d && (!open || d.open || d.gone)).forEach((d) => G.DIR.forEach(([i, j]) => { const k = at(d.x + i, d.y + j); if (F.t[k] === T.FLOOR && F.room[k] !== r.id) s = Math.max(s, L.smoke[k]); })); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = at(x, y); if (F.t[k] === T.FLOOR) L.smoke[k] = Math.max(L.smoke[k], s * (open ? 0.7 : 0.45)); } return; }
      const gap = Math.hypot(Math.max(room.x - n.x, n.x - room.x - room.w, 0), Math.max(room.y - n.y, n.y - room.y - room.h, 0));
      if (n.trapped && ajar(S, ff, r).length && (gap < 8 || L.smoke[cell(n)] > 0.1)) Object.assign(n, { state: 'down', fell: true, faint: true, life: 1, dead: false, air: 0, panic: 0, halt: 0, help: null, trapped: false, awake: false, downAt: { f: n.f, x: n.x, y: n.y } });
    });
  }
  // 못 나올 사람을 미리 정한다. 갇혀서 소리치는 사람, 다쳐서 못 걷는 사람. 소리 없이 기절한 사람은 faint가 더한다
  function victims(S, ff, room, R) {
    // 플레이어가 구할 사람이 화점층에 많게, 넷 가운데 셋은 화점층의 먼 방 구석에 숨어 있다. 한 명은 위층 (2026-12-27, 사용자가 정함)
    const F = S.B.floors[ff], r0 = F.rooms.find((q) => q.name === room), gap = (q) => Math.hypot(Math.max(r0.x - q.x - q.w, q.x - r0.x - r0.w, 0), Math.max(r0.y - q.y - q.h, q.y - r0.y - r0.h, 0)), nooks = F.rooms.filter((q) => q.w && q !== r0 && q.type !== 'hall' && q.type !== 'stair' && (q.doors || []).length && G.freeCells(F, q).length > 3).sort((a, b) => gap(b) - gap(a)), wide = nooks.filter((q) => gap(q) >= 9), pick = R.shuffle(wide.length >= 4 ? wide : nooks.slice(0, 5));
    const on = R.shuffle(S.npcs.filter((n) => n.f === ff && n.room !== room)), over = R.shuffle(S.npcs.filter((n) => n.f > Math.max(1, ff))), above = over.splice(0, 1), list = on.concat(over, R.shuffle(S.npcs.filter((n) => n.f < ff))).slice(0, above.length ? 3 : 4); list.forEach((n, i) => { if (pick[i]) corner(F, ff, pick[i], n); }); list.push(...above);
    list.forEach((n, i) => { n.lost = false; n.key = true; n.state = 'sleep'; n.trapped = n.deep = n.awake = n.hid = true; n.help = i === 1 ? 'leg' : 'smoke'; if (i === 1) n.speed = 1.1; });
    return [list[0], R.pick(list.slice(1))].filter(Boolean).map((n, i) => ({ n, f: n.f, room: n.room, t: i ? 34 : 4 })); // 먼저 들어오는 말은 화점층 사람 이야기다
  }
  // 문에서 먼 구석에 웅크려 숨는다. 등은 벽 쪽, 얼굴은 문 쪽
  function corner(F, f, r, n) {
    const [dx, dy] = r.doors[0], walls = (x, y) => G.DIR.reduce((a, [i, j]) => a + (fits(x + i, y + j) && F.t[at(x + i, y + j)] === T.WALL ? 1 : 0), 0), near = (x, y) => G.DIR.some(([i, j]) => fits(x + i, y + j) && F.t[at(x + i, y + j)] === T.FLOOR && !F.solid[at(x + i, y + j)]);
    const c = G.freeCells(F, r).filter(([x, y]) => near(x, y)).map(([x, y]) => [x, y, dist(x, y, dx, dy) + walls(x, y) * 2]).sort((a, b) => b[2] - a[2])[0]; if (!c) return; Object.assign(n, { f, x: c[0] + 0.5, y: c[1] + 0.5, a: Math.atan2(dy - c[1], dx - c[0]), room: r.name, step: 0, panic: 0, lost: false, stair: null, gone: false });
  }

  // ---- 불난 방의 문은 불에 조금 닿았다고 타지 않는다. 방 전체에 불이 꽉 차고 3초가 지나면 문이 뚫리고 불이 밖으로 나온다 (2026-12-27, 사용자가 정함)
  const filled = (L, F, r) => { let n = 0, b = 0; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = at(x, y); if (F.t[k] !== T.FLOOR || F.room[k] !== r.id || !(L.fuel[k] > 0.02 || L.fire[k] > 0.05)) continue; n++; if (L.fire[k] > 0.05) b++; } return n ? b / n : 0; };
  function burst(S, f, r, exits, q, dt) {
    const l = exits.filter((d) => !d.open && !d.gone); if (!l.length) return exits.some((d) => d.gone); q.t = filled(S.floors[f], S.B.floors[f], r) >= E.fill ? q.t + dt : 0; if (q.t < 3) return false;
    l.forEach((d) => { d.open = d.propped = d.gone = true; S.ev.push(['crack', [f, d.x, d.y]]); }); return true;
  }

  // ---- 닫힌 문 틈: 타는 방은 압력이 높아 위아래 틈으로 연기를 계속 밀어낸다
  function press(S, f, r, d, dt) {
    if (d.open || d.gone) return 0; const L = S.floors[f], F = S.B.floors[f]; let b = 0, s = 0, n = 0; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { b += L.fire[at(x, y)]; s += L.smoke[at(x, y)]; n++; }
    const q = Math.min(1, b / 8) * Math.min(1, s / n / 2); G.DIR.forEach(([i, j]) => { const k = at(d.x + i, d.y + j); if (F.t[k] === T.FLOOR && F.room[k] !== r.id && L.smoke[k] < 6) L.smoke[k] += E.push * q * dt; }); return q;
  }
  // 그 층에서 트인 칸
  function gaps(Z, f) { const F = Z.S.B.floors[f], o = Z.per[f].open; for (let k = 0; k < N; k++) o[k] = F.t[k] === T.WALL || F.t[k] === T.LIFT ? 0 : 1; F.doors.forEach((d) => { if (!d.open) o[at(d.x, d.y)] = 0; }); return o; }
  // ---- 연기층 높낮이(m): 분무는 층을 식히며 밀어 올리고, 직사를 오래 쏘면 김과 연기가 뒤섞여 가라앉는다
  function layer(Z, f, dt) {
    const q = Z.per[f], a = q.lift, b = q.lnext, o = q.open; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (!o[k]) { b[k] = 0; continue; } let s = a[k] * 3, n = 3; for (const j of [k - 1, k + 1, k - W, k + W]) if (o[j]) { s += a[j]; n++; } b[k] = s / n * (1 - dt * 0.09); } q.lift = b; q.lnext = a;
  }
  // ---- 열: 불에서 나온 뜨거운 공기가 천장을 타고 번진다. 벽과 닫힌 문은 막는다
  function heatStep(Z, f) {
    const q = Z.per[f], L = Z.S.floors[f], a = q.temp, b = q.tnext, open = gaps(Z, f);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (!open[k]) { b[k] = 0; continue; } if (L.fire[k] > 0.05) q.char[k] = 1; let s = a[k] * 2, n = 2; for (const j of [k - 1, k + 1, k - W, k + W]) if (open[j]) { s += a[j]; n++; } b[k] = Math.max(s / n * (0.995 - L.wet[k] * 0.05), L.fire[k] > 0.05 ? a[k] + (Math.min(1.5, 0.45 + L.fire[k] * 1.1) - a[k]) * 0.3 : 0); }
    q.temp = b; q.tnext = a;
  }
  // 천장 가까이의 온도(도)로 바꾼 값
  // 문에 뜨는 숫자. 말이 바뀌는 자리(차갑다 0.08, 미지근하다 0.16, 좀 뜨겁다 0.25)와 맞춘다 (2026-12-27)
  D.doorDegrees = (h) => { const L = [[0, 24], [0.08, 32], [0.16, 45], [0.25, 70], [1, 371], [2.5, 864]]; let i = 1; while (i < L.length - 1 && h > L[i][0]) i++; const [a, b] = L[i - 1], [c, d] = L[i]; return Math.round(b + (Math.min(h, 2.5) - a) / (c - a) * (d - b)); };
  D.degrees = (v) => Math.round(24 + 560 * Math.min(1.5, v));
  // 문 너머의 열
  // 이 문에 붙은 방의 불과 열만 센다(벽 너머 옆방 불을 "바로 안쪽이 불"이라고 하지 않게). 그래도 불 가까운 문은 벽과 복도로 데워져 있다: 3칸 안이면 0.24, 10칸이면 0.08 (warm)
  // 계단 방화문: 불이 멀어도 복도에 찬 뜨거운 연기가 문을 데운다. 연기가 꽉 찼는데 24도로 나왔다 (2026-12-30, 사용자가 찾음)
  // 연기가 짙을수록, 불이 가까울수록 뜨겁다. 불이 아직 방 안에만 있으면 덜하고, 다 꺼졌으면 식어 간다. 바로 안쪽이 불은 아니므로 0.24(67도)를 안 넘는다
  function smokeHeat(Z, d) {
    const F = Z.S.B.floors[Z.ff], L = Z.fireL, hall = (k) => (F.rooms[F.room[k]] || {}).type === 'hall'; let s = 0, n = 99, out = false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = at(d.x + i, d.y + j); if (fits(d.x + i, d.y + j) && hall(k)) s = Math.max(s, L.smoke[k]); }
    for (let k = 0; k < N; k++) if (L.fire[k] > 0.1) { n = Math.min(n, Math.hypot(k % W - d.x, (k / W | 0) - d.y)); if (hall(k)) out = true; } return 0.24 * (1 - Math.exp(-s / 1.3)) * (n > 98 ? 0.4 : D.lerp(1, 0.7, D.clamp((n - 8) / 22, 0, 1)) * (out ? 1 : 0.75));
  }
  const doorHeat = D.doorHeat = (Z, d) => { let m = d.kind === 'fire' && Z.me.f === Z.ff ? smokeHeat(Z, d) : 0; const R = Z.S.B.floors[Z.me.f].room, own = new Set(G.DIR.map(([i, j]) => (fits(d.x + i, d.y + j) ? R[at(d.x + i, d.y + j)] : -1)).filter((r) => r >= 0)); if (Z.me.f === Z.ff) { let n = 99; for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) if (fits(d.x + i, d.y + j) && Z.L.fire[at(d.x + i, d.y + j)] > 0.1) n = Math.min(n, Math.hypot(i, j)); if (n <= 10) m = Math.max(m, D.lerp(0.24, 0.081, D.clamp((n - 3) / 7, 0, 1))); } for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = d.x + i, Y = d.y + j; if (!fits(X, Y)) continue; const k = at(X, Y); if ((i || j) && !own.has(R[k])) continue; m = Math.max(m, Z.L.fire[k] * 0.9, Z.temp[k] * 0.55); } return m; };

  // ---- 지나갈 수 있는지. 계단 칸은 나와 나를 바짝 따르는 사람만 밟는다. 올라가는 쪽과 내려가는 쪽 사이는 난간이 막는다(foot)
  const flight = (Z, f, x, y) => { const t = fits(x, y) ? Z.S.B.floors[f].t[at(x, y)] : 0; return t === T.UP || t === T.DOWN ? t : 0; };
  const steps = D.onSteps = (Z, o) => (o.stair ? 0 : flight(Z, o.f, Math.floor(o.x), Math.floor(o.y))), well = (x, y) => G.STAIRS.find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  const wall = (Z, f, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return !fits(X, Y) || (!G.isGate(X, Y) && Z.S.B.floors[f].t[at(X, Y)] === T.EXIT) || G.solidAt(Z.S, f, X, Y); }, blocked = (Z, f, x, y) => wall(Z, f, x, y) || !!flight(Z, f, Math.floor(x), Math.floor(y));
  const free = (Z, f, x, y, r) => !(blocked(Z, f, x - r, y - r) || blocked(Z, f, x + r, y - r) || blocked(Z, f, x - r, y + r) || blocked(Z, f, x + r, y + r));
  const foot = D.floorFree = (Z, f, x, y, r) => { let m = 0; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { if (wall(Z, f, x + a, y + b)) return false; const t = flight(Z, f, Math.floor(x + a), Math.floor(y + b)); if (t && m && t !== m) return false; m = t || m; } return true; };
  // 불까지 보이는지: 가구는 가리지 않고 벽과 닫힌 문만 가린다
  const clear = (Z, f, x, y, X, Y) => { const d = dist(x, y, X, Y); return d < 1 || G.ray(Z.S, f, x, y, Math.atan2(Y - y, X - x), d, 0).d >= d - 0.7; };
  // 불난 층에 들어서기 전의 자리: 계단참. 1층에 불이 났으면 정문 밖. pulled는 여유 수관 없이 거기서 끌고 들어간 호스 길이(칸)
  const landing = (Z, f, x, y) => !!well(x, y) || (f === 1 && fy({ x, y }) >= BH), pulled = (Z) => { const l = Z.trail; let i = l.length - 1; while (i >= 0 && l[i][0] === Z.ff && !landing(Z, Z.ff, l[i][1], l[i][2])) i--; return (l.length - 1 - i) * 0.2; };
  // ---- 여유 수관을 확보하고 물을 받는 자리. 화점층 방화문이 닫혀 있고 계단이 깨끗하면 화점층 계단참, 아니면 언제나 바로 아래층이다. 1층 불은 정문 밖, 지하 불은 1층 계단 앞(거기까지 연기가 다 찼으면 정문 밖)
  // 한번 정해 준 자리(kept)는 연기가 달라져도 바꾸지 않는다
  // 계단참의 연기 짙기. 방화문이 열려 있으면 그쪽 복도 연기가 곧 밀려온다
  const haze = (Z, f, st) => { const L = Z.S.floors[f].smoke; let s = 0, n = 0; for (let x = st.x; x < st.x + st.w; x++) { s += L[at(x, Math.floor(st.land))]; n++; } return s / n; };
  const shutUp = (Z, f, st) => Z.S.B.floors[f].doors.some((d) => d.kind === 'fire' && d.stair === st.id && !d.open && !d.gone);
  const nearStair = (o) => { if (o.stair) return null; const s = well(o.x, o.y); if (s || o.f !== 1) return s || null; return G.STAIRS.find((q) => dist(o.x, o.y, q.door[0] + 0.5, q.door[1] + 0.5) < 3.2) || null; };
  // 화점층 계단참에 올라서 있고 거기 연기가 거의 없으면 방화문이 열려 있어도 그 자리에서 준비할 수 있다 (2026-12-26, 사용자가 정함)
  const airy = (Z, st) => Z.ff > 1 && Z.me.f === Z.ff && well(Z.me.x, Z.me.y) === st && !steps(Z, Z.me) && haze(Z, Z.ff, st) < E.clean;
  // 아직 계단을 고르기 전이면 두 계단 가운데 준비할 자리가 있는 쪽으로 본다
  const stage = D.stage = (Z, st0) => {
    const st = st0 || nearStair(Z.me) || G.STAIRS.find((q) => q.id === Z.stairId); if (!st) { const l = G.STAIRS.map((q) => stage(Z, q)); return l.find((q) => !q.yard) || l[0]; } const ff = Z.ff, clean = (f) => haze(Z, f, st) < E.clean; if (ff === 1) return { f: 1, yard: true, why: 'first' }; if (airy(Z, st)) return { f: ff, st, why: shutUp(Z, ff, st) ? '' : 'thin' }; if (Z.kept[st.id]) return Z.kept[st.id]; if (ff < 1) return haze(Z, 1, st) < E.full1 ? { f: 1, st, why: 'under' } : { f: 1, yard: true, why: 'smoke' };
    // 위층 사정(방화문이 받쳐져 있는지, 계단참에 연기가 찼는지)은 올라가 보기 전에는 모른다. 올라서서 보거나(looked) 계단에서 연기에 막힌 뒤에야(tried) 아래층에서 준비한다. 2층 불도 같다 (2026-12-28, 사용자가 정함)
    if (!(shutUp(Z, ff, st) && clean(ff)) && !Z.looked[st.id] && !(Z.tried && Z.tried[st.id])) return { f: ff, st, why: 'look' };
    return shutUp(Z, ff, st) && clean(ff) ? { f: ff, st, why: '' } : { f: ff - 1, st, why: clean(ff) ? 'open' : 'smoke' };
  };
  // 지금 선 곳이 그 자리인지. 방향은 상관없다
  const atStage = (Z, q) => { const p = Z.me; return q.yard ? out(p) && dist(p.x, p.y, ...E.door) < 5 : p.f === q.f && nearStair(p) === q.st && !steps(Z, p); };
  const stageName = D.stageName = (q) => (q.yard ? '정문 밖' : q.f === 1 ? '1층 계단 앞' : `${NAME[q.f]} 계단참`);
  // 불길에 파고든 정도. 센 불 가운데에서 0.8칸 안이면 0보다 크다
  const flame = (Z, f, x, y) => { const l = Z.S.floors[f].fire, X = Math.floor(x), Y = Math.floor(y); let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (fits(X + i, Y + j) && l[at(X + i, Y + j)] > E.flame) s += Math.max(0, 0.8 - dist(x, y, X + i + 0.5, Y + j + 0.5)); return s; };
  // 호스 길이(칸). 층을 옮길 때 이어 준 계단 길(점의 네 번째 값이 1)은 세지 않는다
  const lenOf = (L) => L.reduce((n, q) => n + (q[3] ? 0 : 1), -1) * 0.2, L0 = (Z) => lenOf(Z.trail);

  // ---- 못 나온 사람
  const left = (Z) => Z.S.npcs.filter((n) => !n.safe && (n.state !== 'out' || n.carried));
  const needs = (n) => !n.guide && !n.gone && !n.carried && !n.stair && n.state !== 'out' && (n.state === 'down' || n.state === 'sleep' || n.panic > 0 || !!n.flee || !!n.doubt || n.help === 'leg');
  // 불난 때부터 흐른 시간(초): 불이 나고 신고하기까지(Z.pre, 1분) + 도착까지 + 도착한 뒤 (2026-12-28, 사용자가 정함)
  const since = D.since = (Z, t) => Z.pre + D.shown(Z.came) + t;
  // 데리고 나온 사람을 센다. 숨을 쉬던 사람은 산다. 심장이 멎은 사람(n.dead)은 셋 중 하나꼴로 맥박이 돌아온다. 불난 때부터 10분이 넘어 데리고 나오면 못 살린다
  const tally = D.tally = (Z, n, by) => { if (n.dead && since(Z, Z.t) < E.gone && G.rng(Z.seed * 131 + n.id * 7919 + 17)() < E.back) { n.back = true; Z.back++; } if (n.dead && !n.back) { Z.lost++; if (by === 'me') Z.mineLost++; } else { Z.saved++; if (by === 'me') Z.mine++; } };
  function deliver(Z, n, by) { if (n.aide) { n.aide.aid = null; n.aide = null; } Z.last = n; Z.care.push({ n, x: n.x, y: n.y, lie: !!n.carried || !!n.dead || n.state === 'down', t: Z.t }); n.safe = n.gone = true; n.carried = n.mine = false; n.guide = null; n.state = 'out'; tally(Z, n, by); }

  // ---- 우리 조(나, 진압 2, 3, 4). 걷는 사람은 대원 한 명이 한 명씩, 기절한 사람은 둘이 든다. 진압 2는 끝까지 내 곁에 있고, 불을 다 끄면 진압 3과 4는 따로 다닌다(solo)
  const slot = (o) => o.led || o.load || o.aid, crew3 = (Z) => [Z.me, ...Z.pals].filter((o) => !o.solo), held = D.heldBy = (Z) => crew3(Z).map((o) => o.led || o.load).filter(Boolean);
  const nearMe = (Z, o) => !slot(o) && (o === Z.me || (o.f === Z.me.f && !Z.me.stair && dist(o.x, o.y, Z.me.x, Z.me.y) < 7)), freeHand = (Z) => crew3(Z).find((o) => nearMe(Z, o));
  // 기절한 사람 하나를 둘이 든다. 앞사람(o)이 길을 잡고, 거드는 대원(m)은 뒤를 든다
  function lift(Z, o, n, m) { o.load = n; n.carried = n.gone = true; n.mine = false; n.foundT = Z.t; n.hood = true; n.aide = null; o.lane = [[n.f, n.x, n.y], [o.f, o.x, o.y]]; if (m) join(Z, o, m); }
  function join(Z, o, m) { o.load.aide = m; m.aid = o; m.join = false; m.goal = m.toN = m.helpTo = null; m.D = null; }
  function setDown(Z, o) { const n = o.load; if (!n) return; if (n.aide) { n.aide.aid = null; n.aide = null; } o.load = null; n.carried = n.gone = false; n.stair = null; if (n.f !== o.f || steps(Z, n)) Object.assign(n, { f: o.f, x: o.x, y: o.y }); }
  const canTake = D.canTake = (Z) => Z.hands === 'free' && !Z.done && !Z.me.stair && !held(Z).length && Z.nozzle.f === Z.me.f && dist(Z.me.x, Z.me.y, Z.nozzle.x, Z.nozzle.y) < 1.5;
  const canTrade = D.canTrade = (Z) => { const p = Z.me, h = Z.hose2, o = h.o; return Z.hands === 'free' && !Z.done && !p.stair && !slot(p) && !held(Z).length && h.on && h.used && !h.nozzle && !o.off && !o.stair && o.f === p.f && dist(o.x, o.y, p.x, p.y) < 1.7 && clear(Z, p.f, p.x, p.y, o.x, o.y); };

  // ---- 지금 앞에 있는 할 일
  // 공기용기가 놓인 자리(yard.js의 막힌 칸 18~20, 29~30) 바로 옆. 정문 앞에서도 바꾸기 글이 떠서 이상하다고 함 (2026-12-27, 사용자가 정함)
  const atTanks = (p) => p.f === 1 && Math.hypot(Math.max(E0.swap[0] - 2 - fx(p), 0, fx(p) - E0.swap[0]), Math.max(E0.swap[1] - 1 - fy(p), 0, fy(p) - E0.swap[1])) < 0.9;
  const atGate = (p) => out(p) && dist(p.x, p.y, ...E.door) < 3.6;
  // 내가 있는 층에서 연기층 아랫면의 높이(m). view.js의 layerAt과 같은 식이다
  const ceil = (Z, k) => { const r = Z.L.smoke[k], lift = Z.lift[k] || 0, cold = Z.me.f === Z.ff ? Z.murk || 0 : 0, top = D.clamp(0.95 + 1.75 * Math.exp(-r * 0.8) + lift, 0.3, 2.5); return cold ? D.lerp(top, Math.min(top, 2.5 - 1.6 * (1 - Math.exp(-r * 2.2)) + Math.max(0, lift)), cold) : top; };
  // 서 있는 눈이 연기 아래로 넉넉히 비어 그 사람까지 훤히 보이는지 (내 자리와 그 사람 자리)
  const plain = (Z, n) => [Z.me, n].every((o) => ceil(Z, cell(o)) > E.eye[0] + 0.3);
  // 연기가 눈앞을 가리는 정도. 화면(view.js)이 연기를 그리는 식이다. y는 눈높이(m)
  const cold = (Z) => (Z.me.f === Z.ff ? Z.murk || 0 : 0), dense = (r) => 1 - Math.exp(-r * 2.2);
  const layerAt = D.layerAt = (Z, k) => { const l = D.clamp(0.95 + 1.75 * Math.exp(-Z.L.smoke[k] * 0.8) + Z.lift[k], 0.3, 2.5), m = cold(Z); return m ? D.lerp(l, Math.min(l, 2.5 - 1.6 * dense(Z.L.smoke[k]) + Math.max(0, Z.lift[k])), m) : l; };
  const smog = D.smog = (Z, k, y) => { const r = Z.L.smoke[k]; if (r < 0.004) return 0; const q = Math.min(2.6, r), g = D.clamp((y - layerAt(Z, k) + 0.28) / 0.6, 0, 1), v = (q * 1.55 * g * g * (3 - 2 * g) + q * (0.085 + 0.75 * Math.max(0, -Z.lift[k]))) * D.CELL, m = cold(Z); return m ? D.lerp(v, Math.max(v * 0.5, dense(r) * D.lerp(0.62, 1.75, D.clamp((y - E.eye[1]) / (E.eye[0] - E.eye[1]), 0, 1)) * (1 - 0.6 * D.clamp(Z.lift[k], 0, 1)) * D.CELL), m) : v; };
  // 서서 바닥이 안 보이는 자리인지: 한 칸 앞 발밑도 안 보일 만큼 짙을 때만. 바닥이 보이면 걸리지 않는다 (2026-12-30, 사용자가 정함). 0.85로 했더니 발밑이 보일 만한데도 걸린다고 해서 올렸다. 1.15면 발 옆 사람의 밝기 차이가 3/255쯤이다. floorLit: B 세 번으로 켠 화면
  D.floorLit = () => false; const unseen = D.unseen = (Z, o) => !D.floorLit() && smog(Z, cell(o), E.eye[0]) > E.dim;
  // 농연 속을 서서 가면 발에 걸린다: E로 확인해야 사람인지 물건인지 알고, 사람이면 한 번 더 눌러 구한다. 낮추면 눈으로 보여서 바로 안다 (2026-12-30, 사용자가 정함)
  const TRIP = '발에 뭔가 걸렸다. 확인하기', JUNK = { hall: ['가방', '신발', '떨어진 천장재', '넘어진 화분'], room: ['이불', '옷 뭉치', '가방', '넘어진 의자'] };
  const footing = (Z) => Z.me.low <= 0.5 && unseen(Z, Z.me);
  // 불을 끈 뒤에는 다른 물건도 가끔 걸린다. 한 판에 E.junk[0]번까지, [1]초를 띄우고, [2]~[3]칸을 걸을 때마다. 사람 가까이([4]칸)에서는 안 나온다. 그 사람을 물건으로 알고 지나치지 않게. [5]: 불을 끄고 이만큼(초)은 안 걸린다
  // 초반에 몰려 나와서, 불을 끈 뒤와 한 번 걸린 뒤에 텀을 두고, 쉬지 않고 길게 서서 걸을 때만 나오게 했다. 낮추면 걸은 길이를 거의 잊어서, 낮췄다 일어섰다 하며 가면 덜 걸린다 (2026-12-31, 사용자가 정함)
  function junk(Z, dt) {
    const p = Z.me, J = Z.junk = Z.junk || { R: D.rng(Z.seed + 911) /* 따로 뽑는다. Z.R을 쓰면 다른 일의 순서가 바뀐다 */, n: 0, at: 0, way: 0, next: 0, old: [], it: null }; if (!J.next) J.next = J.R.range(E.junk[2], E.junk[3]); if (p.low > 0.5 && !J.down) J.way *= 0.25; J.down = p.low > 0.5;
    const it = J.it; if (it) { if (it.f !== p.f || dist(it.x, it.y, p.x, p.y) > 2.5) J.it = null; else if (p.low > 0.5) found(Z); /* 낮추면 눈으로 보고 안다 */ return; }
    if (!Z.out || !p.mask || out(p) || p.stair || steps(Z, p) || held(Z).length || p.aid || Z.leave || !footing(Z) || p.v < 1) return; J.way += p.v * dt; if (J.way < J.next || J.n >= E.junk[0] || Z.t < J.at || Z.t < Z.out + E.junk[5] || Z.target) return;
    const x = p.x + Math.cos(p.a) * 0.3, y = p.y + Math.sin(p.a) * 0.3; if (wall(Z, p.f, x, y) || Z.F.doors.some((d) => dist(d.x + 0.5, d.y + 0.5, x, y) < 2.2) /* 문 앞에서는 안 걸린다. 방 안과 복도에서만 (2026-12-30, 사용자가 정함) */ || G.roomAt(Z.F, x, y) && G.roomAt(Z.F, x, y).type === 'stair' || J.old.some((q) => q[0] === p.f && dist(q[1], q[2], x, y) < 4) || Z.S.npcs.some((n) => n.f === p.f && needs(n) && dist(n.x, n.y, x, y) < E.junk[4])) return;
    const r = G.roomAt(Z.F, x, y), l = JUNK[r && r.type !== 'hall' && r.type !== 'stair' ? 'room' : 'hall']; J.it = { f: p.f, x, y, what: J.R.pick(l) }; J.old.push([p.f, x, y]); J.n++; J.at = Z.t + E.junk[1]; J.way = 0; J.next = J.R.range(E.junk[2], E.junk[3]); stumble(Z);
  }
  const found = (Z) => { const J = Z.junk; J.was = `${J.it.what}${((J.it.what.charCodeAt(J.it.what.length - 1) - 44032) % 28) ? '이었다' : '였다'}. 사람이 아니다`; J.until = Z.t + 2.2; J.it = null; };
  const stumble = (Z) => { if (Z.junk) { Z.junk.way = 0; Z.junk.at = Math.max(Z.junk.at, Z.t + E.junk[1]); } /* 사람에게 걸린 뒤에도 텀을 둔다 */ Z.stumble = Z.t + 0.45; Z.ev.push({ n: 'trip' }); }; // 휘청하며 잠깐 멈칫한다
  function target(Z) {
    if (Z.br) return { id: 'brace', d: Z.br.d, none: true, name: Z.br.mode === 'feel' ? `${Z.br.m.job}${Z.br.m === Z.mate2 ? '이' : '가'} 문 온도를 보는 중` : Z.br.st === 'blow' ? '화염이 지나갈 때까지 낮게 버티기' : Z.br.st === 'tell' ? `${Z.br.m.job}의 신호 듣기` : `${Z.br.m.job}${Z.br.m === Z.mate2 ? '이' : '가'} 문을 연다. 옆에 낮게 붙어 있기`, hold: 1e9 };
    const p = Z.me, S = Z.S; if (Z.state === 'enter' && steps(Z, p) && Z.hands === 'hose' && !Z.wet && !Z.coil && !Z.await) { const q = stage(Z); if (q.why !== 'look' && !q.yard && q.f === p.f && well(p.x, p.y) === q.st) return { id: 'step', none: true, name: '계단에서 나와 계단참에 서면 여유 수관을 확보할 수 있다', hold: 1e9 }; }
    if (Z.state !== 'enter' || steps(Z, p)) return null; const fireFloor = p.f === Z.ff;
    const bottles = Z.inside && p.mask && p.air < E.air * 0.85 && Z.spare >= E.pair && atTanks(p); /* 나와서 공기용기 옆에 섰으면 도면보다 용기 바꾸기가 먼저다 */
    if ((Z.planOpen || !bottles) /* 도면은 몇 번이든 다시 본다. 건물에 들어갔다가 나와서도 된다 (2026-12-28, 사용자가 정함) */ && out(p) && !held(Z).length && dist(p.x, p.y, ...E.board) < (Z.planOpen ? 3 : 2.4)) return { /* 보는 쪽은 안 따진다. 층 단추를 누르러 마우스를 옮기면 몸이 돌아가 E가 안 먹었다 */ id: 'plan', name: Z.planOpen ? '건물 도면 접기' : '건물 도면 보기', hold: Z.planOpen ? 0.8 : 0.2 };
    if (!p.mask) return dist(p.x, p.y, ...E.door) > 2 ? null : { id: 'mask', name: '면체 쓰고 진입하기', hold: 1.3 };
    // 가까이만 있으면 어디를 보고 있든 할 수 있다 (2026-12-26, 사용자가 정함). 보는 쪽은 할 수 있는 일이 여럿일 때 고르는 데만 쓰고, 누르고 있는 동안에는 하던 일이 안 바뀐다
    let best = null, bd = 9; const off = (x, y) => Math.abs(D.angle(Math.atan2(y - p.y, x - p.x) - p.a)), same = (o) => Z.hold > 0 && Z.target && (Z.target.d === o || Z.target.n === o || Z.target.w === o || Z.target.o === o || Z.target.t === o), see = (x, y, max, o) => { const d = dist(p.x, p.y, x, y); return d < max ? d + off(x, y) * 0.5 - (o && same(o) ? 3 : 0) : 9; };
    const front = (d) => { const vert = Z.F.t[at(d.x - 1, d.y)] === T.WALL, cx = d.x + 0.5, cy = d.y + 0.5, u = Math.sign(vert ? p.y - cy : p.x - cx) * 0.8; return dist(p.x, p.y, cx, cy) < 0.95 || clear(Z, p.f, p.x, p.y, vert ? cx : cx + u, vert ? cy + u : cy); }; // 벽 너머 문은 안 된다
    const need = Z.hands === 'hose' && !Z.wet; if (Z.await) return null; // 방수 개시는 저절로 이어진다(call)
    // 여유 수관부터 확보한다. 물이 오기 전에는 화점층 문을 못 연다(dry)
    const q0 = need && !Z.coil && stage(Z), look = q0 && q0.why === 'look'; if (q0 && !look && atStage(Z, q0) && !Z.F.doors.some((d) => { const q = dist(p.x, p.y, d.x + 0.5, d.y + 0.5); return !d.open && !d.gone && q < 1 && off(d.x + 0.5, d.y + 0.5) < (q < 0.8 ? 1.3 : 0.7); })) return { id: 'coil', name: '여유 수관 확보하기', hold: 1.8 };
    if (Z.keep > Z.t && Z.hands === 'hose' && !best && !Z.done) best = { id: 'away', none: true, name: '잔화가 남았다. 그래도 놓으려면 R을 한 번 더', hold: 1e9 };
    if (Z.held > Z.t && Z.hands === 'hose' && !best) best = { id: 'away', none: true, name: `R로 관창을 내려놓으면 ${Z.ff > 1 ? '내려갈' : '올라갈'} 수 있다`, hold: 1e9 };
    if (q0 && !look && fireFloor && well(p.x, p.y)) best = { id: 'smoky', none: true, name: `여기는 연기가 찬다. ${stageName(q0)}에서 준비하기`, hold: 1e9 };
    // 불난 방이 이미 트였으면(문이 뚫렸거나 열었으면) 관창을 들고 그 가까이에서는 옆방 문 안내를 띄우지 않는다. 부서진 문의 온도를 재라는 말로 보인다 (2026-12-27, 사용자가 정함). 옆방을 뒤지려면 관창을 놓는다
    const breached = fireFloor && !Z.out && Z.hands === 'hose' && Z.exits.some((d) => (d.open || d.gone) && dist(p.x, p.y, d.x + 0.5, d.y + 0.5) < 8);
    // 방에 있다가 복도로 나가는 문은 온도를 안 재고 바로 연다. 방금 지나온 복도라 확인할 것이 없다. 그 문이 정말 뜨거우면(복도까지 불이 번졌으면) 그대로 확인한다 (2026-12-27, 사용자가 정함)
    const inRoom = G.roomAt(Z.F, p.x, p.y), leaving = (d) => d.kind !== 'fire' && !!inRoom && inRoom.type !== 'hall' && inRoom.type !== 'stair' && doorHeat(Z, d) <= 0.25 && G.DIR.some(([i, j]) => { const a = Z.F.rooms[Z.F.room[at(d.x + i, d.y + j)]], b = Z.F.rooms[Z.F.room[at(d.x - i, d.y - j)]]; return a === inRoom && b && b.type === 'hall'; });
    Z.F.doors.forEach((d) => { if (d.open || d.gone || breached && d.kind !== 'fire' && !Z.exits.includes(d)) return; const q = see(d.x + 0.5, d.y + 0.5, 1.75, d); if (q < bd && front(d) && !(!leaving(d) && fireFloor && !Z.out && Z.felt[d.x + ',' + d.y] === undefined && !(need && Z.fill) && !(dry(Z) && landing(Z, p.f, p.x, p.y)) && dist(p.x, p.y, d.x + 0.5, d.y + 0.5) > E.feel) /* 문 온도는 손이 닿게 바짝 붙어야 잰다 (2026-12-30, 사용자가 정함) */) { bd = q; best = leaving(d) ? { id: 'open', d, name: '문 열고 나가기', hold: 0.25 } : fireFloor && need && Z.fill ? { id: 'wait', d, none: true, name: '물 오는 중. 물이 오면 문부터 확인한다', hold: 1e9 } : fireFloor && dry(Z) && landing(Z, p.f, p.x, p.y) ? { id: 'dry', d, none: true, name: q0 && !look && atStage(Z, q0) ? '아직 물이 없다. 문에서 한 발 떨어져 여유 수관부터 확보하기' : '아직 물이 없어 문을 열 수 없다', hold: 1e9 } : fireFloor && !Z.out && Z.felt[d.x + ',' + d.y] === undefined && byMate(Z, d) ? { id: 'check', d, name: `${opener(Z).job}에게 문 온도 보라고 하기`, hold: 0.45 } : fireFloor && !Z.out && Z.felt[d.x + ',' + d.y] === undefined ? { id: 'feel', d, name: '문 온도 확인하기', hold: 0.55 } : byMate(Z, d) || hotDoor(Z, d) && opener(Z) ? { id: 'order', d, name: `${opener(Z).job}에게 문 열라고 하기`, hold: 0.45 } : { id: 'open', d, name: '문 열기', hold: fireFloor ? 0.45 : 0.25 }; } });
    const by = freeHand(Z), send = Z.split ? [] : [Z.mate2, Z.mate3].filter((o) => !o.solo && nearMe(Z, o)); S.npcs.forEach((n) => {
      // 서 있으면 몸이 맞닿아야(발에 걸려야) 알아챈다. 낮추고 가면 연기 밑으로 보여서 조금 떨어져도 된다. 연기가 거의 없어 다 보이면 서 있어도 똑같다 (2026-12-27, 사용자가 정함)
      if (n.f !== p.f || !needs(n)) return; const q = see(n.x, n.y, p.low > 0.5 || plain(Z, n) ? 1.6 : n.state === 'down' ? E.trip[1] : E.trip[0], n); if (n.state === 'down' && !n.sure && q < 9 && !footing(Z) && clear(Z, p.f, p.x, p.y, n.x, n.y)) n.sure = Z.t; /* 눈으로 봤다 */ if (q >= bd || !clear(Z, p.f, p.x, p.y, n.x, n.y)) return; bd = q; const down = n.state === 'down'; if (down && !n.sure && !n.byMe && n.guide !== p /* 내가 데리고 가다 쓰러진 사람은 안다 */) { best = { id: 'trip', t: n, name: TRIP, hold: 0.9 }; return; }
      // 불을 다 끄기 전에는 내가 가까이 가서 맡겨야 뒤의 진압 3과 4가 데리고 나간다. 진압 2는 내 곁에 남는다
      if (send.length) { best = { id: 'send', n, men: send, name: `${send.map((o) => o.job).join(', ')}에게 맡겨 ${down ? '들고' : n.help === 'leg' ? '부축해서' : '데리고'} 나가게 하기`, hold: 0.8 }; return; }
      if (!by || (down && by !== p)) { best = { id: 'full', n, none: true, name: `${p.load ? '이미 한 명 옮기는 중이다' : '이미 한 명 맡았다'}. Q 무전으로 다른 대원 부르기`, hold: 1e9 }; return; }
      const h = (Z.hands === 'hose' ? '관창 내려놓고 ' : '') + (by === p ? '' : by.job + (by === Z.mate2 ? '이 ' : '가 ')), two = down && crew3(Z).some((o) => o !== p && nearMe(Z, o)); best = down ? { id: 'lift', n, by, name: h + (two ? '기절한 사람 둘이 들고 나가기' : '기절한 사람 혼자 끌고 가기 (느리다)'), hold: 1.2 } : { id: 'hood', n, by, name: h + (n.help === 'leg' ? '보조마스크 씌워 부축해서 나가기' : '보조마스크 씌워 데리고 나가기'), hold: 1.2 };
    });
    if (best && best.n && best.n.felt > Z.t - 3) best.name = '사람이다! ' + best.name;
    { const J = Z.junk; if (!best && J) best = J.it && footing(Z) && dist(J.it.x, J.it.y, p.x, p.y) < E.trip[1] ? { id: 'trip', t: J.it, name: TRIP, hold: 0.9 } : J.until > Z.t ? { id: 'thing', none: true, name: J.was, hold: 1e9 } : null; }
    // 다른 대원이 혼자 끌고 있으면 같이 든다
    if (!slot(p)) seekers(Z).forEach((o) => { const n = o.load; if (!n || n.aide || n.given > Z.t - 8 || o.f !== p.f || o.stair) return; const q = Math.min(see(n.x, n.y, 2, o), see(o.x, o.y, 2, o)); if (q < bd) { bd = q; best = { id: 'join', o, n, name: (Z.hands === 'hose' ? '관창 내려놓고 ' : '') + '같이 들기', hold: 0.5 }; } });
    // 곁에 있기만 하고 보고 있지 않은 문은, 다른 할 일이 있으면 양보한다
    const side = best && best.d && off(best.d.x + 0.5, best.d.y + 0.5) > (dist(p.x, p.y, best.d.x + 0.5, best.d.y + 0.5) < 0.8 ? 1.3 : 0.7) && !same(best.d) ? best : null; if (side) best = null;
    // 정문을 나서면 바로 갈 수 있다. 남은 통이 없으면 다음 팀에 넘긴다
    const gate = atGate(p); if (!best && p.f === 1 && p.air < E.air * 0.85 && (gate || atTanks(p))) { if (Z.spare >= E.pair) { if (atTanks(p)) best = held(Z).length ? { id: 'first', none: true, name: '구조대상자 인계가 우선이다', hold: 1e9 } /* 사람을 데리고 있으면 못 바꾼다 (2026-12-28, 사용자가 정함) */ : { id: 'swap', name: `진압 2와 같이 공기용기 바꾸기 (${Z.spare}개 중 ${E.pair}개)`, hold: 2.4 }; } else if (gate) best = { id: 'quit', name: '여기까지 하고 다른 팀에 인계하기', hold: 1.6 }; }
    if (!best) best = side; if (Z.out && (!best || best.id === 'open' || best.id === 'feel')) Z.wins[p.f].forEach((w) => { if (w.open || !(Z.L.smoke[at(w.ax, w.ay)] > 0.04 || p.smoke > 0.04) || (w.fan ? dist(p.x, p.y, w.fx, w.fy) >= 1.3 : dist(p.x, p.y, w.x + 0.5, w.y + 0.5) >= E.sill) /* 창문은 바로 앞까지 붙어야 열린다 (2026-12-28, 사용자가 정함) */ || !clear(Z, p.f, p.x, p.y, w.fan ? w.fx : w.ax + 0.5, w.fan ? w.fy : w.ay + 0.5)) return; const q = w.fan ? see(w.fx, w.fy, 3, w) : see(w.x + 0.5, w.y + 0.5, 3, w); if (q >= bd) return; bd = q; best = { id: 'window', w, name: w.fan ? '송풍기 켜기' : '창문 열기', hold: 1 }; });
    if (best === side) best = null; if (!best) { const n = mine(Z), m = n && takers(Z)[0]; if (m) best = { id: 'give', n, m, name: tight(Z) ? `${m.job}에게 인계하고 먼저 나가기` : `${m.job}에게 인계하고 나는 더 찾기`, hold: 0.5 }; }
    if (!best && canTake(Z)) best = { id: 'take', name: '관창 다시 잡기', hold: 0.4 };
    if (canLine(Z) && (!best || best.id === 'take' && Z.out)) best = { id: 'line', name: '진압 2에게 라이트라인 이어 잡게 하기', hold: 0.5 };
    if (canSpool(Z) && (!best || best.id === 'take' && Z.out)) best = { id: 'spool', name: '진압 2에게 새 라이트라인 들게 하기', hold: 0.5 };
    if (!best && canTrade(Z)) best = { id: 'trade', name: '2팀 관창 인계받기', hold: 0.5 };
    return best || side;
  }
  // ---- 뜨거운 문 열기: 관창수는 관창을 잡고 있고 2번원이 연다. 둘이 문 양옆 벽에 낮게 붙고(set), 2번원이 열면(open) 화염이 한 번 밀려 나왔다가(blow) 잦아든 뒤에 움직인다
  // 2번원이 사람을 데리고 나갔으면 곁에 있는 3, 4번원이 연다. 아무도 없으면 예전처럼 내가 직접 연다
  const hotDoor = (Z, d) => Z.me.f === Z.ff && d.kind !== 'fire' && Z.felt[d.x + ',' + d.y] !== undefined && doorHeat(Z, d) > 0.25, opener = (Z) => (Z.me.load || Z.me.led ? null : Z.pals.find((o) => !o.solo && nearMe(Z, o)));
  // 화점층으로 들어가는 계단 방화문도 대원이 온도를 보고(feel) 연다. 뜨거우면 위와 똑같고, 아니면 화염 없이 열기만 한다(calm)
  const byMate = (Z, d) => Z.me.f === Z.ff && d.kind === 'fire' && !Z.out && landing(Z, Z.me.f, Z.me.x, Z.me.y) && !!opener(Z);
  function order(Z, d, feel) {
    const p = Z.me, f = p.f, F = Z.F, vert = F.t[at(d.x - 1, d.y)] === T.WALL, cx = d.x + 0.5, cy = d.y + 0.5, side = Math.sign(vert ? p.y - cy : p.x - cx) || 1, spot = (u, v) => (vert ? [cx + v, cy + u * side] : [cx + u * side, cy + v]);
    // 문에서 벽을 따라 옆으로 v, 벽에서 u만큼 떨어진 자리. 문 정면(v가 0.8 안쪽)은 화염이 지나는 길이다
    const l = []; for (const s of [-1, 1]) { let n = 0; for (const v of [1.08, 0.95, 1.9, 2.75]) { if (n && v < 1) continue; const q = spot(1.02, v * s); if (foot(Z, f, ...q, E.r) && clear(Z, f, p.x, p.y, ...q)) { l.push({ x: q[0], y: q[1], s, n: n++ }); } } }
    Z.stay = null; const m = opener(Z), near = (a) => dist(a.x, a.y, p.x, p.y); if (!m || !l.length) { act(Z, { id: feel ? 'feel' : 'open', d }); return; }
    if (feel) { const far = (a) => dist(a.x, a.y, m.x, m.y) + (near(a) < 0.7 ? 3 : 0) + a.n * 2; l.sort((a, b) => far(a) - far(b)); Z.br = { d, m, men: new Map([[m, l[0]]]), mode: 'feel', st: 'set', t: 0, out: spot(1, 0).map((v, i) => v - [cx, cy][i]), power: 0 }; p.vx = p.vy = 0; const b = Z.br; say(Z, '나', '문 온도 확인해 봐!', 'me', { ok: () => Z.br === b && b.st === 'set', done: () => { b.told = true; } }); return; }
    l.sort((a, b) => a.n - b.n || near(a) - near(b)); const other = l.findIndex((a) => a.s !== l[0].s), his = other < 0 && l.length > 1 ? l.shift() : null, mine = l.shift(), men = new Map([[p, mine]]); /* 구석 문이라 한쪽뿐이면 여는 대원이 문 가까이 붙는다 */ if (his || l.length) men.set(m, his || l.splice(Math.max(0, other - 1), 1)[0]); Z.pals.filter((o) => o !== m && !o.solo && nearMe(Z, o)).forEach((o) => { if (l.length) men.set(o, l.shift()); });
    let fire = 0; for (let k = 0; k < N; k++) if (Z.fireL.fire[k] > 0.05 && dist(k % W + 0.5, (k / W | 0) + 0.5, cx, cy) < 7) fire += Z.fireL.fire[k]; // 안쪽 불이 클수록 오래, 세게 밀려 나온다
    Z.br = { d, m, men, mode: doorHeat(Z, d) > 0.25 ? '' : 'calm', st: 'set', t: 0, out: spot(1, 0).map((v, i) => v - [cx, cy][i]), power: D.clamp(0.5 + fire / 60, 0.55, 1) }; p.vx = p.vy = 0; const b = Z.br; say(Z, '나', '문 옆으로 붙어! 문 열어!', 'me', { ok: () => Z.br === b && b.st === 'set', done: () => { b.told = true; } });
  }
  // 문 옆 제자리로 간다. 막히면 한 축씩 미끄러진다
  // 곧장 못 가면(가구나 벽 모서리) 가까운 칸들만 훑어 돌아가는 다음 칸을 준다
  function detour(Z, o, q) {
    const n = Math.ceil(dist(o.x, o.y, q.x, q.y) / 0.2); let ok = true; for (let i = 1; i <= n && ok; i++) ok = foot(Z, o.f, o.x + (q.x - o.x) * i / n, o.y + (q.y - o.y) * i / n, 0.16); if (ok) return q;
    const sx = Math.floor(o.x), sy = Math.floor(o.y), goal = at(Math.floor(q.x), Math.floor(q.y)), from = new Map([[at(sx, sy), -1]]), l = [[sx, sy]]; for (let i = 0; i < l.length; i++) { const [x, y] = l[i]; if (at(x, y) === goal) { let k = goal, b = k; while (from.get(k) >= 0) { b = k; k = from.get(k); } return b === goal ? q : { x: b % W + 0.5, y: (b / W | 0) + 0.5 }; } for (const [a, c] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const X = x + a, Y = y + c; if (!fits(X, Y) || Math.abs(X - sx) > 6 || Math.abs(Y - sy) > 6 || from.has(at(X, Y)) || !foot(Z, o.f, X + 0.5, Y + 0.5, 0.16)) continue; from.set(at(X, Y), at(x, y)); l.push([X, Y]); } } return q;
  }
  // 벽 모서리에 몸이 걸린 자리에서는 한 발도 못 떼므로, 가까운 빈 칸 가운데로 먼저 빠져나온다
  function unstick(Z, o, dt) { if (foot(Z, o.f, o.x, o.y, 0.16)) return false; let b = null, bd = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = Math.floor(o.x) + i + 0.5, y = Math.floor(o.y) + j + 0.5, d = dist(x, y, o.x, o.y); if (d < bd && foot(Z, o.f, x, y, 0.16)) { bd = d; b = [x, y]; } } if (!b) return false; const v = Math.min(bd, dt * 2.1); o.x += (b[0] - o.x) / bd * v; o.y += (b[1] - o.y) / bd * v; if (o !== Z.me) o.step += v; return true; }
  function toSpot(Z, o, q0, dt, fast) { const d0 = dist(o.x, o.y, q0.x, q0.y); o.moving = d0 > 0.05; if (!o.moving) return true; if (unstick(Z, o, dt)) return false; const q = detour(Z, o, q0), d = Math.max(0.001, dist(o.x, o.y, q.x, q.y)), v = Math.min(d, dt * (fast || 2.1)), X = o.x + (q.x - o.x) / d * v, Y = o.y + (q.y - o.y) / d * v; if (foot(Z, o.f, X, Y, 0.16)) { o.x = X; o.y = Y; } else if (foot(Z, o.f, X, o.y, 0.16)) o.x = X; else if (foot(Z, o.f, o.x, Y, 0.16)) o.y = Y; if (o !== Z.me) o.step += v; return false; }
  // 짧은 분무를 쏠 자리: 벽에 붙은 채로는 문이 코앞이라, 반걸음 물러나 문을 마주 보고 쏜 뒤 제자리로 돌아온다. 반드시 문 쪽으로 쏜다 (2026-12-30, 사용자가 정함)
  function shotSpot(Z, b, cx, cy) { const p = Z.me, [ox, oy] = b.out, q = b.men.get(p), v = Math.sign(ox ? q.y - cy : q.x - cx) || 1; for (const u of [2.1, 1.9, 1.7, 1.5]) for (const w of [0.7, 0.9, 0.4]) { const x = cx + ox * u + (ox ? 0 : v * w), y = cy + oy * u + (ox ? v * w : 0); if (foot(Z, p.f, x, y, E.r) && clear(Z, p.f, q.x, q.y, x, y)) return { x, y }; } return q; }
  function breach(Z, dt) {
    const b = Z.br, p = Z.me, d = b.d, cx = d.x + 0.5, cy = d.y + 0.5; b.t += dt; if (Z.state !== 'enter') { Z.br = null; return; } if (b.st === 'set' && (d.open || d.gone)) { Z.br = null; return; }
    if (b.mode === 'feel') { // 온도 보기: 한 명만 문 옆으로 가서 손을 댄다
      const m = b.m, there = toSpot(Z, m, b.men.get(m), dt), a = Math.atan2(cy - m.y, cx - m.x); m.stair = null; m.a = D.angle(m.a + D.angle((there ? a : Math.atan2(b.men.get(m).y - m.y, b.men.get(m).x - m.x)) - m.a) * Math.min(1, dt * 9)); if (b.st === 'set') { if (there && (!Z.turns || b.told) || b.t > 2.5) { b.st = 'touch'; b.t = 0; b.reach = 1; Z.ev.push({ n: 'feel' }); } return; } if (b.t < 1) return;
      const h = doorHeat(Z, d); Z.felt[d.x + ',' + d.y] = h; Z.br = null; Z.lock = true; say(Z, m.job, h > 0.25 ? '문이 뜨겁습니다! 바로 안쪽이 불입니다!' : h > 0.16 ? '문이 좀 뜨거운 것 같습니다! 조심해서 여시죠!' : `문은 ${h > 0.08 ? '미지근합니다' : '차갑습니다'}! 열어도 되겠습니다!`, 'mate', { ok: () => !d.open && !d.gone }); return;
    }
    let ready = p.low > 0.85; b.men.forEach((q, o) => { if (o === p && b.st === 'mist' && b.shot) q = b.shot; const there = toSpot(Z, o, q, dt, o === p && b.shot ? 1.7 : 0); if (o === p) b.set = there; if (o === p || o === b.m || b.t < 5 && (b.out[0] ? o.y - cy : o.x - cx) * Math.sign(b.out[0] ? q.y - cy : q.x - cx) < 0.8 /* 문 앞을 지나는 중이거나 아직 반대쪽에 있는 대원이 있으면 제 쪽으로 비킬 때까지 안 연다 */) ready = ready && there; const hide = b.st === 'blow' ? 1 : 0; o.brace = D.toward(o.brace || 0, hide, dt * 5); o.kneel = D.toward(o.kneel || 0, there || o.kneel ? 1 : 0, dt * 4); /* 문 쪽을 보다가 화염이 나오면 고개를 벽 쪽으로 돌린다 */
      const see = Math.atan2(cy + b.out[1] * 0.35 - o.y, cx + b.out[0] * 0.35 - o.x), wall = Math.sign(Math.sin(Math.atan2(-b.out[1], -b.out[0]) - see)) || 1, want = o === p && b.st === 'mist' ? Math.atan2(cy - p.y, cx - p.x) /* 문을 보고 */ : there || o === p ? see + wall * o.brace * (o === p ? 0.3 : 0.8) : Math.atan2(q.y - o.y, q.x - o.x); o.a = D.angle(o.a + D.angle(want - o.a) * Math.min(1, dt * 9)); if (o !== p) { o.low = D.lerp(o.low, 1, Math.min(1, dt * 4)); o.stair = null; } });
    if (b.st === 'set') { if (ready && b.t > 0.9 && (!Z.turns || b.told) /* 열라는 말을 다 듣고 연다 */ || b.t > 6) { b.t = 0; if (Z.hands === 'hose' && Z.wet && b.mode !== 'calm' /* 층에 들어가는 문이 안 뜨거우면 물을 안 쏘고 바로 연다 (2026-12-30, 사용자가 정함) */) { b.st = 'mist'; b.puff = 0; b.go = 0; b.shot = shotSpot(Z, b, cx, cy); return; } b.st = 'open'; b.reach = 1; say(Z, b.m.job, '엽니다! 숙이세요!', 'mate', { ok: () => Z.br === b && b.st === 'open' }); } return; }
    // 열기 전에 관창수가 머리 위로 분무를 아주 짧게 두 번 쏴 천장의 뜨거운 연기를 식힌다 (2026-12-28, 사용자가 정함)
    if (b.st === 'mist') { if (!b.go) { if (b.t > 0.4 && dist(p.x, p.y, b.shot.x, b.shot.y) < 0.25 && Math.abs(D.angle(Math.atan2(cy - p.y, cx - p.x) - p.a)) < 0.2 || b.t > 2) b.go = b.t; else return; } const [on, gap, end] = E.mist, u = b.t - b.go, i = u < 0 ? 0 : u < on ? 1 : u >= on + gap && u < on * 2 + gap ? 2 : 0; if (i) { Z.mist = true; Z.water += dt * 6; if (b.puff < i) { b.puff = i; (Z.puffs = Z.puffs || []).push({ x: p.x, y: p.y, a: p.a, f: p.f, t: Z.t }); Z.ev.push({ n: 'mist' }); for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const X = Math.floor(p.x) + k, Y = Math.floor(p.y) + j; if (fits(X, Y) && dist(X, Y, p.x - 0.5, p.y - 0.5) < 2.3) Z.temp[at(X, Y)] *= 0.85; } } } if (b.puff > 1 && u > end) /* 여는 대원이 손잡이를 잡는 동안 벽으로 돌아온다 */ { b.st = 'open'; b.t = 0; b.reach = 1; say(Z, b.m.job, '엽니다! 숙이세요!', 'mate', { ok: () => Z.br === b && b.st === 'open' }); } return; }
    if (b.st === 'open') { if (b.shot && !b.wall) { if (b.set || b.t > 2.5) b.wall = b.t; return; } /* 내가 벽에 다시 붙기 전에는 안 연다 */ if (b.t > 0.75 && b.mode === 'calm') { prop(d); if (d === Z.door) Z.opened = Z.t; Z.ev.push({ n: 'door' }); Z.br = null; Z.lock = true; stay(Z, b); say(Z, b.m.job, '열었습니다! 진입하시죠!', 'mate', { ok: () => !Z.inside }); return; } if (b.t > (b.shot ? b.wall + 0.8 : 0.75)) { b.st = 'blow'; b.t = 0; b.reach = 0; const h = doorHeat(Z, d); prop(d); if (d === Z.door) Z.opened = Z.t; Z.ev.push({ n: 'door', hot: true }); Z.burstAt = d; Z.burst = b.power; for (let i = 0; i < 6; i++) heatStep(Z, p.f); p.heat = Math.min(0.75, p.heat + 0.03 + h * 0.03); p.skin = Math.min(0.75, p.skin + 0.1); } return; }
    // 화염이 지나간 뒤: 대원이 "불 끄시죠!"까지 다 말해야 움직일 수 있다 (2026-12-27, 사용자가 정함). 말 차례가 없거나 8초가 지나면 그냥 풀린다
    if (b.st === 'tell') { if (b.told || !Z.turns || b.t > 8) { Z.br = null; Z.lock = true; stay(Z, b); } return; }
    // 화염: 안쪽 불 크기에 따라 1초에서 2.2초쯤 뿜고 잦아든다
    if (b.t < 0.3 + b.power * 1.9) Z.burst = b.power * (0.85 + 0.15 * Math.sin(b.t * 17)); else if (Z.burst < 0.12) { b.st = 'tell'; b.t = 0; b.told = false; say(Z, b.m.job, '화염 지나갔습니다! 지금입니다, 불 끄시죠!', 'mate', { ok: () => !Z.out && !Z.spray, done: () => { b.told = true; } }); if (!Z.turns) breach(Z, 0); }
  }
  // 문을 연 뒤: 문 옆에 붙은 대원은 그 자리에서 낮게 기다리다가, 내가 움직이면 그때 한 명씩 따라나선다 (2026-12-27, 사용자가 정함)
  function stay(Z, b) { const p = Z.me; Z.stay = { f: p.f, x: p.x, y: p.y, go: 0, men: new Map([...b.men].filter(([o]) => o !== p)) }; }
  function staying(Z, o, dt) {
    const q = Z.stay, p = Z.me; if (!q || o === p || !q.men.has(o)) return false; if (slot(o) || Z.split || Z.leave || p.f !== q.f || o.f !== q.f || held(Z).length) { Z.stay = null; return false; }
    if (!q.go && dist(p.x, p.y, q.x, q.y) > 0.35) q.go = Z.t; if (q.go && Z.t >= q.go + [...q.men.keys()].indexOf(o) * 0.3) { q.men.delete(o); q.go = Z.t; if (!q.men.size) Z.stay = null; return false; }
    toSpot(Z, o, q.men.get(o), dt); o.kneel = D.toward(o.kneel || 0, 1, dt * 4); o.brace = D.toward(o.brace || 0, 0, dt * 4); o.low = D.lerp(o.low, 1, Math.min(1, dt * 4)); o.stair = null; return true;
  }
  // 우리 조가 한 일을 다른 팀처럼 무전으로 알린다
  const team1 = (Z, text) => say(Z, '1팀', text, 'radio');
  function act(Z, q) {
    const p = Z.me, d = q.d;
    if (q.id === 'trip') { if (q.t.state) q.t.sure = q.t.felt = Z.t; else found(Z); Z.ev.push({ n: 'grope' }); return; } /* E를 놓았다 다시 눌러야(Z.lock) 구한다 */
    if (q.id === 'plan') { Z.ev.push({ n: 'plan' }); D.sawPlan(Z); return; }
    if (q.id === 'mask') { p.mask = true; Z.ev.push({ n: 'mask' }); say(Z, '나', Z.ff === 1 && !Z.coil ? '면체 확인. 압력 300바. 1층 불이니 들어가기 전에 여기서 여유 수관확보한다!' : '면체 확인. 압력 300바. 진입!', 'me', { answers: true }); return; }
    if (q.id === 'coil') { const q0 = stage(Z), st = q0.st; const spot = turn(24.6, 29.4); Z.coil = { f: p.f, x: st ? st.x + 2 : spot[0], y: st ? (st.up[1] < st.land ? st.y + 5.35 : st.y + 0.65) : spot[1], at: L0(Z), n: E.slack + 7 * Math.abs(Z.ff - p.f), l: Z.trail, i: Z.trail.length - 1 }; /* l, i: 어느 호스의 어디에서 접혀 있는지 */ Z.hoseMax += Z.coil.n; Z.ev.push({ n: 'grab' }); say(Z, '진압 2', '주임님, 여유 수관 확보했습니다! 방수 개시 요청하시죠!', 'mate', { answers: true, ok: () => !Z.fill, done: () => { Z.askAt = Math.min(Z.askAt, Z.t); } }); Z.askAt = Z.t + (Z.turns ? 12 : 1.5); if (!Z.wet) Z.await = 1; /* 물이 왔다는 말이 끝날 때까지 그 자리에서 기다린다 */ return; }
    if (q.id === 'feel') { Z.did.felt++; const h = doorHeat(Z, d); Z.felt[d.x + ',' + d.y] = h; Z.ev.push({ n: 'feel', hot: h > 0.25 }); say(Z, '나', h > 0.25 ? '문이 뜨겁다! 바로 안쪽이 불이다!' : h > 0.16 ? `좀 뜨거운 것 같다.${Z.found ? '' : ' 화점이 가깝다.'}` : h > 0.08 ? `미지근하다.${Z.found ? '' : ' 화점이 멀지 않다.'}` : Z.said.cold || Z.found || d.kind === 'fire' ? '차갑다.' : '차갑다. 여기는 아니다. 계속 화점으로 가자.', 'me', { ok: () => !d.open && !d.gone }); if (h <= 0.08) Z.said.cold = 1; return; }
    if (q.id === 'order') { order(Z, d); return; } if (q.id === 'check') { Z.did.felt++; order(Z, d, true); return; }
    if (q.id === 'open') {
      prop(d); const h = p.f === Z.ff ? doorHeat(Z, d) : 0; Z.ev.push({ n: 'door', hot: h > 0.25 }); if (d === Z.door) Z.opened = Z.t;
      if (h > 0.25 && d.kind !== 'fire') { Z.burst = 1; Z.burstAt = d; for (let i = 0; i < 6; i++) heatStep(Z, p.f); if (p.crouch) { p.heat = Math.min(0.75, p.heat + 0.06); p.skin = Math.min(0.75, p.skin + 0.1); } else { p.heat = Math.min(0.82, p.heat + 0.35); p.skin = Math.min(0.82, p.skin + 0.42); buddy(Z, '숙이세요! 문 열 때 서 있으면 안 됩니다!'); Z.ev.push({ n: 'blast' }); Z.stood = true; } }
      return;
    }
    if (q.id === 'swap') { Z.spare -= E.pair; /* 진압 2도 같이 바꾼다 (2026-12-27, 사용자가 정함) */ Z.swaps++; Z.swapT = Z.t; p.air = E.air; p.mask = true; /* 면체까지 다시 쓴 상태로 바로 들어간다 (2026-12-27, 사용자가 정함) */ Z.leave = Z.refill = 0; Z.said.air = Z.said.air2 = Z.said.air3 = 0; Z.ev.push({ n: 'swap' }, { n: 'mask' }); say(Z, '나', '면체 확인. 압력 300바. 진입!', 'me'); return; }
    if (q.id === 'take') { Z.hands = 'hose'; Z.nozzle = null; Z.ev.push({ n: 'grab' }); say(Z, '진압 2', Z.mate.solo ? '호스로 돌아갑니다!' : '호스 잡았습니다!', Z.mate.solo ? 'radio' : 'mate', { ok: () => Z.hands === 'hose' }); return; }
    if (q.id === 'line') { const l = Z.lite; l.pts.length = canLine(Z) + 1; l.end = null; l.pts.push([p.f, Z.mate.x, Z.mate.y]); Z.guide = 0; Z.ev.push({ n: 'grab' }); say(Z, '진압 2', '라이트라인 다시 잡았습니다! 계속 전진하시죠!', 'mate', { ok: () => !l.end && !fleeing(Z) }); return; }
    if (q.id === 'spool') { const s = Z.spool; (Z.lites = Z.lites || []).push(Z.lite); Z.lite = { pts: [[s.f, s.x, s.y]], end: null, col: s.col, wait: true }; Z.spool = null; Z.guide = 0; Z.ev.push({ n: 'grab' }); say(Z, '진압 2', '새 라이트라인 챙겼습니다! 깔면서 따라가겠습니다!', 'mate', { ok: () => !Z.lite.end && !fleeing(Z) }); return; }
    if (q.id === 'quit') { lose(Z, 'exit'); return; } if (q.id === 'window') { openWindow(Z, p.f, q.w); Z.did[q.w.fan ? 'fan' : 'win']++; return; }
    if (q.id === 'send') { if (Z.hands === 'free') setLine(Z); /* 관창을 쥐고 불을 끄는 중이면 줄은 계속 끌고 간다 */ q.n.asked = true; sendOut(Z, q.n, q.men); return; } if (q.id === 'trade') { trade(Z); return; } if (q.id === 'give') { give(Z, takers(Z), tight(Z)); return; }
    if (q.none) return; const n = q.n, o = q.by, mine = o === p;
    if (q.id === 'lift') { drop(Z, true); setLine(Z); const m = crew3(Z).find((k) => k !== p && nearMe(Z, k)); n.byMe = true; lift(Z, p, n, m); Z.ev.push({ n: 'grab' }); if (m) { team1(Z, `${NAME[n.f]}, 기절한 사람 발견! 둘이 들고 나간다!`); say(Z, m.job, '제가 뒤를 들겠습니다! 앞장서 주십시오!', 'mate', { ok: () => p.load === n }); } else team1(Z, `${NAME[n.f]}, 기절한 사람 발견! 한 명 더 와 줘!`); return; }
    if (q.id === 'join') { const a = q.o; drop(Z, true); setLine(Z); n.byMe = true; a.load = null; a.path2 = null; lift(Z, p, n, a); Z.ev.push({ n: 'grab' }); say(Z, a.job, '살았다. 앞에서 끌어 줘!', 'mate', { ok: () => p.load === n }); return; }
    if (q.id === 'hood') { n.byMe = true; hood(Z, n); drop(Z, true); if (mine) setLine(Z); o.led = n; n.guide = o; Z.ev.push({ n: 'mask' }); team1(Z, `${NAME[n.f]}, 구조대상자 발견. 데리고 나간다.`); if (mine) say(Z, '나', '보조마스크 채워! 바로 탈출한다!', 'me', { ok: () => p.led === n }); else say(Z, o.job, '이분은 제가 모시겠습니다!', 'mate', { ok: () => o.led === n }); }
  }
  // 관창을 쥔 채 뒤의 두 대원에게 맡긴다. 기절한 사람은 둘이 들고, 걷는 사람은 한 명이 데리고 한 명이 뒤를 지킨다. 넘기고 나면 나에게 돌아온다(back)
  function sendOut(Z, n, men) {
    const [a, b] = men, down = n.state === 'down'; men.forEach((m) => Object.assign(m, { solo: true, wait: 0, D: null, goal: null, toN: null, helpTo: null, join: false, escort: null })); Z.ev.push({ n: down ? 'grab' : 'mask' });
    if (down) lift(Z, a, n, b); else { meet(Z, a, n); if (b) { b.escort = a; a.path = [[b.f, b.x, b.y], [a.f, a.x, a.y]]; } }
    team1(Z, `${NAME[n.f]}, 구조대상자 발견! ${men.length > 1 ? '두 명이' : '한 명이'} 데리고 나간다!`); say(Z, a.job, men.length > 1 ? '저희 둘이 모시고 나갔다가 바로 돌아오겠습니다!' : '제가 모시고 나갔다가 바로 돌아오겠습니다!');
  }
  // 데리고 가던 사람을 넘긴다. 받을 수 있는 대원: 같이 들고 있는 다른 팀 대원, 곁을 지나가는 빈손 대원, 내 뒤의 진압 3과 4. 진압 2는 내 곁에 남는다
  const mine = (Z) => { const o = crew3(Z).find((q) => q.load || q.led); return o ? o.load || o.led : null; };
  // 짝이 이미 사람을 데리고 나가는 중인지. 뒤따르는 대원은 빈손이어도 그 사람을 같이 데려가는 것이다
  const escorting = (Z, m) => Z.team.concat(Z.pals).some((o) => o !== m && (o.lead === m && (!o.solo || o.duo) || m.lead === o && (!m.solo || m.duo)) && busy(o) && !o.off && o.f === m.f && dist(o.x, o.y, m.x, m.y) < 6);
  // 내가 맡은 사람을 인계받을 수 있는 대원: 빈손이고, 짝도 사람을 데리고 나가는 중이 아니어야 한다 (2026-12-27, 사용자가 정함)
  function takers(Z) {
    const p = Z.me, aide = p.load && p.load.aide, near = (m, r) => onFloor(Z, m) && m.f === p.f && dist(m.x, m.y, p.x, p.y) < r && (dist(m.x, m.y, p.x, p.y) < 1.6 || clear(Z, p.f, p.x, p.y, m.x, m.y)), l = seekers(Z).filter((m) => m !== aide && (m.helpTo === p || rested(Z, m)) && !busy(m) && !escorting(Z, m) && near(m, 3.2)).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y));
    if (aide && seekers(Z).includes(aide)) l.unshift(aide); return l.concat([Z.mate2, Z.mate3].filter((m) => !m.solo && m !== aide && !busy(m) && nearMe(Z, m)));
  }
  function give(Z, men, dry) { // dry: 공기가 모자라 넘기고 먼저 나간다
    const n = mine(Z), [a, m] = men; if (!n || !a) return; const down = !!n.carried, b = down ? m : null; crew3(Z).forEach((o) => { if (o.load === n) o.load = null; if (o.led === n) o.led = null; }); if (n.aide) { n.aide.aid = null; n.aide = null; }
    [a, b].filter(Boolean).forEach((o) => Object.assign(o, { D: null, goal: null, toN: null, helpTo: null, come: false, join: false, escort: null, wait: 0 }, Z.pals.includes(o) ? { solo: true } : {})); n.given = Z.t; n.byMe = false; n.asked = true; Z.ev.push({ n: 'grab' });
    if (down) { lift(Z, a, n, b); n.alone = 0; } else { meet(Z, a, n); n.hood = true; a.tow.fit = 0; }
    if (dry) say(Z, '나', '이분을 부탁합니다! 공기가 없어서 먼저 나가겠습니다!', 'me', hush('나', '이분을 부탁합니다! 공기가 없어서 먼저 나가겠습니다!', 'me')); else say(Z, '나', '이분 데리고 나가 주세요! 저는 더 찾겠습니다!', 'me'); const re = b ? '저희 둘이 모시고 나가겠습니다!' : down ? '인계받았습니다! 끌고 나가겠습니다!' : '제가 모시고 나가겠습니다!'; say(Z, a.job, re, 'mate', D.clipOf && !D.clipOf(a.job, re, 'mate') ? { mute: true } : undefined); /* 녹음이 없으면 기계음 대신 글자만 */
  }
  // 2팀 관창을 넘겨받는다. 바닥에 둔 1번 관창은 2팀 대원이 가서 잡는다
  function trade(Z) {
    const h = Z.hose2, o = h.o, t = Z.trail; Z.trail = h.trail; h.trail = t; h.nozzle = Z.nozzle; h.spray = 0; Z.nozzle = null; Z.hands = 'hose'; Z.wet = true; Z.fill = 3; Z.coil = Z.coil || { f: -1 }; Z.link = 0; Z.hoseMax = Math.max(E.hose, L0(Z) + 20); Object.assign(o, { D: null, aim: null, far: 0 });
    Z.ev.push({ n: 'grab' }); say(Z, '나', '관창 이리 줘! 내가 잡는다!', 'me'); say(Z, o.job, '넘겼다! 나는 저쪽 관창을 잡겠다!');
  }
  // 걸을 수 있는 사람: 어느 층이든 내려가라고만 하지 않는다. 보조마스크를 씌워 대원 한 명이 1층까지 데려간다
  function hood(Z, n) { const S = Z.S; if (n.upAt === undefined) n.upAt = S.nt; Object.assign(n, { state: 'go', trapped: false, deep: false, lost: false, hid: false, panic: 0, halt: 0, doubt: null, astray: null, flee: null, byCrew: true, woken: true, mask: true, hood: true, stuck: true, foundT: S.nt }); if (n.help === 'leg') n.help = 'crew'; n.guide = Z.me; }
  function meet(Z, o, n) { hood(Z, n); n.hood = false; n.guide = o; o.tow = { who: [n], fit: 2.2, slow: n.help === 'crew', path: null, t: 0 }; o.go = null; o.moving = false; Z.S.crewT = 0; }
  // 팀장은 앞마당 지휘소에 있다. 가까이 있으면 말로, 멀면 무전으로 말한다. buddy는 내 바로 뒤의 대원이 해 주는 말이다. 곁에 아무도 없으면 말이 없다
  const boss = (Z, text, ok) => say(Z, '팀장', text, out(Z.me) && dist(Z.me.x, Z.me.y, ...E.chiefAt) < 12 ? 'mate' : 'radio', ok && { ok }), buddy = (Z, text, ok, more) => { const m = Z.pals.find((o) => o.f === Z.me.f && dist(o.x, o.y, Z.me.x, Z.me.y) < 7); if (m) say(Z, m.job, text, 'mate', Object.assign({}, ok && { ok }, more)); };
  // 말이 끝나면 이어지는 말. next는 앞말을 정말로 했을 때만 나온다. 차례를 맡는 turns.js가 없으면(시험) 바로 잇는다
  const chain = (Z, who, text, voice, ok, next, more) => { say(Z, who, text, voice, Object.assign({}, more, ok && { ok }, next && { done: (said) => { if (said !== false && Z.state === 'enter') next(); } })); if (next && !Z.turns) next(); };
  // 관창수(나)가 팀장에게 하는 보고. 팀장은 앞마당에 있어서 이 보고로만 안쪽 일을 안다
  const report = (Z, text, ok, next, more) => chain(Z, '나', '여긴 관창수. ' + text, 'me', ok, next, more);
  // 기다리는 사이에 사정이 바뀌면 그때 맞는 말로 고쳐서 한다 (남은 사람 수, 상황 보고). make는 [누가, 글, 소리]를 주고, 할 말이 없어졌으면 null. next(했는지)는 그 말이 끝난 뒤
  // 앞마당 지휘소에서 팀장이 전하는 소식. 전에는 지휘대가 했지만, 지휘소에서 지휘하는 사람은 팀장이라 모두 팀장 말로 옮겼다 (2026-12-27, 사용자가 정함)
  // late: 눈앞의 일을 먼저 말하고 나서 전한다. 팀장 목소리로 녹음하기 전까지는 글자만 뜬다
  const news = (Z, text) => { const v = out(Z.me) && dist(Z.me.x, Z.me.y, ...E.chiefAt) < 12 ? 'mate' : 'radio'; return ['팀장', text, v, Object.assign({ late: true }, hush('팀장', text, v))]; }, post = (Z, text, more) => { const a = news(Z, text); say(Z, a[0], a[1], a[2], Object.assign(a[3], more)); };
  const texted = (...a) => [...a, hush(...a)]; // 녹음이 없으면 글자만
  const anew = (Z, make, next, n) => { const a = make(); if (!a || n > 2) { if (next) next(false); return; } say(Z, a[0], a[1], a[2], Object.assign({}, a[3], { ok: () => { const b = make(); return !!b && b[1] === a[1]; }, done: (said) => { if (Z.state !== 'enter') return; if (said === false) anew(Z, make, next, (n || 0) + 1); else if (next) next(true, a[1]); } })); if (next && !Z.turns) next(true, a[1]); };
  const status = (Z) => (Z.leave ? '공기가 얼마 없어 나가는 중입니다!' : held(Z).length ? '사람 찾아서 데리고 나가는 중입니다!' : Z.said.shoot ? '화점실에 방수 중입니다!' : Z.found ? '화점 확인했습니다. 곧 방수하겠습니다!' : Z.murk > 0.5 ? '연기가 짙어 앞이 안 보입니다. 화점 찾고 있습니다!' : '아직 화점을 못 찾았습니다. 계속 찾겠습니다!');
  // 팀장이 상황을 묻고 내가 답하는 동안(Z.sit)에는 방수 보고를 따로 내지 않는다. 답을 아직 안 했으면 그 답이 "방수 중"으로 바뀌고, 이미 답했으면 무슨 말을 했는지 보고 정한다:
  // 방수 이야기를 했으면 또 말하지 않고, 아니면 몇 초 띄워서 한 번만 (2026-12-27, 사용자가 정함: 보고 두 개가 잇달아 나와 겹친다)
  // 내가 방수한다고 보고하면 팀장이 답한다. 한 판에 한 번 (2026-12-27, 사용자가 정함). 47은 "알았다"는 무전 약속말이고 소리로는 "사칠"
  const COPY = '47, 안전에 유의하여 화재진압에 임할 수 있도록!', copy = (Z) => { if (Z.said.copy || Z.out || Z.leave) return; Z.said.copy = Z.t || 0.01; const v = out(Z.me) ? 'mate' : 'radio'; say(Z, '팀장', COPY, v, { ...hush('팀장', COPY, v), ok: () => !Z.out && !Z.leave }); };
  const GAP = 7, asked = (Z) => { const live = () => !Z.out && !out(Z.me) && !(Z.t - Z.said.shoot < 12), q = Z.sit = { t: Z.t }, answer = () => anew(Z, () => (Z.out ? null : ['나', '여긴 관창수. ' + status(Z), 'me']), (said, text) => { q.end = Z.t; q.text = said ? text : ''; if (said && /방수/.test(text)) copy(Z); }); say(Z, '팀장', `관창수, 여긴 팀장. ${Z.name} 상황 송신바람.`, 'radio', { ok: live, done: (said) => { if (Z.state !== 'enter') return; if (said === false) Z.sit = null; else answer(); } }); if (!Z.turns) answer(); };
  function tellShot(Z) {
    if (!Z.tell) return; if (Z.out || Z.leave) { Z.tell = 0; return; } const q = Z.sit, on = q && !q.end && Z.t - q.t < 30, near = q && q.text && Z.tell < q.end + GAP; if (on) return;
    if (near && /방수/.test(q.text)) { Z.tell = 0; return; } if (near && (Z.t < q.end + GAP || !Z.spray)) return; Z.tell = 0; report(Z, near ? '화점실에 방수 중입니다!' : '화점실 방수 개시합니다!', () => !Z.out, () => copy(Z), { answers: true });
  }
  const mineOut = (Z) => Z.hands === 'hose' && Z.me.f === Z.ff && (Z.fought > 2 || !Z.hose2.used); // 불을 내가 껐는지. 관창만 들고 있었으면 2팀이 보고한다
  const prop = (d) => { d.open = d.force = true; d.timer = 1e9; if (d.kind === 'fire') d.propped = true; };
  // 라이트라인: 진압 2가 정문에서부터 끌고 온다. 관창을 놓아도 계속 끌고 나를 따라오고, 처음 사람을 구조한 자리나, 아무도 못 찾은 채 공기 경보가 울린 자리에 내려놓는다. 그 뒤로는 나가는 길이 된다
  // 사람을 구하는 중인지: 내 앞에 구할 사람이 있거나, 우리 조가 데리고 있거나, 곧 탈출하자고 말할 때. 이때는 창문을 열자고 하지 않는다. 마스크를 씌우고 나가려는데 창문 이야기가 끼어든다고 함 (2026-12-27, 사용자가 정함)
  // 물을 쏘거나 잔화를 정리하는 중인지: 완진 전에 관창을 들고 있거나 화점실 안에 있을 때. 이때는 창문을 열자고 하지 않는다. 불 끄고 있는데 창문부터 열라고 해서 짜증 난다고 함 (2026-12-28, 사용자가 정함)
  const dousing = (Z) => !Z.done && (Z.hands === 'hose' || Z.me.f === Z.ff && Z.F.room[cell(Z.me)] === Z.room.id);
  // 지금 이 방에서 창문을 열 만한지. 자세 칸의 글(play.js)도 이것을 본다
  D.ventNow = (Z) => { const p = Z.me, id = Z.F.room[cell(p)]; return !!Z.out && !p.stair && !dousing(Z) && !saving(Z) && (Z.wins[p.f] || []).some((w) => w.room === id && !w.fan && !w.open); };
  const saving = (Z) => held(Z).length > 0 || !!(Z.target && Z.target.n) || (Z.guide || 0) > Z.t - 4 || [Z.me, ...Z.pals].some((o) => o.f === Z.me.f && (o.led || o.load || o.aid));
  // 쓰러진 사람이 있으면 줄이 그 옆으로 돌아간다. 줄을 따라 나올 때 사람 위를 밟고 가지 않게 (2026-12-27, 사용자가 정함). 벽이나 가구에 막히면 다른 쪽으로, 둘 다 막힌 한 칸 복도면 그대로 둔다
  const SKIRT = 1.2, TIGHT = 0.95; // 자리가 있으면 넓게, 좁으면 바짝
  function skirt(Z, dt) {
    const free = (F, x, y) => [[0.18, 0], [-0.18, 0], [0, 0.18], [0, -0.18]].every(([a, b]) => { const k = at(Math.floor(x + a), Math.floor(y + b)); return (F.t[k] === T.FLOOR || F.t[k] === T.DOOR) && !F.solid[k]; });
    const lie = Z.S.npcs.filter((n) => (n.state === 'down' || n.state === 'sleep') && !n.carried && !n.gone && !n.guide && !n.stair); if (!lie.length) return;
    [Z.lite, ...(Z.lites || [])].forEach((l) => { if (!l) return; const L = l.pts, last = L.length - 1; lie.forEach((n) => { const F = Z.S.B.floors[n.f], hit = (q) => q[0] === n.f && dist(q[1], q[2], n.x, n.y) < SKIRT - 0.02;
      for (let i = 1; i < last; i++) { if (!hit(L[i])) continue; let j = i; while (j + 1 < last && hit(L[j + 1])) j++; const a = L[i - 1][0] === n.f ? L[i - 1] : L[i], b = L[j + 1][0] === n.f ? L[j + 1] : L[j]; let dx = b[1] - a[1], dy = b[2] - a[2]; const m = Math.hypot(dx, dy); if (m < 0.3) { i = j; continue; } dx /= m; dy /= m;
        const run = L.slice(i, j + 1), over = run.reduce((v, q) => v + (q[2] - n.y) * dx - (q[1] - n.x) * dy, 0) < 0 ? -1 : 1, aim = ([s, r]) => run.map((q) => { const u = (q[1] - n.x) * dx + (q[2] - n.y) * dy, o = Math.sqrt(Math.max(0, r * r - u * u)) * s; return [n.x + dx * u - dy * o, n.y + dy * u + dx * o]; }), to = [[over, SKIRT], [-over, SKIRT], [over, TIGHT], [-over, TIGHT]].map(aim).find((p) => p.every(([x, y]) => free(F, x, y)));
        if (to) run.forEach((q, k) => { const X = to[k][0] - q[1], Y = to[k][1] - q[2], d = Math.hypot(X, Y), v = Math.min(1, dt * 3 / (d || 1)); q[1] += X * v; q[2] += Y * v; }); i = j; } }); });
  }
  function dragLine(Z) {
    const m = Z.mate, l = Z.lite, p = Z.me, on = p.f === Z.ff && m.f === Z.ff; if (l && !on) l.door = false;
    if (l && l.end && l.door && !well(p.x, p.y) && !well(m.x, m.y)) { l.end = null; l.door = false; } // 계단으로 나섰다가 그냥 돌아 들어오면 다시 끌고 간다
    if (!Z.said.line || (l && l.end)) return; if (!l) { Z.lite = { pts: [[1, ...turn(D.clamp(fx(m), 22.6, 25.4), E.gate)]], end: null }; return; }
    // 완진한 뒤 방화문을 지나 계단 쪽으로 나서면, 진압 2가 문을 나서는 그 자리에 둔다. 계단을 다 올라간 뒤에야 말하면 늦다 (2026-12-28, 사용자가 정함)
    if (on && !well(m.x, m.y)) l.inn = true; if (on && l.inn && !l.wait && Z.done && Z.inside && !Z.leave && !held(Z).length && !m.solo && !busy(m) && !p.stair && well(p.x, p.y) && well(m.x, m.y)) { lay(Z, l.pts, m, true); l.end = l.pts[l.pts.length - 1]; l.door = true; l.inn = false; if (Z.t > (Z.doorSay || 0)) { Z.doorSay = Z.t + 30; say(Z, '진압 2', '라이트라인은 화점층에 두고 가겠습니다!', 'mate', { ok: () => !!l.end }); } return; }
    const e = l.pts[l.pts.length - 1], back = Math.abs(Z.me.f - 1) < Math.abs(e[0] - 1); if (l.wait && m.f === e[0] && landing(Z, m.f, m.x, m.y) && dist(e[1], e[2], m.x, m.y) > 0.9) { if (!m.solo && !busy(m) && Z.me.f === e[0]) return; } l.wait = false; /* 새 통은 진압 2가 그 곁을 지나거나 문을 나설 때부터 깔린다. 뒤로 꺾여 깔리지 않게 */ if (m.solo || busy(m)) { l.end = e; return; } if (Z.inside && (back || e[0] === Z.ff && Z.me.f !== Z.ff)) { const L = l.pts; while (L.length > 2 && L[L.length - 2][0] === e[0] && flight(Z, e[0], Math.floor(L[L.length - 1][1]), Math.floor(L[L.length - 1][2]))) L.pop(); l.end = L[L.length - 1]; if (back) { Z.guide = Z.t + 2.8; Z.guideAir = !!Z.leave; } else say(Z, '진압 2', '라이트라인은 화점층에 두고 가겠습니다!', 'mate', { ok: () => Z.me.f !== Z.ff }); return; } /* 내가 화점층을 떠나거나 나가는 쪽 층으로 내려가면 끌고 가지 않고 있던 층 계단참에 둔다 */ if (e[0] === m.f && dist(e[1], e[2], m.x, m.y) > 3) l.pts.push([-1, 0, 0]); lay(Z, l.pts, m, true);
  }
  // 내려놓은 줄을 다시 잡을 수 있는지: 화점층에서, 진압 2가 곁에 있고, 데리고 있는 사람이 없을 때. 줄에서 나와 가장 가까운 점의 번호를 준다
  const canLine = D.canLine = (Z) => {
    const p = Z.me, m = Z.mate, l = Z.lite; if (!l || !l.end || l.door || p.f !== Z.ff || p.stair || steps(Z, p) || Z.leave || held(Z).length || m.solo || busy(m) || m.f !== p.f || dist(m.x, m.y, p.x, p.y) > 5) return 0;
    let b = 0, bd = 2.4; for (let i = l.pts.length - 1; i > 0; i--) { const q = l.pts[i]; if (q[0] !== p.f) continue; const d = dist(q[1], q[2], p.x, p.y); if (d < bd - 0.05 && clear(Z, p.f, p.x, p.y, q[1], q[2])) { bd = d; b = i; } } return b && dist(l.end[1], l.end[2], p.x, p.y) < 2.4 && clear(Z, p.f, p.x, p.y, l.end[1], l.end[2]) ? l.pts.length - 1 : 0; // 놓아둔 끝에서만 이어 잡는다. 중간이나 입구에서 잡아 깔린 줄이 사라지는 일은 없다
  };
  // 새 라이트라인 통: 깔아 둔 줄은 그대로 남고, 화점층을 나갔다 오면 입구에 색이 다른 통이 하나 놓여 있다 (2026-12-27, 사용자가 정함. 누가 갖다 놨는지는 따지지 않는다). 색은 세 가지라 한 판에 두 통까지
  // 1층 불이면 정문 밖 옆에 둔다. 문턱에 두면 드나드는 사람 몸에 가려 안 보인다 (2026-12-27, 사용자가 알려 줌)
  const PORCH = [[21.55, 29.7], [21.55, 30.6], [26.6, 29.7]], LINES = 3, spoolAt = (Z) => {
    const e = Z.lite.pts.find((q) => q[0] === Z.ff && !flight(Z, q[0], Math.floor(q[1]), Math.floor(q[2]))); if (!e) return null; const st = G.STAIRS.slice().sort((a, b) => dist(a.door[0], a.door[1], e[1], e[2]) - dist(b.door[0], b.door[1], e[1], e[2]))[0], [X, Y] = st && Z.ff !== 1 ? [st.door[0] + 0.5, st.door[1] + 0.5] : [e[1], e[2]], c = Z.coil && Z.coil.f === Z.ff ? Z.coil : null; let b = null, bd = 9;
    if (Z.ff === 1) { const g = PORCH.map(([x, y]) => turn(x, y)).find(([x, y]) => foot(Z, 1, x, y, 0.3) && !(c && Math.abs(x - c.x) < 1.9 && Math.abs(y - c.y) < 1.2)); if (g) return g; }
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = X + i * 0.5, y = Y + j * 0.5, d = dist(x, y, X, Y); if (d < 1.1 || d > 4 || st && Z.ff !== 1 && well(x, y) !== st || c && Math.abs(x - c.x) < 1.9 && Math.abs(y - c.y) < 1.2) continue; if (!foot(Z, Z.ff, x, y, 0.3) || flight(Z, Z.ff, Math.floor(x), Math.floor(y)) || !clear(Z, Z.ff, X, Y, x, y)) continue; const near = Math.min(...Z.lite.pts.map((q) => (q[0] === Z.ff ? dist(q[1], q[2], x, y) : 9))), v = d + (near < 0.5 ? 1 : 0); /* 깔린 줄과 덜 겹치는 자리 */ if (v < bd) { bd = v; b = [x, y]; } } return b;
  };
  function newSpool(Z) { const l = Z.lite, n = (Z.lites || []).length + 1; if (!l || !l.end || Z.spool || landing(Z, ...l.end) /* 줄 끝이 입구에 있으면 그것을 이어 잡으면 된다 */ || n >= LINES || !Z.inside || (Z.me.f === Z.ff && !(Z.ff === 1 && out(Z.me)))) return; const q = spoolAt(Z); if (q) Z.spool = { f: Z.ff, x: q[0], y: q[1], col: n }; }
  // 입구에 놓인 새 통을 안 들고 지나쳐 들어가면 관창보조가 한 번 알려 준다. 다른 계단으로 들어와 통이 멀면 말하지 않는다 (2026-12-30, 사용자가 정함)
  const missed = (Z) => { const p = Z.me, m = Z.mate, q = Z.spool; if (!q || !p.mask || p.f !== q.f || p.stair || Z.leave || fleeing(Z) || held(Z).length || !Z.lite.end || m.solo || busy(m) || m.f !== p.f || m.stair || dist(m.x, m.y, p.x, p.y) > 5) return false; const d = dist(q.x, q.y, p.x, p.y); return d > 2.2 && d < 10 && (Z.ff === 1 ? !out(p) : !landing(Z, p.f, p.x, p.y)); };
  function spoolCue(Z) { const q = Z.spool; if (!q || q.told || !missed(Z)) return; q.told = true; say(Z, '진압 2', '새 라이트라인 준비됐습니다. 챙겨서 진입하시죠!', 'mate', { ok: () => Z.spool === q && missed(Z) }); }
  // 놓아둔 라이트라인 끝이 가까이 보이는데 안 들고 다니면 다시 들자고 알려 준다. 사람을 맡았거나 나가는 길이면 말하지 않고, 손이 빈 지 3초가 지나야 한다. 같은 자리의 줄은 1분을 띄워 두 번까지 (2026-12-30, 사용자가 정함)
  const nearLine = (Z) => { const p = Z.me, m = Z.mate, l = Z.lite; if (!l || !l.end || l.door || !p.mask || p.f !== Z.ff || l.end[0] !== p.f || p.stair || steps(Z, p) || Z.leave || Z.br || Z.spray || held(Z).length || m.solo || busy(m) || m.f !== p.f || dist(m.x, m.y, p.x, p.y) > 5) return false; const d = dist(l.end[1], l.end[2], p.x, p.y), q = Z.spool; return d < 6 && !(q && q.f === p.f && dist(q.x, q.y, p.x, p.y) < d) /* 새 통이 더 가까우면 그쪽을 챙긴다 */ && clear(Z, p.f, p.x, p.y, l.end[1], l.end[2]); };
  function lineCue(Z, dt) {
    const l = Z.lite; Z.emptyT = held(Z).length || !l || !l.end ? 0 : (Z.emptyT || 0) + dt; if (Z.emptyT < 3 || !nearLine(Z)) return; const e = l.end, c = l.cue && l.cue.e === e ? l.cue : (l.cue = { e, n: 0, at: 0 }); if (c.n >= 2 || Z.t < c.at) return;
    c.n++; c.at = Z.t + 60; say(Z, '진압 2', '주임님, 근처에 라이트라인이 있습니다. 다시 들고 진입하시죠!', 'mate', { ok: () => l === Z.lite && l.end === e && nearLine(Z) });
  }
  const canSpool = D.canSpool = (Z) => { const p = Z.me, m = Z.mate, q = Z.spool; return !!q && p.mask && p.f === q.f && !p.stair && !Z.leave && !held(Z).length && !!Z.lite.end && !m.solo && !busy(m) && m.f === p.f && dist(m.x, m.y, p.x, p.y) < 5 && dist(q.x, q.y, p.x, p.y) < 1.9 && clear(Z, p.f, p.x, p.y, q.x, q.y); };
  function setLine(Z, air) { /* air: 공기 경보로 내려놓을 때. 공기 말이 먼저 끝나게 조금 더 기다린다 */ const l = Z.lite, m = Z.mate; if (!l || l.end || m.f !== Z.me.f || dist(m.x, m.y, Z.me.x, Z.me.y) > 8) return; l.end = l.pts[l.pts.length - 1]; Z.guide = Z.t + (air ? 4.5 : 2.8); }
  // 내려놓은 관창의 자리와 방향: 사람이 보던 쪽이 아니라 호스가 뻗어 온 쪽을 따라 눕는다. 호스 끝에 이어져 보이게
  function lie(Z, L, o) { let i = L.length - 1; while (i > 0 && L[i - 1][0] === o.f && dist(L[i][1], L[i][2], o.x, o.y) < 0.9) i--; const e = L[i], far = e && e[0] === o.f ? dist(e[1], e[2], o.x, o.y) : 0, a = far > 0.3 ? Math.atan2(o.y - e[2], o.x - e[1]) : o.a, x = o.x + Math.cos(a) * 0.35, y = o.y + Math.sin(a) * 0.35, ok = free(Z, o.f, x, y, 0.15); return { f: o.f, x: ok ? x : o.x, y: ok ? y : o.y, a: a + 0.2 }; }
  // 관창을 선 자리에 내려놓는다. 물은 잠기고, 불은 그동안 다시 자란다. 진압 2도 호스를 놓고 나를 따라온다. quiet: 사람을 맡느라 놓을 때는 따로 말하지 않는다
  function drop(Z, quiet) {
    const p = Z.me; if (Z.hands !== 'hose') return; Z.hands = 'free'; Z.spray = 0; Z.nozzle = lie(Z, Z.trail, p); Z.ev.push({ n: 'grab' });
    if (Z.done) return; Z.half = !!Z.out || Z.fought > 3; if (Z.half || fleeing(Z)) return; if (Z.found && !Z.said.drop) { Z.said.drop = 1; buddy(Z, '물이 끊기면 불이 다시 커집니다! 빨리 찾고 관창으로 돌아가시죠!', () => !fleeing(Z) && !Z.out && Z.hands === 'free'); } else if (!quiet) say(Z, '진압 2', Z.lite && !Z.lite.end ? '관창 내려놨습니다. 라이트라인 끌고 따라가겠습니다!' : '관창 내려놨습니다. 같이 찾겠습니다!', 'mate', { ok: () => Z.hands === 'free' });
  }

  // ---- 한 순간. inp: go, side, turn, low, use, jet, fog, pass(관창 내려놓기, 다시 잡기), call(다른 대원 부르기), hurry(후착대 서두르기)
  D.stepEntry = function (Z, inp, dt) {
    const { S } = Z, p = Z.me; if (Z.state === 'over') return; Z.t += dt; S.t += dt; const live = Z.state === 'enter';
    // 몸
    Z.mist = false; if (Z.br) inp = Object.assign({}, inp, { go: 0, side: 0, turn: 0, jet: false, fog: false, use: false, pass: false, call: false, hurry: false, here: false, low: Z.br.mode === 'feel' ? inp.low : true }); p.crouch = (!!inp.low || !!Z.pin) && !p.load && !p.aid; p.low = D.toward(p.low, p.crouch ? 1 : 0, dt * 2.8); p.a = D.angle(p.a + (inp.turn || 0) * dt * 2.1);
    const hose = Z.hands === 'hose', spraying = live && hose && Z.wet && (inp.jet || inp.fog), ox = p.x, oy = p.y, stuck = hose && (Z.link > 0 || !!Z.await); // 호스를 잇는 동안, 여유 수관을 확보하고 물이 올 때까지는 못 움직인다
    if (Z.link > 0 && (Z.link -= dt) <= 0) { Z.link = 0; Z.hoseMax += E.more; Z.ev.push({ n: 'charge' }); say(Z, ...linker(Z), '호스 연장 끝! 다시 전진!', 'mate', { ok: () => Z.hands === 'hose' && !fleeing(Z) && !(Z.link > 0) }); }
    walk(Z, inp, dt, live && !stuck, spraying); if (Z.br) breach(Z, dt); else crew3(Z).forEach((o) => { if (Z.stay && Z.stay.men.has(o)) return; if (o.kneel) o.kneel = D.toward(o.kneel, 0, dt * 2.5); if (o.brace) o.brace = D.toward(o.brace, 0, dt * 4); });
    p.v = dist(ox, oy, p.x, p.y) / dt; if (p.v > 9) p.v = 2; const was = Math.floor(p.step); p.step += p.v * dt / (p.low > 0.5 ? 0.62 : 0.85); if (Math.floor(p.step) !== was && p.v > 0.4) Z.ev.push({ n: 'step', low: p.low > 0.5 });
    if (hose && Z.coil) trailing(Z, Z.trail, p); else if (hose) lay(Z, Z.trail, p, true); lay(Z, Z.walk, p, false); dragLine(Z); skirt(Z, dt); newSpool(Z); spoolCue(Z); lineCue(Z, dt); if (Z.leave && p.mask && (p.f !== 1 || fy(p) < E.gate - 3)) setLine(Z, true); if (Z.guide && Z.t > Z.guide) { Z.guide = 0; if (Z.mate.f === p.f) say(Z, '진압 2', '주임님, 라이트라인을 따라서 탈출하시죠!', 'mate', { ok: () => !!Z.lite.end && !out(p) }); }
    // 손
    if (live) junk(Z, dt); const q = target(Z), same = q && Z.target && q.id === Z.target.id && q.d === Z.target.d && q.n === Z.target.n && q.w === Z.target.w && q.t === Z.target.t; if (q && q.id === 'trip' && q.t.state && !q.t.hit) { q.t.hit = 1; stumble(Z); } if (!inp.use) Z.lock = false; if (!same) Z.hold = 0; Z.target = q; if (q && q.id === 'dry' && inp.use) noWater(Z, 'in'); if (q && q.id === 'first' && inp.use && !(Z.firstT > Z.t)) { Z.firstT = Z.t + 6; const s = '구조대상자 인계가 우선이다! 의료소부터 가!'; say(Z, '팀장', s, 'mate', Object.assign({ ok: () => held(Z).length > 0 }, hush('팀장', s, 'mate'))); }
    if (q && inp.use && !Z.lock) { Z.hold += dt; if (Z.hold >= q.hold) { Z.hold = 0; Z.lock = true; act(Z, q); } } else Z.hold = Math.max(0, Z.hold - dt * 3);
    if (inp.pass && !Z.passKey && live && !Z.await) { if (steps(Z, p)) { if (p.load || hose) buddy(Z, p.load ? '계단에는 못 눕힙니다. 평평한 데까지 갑시다!' : '계단에서는 못 놓습니다. 평평한 데까지 갑시다!'); } else if (p.load) { const n = p.load, dry = tight(Z); setDown(Z, p); Z.lock = true; if (dry) leftHere(Z, n); } else if (Z.hands === 'hose') { if (warnEmber(Z)) Z.keep = Z.t + 6; else { Z.keep = 0; drop(Z); } } /* 잔화가 남았으면 처음 누를 때는 말리기만 하고, 한 번 더 누르면 놓는다 */ else if (canTake(Z)) act(Z, { id: 'take' }); else if (canTrade(Z)) trade(Z); } Z.passKey = !!inp.pass; if (Z.done && live && !steps(Z, p)) drop(Z);
    if (inp.call && !Z.callKey && live) summon(Z); Z.callKey = !!inp.call; if (inp.cancel && !Z.cancelKey && live) callOff(Z); Z.cancelKey = !!inp.cancel; if (inp.hurry && !Z.hurryKey && live) hurry(Z); Z.hurryKey = !!inp.hurry; if (inp.here && !Z.hereKey && live) callHere(Z); Z.hereKey = !!inp.here;
    // 여유 수관을 확보하면 저절로 이어진다: 진압 2의 말이 끝나면 내가 방수 개시를 요청하고, 내 말이 끝나면 기관원이 물을 보낸다 (2026-12-26, 사용자가 정함)
    if (Z.coil && !Z.fill && !Z.wet && Z.t >= (Z.askAt || 0)) { Z.fill = 0.01; Z.sendAt = Z.t + (Z.turns ? 8 : 0.8); say(Z, '나', '하나펌프, 방수 개시!', 'me', { answers: true, done: () => { Z.sendAt = Math.min(Z.sendAt, Z.t); } }); }
    if (Z.fill && !Z.wet && Z.t >= (Z.sendAt || 0)) { Z.fill += dt; if (Z.fill > 0.1 && !Z.said.fill) { Z.said.fill = 1; say(Z, '기관원', '하나펌프, 방수 개시 완료!', 'radio'); } if (Z.fill > 2.6) { Z.wet = true; Z.ev.push({ n: 'charge' }); const go = Z.inside || Z.out ? '' : Z.ff === 1 ? ' 자세 낮추고, 물 쏠 준비 하고 들어가시죠!' : p.f !== Z.ff ? ` 자세 낮추고 ${Z.ff > 1 ? '올라가시죠' : '내려가시죠'}!` : Z.F.doors.some((d) => d.kind === 'fire' && !d.bare && !d.open && dist(d.x, d.y, p.x, p.y) < 6) ? ' 문부터 확인하시죠!' : '', text = '물 왔습니다!' + go; if (go && p.f === Z.ff && Z.ff !== 1) Z.said.door = 1; Z.awaitBy = Z.t + (Z.turns ? 12 : 1 + text.length * 0.07); say(Z, '진압 2', text, 'mate', { wait: 30, done: () => { Z.await = 0; } }); } }
    if (Z.await && (Z.wet && Z.t > Z.awaitBy || !hose || p.skin > 0.45)) Z.await = 0; // 뜨거워지면 기다리지 않고 피할 수 있다
    // 물
    Z.spray = 0; Z.jetT = spraying && !(inp.fog && !inp.jet) ? Math.min(12, Z.jetT + dt) : Math.max(0, Z.jetT - dt * 3); Z.fogT = spraying && inp.fog && !inp.jet && !Z.onHot && p.skin < 0.4 ? Math.min(7, (Z.fogT || 0) + dt) : Math.max(0, (Z.fogT || 0) - dt * 0.6); if (spraying) { const kind = inp.fog && !inp.jet ? 'fog' : 'jet'; Z.spray = kind === 'jet' ? 1 : 2; Z.hit = jet(Z, p, kind, dt, 1); if (Z.hit) Z.fought = (Z.fought || 0) + dt; } else Z.hit = 0; wasted(Z, dt, spraying); if (live) { coach(Z, dt); lazy(Z, inp, dt); }
    if (Z.mist) Z.spray = 2; // 소리와 단추 표시는 분무와 같다
    // 세상
    const L = Z.fireL; Z.acc += dt; while (Z.acc >= 0.1) { Z.acc -= 0.1; feed(Z); quell(Z); world(S); vent(Z, 0.1); Z.murk = Z.out ? Math.min(1, Z.murk + 0.1 / E.murk) : 0; for (let k = 0; k < N; k++) if (L.fire[k] > 0 && L.wet[k] > 0.3) L.fire[k] = Math.max(0, L.fire[k] - 0.1 * G.C.grow * E.soak * L.wet[k]); heatStep(Z, Z.ff); if (p.f !== Z.ff) gaps(Z, p.f); // 젖은 자리의 불은 천천히 되살아난다(soak)
      layer(Z, Z.ff, 0.1); Z.seep = press(S, Z.ff, Z.room, Z.door, 0.1); cool(Z); Z.exits.forEach((d) => { if (!d.open) d.burn = 0; }); burst(S, Z.ff, Z.room, Z.exits, Z.brk, 0.1); }
    const wait = S.npcs.filter((n) => n.trapped && n.state === 'sleep' && S.floors[n.f].fire[cell(n)] <= 0.12).map((n) => [n, n.air]); S.B.floors[p.f].doors.forEach((d) => { if (d.open && !d.propped && !d.gone && dist(p.x, p.y, d.x + 0.5, d.y + 0.5) < 1.1) d.timer = Math.max(d.timer || 0, 0.7); }); /* 내가 문간에 있으면 저절로 안 닫힌다. 물리면 어느 쪽으로도 못 움직였다 */ K.swing(S, dt); K.npcStep(S, dt); wait.forEach(([n, a]) => { if (n.state === 'sleep') n.air = Math.max(n.air, a - E.choke * dt); }); fade(Z, dt); S.ev.forEach((e) => { if (e[0] === 'crack' && e[1][0] === p.f) Z.ev.push({ n: 'crack' }); }); S.ev.length = S.msg.length = 0; Z.burst = Math.max(0, Z.burst - dt * 0.55);
    body(Z, dt, spraying); toil(Z, dt); crew(Z, dt); chat(Z, dt); runaway(Z); if (Z.state === 'enter') { handOver(Z); rescue(Z, dt); Z.slow -= dt; if (Z.slow <= 0) { Z.slow = 0.4; watch(Z); } } dodge(Z, dt); // 모두 움직인 뒤에
    if (Z.alarm && Z.quiet && Z.t > Z.quiet) Z.alarm = false;
    if (Z.state === 'win' || Z.state === 'fail') { Z.after = Z.state === 'win' && Z.alarm ? 1.4 : (Z.after || 0) + dt; /* 경종이 멎는 것을 듣고 끝난다 */ if (Z.after > (Z.state === 'win' ? 4.2 : 3)) { Z.ev.push({ n: 'end' }); Z.state2 = Z.state; Z.state = 'over'; } }
  };
  // 사람을 옮기는 쪽이 먼저다: 마주치면 빈손인 대원이 옆으로 비켜선다 (2026-12-27, 사용자가 정함: 서로 막혀 못 나가도 안 되고, 몸을 뚫고 지나가도 멋이 없다)
  // 대원은 그리는 자리(ox, oy)만 옮기므로 길이 막히거나 갇히는 일이 없다. 비킬 자리가 없는 좁은 문에서는 잠깐 겹쳐 지나간다. 나는 빈손일 때만 정말로 조금 밀린다
  const ROOM = { haul: 0.86, free: 0.6, see: 1.7 }; // 옮기는 쪽과, 빈손끼리 벌릴 옆 거리(칸), 미리 비키기 시작하는 앞뒤 거리
  function dodge(Z, dt) {
    const men = [Z.me, ...Z.pals, ...Z.team].filter((o) => !o.off), unit = new Map(), spots = []; men.forEach((o) => { const vx = o.x - (o.px === undefined ? o.x : o.px), vy = o.y - (o.py === undefined ? o.y : o.py), v = Math.hypot(vx, vy); o.px = o.x; o.py = o.y; if (v > dt * 0.25 && v < dt * 12) o.way = Math.atan2(vy, vx); });
    men.forEach((o) => { const n = o.load || o.led || o.tow && o.tow.who[0]; if (!n) return; [o, o.load && o.load.aide, ...men.filter((m) => m.escort === o)].forEach((m) => { if (m) unit.set(m, o); }); if (o.stair) return; const a = o.way === undefined ? o.a : o.way; spots.push([o, o.x, o.y, a, o]); (o.tow ? o.tow.who : [n]).concat(n.aide || []).forEach((m) => { if (m.f === o.f && !m.stair) spots.push([o, m.x, m.y, a, m]); }); });
    men.forEach((o) => {
      const mineToo = o === Z.me, still = unit.has(o) || o.stair || o.kneel > 0.05 || Z.br || Z.hands === 'hose' && (mineToo || !o.solo && Z.pals.includes(o)) || steps(Z, o) || mineToo && (p0(o) || Z.hold > 0); let nx = 0, ny = 0, need = 0, from = null;
      if (!still) { const near = spots.filter((q) => q[4].f === o.f).map((q) => [...q, ROOM.haul]); if (!mineToo) men.forEach((m) => { if (m !== o && !unit.has(m) && m.f === o.f && !m.stair && !(m.kneel > 0.05)) near.push([m, m.x, m.y, m.way === undefined ? m.a : m.way, m, ROOM.free]); });
        for (const [u, x, y, a, , C] of near) { const dx = o.x - x, dy = o.y - y, along = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), side = -dx * Math.sin(a) + dy * Math.cos(a); if (along > ROOM.see || Math.abs(side) > C) continue; const w = D.clamp((ROOM.see - along) / 0.9, 0, 1) * (C === ROOM.haul ? 1 : D.clamp((1.1 - along) / 0.5, 0, 1) * 0.6), k = o.lean && o.lean.u === u ? o.lean.s : Math.abs(side) > 0.12 ? Math.sign(side) : foot(Z, o.f, o.x - Math.sin(a) * 0.7, o.y + Math.cos(a) * 0.7, 0.2) ? 1 : -1;
          for (const s of [k, -k]) { let d = Math.max(0, C - s * side) * w; while (d > 0.08 && !(foot(Z, o.f, o.x - Math.sin(a) * s * d, o.y + Math.cos(a) * s * d, 0.2) && open(Z, o, -Math.sin(a) * s, Math.cos(a) * s, d))) d -= 0.12; if (d <= 0.08) continue; if (d > need) { need = d; nx = -Math.sin(a) * s; ny = Math.cos(a) * s; from = { u, s }; } break; } } }
      o.lean = from; if (mineToo) { if (from && need > 0.05) { const m = Math.min(need, dt * 1.5), X = o.x + nx * m, Y = o.y + ny * m; if (foot(Z, o.f, X, Y, E.r) && !flame(Z, o.f, X, Y)) { o.x = X; o.y = Y; o.px = X; o.py = Y; } } return; }
      const k = 1 - Math.exp(-dt * (from ? 5 : 3)); o.ox = still ? 0 : (o.ox || 0) + (nx * need - (o.ox || 0)) * k; o.oy = still ? 0 : (o.oy || 0) + (ny * need - (o.oy || 0)) * k;
      // 가는 길 앞에서 비킨 쪽에 벽이 나오면 거기 닿기 전에 미리 조금씩 돌아온다. 모서리에서 한순간에 튀지 않게 (2026-12-27)
      if (o.moving && o.way !== undefined) for (let t = 0.12, d = Math.hypot(o.ox, o.oy); t < 0.85 && d > 0.1; t += 0.12) { const X = o.x + Math.cos(o.way) * t, Y = o.y + Math.sin(o.way) * t; if (!foot(Z, o.f, X, Y, 0.1)) break; let g = d; while (g > 0.05 && !(foot(Z, o.f, X + o.ox / d * g, Y + o.oy / d * g, 0.14) && open(Z, { f: o.f, x: X, y: Y }, o.ox / d, o.oy / d, g))) g *= 0.8; const cap = (g > 0.05 ? g : 0) + t * 1.6; if (cap < d) { o.ox *= cap / d; o.oy *= cap / d; d = cap; } }
      for (let i = 0; i < 12 && (o.ox || o.oy); i++) { const d = Math.hypot(o.ox, o.oy); if (i === 11 || d < 0.02) o.ox = o.oy = 0; else if (foot(Z, o.f, o.x + o.ox, o.y + o.oy, 0.14) && open(Z, o, o.ox / d, o.oy / d, d)) break; o.ox *= 0.8; o.oy *= 0.8; } /* 걸어가다 비킨 쪽에 벽이 나오면 그만큼 돌아온다 */ if (Math.abs(o.ox) + Math.abs(o.oy) < 0.004) o.ox = o.oy = 0;
    });
  }
  const p0 = (p) => p.load || p.aid || p.led, open = (Z, o, nx, ny, d) => { for (let q = 0.2; q < d; q += 0.2) if (wall(Z, o.f, o.x + nx * q, o.y + ny * q)) return false; return true; };
  // 우리 조가 업었거나 부축하면 다 같이 느려진다
  const lame = (o) => o.led && (o.led.help === 'leg' || o.led.help === 'crew'), pace = (Z) => { const l = crew3(Z), n = Z.me.load; return n ? (n.aide ? E.carry : E.drag) : l.some(lame) ? E.leg : l.some((o) => o.led) ? E.lead : Z.hands === 'hose' && l.length < 2 ? 0.75 : 1; }; // 잡아 주는 사람 없이 혼자 끌면 호스가 무겁다
  // 여유 수관을 확보한 관창을 들고는 화점층에서 멀어지는 계단으로 못 간다. 내려놓으면(R) 갈 수 있고 호스와 수관은 그 자리에 남는다
  // 막지 않으면 왔던 층으로 돌아갈 때 호스를 거두면서(climb) 수관까지 사라진다. 화점층보다 위로 올라가는 것은 upBar가 막는다
  const astray = (Z, x, y) => { const f = Z.me.f; return Z.hands === 'hose' && Z.coil && !Z.done && (Z.ff > 1 ? f <= Z.ff && flight(Z, f, Math.floor(x), Math.floor(y)) === T.DOWN : Z.ff < 1 && flight(Z, f, Math.floor(x), Math.floor(y)) === T.UP); };
  // 살려고 나가는 중: 공기가 모자라거나 너무 뜨겁다. 이때는 불을 끄라거나 관창을 잡으라는 말을 하지 않는다(2026-12-27)
  const fleeing = (Z) => !!Z.leave || Z.me.skin > 0.45;
  // 빨리 나가는 것이 먼저일 때: 공기가 얼마 없거나, 라이트라인을 따라 돌아 나가거나, 사람을 데리고 나갈 때. 자세나 방수 잔소리를 하지 않는다 (2026-12-27, 사용자가 정함)
  const escaping = (Z) => !!Z.leave || !!(Z.lite && Z.lite.end) || !!held(Z).length;
  // 불길은 잡았는데 잔화가 남은 채 관창을 놓거나 다른 데로 가려 하면 진압 2가 말린다. 30초에 한 번. 사람을 데리고 있거나 살려고 나가는 중이면 붙잡지 않는다 (2026-12-27, 사용자가 정함)
  const EMBER = '주임님, 아직 잔화가 남았습니다! 잔화 정리 안 하면 재발화합니다!', emberLeft = (Z) => !!Z.out && !Z.done && Z.hotLeft > 0 && Z.me.f === Z.ff && !busy(Z.me) && !escaping(Z) && !fleeing(Z);
  function warnEmber(Z) { if (!emberLeft(Z) || Z.t < (Z.said.half || 0) || !Z.pals.some((o) => o.f === Z.me.f && dist(o.x, o.y, Z.me.x, Z.me.y) < 7)) return false; Z.said.half = Z.t + 30; buddy(Z, EMBER, () => emberLeft(Z), hush('진압 2', EMBER, 'mate')); return true; }
  // 관창을 든 채 잔화에서 멀어질 때: 4칸 안에 있다가 5칸 밖으로 나가면
  function strayEmber(Z) { if (!Z.out || Z.done) return; const p = Z.me, L = Z.fireL; let d = 99; if (p.f === Z.ff) for (let k = 0; k < N; k++) if (L.hot[k] > 0.05) d = Math.min(d, dist(p.x, p.y, k % W + 0.5, (k / W | 0) + 0.5)); Z.hotNear = d; if (d < 4) Z.mopped = true; else if (d > 5 && Z.mopped && Z.hands === 'hose' && !Z.spray && warnEmber(Z)) Z.mopped = false; }
  const refuse = (Z) => { Z.held = Z.t + 2.5; if (Z.awayMsg > Z.t) return; Z.awayMsg = Z.t + 12; const flee = fleeing(Z), was = !!Z.out; say(Z, '진압 2', fleeing(Z) ? '주임님, 관창은 여기 내려놓고 나가시죠!' : Z.out ? EMBER : '안 됩니다, 주임님! 얼른 불 끄러 가야 합니다!', Z.mate.solo ? 'radio' : 'mate', { ok: () => Z.hands === 'hose' && !Z.done && fleeing(Z) === flee && !!Z.out === was, ...(Z.out && !fleeing(Z) ? hush('진압 2', EMBER, 'mate') : {}) }); };
  // 물이 오기 전에는 화점층 안으로 못 들어간다. 위 계단참(지하 불이면 아래)에 연기가 짙으면 그 계단부터 못 오른다 (2026-12-26, 사용자가 정함). 2팀이 먼저 물을 쏘고 있으면 막지 않는다
  const dry = (Z) => !Z.wet && !Z.out && !Z.done && !Z.hose2.fought;
  // 아래층에서는 위층 계단참에 연기가 찼는지 알 수 없다. 계단을 거의 다 올라가 눈으로 볼 때 막고 말한다. brink: 계단 끝에서 이만큼 앞(칸) (2026-12-28, 사용자가 정함)
  const BRINK = 0.75, brink = (st, y) => (st.up[1] < st.land ? y < st.up[1] + E.r + BRINK : y > st.up[1] + 3 - E.r - BRINK), ahead = (st, y, y0) => (st.up[1] < st.land ? y < y0 : y > y0);
  const dryStop = (Z, x, y) => { const p = Z.me, f = p.f; if (!p.mask || !dry(Z)) return ''; if (f === Z.ff && landing(Z, f, p.x, p.y) && !landing(Z, f, x, y)) return 'in'; const t = flight(Z, f, Math.floor(x), Math.floor(y)), st = t && well(x, y); return st && brink(st, y) && ahead(st, y, p.y) && (Z.ff > 1 ? t === T.UP && f + 1 >= Z.ff && haze(Z, f + 1, st) > E.thick : Z.ff < 1 && t === T.DOWN && haze(Z, f - 1, st) > E.thick) ? 'smoke' : ''; };
  const noWater = (Z, why) => { if (why === 'smoke' && Z.ff > 1 && !Z.coil) { const st = well(Z.me.x, Z.me.y); if (st) (Z.tried = Z.tried || {})[st.id] = Z.t; } /* 올라가려다 연기에 막혔다. 이제 아래층에서 준비할 수 있다 */ if (Z.dryMsg > Z.t) return; Z.dryMsg = Z.t + 12; /* 1층 불은 정문 안쪽 연기를 본다 */ if (why === 'in' && Z.ff === 1 && !Z.coil && Z.S.floors[1].smoke[cell({ x: turn(23.5, 26.5)[0], y: turn(23.5, 26.5)[1] })] > E.thick) why = 'smoke'; say(Z, '진압 2', why === 'smoke' ? `${Z.ff < 1 ? '지하에' : Z.ff === 1 ? '1층에' : '상층에'} 연기가 많이 찼습니다. 물이 없는 상태로 진입은 위험할 것 같습니다.` : Z.coil ? '주임님, 아직 물이 안 왔습니다! 물 받고 진입하시죠!' : '주임님, 아직 물이 없습니다! 물 없이 진입하면 위험합니다. 물부터 확보하시죠!', Z.mate.solo ? 'radio' : 'mate', { ok: () => dry(Z) }); if (why === 'smoke' && Z.ff !== 1 && !Z.coil) { const q = stage(Z); if (!q.yard && q.f !== Z.ff) { const s = `${stageName(q)}으로 ${Z.ff > 1 ? '내려가서' : '올라가서'} 여유 수관부터 확보하시죠!`; say(Z, '진압 2', s, 'mate', Object.assign({ ok: () => dry(Z) && !Z.coil }, hush('진압 2', s, 'mate'))); } } };
  // 불길을 잡기 전에는 화점층 말고 다른 층으로 못 간다 (2026-12-28, 사용자가 정함). 위로는 계단 끝에서, 아래층은 계단실에서 방화문 자리를 지나려 할 때 막는다. 1층은 드나드는 층이라 안 막는다
  // 나가는 중이거나 사람을 데리고 있으면 아래층 문은 지나갈 수 있다. 위층은 그때도 막는다
  const upBar = (Z, to) => !Z.out && !Z.done && to > Z.me.f && to > Math.max(Z.ff, 1), inBar = (Z, x, y) => { const p = Z.me; return !Z.out && !Z.done && p.f !== Z.ff && p.f !== 1 && !!well(p.x, p.y) && !well(x, y) && !fleeing(Z) && !held(Z).length; };
  const fireFirst = (Z) => { if (Z.firstMsg > Z.t) return; Z.firstMsg = Z.t + 7; const s = `주임님, 불은 ${Z.name}입니다! 먼저 화점층 화재진압부터 해야 합니다!`; say(Z, '진압 2', s, Z.mate.solo ? 'radio' : 'mate', Object.assign({ ok: () => !Z.out && !Z.done }, hush('진압 2', s, 'mate'))); };
  // 연기 때문에 앞의 가구나 벽이 안 보여 왜 못 가는지 모를 때: 제자리에서 계속 밀고 있으면 진압 2가 알려 준다 (2026-12-30, 사용자가 정함)
  // 스친 정도로는 말하지 않는다. 닫힌 문은 문 안내가, 불길은 불길 안내가 따로 있다
  const WALLED = '주임님, 구조물 때문에 앞으로 갈 수 없습니다! 구조물을 피해서 전진하시죠!';
  function shove(Z, ux, uy, dt) {
    const p = Z.me, f = p.f, u = Math.hypot(ux, uy), q = Z.shoved = Z.shoved || { t: 0, x: p.x, y: p.y }; if (u) { ux /= u; uy /= u; }
    const shut = [0.6, 0.9].some((d) => { const k = G.doorAt(Z.S, f, Math.floor(p.x + ux * d), Math.floor(p.y + uy * d)); return k && !k.open && !k.gone; });
    if (!u || !p.mask || p.stair || out(p) || steps(Z, p) || Z.br || shut || foot(Z, f, p.x + ux * 0.2, p.y + uy * 0.2, E.r) || flame(Z, f, p.x + ux * 0.3, p.y + uy * 0.3) || dist(p.x, p.y, q.x, q.y) > 0.25) { q.t = 0; q.x = p.x; q.y = p.y; return; }
    q.t += dt; if (q.t < 1.2 || Z.shoveMsg > Z.t) return; Z.shoveMsg = Z.t + 10; buddy(Z, WALLED, () => Z.shoved.t > 0, Object.assign({ wait: 9.5 } /* 다른 말이 길어도 막혀 있는 동안은 기다린다. 빠져나오면 ok가 버린다 */, hush('진압 2', WALLED, 'mate')));
  }
  function walk(Z, inp, dt, live, spraying) {
    const p = Z.me, f = p.f, len = Z.hands === 'hose' ? L0(Z) : 0, g = live ? inp.go : 0, s = live ? inp.side : 0, m = Math.hypot(g, s) || 1;
    const top = D.lerp(E.stand, E.low, p.low) * (Z.hold > 0 || Z.stumble > Z.t ? 0.15 : 1) * (Z.hands === 'hose' ? Z.wet ? 0.86 : 0.95 : 1.12) * (1 - 0.22 * Math.min(1, len / 110)) * pace(Z) * (steps(Z, p) ? D.lerp(E.stairs, 0.8, p.low) * (Z.wet && Z.hands === 'hose' ? E.wetUp : 1) : 1) * (spraying ? 0.42 : 1) * (g < 0 ? 0.7 : 1) * (p.heat > 0.7 ? 0.85 : 1) * tired(p, E.vim.weak);
    // 면체를 안 쓰고는 정문 안으로 못 들어간다
    if (!p.mask && f === 1 && g + s) { const vy = (G.YARD.left ? Math.sin(p.a) * s - Math.cos(p.a) * g : (Math.sin(p.a) * g + Math.cos(p.a) * s) * (G.YARD.top ? -1 : 1)) / m; if (vy < -0.2 && fy(p) < E.gate + 0.4 && !(Z.maskMsg > Z.t)) { Z.maskMsg = Z.t + 10; say(Z, '팀장', '면체부터 써! 연기 한 모금만 마셔도 쓰러진다!', 'mate', { ok: () => !p.mask }); } }
    const wx = (Math.cos(p.a) * g - Math.sin(p.a) * s) / m * top; let wy = (Math.sin(p.a) * g + Math.cos(p.a) * s) / m * top; if (Z.landed) { if (f === 1 && wy * Z.landed > 0.05 * top && !steps(Z, p)) wy = 0; else Z.landed = 0; } const k0 = 1 - Math.exp(-dt * 8); p.wy = wy / (top || 1); p.vx += (wx - p.vx) * k0; p.vy += (wy - p.vy) * k0;
    const caught = Z.hands === 'hose' && !Z.coil && f === Z.ff && pulled(Z) > E.snag; const n = 2; for (let i = 0; i < n; i++) { const bar = !p.mask && f === 1 && fy(p) >= E.gate - 2 || kept(p), wide = G.YARD.left > 0, X = bar && wide ? Math.min(Math.max(35 - E.gate, p.x), p.x + p.vx * dt / n) : p.x + p.vx * dt / n, Y = bar && G.YARD.top ? Math.min(Math.max(35 - E.gate, p.y), p.y + p.vy * dt / n) : bar && !wide ? Math.max(Math.min(E.gate, p.y), p.y + p.vy * dt / n) : p.y + p.vy * dt / n; if (len >= Z.hoseMax && !homeward(Z) && !reel(Z.trail)) { const e = Z.trail[Z.trail.length - 2]; if (dist(X, Y, e[1], e[2]) >= dist(p.x, p.y, e[1], e[2])) { short(Z); break; } } if (caught) { const e = Z.trail[Math.max(0, Z.trail.length - 12)]; if (dist(X, Y, e[1], e[2]) >= dist(p.x, p.y, e[1], e[2])) { p.vx = p.vy = 0; if (!(Z.snagMsg > Z.t)) { Z.snagMsg = Z.t + 16; buddy(Z, '주임님, 우리 호스에는 아직 물이 없습니다! 물 없이 더 들어가면 위험합니다!', () => !Z.wet); } break; } }
      const b0 = flame(Z, f, p.x, p.y), burns = (x, y) => { const s = flame(Z, f, x, y); if (!s || s < b0 - 1e-9) return false; if (!(Z.barMsg > Z.t)) { Z.barMsg = Z.t + 20; const h = Z.hands; if (h !== 'hose' || !escaping(Z)) buddy(Z, h === 'hose' ? '불길에 막혔습니다! 물로 끄면서 들어가야 합니다!' : '불길에 막혔습니다! 관창 없이는 못 지나갑니다!', () => !Z.out && Z.hands === h); } return true; }, no = (x, y) => { const why = dryStop(Z, x, y); if (inBar(Z, x, y)) { fireFirst(Z); return true; } if (why) { noWater(Z, why); return true; } if (!astray(Z, x, y) || astray(Z, p.x, p.y)) return false; refuse(Z); return true; }; // 불길은 뚫고 지나가지 못한다. 물러나는 쪽으로만 움직인다
      if (p.vx && (burns(X, p.y) || no(X, p.y))) p.vx = 0; else if (foot(Z, f, X, p.y, E.r)) p.x = X; else if (!slip(Z, p, 0, dt)) p.vx = 0; if (p.vy && (burns(p.x, Y) || no(p.x, Y))) p.vy = 0; else if (foot(Z, f, p.x, Y, E.r)) p.y = Y; else if (!slip(Z, p, 1, dt)) p.vy = 0; }
    shove(Z, wx, wy, dt); const t = steps(Z, p); if (t) { const st = well(p.x, p.y), Y = st.up[1]; if (Y < st.land ? p.y < Y + E.r + 0.1 : p.y > Y + 3 - E.r - 0.1) { if (upBar(Z, p.f + (t === T.DOWN ? -1 : 1))) fireFirst(Z); else if (astray(Z, p.x, p.y)) refuse(Z); else climb(Z, st, t === T.DOWN); } }
  }
  // 호스가 같은 계단실을 지나 이웃 층에서 왔으면 그 층의 마지막 자리(없으면 -1). 그 층으로 돌아가는 길에는 호스가 모자라지 않는다
  const before = (Z, f, st) => { const L = Z.trail; let i = L.length - 1; while (i >= 0 && L[i][0] === f) i--; return i >= 0 && st && (L.loop || L.length - i < 90) && well(L[i][1], L[i][2]) === st ? i : -1; }, homeward = (Z) => { const p = Z.me, i = before(Z, p.f, well(p.x, p.y)), t = steps(Z, p); return i >= 0 && (!t || Z.trail[i][0] === p.f + (t === T.UP ? 1 : -1)); };
  const linker = (Z) => { const m = Z.pals.find((o) => !o.solo && nearMe(Z, o)); return m ? [m.job] : ['나']; };
  // 호스가 다 되면 그 자리에서 한 본을 더 잇는다
  const short = (Z) => { if (Z.link > 0) return; Z.link = E.link; Z.me.vx = Z.me.vy = 0; Z.ev.push({ n: 'grab' }); say(Z, ...linker(Z), '호스가 다 됐다! 한 본 더 연결한다. 잠깐 대기!', 'mate', { ok: () => Z.link > 0 }); };
  // 다음 층에 올라선(내려선) 자리까지의 길: 방금 지나온 계단의 끝에서 계단참을 지나 내 앞까지. 이것이 있어야 뒤따르는 대원과 호스가 나와 같은 층에서 곧바로 이어져 보인다
  function flightPath(L, st, down, f, p) { const up = st.up[1] < st.land, x = (down ? st.up : st.down)[0] + 1, pts = [[x, st.up[1] + (up ? 0.5 : 2.5)], [x, st.land], [p.x, p.y]]; for (let i = 1; i < 3; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.ceil(dist(a, b, c, d) / 0.2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) L.push([f, a + (c - a) * k / n, b + (d - b) * k / n, 1]); } }
  // 사람을 데리고 1층에 닿으면 내가 계단실 문 쪽에, 든 사람과 뒷사람은 그 반대쪽에 선다. 그대로 문으로 나갈 수 있다 (2026-12-27, 사용자가 정함)
  // 내려오던 키를 누른 채여도 옆 계단으로 다시 들어서지 않게, 그쪽으로 미는 것을 한 번 놓을 때까지 막는다(Z.landed)
  function doorSide(Z, st, down) {
    const p = Z.me, side = Math.sign(st.door[0] + 0.5 - st.x - st.w / 2), mid = st.x + st.w / 2; if (p.f !== 1 || !held(Z).length) return false; Z.landed = Math.sign(st.up[1] + 1.5 - st.land);
    if ((p.x - mid) * side > 0) return false; const x = mid + side * (st.w / 2 - 0.9), far = mid - side * (st.w / 2 - 0.5), L = Z.walk; p.vx = p.vy = 0; p.x = x; flightPath(L, st, down, 1, { x: far, y: st.land }); const n = Math.ceil(Math.abs(x - far) / 0.2); for (let k = 1; k <= n; k++) L.push([1, far + (x - far) * k / n, st.land, 1]); return true;
  }
  // 계단 끝에 닿으면 다음 층의 같은 쪽 계단 앞에 선다. 방향이 그대로라 계속 앞으로 가면 또 한 층을 간다. 왔던 층으로 돌아가면 호스를 그만큼 거둔다
  function climb(Z, st, down) {
    const p = Z.me, to = p.f + (down ? -1 : 1), L = Z.trail, i = Z.hands === 'hose' ? before(Z, p.f, st) : -1; if (i >= 0 && L[i][0] === to) { let j = i; while (j > 0 && L[j][0] === to && flight(Z, to, Math.floor(L[j][1]), Math.floor(L[j][2]))) j--; L.length = j + 1; }
    p.f = E.f = to; p.y = st.land; if (Z.hands === 'hose' && L[L.length - 1][0] !== to) { flightPath(L, st, down, to, p); L.cur = null; } if (!doorSide(Z, st, down)) flightPath(Z.walk, st, down, to, p); Z.ev.push({ n: 'floor', f: to }); Z.stairId = st.id; if (!Z.top || Math.abs(to - 1) > Math.abs(Z.top - 1)) Z.top = to; gaps(Z, to);
  }
  // 문틀 모서리에 걸리면 문 가운데로 조금 밀어 준다
  function slip(Z, p, axis, dt) { const v = axis ? p.vy : p.vx, f = p.f, X = Math.floor(p.x + (axis ? 0 : Math.sign(v) * 0.55)), Y = Math.floor(p.y + (axis ? Math.sign(v) * 0.55 : 0)); if (Math.abs(v) < 0.2 || wall(Z, f, X + 0.5, Y + 0.5) || (steps(Z, p) && flight(Z, f, X, Y) && flight(Z, f, X, Y) !== steps(Z, p))) return false; const c = axis ? X + 0.5 - p.x : Y + 0.5 - p.y, s = Math.sign(c) * Math.min(Math.abs(c), Math.abs(v) * dt * 0.5); if (axis ? foot(Z, f, p.x + s, p.y, E.r) : foot(Z, f, p.x, p.y + s, E.r)) { if (axis) p.x += s; else p.y += s; return true; } return false; }

  // ---- 지나온 길 [층, x, y]. 호스는 되돌아가면 뒤에서 당겨 거두고, 모퉁이에서는 안쪽으로 팽팽해진다
  function lay(Z, L, p, hose) {
    if (hose) for (let i = Math.max(1, L.length - 90); i < L.length - 8; i++) if (L[i][0] === p.f && dist(L[i][1], L[i][2], p.x, p.y) < 0.3) { L.length = i; break; }
    let e = L[L.length - 1]; if (e[0] !== p.f) { e = [p.f, p.x, p.y]; L.push(e); } let d = dist(e[1], e[2], p.x, p.y); while (d > 0.2) { e = [p.f, e[1] + (p.x - e[1]) / d * 0.2, e[2] + (p.y - e[2]) / d * 0.2]; L.push(e); d = dist(e[1], e[2], p.x, p.y); }
    if (!hose) { if (L.length > 420) L.splice(0, L.length - 420); return; } const from = Math.max(1, L.length - 140), one = (i) => L[i - 1][0] === L[i][0] && L[i + 1][0] === L[i][0];
    for (let i = from; i < L.length - 1; i++) { if (!one(i)) continue; const a = L[i - 1], b = L[i + 1], c = L[i], x = c[1] + ((a[1] + b[1]) / 2 - c[1]) * 0.3, y = c[2] + ((a[2] + b[2]) / 2 - c[2]) * 0.3; if (foot(Z, c[0], x, y, 0.1)) { c[1] = x; c[2] = y; } }
    for (let i = L.length - 3; i > from; i--) if (one(i) && dist(L[i - 1][1], L[i - 1][2], L[i + 1][1], L[i + 1][2]) < 0.26) { L.splice(i, 1); break; } // 당겨져 촘촘해진 점은 줄인다
  }
  // 여유 수관을 확보한 뒤의 내 호스. 물이 찬 호스는 뒤로 걸어 나온다고 줄어들지 않는다. 들어간 줄과 나온 줄이 벌어진 고리로 바닥에 남는다(loop)
  // 앞뒤로 조금 움직인 것(16점, 3.2칸 안)은 다시 나아갈 때 정리한다. 고리는 한번 놓이면 그대로 있고, 호스가 모자랄 때만 끝에서부터 당겨 쓴다(reel)
  const RB = 0.55, wide = (u) => (u < RB * 1.57 ? 2 * RB * Math.sin(u / RB) : D.lerp(2 * RB, 0.4, 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (u - RB * 1.57) / 2.4)))); // 고리 끝에서 u칸 떨어진 자리의 두 줄 사이. 끝은 반지름 RB의 반원이다
  function trailing(Z, L, p) {
    const last = L[L.length - 1], n0 = L.length, f = p.f; if (last[0] !== f) { L.push([f, p.x, p.y]); L.cur = null; return; } let e = last, d = dist(e[1], e[2], p.x, p.y); if (d <= 0.2) return;
    const vx = (p.x - e[1]) / d, vy = (p.y - e[2]) / d; while (d > 0.2) { e = [f, e[1] + (p.x - e[1]) / d * 0.2, e[2] + (p.y - e[2]) / d * 0.2]; L.push(e); d = dist(e[1], e[2], p.x, p.y); }
    const lo = Math.max(1, n0 - 110), run = (i) => { const a = L[Math.max(lo, i - 2)], b = L[Math.min(L.length - 1, i + 2)]; if (a[0] !== f || b[0] !== f) return 0; const q = dist(a[1], a[2], b[1], b[2]); return q < 0.05 ? 0 : ((b[1] - a[1]) * vx + (b[2] - a[2]) * vy) / q; };
    for (let i = Math.max(lo, L.length - 17); i < L.length - 5; i++) if (L[i][0] === f && dist(L[i][1], L[i][2], p.x, p.y) < 0.35 && run(i) > 0.5) { L.length = i + 1; L.cur = null; break; } // 뒤로 갔다가 같은 길로 다시 나아간다
    // 들어온 줄 곁을 거꾸로 지나는 동안은 고리를 놓는 중이다
    let k = -1, m = 1.1; for (let i = L.length - 6; i >= lo && L[i][0] === f; i--) { const q = dist(L[i][1], L[i][2], p.x, p.y); if (q < m && run(i) < -0.4 && clear(Z, f, p.x, p.y, L[i][1], L[i][2])) { m = q; k = i; } }
    const o = L.cur; if (k < 0) { if (o && (o.off = (o.off || 0) + 1) > 6) { o.b = e; L.cur = null; } } else { const c = o || (L.cur = { a: null, tip: null, b: null, side: 0, n: 0 }); if (!o) (L.loop = L.loop || []).push(c); if (c.n++ < 8) { let far = 1e9; for (let i = k; i < L.length; i++) { const q = L[i][1] * vx + L[i][2] * vy; if (q < far) { far = q; c.tip = L[i]; } } } c.a = L[k]; c.off = 0; } // 끝은 나오는 쪽에서 볼 때 가장 깊은 점
    if (L.cur) spread(Z, L, L.cur);
    // 새로 깐 데만 팽팽해진다. 접힌 자리와 놓아둔 고리는 건드리지 않는다
    const c = L.cur || (L.loop && L.loop[L.loop.length - 1]), done = c ? L.lastIndexOf(L.cur ? c.tip : c.b) : -1, from = Math.max(1, L.length - 90, done + 6), bent = (i) => { const a = L[Math.max(0, i - 4)], b = L[Math.min(L.length - 1, i + 4)]; let q = 0; for (let j = Math.max(1, i - 3); j <= Math.min(L.length - 1, i + 4); j++) q += dist(L[j][1], L[j][2], L[j - 1][1], L[j - 1][2]); return dist(a[1], a[2], b[1], b[2]) < q * 0.6; };
    if (L.cur) return; for (let i = from; i < L.length - 1; i++) { if (L[i - 1][0] !== L[i][0] || L[i + 1][0] !== L[i][0] || bent(i)) continue; pull(Z, L, i, 0.3); }
    for (let i = L.length - 3; i > from; i--) if (L[i - 1][0] === L[i][0] && L[i + 1][0] === L[i][0] && !bent(i) && dist(L[i - 1][1], L[i - 1][2], L[i + 1][1], L[i + 1][2]) < 0.26) { L.splice(i, 1); break; }
  }
  const pull = (Z, L, i, v) => { const a = L[i - 1], b = L[i + 1], c = L[i], x = c[1] + ((a[1] + b[1]) / 2 - c[1]) * v, y = c[2] + ((a[2] + b[2]) / 2 - c[2]) * v; if (foot(Z, c[0], x, y, 0.1)) { c[1] = x; c[2] = y; } };
  // 들어간 줄과 나온 줄이 겹치지 않게 벌린다. 끝은 둥글게 부푼다
  function spread(Z, L, o) {
    const t = L.indexOf(o.tip), a0 = Math.max(1, L.indexOf(o.a) - 2), end = L.length - 1; if (t < 0) return; const move = (q, x, y) => { if (foot(Z, q[0], q[1] + x, q[2] + y, 0.1)) { q[1] += x; q[2] += y; } else if (foot(Z, q[0], q[1] + x, q[2], 0.1)) q[1] += x; else if (foot(Z, q[0], q[1], q[2] + y, 0.1)) q[2] += y; };
    for (let n = 0; n < 2; n++) {
      for (let i = Math.max(t + 14, end - 34); i <= end - 1; i++) { const q = L[i]; let j = -1, m = 1.2; for (let k = Math.min(t - 1, 2 * t - i + 14); k >= Math.max(a0, 2 * t - i - 14); k--) { const u = L[k][0] === q[0] ? dist(L[k][1], L[k][2], q[1], q[2]) : 9; if (u < m) { m = u; j = k; } } if (j < 0) continue; const want = wide((i - t) * 0.2) * Math.min(1, (end - i) / 5); if (m >= want) continue;
        const w = L[j], g = L[Math.max(0, j - 1)], h = L[Math.min(end, j + 1)], len = dist(g[1], g[2], h[1], h[2]) || 1, nx = -(h[2] - g[2]) / len, ny = (h[1] - g[1]) / len, s = (q[1] - w[1]) * nx + (q[2] - w[2]) * ny; if (!o.side && Math.abs(s) > 0.02) o.side = Math.sign(s); const v = (o.side || 1) * (want - m) * 0.2; move(q, nx * v, ny * v); move(w, -nx * v, -ny * v); }
      for (let i = Math.max(a0 + 1, t - 34, 1); i < end - 1; i++) if (L[i - 1][0] === L[i][0] && L[i + 1][0] === L[i][0]) pull(Z, L, i, 0.12);
      // 접힌 끝 3.2칸: 두 줄의 가운데를 축으로 삼아 양쪽을 똑같이 벌린다
      const K = Math.min(16, end - 3 - t, t - a0); if (K < 4) continue; const far = L[t - K], fb = L[t + K]; if (dist(far[1], far[2], fb[1], fb[2]) > 1.4) continue; /* 넓게 돌아 나온 길은 이미 둥글다 */ const fx = (far[1] + fb[1]) / 2 - L[t][1], fy = (far[2] + fb[2]) / 2 - L[t][2], fl = Math.hypot(fx, fy) || 1, tipAt = (u) => { const r = RB * (1 - Math.cos(u / RB)); return [L[t][1] + fx / fl * r, L[t][2] + fy / fl * r]; }; const mid = (k) => [(L[t - k][1] + L[t + k][1]) / 2, (L[t - k][2] + L[t + k][2]) / 2]; for (let k = 1; k <= K; k++) { const A = L[t - k], B = L[t + k]; if (A[0] !== B[0]) break; const M = k < 5 ? tipAt(k * 0.2) : mid(k), u = mid(Math.max(0, k - 3)), w = mid(Math.min(K, k + 3)), h = dist(...u, ...w); if (h < 0.05) continue; const nx = -(w[1] - u[1]) / h, ny = (w[0] - u[0]) / h, now = (B[1] - A[1]) * nx + (B[2] - A[2]) * ny, want = wide(k * 0.2) * Math.min(1, (K + 3 - k) / 5); if (Math.abs(now) >= want && k > 3) continue; if (!o.turn) o.turn = Math.sign(now) || 1; const v = o.turn * want / 2; move(A, (M[0] - nx * v - A[1]) * 0.2, (M[1] - ny * v - A[2]) * 0.2); move(B, (M[0] + nx * v - B[1]) * 0.2, (M[1] + ny * v - B[2]) * 0.2); }
    }
  }
  // 호스가 다 풀렸으면 바닥에 남은 고리를 접힌 끝부터 당겨 온다. 당길 것이 없으면 false
  function reel(L) { while (L.loop && L.loop.length) { const o = L.loop[0], a = L.indexOf(o.a), b = o.b ? L.indexOf(o.b) : L.length - 1; if (o !== L.cur && a >= 0 && b - a > 5) { L.splice(a + ((b - a) >> 1), 2); return true; } if (o === L.cur) return false; L.loop.shift(); } return false; }
  // 길 끝에서 gap만큼 뒤: [층, x, y, 방향]. head(길을 내는 사람)를 주면 점과 점 사이에 있는 그 사람의 진짜 자리에서부터 잰다. 점은 0.2칸마다 찍히므로 이것이 없으면 뒷사람이 0.2칸씩 끊어 움직여 떤다
  const along = D.along = (L, gap, head) => { const e = L[L.length - 1]; if (head && !head.stair && e && e[0] === head.f) gap = Math.max(0, gap - Math.min(0.25, dist(e[1], e[2], head.x, head.y))); let i = L.length - 1, d = 0; while (i > 0) { const A = L[i], B = L[i - 1]; if (A[0] === B[0]) { const e = dist(A[1], A[2], B[1], B[2]); if (d + e >= gap && e > 0) { const u = (gap - d) / e; return [A[0], A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, Math.atan2(A[2] - B[2], A[1] - B[1])]; } d += e; } i--; } return [L[0][0], L[0][1], L[0][2], 0]; };
  // 앞사람이 간 길을 gap만큼 뒤에서 밟는다. 보는 쪽은 앞뒤 0.4칸을 이은 방향이고, 걷기와 멈춤은 0.12초가 지나야 바뀐다
  const gait = (o, dt) => { o.gait = D.toward(o.gait || 0, o.moving ? 1 : 0, dt * 5); };
  function tail(o, L, gap, dt, v, head) { const [f, x, y, a0] = along(L, gap, head), A = along(L, Math.max(0, gap - 0.4), head), B = along(L, gap + 0.4, head), a = A[0] === f && B[0] === f && dist(A[1], A[2], B[1], B[2]) > 0.25 ? Math.atan2(A[2] - B[2], A[1] - B[1]) : a0, d = f === o.f ? dist(x, y, o.x, o.y) : 0; if (f !== o.f || d > 6) { o.f = f; o.x = x; o.y = y; o.moving = true; o.a = a; return a; } const m = Math.min(d, v * dt); if (d > 0.01) { o.x += (x - o.x) / d * m; o.y += (y - o.y) / d * m; } o.still = m > dt * 0.35 ? 0 : (o.still || 0) + dt; o.moving = o.still < 0.12; o.step += m; gait(o, dt); return a; }

  // ---- 물줄기: 경종 게임의 물 규칙에 직사와 분무를 얹었다
  // 불도 불씨도 없고 방금 타던 자리도 아닌 데에 자꾸 쏘면(모두 합쳐 3.5초쯤, 쉬면 천천히 준다) 진압 2가 말린다. 두 번째부터 분무면 짧게 쏘라고 한다
  // 진압 2(관창보조)가 상황을 보고 설명해 준다. [이어진 시간, 다시 말하기까지, 몇 번까지]. 곁에 있을 때만 말하고, 설명끼리는 12초를 띄운다
  const SWEEP = '주임님, 구조대상자는 벽을 짚고 한 방향으로 쭉 검색하는 게 좋습니다!', MISS = '주임님, 자세 낮추시죠! 서서 가면 구조대상자를 못 보고 지나칠 수 있습니다!';
  function coach(Z, dt) {
    const p = Z.me, m = Z.mate; if (!p.mask || p.stair || out(p) || steps(Z, p) || Z.br || Z.await || Z.link > 0) return; const k = cell(p), r = p.smoke, top = ceil(Z, k);
    const blind = r > 0.25 && top < E.eye[0] + 0.05, all = Z.coached = Z.coached || {}, tell = (id, [sec, gap, most], now, text, still, stop) => { /* stop: 말하는 도중에 그칠 때. 없으면 안 맞게 되는 때 */ const c = all[id] = all[id] || { t: 0, n: 0, at: 0 }; c.t = now ? c.t + dt : Math.max(0, c.t - dt * 0.5); if (c.t < sec || c.n >= most || Z.t < c.at || Z.t < (all.next || 0) || m.solo || m.f !== p.f || dist(m.x, m.y, p.x, p.y) > 7) return; c.t = 0; c.n++; c.at = Z.t + gap; all.next = Z.t + 12; say(Z, '진압 2', text, 'mate', { ok: still, gone: stop || (() => !still()), wait: 4, done: (said) => { if (said === false) { c.n--; c.at = Z.t + 5; all.next = Math.min(all.next, Z.t + 5); } } }); /* 앞말에 4초 넘게 밀리면 버리고, 아직 맞는 말이면 나중에 다시 한다. 말하는 도중에 안 맞게 되면 그친다 */ };
    if (blind && p.crouch) Z.lowT = (Z.lowT || 0) + dt; // 한 번 낮춰 본 사람은 안다. 다시 말하지 않는다
    // 불을 찾아 끄는 중이거나 방금(10초 안) 물을 쐈으면 이미 보고 있는 것이다. 뭔가 보이냐고 묻지 않는다 (2026-12-27, 사용자가 정함)
    if (Z.spray) Z.shotAt = Z.t; if (Z.spray === 2) Z.fogged = true; const fighting = () => !!Z.spray || Z.shotAt > Z.t - 10 || !!Z.found && !Z.out && p.f === Z.ff;
    tell('stand', [3, 90, 2], !fighting() && blind && !p.crouch && !p.load && !p.aid && p.v > 0.4 && p.skin < 0.5 && !escaping(Z) && !(Z.lowT > 1.5), '주임님, 뭔가 보이십니까? 제대로 안 보이시면 자세를 낮춰보시죠!', () => !p.crouch && !escaping(Z) && !fighting(), () => escaping(Z) /* 말하는 사이 낮춰서 기어가도 하던 말은 끝까지 한다. 탈출할 때만 그친다 (2026-12-27, 사용자가 정함) */);
    tell('fog', [5, 0, 1], !Z.fogged && !fighting() && !Z.leave && blind && r > 1 && p.crouch && !Z.out && !Z.found && Z.wet && Z.hands === 'hose', '주임님, 분무주수 짧게 한 번 하시죠! 연기층이 떠서 앞이 보일 겁니다!', () => !Z.fogged && !Z.spray && !Z.found, () => escaping(Z) /* 분무를 한 번이라도 쏴 봤으면 아는 것이니 아예 말하지 않는다. 말하는 사이 쏘거나 불을 찾아도 하던 말은 끝까지 한다 (2026-12-27, 사용자가 정함) */);
    // 사람을 찾아다닐 때: 벽을 짚고 한 방향으로 검색하자고 한 번, 서서 가는 것이 길어지면 못 보고 지나친다고 두 번까지 (2026-12-27, 사용자가 정함)
    const at0 = Z.F.rooms[Z.F.room[k]], hallway = !at0 || at0.type === 'hall'; /* 방에 들어가기 전에 복도에서 말한다. 방 안에서는 창문 말이 먼저다 */
    const been = Z.been = Z.been || new Set(), seek = Z.done ? !!Z.split : p.f !== Z.ff; if (seek && at0 && at0.w && !hallway && at0.type !== 'stair') been.add(key(p.f, at0.id)); // 사람을 찾으러 들어가 본 방. 완진하고 흩어지자는 무전이 다 끝난 뒤부터 센다
    const hunting = () => !fighting() && !Z.leave && !escaping(Z) && !p.load && !p.aid && Z.S.npcs.some(needs);
    tell('sweep', [2, 0, 1], hunting() && seek && been.size >= 3 /* 방을 셋쯤 돌아본 뒤에 말한다. 흩어지자는 무전이 오가는 중에 끼어들면 뜬금없다 (2026-12-28, 사용자가 정함) */ && hallway && !landing(Z, p.f, p.x, p.y) && Z.L.smoke[k] > 0.1, SWEEP, hunting, () => escaping(Z));
    tell('miss', [8, 45, 2], hunting() && blind && !p.crouch && p.v > 0.4, MISS, () => !p.crouch && hunting(), () => escaping(Z));
    const id = Z.F.room[k], f = p.f, hall = !Z.F.rooms[id] || Z.F.rooms[id].type === 'hall' || Z.F.rooms[id].type === 'stair', shut = () => Z.did.win < 2 /* 내가 창문을 두 곳 열었으면 이미 아는 일이라 더 말하지 않는다 (2026-12-27, 사용자가 정함) */ && !Z.wins[f].some((w) => w.room === id && w.open); if (all.room !== f + '|' + id) { all.room = f + '|' + id; if (all.window) all.window.t = 0; } /* 다른 방에서 잰 시간은 버린다 */ tell('window', [4, 0, 1], !Z.leave && !hall && blind && !!Z.out && !dousing(Z) && !saving(Z) && Z.wins[f].some((w) => w.room === id && !w.fan && !w.open) && shut() && !(Z.target && Z.target.id === 'window') /* 이미 창문 앞에 섰으면 말할 것 없다 */, '주임님, 이 방 창문을 여시죠! 연기가 빠져야 앞이 보입니다!', () => p.f === f && !p.stair && Z.F.room[cell(p)] === id && shut() && !dousing(Z) && !saving(Z) /* 기다리는 사이 사람을 맡았으면 버린다 */, () => p.f !== f || !!p.stair || Z.F.room[cell(p)] !== id /* 말하는 사이 창문을 열어도 하던 말은 끝까지 한다. 방을 나가면 그친다 (2026-12-27, 사용자가 정함) */);
  }
  // 방 안에서 한참(15초) 가만히 있으면 진압 2가 묻는다. 그래도 있으면 다른 방을 수색하자고 하고, 40초를 띄워 번갈아 네 번까지 (2026-12-27, 사용자가 정함)
  function lazy(Z, inp, dt) {
    const p = Z.me, m = Z.mate, r = p.stair || out(p) ? null : Z.F.rooms[Z.F.room[cell(p)]], q = Z.lazy = Z.lazy || { t: 0, n: 0, at: 0 }; if (!r || !r.w || r.type === 'stair' || r.type === 'hall' || p.v > 0.4 || inp.use || Z.spray || Z.br || Z.await || Z.link > 0 || Z.fill && !Z.wet || p.load || p.led || escaping(Z) || Z.done && (!Z.split || !Z.left) /* 인원 무전을 듣는 중 */) { q.t = 0; return; }
    if ((q.t += dt) < 15 || q.n >= 4 || Z.t < q.at || m.solo || m.f !== p.f || dist(m.x, m.y, p.x, p.y) > 7) return; const look = Z.hands === 'free' || Z.done, second = q.n % 2 === 1 && look; q.n++; q.at = Z.t + (q.n % 2 ? 15 : 40);
    const text = second ? '주임님, 얼른 다른 방을 수색해야 합니다!' : '주임님, 무슨 일 있으십니까? 왜 자꾸 가만히 계십니까?'; say(Z, '진압 2', text, 'mate', Object.assign({ ok: () => q.t > 5 }, hush('진압 2', text, 'mate')));
  }
  function wasted(Z, dt, on) {
    const p = Z.me; if (!on || Z.onSpot || p.skin > 0.4 || escaping(Z) || p.f !== Z.ff && p.smoke < 0.15) { Z.waste = Math.max(0, (Z.waste || 0) - dt * (on ? 2 : 0.25)); return; }
    if ((Z.waste = (Z.waste || 0) + dt) < 3.5) return; Z.waste = 0; if (Z.wasteMsg > Z.t) return; Z.wasteMsg = Z.t + 40; Z.wasteN = (Z.wasteN || 0) + 1; const t = Z.t; buddy(Z, Z.spray === 2 && Z.wasteN % 2 === 0 ? '분무주수는 가끔 짧게 해야 앞이 보입니다! 계속 쏘면 연기만 내려옵니다!' : '주임님, 의미 없는 곳에 자꾸 주수하면 연기층만 내려옵니다!', () => !!Z.spray || Z.t - t < 3);
  }
  function jet(Z, o, kind, dt, skill) { // o는 관창을 쥔 사람
    const q = E[kind], f = o.f, P = Z.per[f], L = Z.S.floors[f]; Z.water += dt * (kind === 'jet' ? 7.5 : 6); const hit = K.water(Z.S, f, o.x, o.y, o.a, q.R, q.wide, q.power * dt * skill, dt), M = G.wetted(Z.S, f, o.x, o.y, o.a, q.R, q.wide, 1.6); if (o === Z.me) {
      // onHot: 지금 타거나 뜨거운 곳에 닿는다. onSpot: 쏠 만한 곳이다. 10초 안에 타던 자리를 마저 적시는 것과, 완진 전에 화점실 안으로 쏘는 직사는 헛물이 아니다
      const was = Z.burnt = Z.burnt || {}, rooms = Z.S.B.floors[f].room; Z.onHot = Z.onSpot = !!hit; M.forEach((v, k) => { if (L.fire[k] > 0.02 || L.hot[k] > 0.1) { Z.onHot = true; was[k] = Z.t; } if (f === Z.ff && (was[k] > Z.t - 10 || kind === 'jet' && !Z.done && rooms[k] === Z.room.id)) Z.onSpot = true; }); if (Z.onHot) Z.onSpot = true;
    }
    M.forEach((v, k) => { if (L.hot[k] > 0 && L.fire[k] <= 0 && !(Z.out && !Z.mop)) L.hot[k] = Math.max(0, L.hot[k] - dt * 1.3 * v * skill); if (f === Z.me.f && (L.fire[k] > 0.02 || L.hot[k] > 0.3)) if (Math.random() < dt * 5 * v) Z.steam.push({ k, s: L.fire[k] > 0.02 ? 1 : 0.5 }); P.temp[k] *= 1 - dt * (kind === 'fog' ? 1.3 : 0.5) * v; if (kind === 'fog') L.smoke[k] *= 1 - dt * 0.12 * v; }); if (Z.steam.length > 40) Z.steam.splice(0, Z.steam.length - 40);
    if (o !== Z.me) return hit;
    // 분무는 짧게 쏘면 층을 띄우고, 불도 없는 데에 2.5초 넘게 이어 쏘면 거꾸로 내려앉는다(fogT). 직사는 4초 넘게 이어 쏠 때부터 층이 내려앉는다
    const goal = kind === 'fog' ? D.lerp(0.55, -0.7, D.clamp((Z.fogT - 2.5) / 2.5, 0, 1)) : D.clamp((Z.jetT - 4) / 5, 0, 1) * -0.95; if (goal) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = Math.floor(o.x) + i, Y = Math.floor(o.y) + j, d = Math.hypot(X + 0.5 - o.x, Y + 0.5 - o.y); if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1 || d > 7) continue; const k = at(X, Y); if (!P.open[k]) continue; const w = Math.max(Math.min(1, M.get(k) || 0), d < 1.6 ? 0.8 : 0); if (w && (goal > 0 ? P.lift[k] < goal : P.lift[k] > goal)) P.lift[k] += (goal - P.lift[k]) * Math.min(1, dt * (goal > 0 ? 2.6 : 1.1) * w); }
    // 불을 맞히고 있거나 화점실 안으로 쏠 때는 말하지 않는다. 엉뚱한 데로 1.5초 넘게 이어질 때만
    if (Z.jetT > 5.5 && !Z.said.sink && !Z.onSpot && Z.waste > 1.5 && o.smoke > 0.4 && !(Z.wasteMsg > Z.t)) { Z.said.sink = 1; const t = Z.t; buddy(Z, '직사를 길게 오래 쏘면 연기층이 깨져서 시야가 나빠집니다!', () => !!Z.spray || Z.t - t < 3); } return hit;
  }
  // 화재진압과 잔화정리는 두 단계다: 불길을 다 끄면 탄 자리에 빨간 잔화가 남고, "잔화정리 실시하겠습니다!"라고 말한 뒤(Z.mop) 거기에 다시 물을 뿌려 불빛이 다 꺼져야 완진이다 (2026-12-28, 사용자가 정함)
  const LEFT = [8, 22]; // 남는 잔화 칸 수: 적어도, 많아도
  function embers(Z) {
    const L = Z.fireL, R = D.rng(Z.seed + 991), l = []; if (Z.scar) for (let k = 0; k < N; k++) if (Z.scar[k] && !Z.fireF.solid[k]) l.push(k); const lump = {}, rank = (k) => { const q = (k % W >> 1) + '|' + ((k / W | 0) >> 1); return lump[q] === undefined ? (lump[q] = R() + (Z.fireF.room[k] === Z.room.id ? 0 : 1)) : lump[q]; }; /* 두 칸씩 뭉쳐서, 화점실부터 */
    l.map((k) => [rank(k), k]).sort((a, b) => a[0] - b[0]).slice(0, D.clamp(Math.round(l.length * 0.35), ...LEFT)).forEach(([, k]) => { L.hot[k] = Math.max(L.hot[k], 0.6 + 0.4 * R()); L.wet[k] = Math.min(L.wet[k], 0.5); }); let n = 0; for (let k = 0; k < N; k++) if (L.hot[k] > 0.1) n++; Z.hotLeft = n;
  }
  function cool(Z) { const L = Z.fireL; for (let k = 0; k < N; k++) if (L.hot[k] > 0 && L.fire[k] <= 0) L.hot[k] = Math.max(0, L.hot[k] - (Z.done ? 0.04 : 0.0004)); } /* 완진했으면 남은 불씨도 2~3초 안에 다 꺼진다. 다 껐다는데 빨갛게 남아 있어 잔화처럼 보였다 (2026-12-28, 사용자가 찾음) */
  // 계단을 오르내리는 중이면 계단 위의 자리
  const spot = (o) => { if (!o.stair) return [o.f, o.x, o.y]; const a = G.onStair(o, o.f), to = o.f + (o.stair.down ? -1 : 1), b = a || G.onStair(o, to); return b ? [a ? o.f : to, b[0], b[1]] : [o.f, o.x, o.y]; };
  // 길 찾기의 목적지: 계단 위에 있으면 계단 앞. 다른 대원의 길 찾기는 계단 칸을 밟지 않는다
  const goal = (o) => { const [f, x, y] = spot(o), X = Math.floor(x), Y = Math.floor(y), st = well(X, Y); return [[f, X, st && Y >= st.up[1] && Y < st.up[1] + 3 ? Math.floor(st.land) : Y]]; };
  // 나를 따라 계단을 밟던 대원이 따로 움직이게 되면 먼저 계단 앞으로 내려선다
  const offSteps = (Z, o, v, dt) => { if (!steps(Z, o)) return false; const d = Math.sign(well(o.x, o.y).land - o.y); o.y += d * v * dt; o.a = D.angle(o.a + D.angle(d * Math.PI / 2 - o.a) * Math.min(1, dt * 8)); o.step += v * dt; o.moving = true; return true; }, follow = (Z, o, way, v, dt) => { if (!offSteps(Z, o, v * 0.5, dt)) K.follow(Z.S, o, way, v, dt); };

  // ---- 몸에 닿는 열과 공기
  // 경보음은 내 용기에서 울린다. 앞마당의 팀장은 모르니, 곁에 있는 대원(진압 2가 먼저)이 말하고, 곁에 아무도 없으면 내가 혼잣말로 안다 (2026-12-27, 사용자가 정함)
  const AIR = [['주임님, 공기가 다 돼 갑니다! 공기용기 바꾸러 나가시죠!', '경보음이다. 공기 2분 남았다. 나가야 한다!'], ['주임님, 공기가 1분밖에 안 남았습니다! 빨리 나가셔야 합니다!', '공기 1분 남았다. 바로 나가야 한다!'], ['공기가 바닥납니다! 다 내려놓고 나가시죠!', '공기가 바닥난다! 다 내려놓고 나간다!']], LASTAIR = '주임님, 공기가 다 돼 갑니다! 이제 밖으로 나가셔야 합니다!';
  function airCall(Z, n, live) {
    const p = Z.me, by = (o) => o.f === p.f && !o.stair === !p.stair && !(o.load && o !== p.aid) && dist(o.x, o.y, p.x, p.y) < 7, m = by(Z.mate) ? Z.mate : Z.pals.find(by); if (!m) { say(Z, '나', AIR[n][1], 'me', Object.assign({ ok: live }, hush('나', AIR[n][1], 'me'))); return; }
    const text = n || Z.spare >= E.pair ? AIR[n][0] : LASTAIR; say(Z, m.job, text, 'mate', Object.assign({ ok: live }, hush(m.job, text, 'mate')));
  }
  const tired = (p, l) => (p.spent ? l[1] : p.vim < E.vim.low ? l[0] : 1);
  const huff = D.huff = (Z) => { const p = Z.me; return (p.aid || p.load && p.load.aide ? E.haul[0] : p.load ? E.haul[1] : 1) * tired(p, E.vim.puff); };
  // 체력: 사람을 옮기고 계단을 오르고 뜨거운 데서 버티면 줄어든다. 사람을 옮기는 중에는 바닥나도 멈추지 않는다. 바닥난 채 나오면 밖에서 쉬어야 다시 들어간다
  // 다음 출동을 시작할 때 체력(s: 이번 출동을 시작한 체력). 쓴 것의 절반만 회복하고 70% 밑으로는 시작하지 않는다. 쓰러져서 끝났으면 얼마를 썼든 70%다 (2026-12-28, 사용자가 정함)
  D.restVim = (Z, s) => (['heat', 'smoke', 'air'].includes(Z.why) ? E.vim.start : D.clamp(s - Z.me.toil / 2, E.vim.start, 1));
  const kept = D.kept = (p) => p.spent && p.f === 1 && !p.load && !p.aid && !p.led && fy(p) >= E.gate - 0.3;
  function toil(Z, dt) {
    if (!Z.wentIn && Z.me.mask && !out(Z.me)) Z.wentIn = Z.t; /* 정문을 들어선 때 */ const p = Z.me, v = E.vim, go = p.v > 0.3; if (Z.state !== 'enter') return; let n = 0; if ((p.load || p.aid) && go) n += p.load && !p.load.aide ? v.lift[1] : v.lift[0]; if (p.hot > E.burn[0]) n += v.scorch * Math.min(1, (p.hot - E.burn[0]) / 0.3);
    const up = p.f === p.wasF + 1 ? v.climb : 0; p.wasF = p.f; n = n * dt + up;
    if (n) { const was = p.vim; p.vim = Math.max(0, p.vim - n); p.toil += was - p.vim; } else if (out(p)) p.vim = Math.min(1, p.vim + v.rest * (go ? 0.5 : 1) * dt);
    if (kept(p) && Z.inside && !(Z.restMsg > Z.t)) { Z.restMsg = Z.t + 40; const s = '너무 지쳤다. 숨 좀 돌리고 들어가!'; say(Z, '팀장', s, 'mate', Object.assign({ ok: () => p.spent && out(p) }, hush('팀장', s, 'mate'))); }
    if (p.vim <= 0) p.spent = true; else if (p.spent && p.vim >= v.ready) p.spent = false;
    if (p.vim < v.low && !Z.said.tired && !out(p) && !escaping(Z)) { Z.said.tired = 1; const s = '주임님, 많이 지치셨습니다! 다음 사람은 다른 대원한테 맡기시죠!'; buddy(Z, s, () => p.vim < v.low && !out(p), hush('진압 2', s, 'mate')); } if (p.vim > 0.6) Z.said.tired = 0;
  }
  const secs = (s) => s * E.air / E.last; // 몇 초어치 공기인지(바)
  // 눈앞에 타는 불이 얼마나 넓은가(0~1). 불이 넓으면 천장에 뜨거운 연기가 깔려 서 있을 수 없다. 0.2초마다 다시 잰다
  function big(Z, dt) { Z.wideT = (Z.wideT || 0) - dt; if (Z.wideT > 0) return Z.wide; Z.wideT = 0.2; const p = Z.me, L = Z.L, cx = Math.floor(p.x), cy = Math.floor(p.y); let n = 0; if (Z.fires && !p.stair) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = cx + i, Y = cy + j; if (!fits(X, Y)) continue; const h = L.fire[at(X, Y)]; if (h < 0.1) continue; const d = dist(p.x, p.y, X + 0.5, Y + 0.5); if (d < 7.5 && clear(Z, p.f, p.x, p.y, X + 0.5, Y + 0.5)) n += Math.min(1, h * 1.5) * Math.min(1, (7.5 - d) / 2.5); } return (Z.wide = Math.min(1, n / E.roof[2])); }
  function body(Z, dt, spraying) {
    const p = Z.me, L = Z.L, k = cell(p); p.smoke = L.smoke[k]; let near = 0; const wide = big(Z, dt), cx = Math.floor(p.x), cy = Math.floor(p.y);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = cx + i, Y = cy + j; if (!fits(X, Y)) continue; const h = L.fire[at(X, Y)]; if (h < 0.1) continue; const d = Math.max(0.6, dist(p.x, p.y, X + 0.5, Y + 0.5)); if (d < 4 && clear(Z, p.f, p.x, p.y, X + 0.5, Y + 0.5)) near += h / (d * d) * 0.55; }
    // 뜨거운 공기는 위에 있다. 낮추면 훨씬 덜 뜨겁다. 분무는 앞을 가려 준다
    const veil = spraying ? (Z.spray === 2 ? 0.45 : 0.75) : 1, feel = (low) => Z.temp[k] * D.lerp(...E.gust, low) + near * D.lerp(...E.glow, low) * veil + wide * D.lerp(E.roof[0], E.roof[1], low); p.hot = feel(p.load || p.aid ? 0.4 : p.low); /* 사람을 옮길 때는 엎드리지는 못해도 몸을 숙이고 간다 */
    const over = p.hot - E.burn[0], go = over > 0 ? Math.min(0.6, over) * E.burn[1] /* 아무리 뜨거워도 다 차기까지 10초는 걸린다 */ : -(out(p) ? E.burn[3] : E.burn[2]); if (Z.state !== 'enter') return; p.heat = D.clamp(p.heat + go * dt, 0, 1); p.skin = D.clamp(p.skin + (over > 0 ? over * E.sting[0] : -E.sting[1]) * dt, 0, 1);
    // 서 있기에 너무 뜨거우면 저절로 엎드린다. 사람을 옮기는 중에는 못 엎드린다 (2026-12-28, 사용자가 정함)
    const up = feel(0); if (p.load || p.aid || p.stair) Z.pin = false; else if (!Z.pin && up > E.duck[0]) { Z.pin = true; if (!p.crouch) { Z.ev.push({ n: 'duck' }); if (!escaping(Z) && !(Z.heatMsg > Z.t)) { Z.heatMsg = Z.t + 20; buddy(Z, '숙이세요! 연기가 너무 뜨겁습니다!', () => !!Z.pin && !escaping(Z)); } } } else if (Z.pin && up < E.duck[1]) Z.pin = false;
    if (p.heat > 0.7 && !Z.said.warm && !out(p) && !escaping(Z)) { Z.said.warm = 1; const s = '방화복 안에 열이 많이 찼습니다! 더 버티지 말고 밖에서 식히고 오시죠!'; buddy(Z, s, () => p.heat > 0.6 && !out(p), hush('진압 2', s, 'mate')); } if (p.heat < 0.5) Z.said.warm = 0;
    if (p.skin > (p.crouch ? 0.5 : 0.25) && go > 0 && !escaping(Z) && !(Z.heatMsg > Z.t)) { Z.heatMsg = Z.t + 20; const low = p.crouch; buddy(Z, p.crouch ? Z.hands === 'hose' ? '너무 뜨겁습니다! 한 발 물러나서 연기층에 분무주수!' : '너무 뜨겁습니다! 물러나세요!' : '숙이세요! 연기가 너무 뜨겁습니다!', () => p.crouch === low && p.skin > 0.15 && !escaping(Z)); }
    if (p.mask) { p.air = Math.max(0, p.air - dt * E.air / E.last * D.lerp(1, E.puff, p.low) * huff(Z)); // 사람을 옮기면 힘을 써서 빨리 닳는다. 엎드려 기면 숨이 가빠 공기가 빨리 닳는다
      if (p.air <= E.alarm && !Z.said.air) { Z.said.air = 1; Z.leave = Z.t; Z.ev.push({ n: 'low' }); airCall(Z, 0, () => !!Z.leave && !out(p) && !Z.said.air2); } if (p.air <= secs(60) && !Z.said.air2) { Z.said.air2 = 1; airCall(Z, 1, () => !!Z.leave && !out(p) && !Z.said.air3); } if (p.air <= secs(25) && !Z.said.air3) { Z.said.air3 = 1; airCall(Z, 2, () => !!Z.leave && !out(p)); }
      if (p.f === 1 && p.mask && Z.leave && !Z.spare && atGate(p)) { lose(Z, 'exit'); return; } // 갈아 낄 공기용기도 없으면 다음 조에 넘긴다
    } else if (p.smoke > 0.25) { p.heat = Math.min(1, p.heat + dt * 0.13); if (!(Z.maskMsg > Z.t)) { Z.maskMsg = Z.t + 10; say(Z, '팀장', '면체부터 써! 연기 한 모금만 마셔도 쓰러진다!', 'mate', { ok: () => !p.mask }); } }
    if (p.heat >= 1) lose(Z, p.mask ? 'heat' : 'smoke'); else if (p.air <= 0) lose(Z, 'air');
  }
  function lose(Z, why) { Z.state = 'fail'; Z.why = why; Z.took = Z.t; if (why === 'spread' || why === 'exit') boss(Z, why === 'spread' ? '다 두고 나와! 계단으로!' : '우리 조는 여기까지다. 다음 조, 이어서 들어가라!'); else say(Z, '진압 2', why === 'heat' ? '더는 못 버팁니다! 주임님 모시고 철수하겠습니다!' : '주임님이 쓰러졌습니다! 끌고 나가겠습니다!'); if (why !== 'exit' && why !== 'spread') Z.ev.push({ n: 'lost' }); }

  // ---- 내 뒤를 따르는 줄: 내가 맡은 사람, 팀장, 진압 2, 진압 3과 저마다 맡은 사람. 앞사람이 간 길을 밟는다. 관창을 쥐었을 때 진압 2, 3, 4는 호스를 따라온다
  function crew(Z, dt) {
    const e = 1 - Math.exp(-dt * 7), p = Z.me, S = Z.S, hose = Z.hands === 'hose', eye = (o, a) => { o.a = D.angle(o.a + D.angle((o.moving ? a : a + 0.45 * Math.sin(p.a - a)) - o.a) * e); /* 서 있을 때는 줄 앞쪽을 보며 내가 보는 쪽으로 고개만 조금 돌린다. 내가 뒤를 돌아봐도 빙 돌지 않는다 */ o.low = D.lerp(o.low, !o.load && ((p.crouch && dist(o.x, o.y, p.x, p.y) < 4) || S.floors[o.f].smoke[cell(o)] > 0.9) ? 1 : 0, e * 0.6); };
    if (!Z.said.tank && Z.t > 0.4) { Z.said.tank = 1; Z.ev.push({ n: 'nod', o: Z.mate2, text: '합류하겠습니다!' }); }
    p.moving = p.v > 0.3; gait(p, dt); const line = (g) => (along(Z.trail, g, p)[0] === p.f ? Z.trail : Z.walk); // 호스를 거두며 계단으로 돌아가면 호스 길이 짧아 뒷사람 자리가 아래층이 된다. 그때는 내가 걸은 길을 밟아 늘 같은 층에 있는다
    let gap = 1; crew3(Z).forEach((o) => {
      if (Z.br && o !== p && Z.br.men.has(o)) return; // 문 옆에 붙어 있다
      if (staying(Z, o, dt)) return;
      if (o.aid) return; // 사람을 같이 드는 중이면 bear가 자리를 정한다
      if (o === p && p.load) { bear(Z, p, Z.walk, dt); gap = 3.4; return; }
      if (hose && o !== p) { const g = 1.25 + Z.pals.indexOf(o) * 0.92; eye(o, tail(o, line(g), g, dt, 3.6, p)); return; } if (o !== p) { gap = Math.max(1.5, gap + 0.4); eye(o, tail(o, Z.walk, gap, dt, 3.9, p)); gap += 0.9; }
      const n = o.led; if (n) { const a = tail(n, Z.walk, gap, dt, 3.9, p); n.a = D.angle(n.a + D.angle(a - n.a) * e); n.stuck = !n.moving; gap += 0.85; }
    });
  }
  // 옮기는 사람은 앞사람이 지난 길을 따라 뒤에 온다. 머리가 앞, 거드는 대원은 발쪽을 든다
  function bear(Z, o, L, dt) {
    const n = o.load, m = n.aide, a = tail(n, L, 1.22, dt, 3.6, o); n.stair = null; n.a = D.angle(n.a + D.angle(a - n.a) * (1 - Math.exp(-dt * 6))); if (!m || m === Z.me) return;
    const b = tail(m, L, 2.33, dt, 3.6, o); m.stair = null; m.a = D.angle(m.a + D.angle(b - m.a) * (1 - Math.exp(-dt * 7))); m.low = D.lerp(m.low, 0, Math.min(1, dt * 4));
  }
  // 앞장선 내가 임시응급의료소에 들어서면 구급대가 받는다. 데려온 사람은 내 한 걸음 뒤, 의료소 바로 옆에 내려놓는다. 다른 대원이 데려온 사람도 여기로 온다
  function handOver(Z) {
    const p = Z.me; if (!out(p) || !held(Z).length || fx(p) < E.tent) return; const all = held(Z), dead = all.filter((n) => n.dead).length; { const n = p.led; if (n && awake(n)) gab(Z, n, 'thanks', 'rest'); } all.forEach((n) => deliver(Z, n, 'me')); crew3(Z).forEach((o) => { o.led = o.load = null; }); Z.me.lane = null; Z.ev.push({ n: 'safe', k: all.length }); const l = Z.left = left(Z).length;
    if (dead) say(Z, '구급대', '받았습니다. 심폐소생술 시작합니다!'); else if (l || !Z.census) anew(Z, () => { const k = left(Z).length; return Z.census && !k ? null : news(Z, Z.census ? `구조대상자 인계 완료. 남은 사람 ${k}명.` : '구조대상자 인계 완료.'); }); // 다 나왔으면 전원 구조완료라는 말이 바로 이어진다
    // 앞마당의 팀장이 내 압력을 보고, 다시 들어갔다 오기에 모자라면 갈고 가라고 한다. 넉넉하면 말하지 않는다 (2026-12-27, 사용자가 정함)
    /* 팀장은 내 공기량을 모른다. 그래서 얼마 남았든 확인부터 시킨다. 방금(1분 안) 통을 갈았으면 봤으니 말하지 않는다 (2026-12-27, 사용자가 정함) */ const swaps = Z.swaps, ask = () => out(p) && Z.spare >= E.pair && Z.swaps === swaps && !(Z.done && !left(Z).length); if (ask() && !(Z.swapT && Z.t - Z.swapT < 60)) { if (p.air < E.air * E.refill) Z.refill = Z.t; const text = '공기량 확인해! 부족하면 공기용기 갈고 진입해라!', v = dist(p.x, p.y, ...E.chiefAt) < 12 ? 'mate' : 'radio'; say(Z, '팀장', text, v, Object.assign({ ok: ask }, hush('팀장', text, v))); }
  }
  // ---- 다른 대원 부르기: 눈앞의 사람을 맡긴다. 가장 가까운 빈손 대원이 온다
  // 곁에 사람이 있으면 그 사람을 맡아 달라고, 혼자 끌고 있으면 같이 들어 달라고, 아니면 이쪽으로 와 달라고 부른다
  // Q를 누르면 언제나 바로 외치고 팔을 흔든다. 들을 만한 대원이 가까이 없으면 어깨 무전기로 부른다 (2026-12-27, 사용자가 정함: 눌러도 아무 반응이 없는 것 같다)
  const YELL = { near: '여기! 도움 필요해!', far: '여긴 관창수. 이쪽으로 지원 바람!' }, hush = (who, text, voice) => (D.clipOf && D.clipOf(who, text, voice) ? undefined : { mute: true }), /* 녹음이 아직 없으면 글자만 */ mine0 = (Z, text, next) => { /* next: 답. 내 무전이 끝난 뒤에 한다. 시간으로만 띄웠더니 내 말 도중에 답이 같이 떴다 (2026-12-31, 사용자가 찾음) */ say(Z, '나', text, 'me', Object.assign({}, hush('나', text, 'me'), next && { done: () => { if (Z.state === 'enter') next(); } })); if (next && !Z.turns) next(); }, soonAnswer = (Z) => () => { Z.answer = Z.turns ? Z.t + 0.2 : Z.t + 2.5; }, NOAIR = '주임님, 이 공기로는 같이 못 나갑니다! 무전으로 대신 들 대원을 부르시죠!', PAIRS = '둘씩 흩어져서 구조대상자를 찾고, 찾으면 무전 보고하고 바로 탈출한다!';
  function yell(Z, words) { if (Z.yell && Z.t < Z.yell.t + 2.2) return false; const p = Z.me, near = seekers(Z).some((m) => m.f === p.f && !m.stair && dist(m.x, m.y, p.x, p.y) < 11), text = YELL[near ? 'near' : 'far']; Z.yell = { t: Z.t, far: !near || !words }; Z.ev.push({ n: 'yell', far: Z.yell.far }); if (words) say(Z, '나', text, 'me', hush('나', text, 'me')); return true; }
  // 이미 부른 뒤에 또 누르면 오는 대원이나 팀장이 다시 대답한다
  function again(Z) { const h = Z.help; if (!h || Z.t < h.at || Z.t < (h.re || 0)) return; h.re = Z.t + 8; if (h.here) return; if (h.who) say(Z, h.who.job, '가고 있다! 조금만 기다려!', 'mate', hush(h.who.job, '가고 있다! 조금만 기다려!', 'mate')); else if (h.told) reply(Z); }
  // 사람을 들고, 끌고, 데리고 가면서도 부를 수 있다. 온 대원이 넘겨받는다 (2026-12-27, 사용자가 정함)
  function summon(Z) {
    if (Z.me.load) Z.me.load.alright = false; const p = Z.me, relays = mine(Z) && (tight(Z) || Z.help && Z.help.relay); if (yell(Z, !relays)) again(Z); if (relays) { relay(Z); return; }
    const l = p.load, q = Z.target && Z.target.id !== 'give' && Z.target.n; let n = q;
    if (l && !l.aide && !q) { if (!Z.help && !(Z.shout > Z.t)) { Z.shout = Z.t + 8; Z.help = { until: Z.t + 60, who: null, told: false, at: Z.t + 1.6, lift: true, n: l }; team1(Z, `${NAME[p.f]}, 혼자 끌고 있다. 한 명 도와줘!`); } return; }
    if (!n && !mine(Z)) { let bd = 4; Z.S.npcs.forEach((m) => { const d = m.f === p.f && needs(m) ? dist(m.x, m.y, p.x, p.y) : 9; if (d < bd && clear(Z, m.f, p.x, p.y, m.x, m.y)) { bd = d; n = m; } }); }
    if (!n) { if (!Z.help && !(Z.shout > Z.t)) { Z.shout = Z.t + 8; const r = Z.F.rooms[Z.F.room[cell(p)]]; Z.help = { until: Z.t + 60, who: null, told: false, at: Z.t + 1.6, n: mine(Z) }; team1(Z, `${NAME[p.f]}${r ? ' ' + r.name : ''}, ${mine(Z) ? '한 명 인계받아 줘!' : '이쪽 좀 도와줘!'}`); } return; }
    if (Z.calls.includes(n)) return; Z.calls.push(n); team1(Z, `${NAME[n.f]}에 사람 있다. 한 명 이쪽으로!`); Z.answer = Z.t + 2.5;
  }
  // 데리고 있는 사람과 함께 정문 밖까지 갈 공기가 되는지. 지금 옮기는 빠르기와 그때 닳는 공기로 잰다. 경보가 울렸거나 모자라면 참
  const tight = D.tight = (Z) => { const p = Z.me, n = mine(Z); if (!n || !p.mask || out(p)) return false; const o = toCare(Z), d = !p.stair ? o[p.f * N + cell(p)] : 1e9; if (d < E.nearOut) return Z.tightWas = false; /* 정문이 코앞이면 그냥 데리고 나간다 (2026-12-27, 사용자가 정함) */ if (Z.leave) return true; if (p.stair) return !!Z.tightWas; const v = E.stand * 1.12 * (p.load ? p.load.aide ? E.carry : E.drag : p.aid ? E.carry : n.help === 'crew' ? E.leg : E.lead); return Z.tightWas = d < 1e8 && d / v * D.huff(Z) * 1.15 > p.air * E.last / E.air; };
  // 무전으로 대신 들어 줄 대원을 부른다. 온 대원에게 넘기고 나는 먼저 나간다. 버려 두고 나가지 않게 한다 (2026-12-27, 사용자가 정함)
  function relay(Z) {
    const n = mine(Z), near = takers(Z); if (near.length) { Z.help = null; give(Z, near, true); return; } if (Z.help && Z.help.relay) return; if (Z.help && Z.help.who) Z.help.who.come = false;
    Z.help = { until: Z.t + 300, who: null, told: false, at: Z.t + 1.6, relay: true, n }; mine0(Z, '여긴 관창수. 공기가 부족하다. 구조대상자를 대신 들어 줄 대원 보내 줘!');
  }
  // 공기가 모자란데 아직 안 불렀으면 곁의 진압 2가 한 번 말해 준다. 못 기다리고 눕혀 두면 그 자리를 알려 다음 대원이 바로 온다
  // 대신 들 대원을 부르라는 말: 1층이 아니고 공기가 1분 남았을 때만 한다. 그전에는 아직 스스로 나갈 생각을 할 때다 (2026-12-27, 사용자가 정함)
  const lastMin = (Z) => tight(Z) && Z.me.f !== 1 && Z.me.air <= secs(60);
  function hint(Z) {
    const n = mine(Z); if (!n || Z.help || n.hint || !lastMin(Z) || takers(Z).length) return; n.hint = true; buddy(Z, NOAIR, () => mine(Z) === n && !Z.help && lastMin(Z), { ...hush('진압 2', NOAIR, 'mate'), gone: () => out(Z.me), done: (said) => { if (said === false) n.hint = false; } }); // 차례를 기다리는 사이 다 나왔으면 말하지 않는다
  }
  function leftHere(Z, n) { if (Z.help && Z.help.relay) { if (Z.help.who) Z.help.who.come = false; Z.help = null; } if (Z.calls.includes(n)) return; Z.calls.push(n); mine0(Z, `여긴 관창수. 공기가 없어 ${NAME[n.f]}에 눕혀 두고 나간다. 바로 데리러 와 줘!`, soonAnswer(Z)); }
  const reply = (Z) => { const on = Z.team.some((m) => !m.off); post(Z, on ? '지금은 다 손이 찼다. 끝나는 대로 보낸다.' : '다음 팀 도착하면 바로 보낸다.', { ok: () => Z.team.some((m) => !m.off) === on }); };
  // 후착대에 서둘러 달라고 무전한다. 다음에 올 팀의 남은 시간이 4분의 1(많아야 40초) 줄어든다. 팀마다 한 번만 (2026-12-27, 사용자가 정함)
  const nextIn = (Z) => { const l = Z.squads.filter((q) => !q.here), at0 = Math.min(...l.map((q) => q.at)); return l.filter((q) => q.at < at0 + 1); };
  function hurry(Z) {
    if (Z.hurryT > Z.t) return; const l = nextIn(Z); if (!l.length) return; Z.hurryT = Z.t + 6; Z.yell = { t: Z.t, far: true }; Z.ev.push({ n: 'yell', far: true }); const left0 = l[0].at - Z.t, was = l.every((q) => q.rush), close = left0 < 20;
    if (!was && !close) l.forEach((q) => { q.rush = Z.t; q.at -= Math.min(40, left0 * 0.25); });
    const job = l[0].job; mine0(Z, '여긴 관창수. 안에 구조대상자가 많다. 후착대 서둘러주기 바람.' /* 끝말은 2026-12-31에 사용자가 정함 */, () => post(Z, close ? `${job} 거의 다 왔다. 조금만 버텨라!` : was ? `${job} 이미 서두르고 있다. 조금만 버텨라!` : `알았다. ${job}에 최대한 빨리 오라고 했다.`, { ok: () => l.some((q) => !q.here) }));
  }
  // Q 무전하기에서 고를 수 있는 것: { id, t(무전할 말), s(어떻게 되는지), off(지금은 못 고른다) }. 1번부터 차례로 숫자 키에 붙는다
  D.radioList = (Z) => {
    const p = Z.me, h = Z.help, n = mine(Z), dry = tight(Z) && !(h && h.relay), l = nextIn(Z), all = seenHere(Z), fresh = all.filter((o) => !Z.calls.includes(o)), s = l.length ? Math.max(0, Math.ceil(l[0].at - Z.t)) : 0;
    return [h && !dry ? { id: 'cancel', t: '지원 요청 취소', s: `${D.helpState(Z)}. 취소하면 하던 일로 돌아간다` } : { id: 'call', t: dry ? '공기가 부족하다. 대신 들 대원 보내 줘' : p.load && !p.load.aide ? '혼자 끌고 있다. 같이 들 대원 보내 줘' : n ? '구조대상자를 인계받을 대원 보내 줘' : '이쪽으로 대원 보내 줘', s: '손이 빈 대원이 먼저 온다' },
      { id: 'hurry', t: '구조대상자가 많다. 후착대 서둘러주기 바람', s: !l.length ? '올 팀이 다 왔다' : l.every((o) => o.rush) ? `${l[0].job} 서둘러 오는 중` : `${l[0].job} 도착까지 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, off: !l.length },
      { id: 'here', t: '여기 구조대상자 있다. 이 자리로 와 줘', s: fresh.length ? `${fresh.length}명. 내가 떠나도 이 자리로 온다` : all.length ? '이미 알렸다. 이 자리로 온다' : '보이는 구조대상자가 없다', off: !fresh.length }];
  };
  // 지금 자리에서 보이는 구조대상자. 내가 데리고 있는 사람은 뺀다
  const seenHere = (Z) => { const p = Z.me, t = Z.target && Z.target.n; return p.stair ? [] : Z.S.npcs.filter((n) => n.f === p.f && needs(n) && !held(Z).includes(n) && (n === t || dist(n.x, n.y, p.x, p.y) < 5 && clear(Z, p.f, p.x, p.y, n.x, n.y))); };
  // 여기 구조대상자 있다: 대원이 나를 따라오지 않고 그 사람 자리로 온다. 한 명을 데리고 나가면서도 남은 사람을 알릴 수 있다 (2026-12-27, 사용자가 정함)
  function callHere(Z) {
    const p = Z.me, l = seenHere(Z).filter((n) => !Z.calls.includes(n)); if (!l.length) return; l.forEach((n) => Z.calls.push(n)); Z.yell = { t: Z.t, far: true }; Z.ev.push({ n: 'yell', far: true });
    const r = Z.F.rooms[Z.F.room[cell(p)]]; mine0(Z, `여긴 관창수. ${NAME[p.f]}${r ? ' ' + r.name : ''}에 구조대상자 ${l.length}명 있다. 이 자리로 와 줘!`, soonAnswer(Z));
  }
  // 부른 뒤 지금 어떻게 되고 있는지
  D.helpState = (Z) => { const h = Z.help; return !h ? '' : h.here ? `${h.who.job} 곁에 있음` : h.who ? `${h.who.job} 오는 중` : h.next ? `${h.next.job} 인계 끝나면 온다` : '올 대원을 기다리는 중'; };
  // 부르면 올 수 있는 대원: 맡은 사람이 없고, 2팀 관창 조가 아니고, 불을 끄는 중인 우리 조도 아니다
  const rested = (Z, m) => !busy(m) && !m.toN && !m.helpTo && !m.aid && !m.escort && !(m.wait > 0) && !(Z.hose2.on && (m === Z.hose2.o || m.lead === Z.hose2.o)) && !(Z.pals.includes(m) && !Z.done);
  // 부름에 갈 수 있는 대원. 불을 끄는 중에는 사람을 내보내고 내게 돌아오는 진압 3, 4도 된다. 짝이 사람을 데리고 나가는 중이면 안 된다
  const ready = (Z, m) => (rested(Z, m) || Z.pals.includes(m) && m.solo && !Z.done && !busy(m) && !m.toN && !m.helpTo && !m.aid && !(m.wait > 0)) && !escorting(Z, m);
  // 사람을 옮기는 중인 대원 가운데 임시응급의료소에 가장 먼저 닿을 대원. 인계하면 다른 일보다 먼저 나에게 온다
  const soon = (Z) => { const o = toCare(Z), far = (m) => (m.f === 1 ? 0 : 1e3) + Math.min(o[m.f * N + cell(m)], 1e3) + away(m, { f: 1, x: E.medic[0], y: E.medic[1] }) * 1e-3; return seekers(Z).filter((m) => m.tow || m.load).sort((a, b) => far(a) - far(b))[0] || null; };
  function hangUp(Z) { const h = Z.help; if (!h) return; if (h.who) { h.who.come = false; if (h.who.helpTo === Z.me && !(Z.me.load && !Z.me.load.aide)) h.who.helpTo = null; h.who.D = null; } Z.help = null; }
  // 지원 요청 취소: 오던 대원은 하던 일로 돌아간다. 혼자 끌고 있어도 다시 부르기 전에는 멀리서 저절로 오지 않는다 (2026-12-28, 사용자가 정함)
  function callOff(Z) {
    const h = Z.help, p = Z.me; if (!h) return; const m = h.who; hangUp(Z); if (p.load) { p.load.alright = true; seekers(Z).forEach((q) => { if (q.helpTo === p) { q.helpTo = null; q.D = null; } }); } Z.shout = 0; Z.yell = { t: Z.t, far: true }; Z.ev.push({ n: 'yell', far: true }); const who = m ? m.job : '팀장', text = m ? '알겠습니다! 하던 일로 돌아가겠습니다!' : '알았다. 지원 요청은 취소한다.'; mine0(Z, '여긴 관창수. 지원 요청 취소한다. 안 와도 된다!', () => { if (m) say(Z, who, text, 'mate', hush(who, text, 'mate')); else post(Z, text, hush(who, text, 'boss')); });
  }
  // 부르면 손이 빈 대원이 가까운 순서로 먼저 온다. 모두 사람을 옮기는 중이면 가장 먼저 인계를 마치는 대원(h.next)이 온다 (2026-12-27, 사용자가 정함). 옮기는 대원도 없으면 1분까지 기다린다
  function assist(Z) {
    hint(Z); const h = Z.help, p = Z.me; if (!h) return;
    if (h.n && !held(Z).includes(h.n)) { const n = h.n; hangUp(Z); if (needs(n) && !Z.calls.includes(n)) Z.calls.push(n); return; } // 넘겼거나 인계했으면 끝. 눕혀 두었으면 그 자리로 데리러 온다
    if (h.lift && p.load && p.load.aide) { Z.help = null; return; } if (Z.t < h.at) return;
    if (h.lift) h.who = seekers(Z).find((m) => m.helpTo === p) || null; else if (h.who && !h.who.come) h.who = null; if (h.who) { h.next = null; return; }
    const lone = (q) => !q.lead || q.solo && !q.duo, m = seekers(Z).filter((q) => (lone(q) || busy(q.lead) || !q.join) && ready(Z, q) && !(h.lift && Z.pals.includes(q) && !Z.done)).sort((a, b) => away(a, p) + (lone(a) ? 0 : 3) - away(b, p) - (lone(b) ? 0 : 3))[0];
    if (!m) { if (!h.next || !(h.next.tow || h.next.load)) h.next = soon(Z); if (!h.told) { h.told = true; reply(Z); } if (Z.t > h.until && !h.next) Z.help = null; return; } h.next = null;
    h.who = m; if (h.lift) { m.helpTo = p; m.join = false; } else m.come = true; m.goal = m.D = null; m.far = 0; h.re = Z.t + 5; say(Z, m.job, '그쪽으로 간다.', 'mate', hush(m.job, '그쪽으로 간다.', 'mate')); /* 구석 글자는 눈에 안 띄어서 가운데에 띄운다 */
  }
  function come(Z, m, dt) {
    const p = Z.me, fast = Z.help && Z.help.relay, n = !fast && spotted(Z, m); if (!Z.help || n) { m.come = false; m.D = null; return; } // 오다가 사람을 찾으면 그 사람부터 맡고, 다른 조가 대신 온다
    if (onFloor(Z, m) && !p.stair && m.f === p.f && dist(m.x, m.y, p.x, p.y) < 2.4 && clear(Z, m.f, m.x, m.y, p.x, p.y)) {
      const b = seekers(Z).find((q) => q !== m && !busy(q) && !q.toN && onFloor(Z, q) && q.f === m.f && dist(q.x, q.y, m.x, m.y) < 3.2), more = () => seekers(Z).some((q) => q !== m && ready(Z, q)), two = p.load && p.load.aide;
      // 둘이 들고 가는데 한 명만 왔고 더 올 사람도 없으면, 넘기면 혼자 끌어 더 느리다. 곁을 따라오다가 한 명이 더 손이 비면 받는다. 그 전에도 E로는 넘길 수 있다
      if (two && !fast && !tight(Z) && !b && !more()) { m.moving = false; if (!Z.help.here) { Z.help.here = true; say(Z, m.job, '왔다! 한 명 더 오면 넘겨받겠다!', 'mate', hush(m.job, '왔다! 한 명 더 오면 넘겨받겠다!', 'mate')); } return; }
      m.come = false; Z.help = m.D = m.goal = null; if (m.plan) { m.plan = [p.f, ...m.plan.filter((f) => f !== p.f)]; m.lv = 0; } if (mine(Z) && (fast || two || !p.load)) { const n = mine(Z); give(Z, [m, b], fast || tight(Z)); if (n.carried && !n.aide) n.alone = 9; /* 혼자 받았으면 빈손 대원이 바로 거들러 간다 */ return; } say(Z, m.job, '왔다! 여기부터 같이 찾자.'); return;
    }
    if (!m.stair && ((m.far = (m.far || 0) - dt) <= 0 || !m.D)) { m.far = 1; m.D = K.route(Z.S, goal(p), null, true); } follow(Z, m, m.D, m.speed * (fast ? 1.2 : 1) * (Z.S.floors[m.f].smoke[cell(m)] > 0.5 ? 0.7 : 1), dt);
  }
  // 그 방에 아직 데려가지 않은 사람이 있는지. 있으면 다 찾은 방으로 치지 않는다
  const someone = (Z, f, id) => Z.S.npcs.some((n) => n.f === f && needs(n) && Z.S.B.floors[f].room[cell(n)] === id);

  // ---- 사람 찾기. 팀마다 두 명이 한 조로 맡은 층을 뒤진다. 2팀 첫 조는 호스를 하나 더 끌고 와 불을 거든다.
  // 완전 진압하면 모두 저마다 흩어져 아무도 안 본 방을 나눠 맡고, 연기 찬 층에서는 창문을 연다. 찾으면 한 명씩 1층 밖까지 데려간다
  const busy = (o) => !!(o.tow || slot(o) || o.fan), seekers = (Z) => [...Z.team.filter((o) => !o.off), ...Z.pals.filter((o) => o.solo)], RADIO = 'radio', loaders = (Z) => [Z.me, ...seekers(Z)].filter((o) => o.load && !o.load.aide);
  // 혼자 끌고 있는 대원에게 손을 보탠다. 지나가다 마주치면 바로 같이 들고, 아무도 안 오면 가장 가까운 빈손 대원 한 명이 간다
  function lend(Z, dt) {
    const l = loaders(Z), ok = (m) => !busy(m) && !m.come && !m.escort && !(Z.pals.includes(m) && !Z.done) && !(Z.hose2.on && m === Z.hose2.o) && !m.stair && !(m.wait > 0); seekers(Z).forEach((m) => { if (m.helpTo && !l.includes(m.helpTo)) { m.helpTo = null; m.D = null; } });
    l.forEach((o) => {
      const n = o.load; n.alone = (n.alone || 0) + dt; if (o.stair) return; const meetR = Math.min(4.5, reach(Z, o) + 0.6), near = seekers(Z).filter((m) => m !== o && ok(m) && m.f === o.f && dist(m.x, m.y, o.x, o.y) < meetR && (dist(m.x, m.y, o.x, o.y) < 1.6 || clear(Z, o.f, m.x, m.y, o.x, o.y))).sort((a, b) => dist(a.x, a.y, o.x, o.y) - dist(b.x, b.y, o.x, o.y))[0];
      if (near && dist(near.x, near.y, n.x, n.y) < 1.9) { if (near.solo === false && Z.pals.includes(near)) return; join(Z, o, near); n.alone = 0; return; }
      if (seekers(Z).some((m) => m.helpTo === o) || o === Z.me && n.alright) return; const m = near || (n.alone > 5 && !(o === Z.me && Z.help && Z.help.lift) /* 부른 것은 assist가 정한다 */ && seekers(Z).filter((q) => q !== o && ok(q) && !q.helpTo && !q.toN).sort((a, b) => away(a, o) - away(b, o))[0]); if (m) { m.helpTo = o; m.goal = m.toN = null; m.join = false; m.D = null; m.far = 0; if (!near) { say(Z, m.job, '그쪽으로 간다.', RADIO); } }
    });
  }
  function goHelp(Z, m, dt) { const o = m.helpTo; if (!m.stair && ((m.far = (m.far || 0) - dt) <= 0 || !m.D)) { m.far = 0.8; m.D = K.route(Z.S, goal(o), null, true); } follow(Z, m, m.D, m.speed * (Z.S.floors[m.f].smoke[cell(m)] > 0.5 ? 0.7 : 1), dt); }
  // 다른 대원이 기절한 사람을 옮긴다. 둘이면 걷는 빠르기의 절반쯤, 혼자면 질질 끌어 아주 느리다
  function haul(Z, o, dt) {
    const n = o.load, L = o.lane; Z.S.crewOut = wayBack(Z, o); if (!offSteps(Z, o, 0.5, dt)) K.haul(Z.S, o, dt * (n.aide ? E.helper2 : 0.25)); const q = spot(o), e = L[L.length - 1]; if (e[0] !== q[0] || dist(e[1], e[2], q[1], q[2]) > 0.08) L.push(q); if (L.length > 160) L.splice(0, L.length - 160); if (o.load) { bear(Z, o, L, dt); return; } deliver(Z, n); o.D = o.goal = null;
  }
  // 정문을 지나 구급대까지 가는 길. 1.5초마다 새로 찾는다
  const toCare = (Z) => Z.wayOut || (Z.wayOut = K.route(Z.S, [27.6, 28.6].map((x) => [1, ...turn(x, E0.medic[1]).map(Math.floor)]), null, true));
  // 사람을 옮기는 대원은 처음 온 건물이라 제 조가 지나온 길밖에 모른다. 더 가까운 계단이 있어도 왔던 길로 나가고, 그 길이 불에 막혔을 때만 다른 계단으로 돌아간다 (2026-12-30, 사용자가 정함): node tests/wayback.js
  // 조마다 밟은 자리(trod)를 적어 두고, 안 가 본 자리는 짐이 쌓인 자리처럼 걸음을 비싸게 쳐서 길을 찾는다
  const crewOf = (Z, o) => Z.squads.find((q) => q.men.includes(o)) || Z;
  function tread(Z) { const put = (q, o) => { if (o.stair || o.off) return; const k = cell(o), x = k % W, y = k / W | 0; if (o.knew === o.f * N + k) return; o.knew = o.f * N + k; const m = q.trod = q.trod || new Uint8Array(N * 6); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) m[o.f * N + at(x + a, y + b)] = 1; }; [Z.me, ...Z.pals].forEach((o) => put(Z, o)); Z.squads.forEach((q) => { if (q.here) q.men.forEach((o) => put(q, o)); }); }
  const wayBack = (Z, o) => {
    const q = crewOf(Z, o), S = Z.S; if (!q.trod) return toCare(Z); if (q.back && Z.t < q.backT) return q.back; q.backT = Z.t + 1.5; const was = S.floors.map((L) => L.block);
    try { S.floors.forEach((L, f) => { L.block = was[f].map((v, k) => (v || !q.trod[f * N + k] && !(f === 1 && G.inYard({ f, x: k % W + 0.5, y: (k / W | 0) + 0.5 })) ? 1 : 0)); }); return q.back = K.route(S, [27.6, 28.6].map((x) => [1, ...turn(x, E0.medic[1]).map(Math.floor)]), q.back, true); } finally { S.floors.forEach((L, f) => { L.block = was[f]; }); }
  };
  const onFloor = (Z, o) => !o.stair && [T.FLOOR, T.DOOR].includes(Z.S.B.floors[o.f].t[cell(o)]);
  // 의식 있는 사람을 데리고 나가며 주고받는 말. 소리 없이 말풍선만 뜬다 (2026-12-27, 사용자가 정함)
  // fear, calm: 연기 속에서 번갈아, out: 건물을 나왔을 때, thanks, rest: 의료소에 닿았을 때
  const GAB = D.GAB = { fear: ['너무 무서웠어요…', '죽는 줄 알았어요…', '앞이 하나도 안 보여요…', '콜록… 아직 멀었어요?', '저 나갈 수 있는 거죠?'], calm: ['조금만 참으세요!', '제 옷 꼭 잡고 따라오세요!', '괜찮습니다! 제가 옆에 있습니다!', '천천히 숨 쉬세요! 곧 나갑니다!'], out: ['이제 살았다…', '아, 밖이다… 살았어요…'], near: ['다 나왔습니다! 조금만 더 걸으시죠!'], thanks: ['감사합니다… 정말 감사합니다…', '구해 주셔서 고맙습니다…', '이제 살았네요… 죽는 줄 알았어요…'], rest: ['고생하셨습니다! 이제 안전합니다!'] };
  const gab = (Z, n, a, b) => { const g = Z.gab = Z.gab || {}, one = (k) => { const l = GAB[k], i = g[k] === undefined ? (n.id || 0) % l.length : (g[k] + 1) % l.length; g[k] = i; return l[i]; }; Z.ev.push({ n: 'gab', o: n, who: '구조대상자', text: one(a) }, { n: 'gab', o: Z.me, who: '나', text: one(b) }); }, awake = (n) => !n.dead && n.state !== 'down';
  // 데리고 걷기 시작하고 4초 뒤, 그다음부터 16초마다 세 번까지. 건물을 나서면 한 번
  // 제 발로 뛰쳐나오는 사람이 내 눈앞을 지나며 하는 말. 소리 없이 말풍선만, 한 사람이 많아야 두 번 (2026-12-28, 사용자가 정함)
  // any: 언제든, smoke: 불난 층에 연기가 찼을 때, fire: 불이 덜 꺼졌을 때, more: 안에 사람이 남았을 때
  const FLEE = D.FLEE = { any: ['죽는 줄 알았어요!', '심장이 터질 것 같아요!', '다리가 후들거려요…', '아이고, 이게 무슨 일이야!', '소방관님, 조심하세요!', '저 이쪽으로 나가면 되죠?'], smoke: ['안에 연기가 가득해요!', '연기 때문에 앞이 안 보였어요!', '콜록콜록! 목이 따가워요!'], fire: ['불났어요! 빨리요!', '빨리 불 좀 꺼 주세요!', '타는 냄새가 엄청나요!'], more: ['안에 사람이 더 있어요!'] };
  function runaway(Z) {
    const p = Z.me, S = Z.S; if (p.stair || Z.t < (Z.fleeT || 0.6)) return; Z.fleeT = Z.t + 0.2; const n = S.npcs.find((o) => o.state === 'go' && o.f === p.f && !o.stair && !o.guide && !o.follow && !o.byCrew && !o.carried && !o.gone && !o.dead && !o.astray && !o.doubt && !(o.panic > 0) && (o.fled || 0) < 2 && !(o.fledAt > Z.t - 7) && dist(o.x, o.y, p.x, p.y) < 9 && clear(Z, p.f, p.x, p.y, o.x, o.y)); if (!n) return;
    const R = Z.fleeR = Z.fleeR || D.rng(Z.seed + 611) /* 따로 뽑는다. Z.R을 쓰면 다른 일의 순서가 바뀐다 */, foul = !Z.done && Z.fireL.smoke.some((v) => v > 0.4), l = [...FLEE.any, ...(foul ? FLEE.smoke : []), ...(Z.done ? [] : FLEE.fire), ...(S.npcs.some((o) => o.trapped && !o.gone) ? FLEE.more : [])], used = Z.fleeSaid = Z.fleeSaid || [], fresh = l.filter((t) => !used.includes(t)); if (!fresh.length) used.length = 0;
    const from = fresh.length ? fresh : l, text = from[Math.floor(R() * from.length)]; used.push(text); n.fled = (n.fled || 0) + 1; n.fledAt = Z.t; Z.fleeT = Z.t + 1.3; Z.ev.push({ n: 'flee', o: n, who: '대피하는 사람', text });
  }
  function chat(Z, dt) {
    const p = Z.me, n = p.led; if (!n || !awake(n)) { Z.gabN = null; return; } if (Z.gabN !== n) { Z.gabN = n; Z.gabT = 4; Z.gabC = 0; } if (p.stair) return;
    if (out(p)) { if (!n.gabOut) { n.gabOut = true; gab(Z, n, 'out', 'near'); } return; } if ((Z.gabT -= dt) > 0 || Z.gabC >= 3) return; Z.gabT = 16; Z.gabC++; gab(Z, n, 'fear', 'calm');
  }
  function rescue(Z, dt) {
    const S = Z.S, h = Z.hose2; S.crewT = 0; tread(Z); if ((Z.outT = (Z.outT || 0) - dt) <= 0) { Z.outT = 1.5; Z.wayOut = null; }
    Z.squads.forEach((q) => { if (!q.here && Z.t > q.at) { q.here = true; S.crew = S.crew || q.men; say(Z, '팀장', `${q.job} 도착. 네 명 들어간다.${q.job === '2팀' && !Z.out ? ' 호스 하나 더 붙인다.' : ''}`, RADIO, { soft: true }); } if (q.here) q.men.forEach((m) => { if (m.off && !m.away && (m.wait -= dt) <= 0) m.off = false; }); });
    if (Z.done) { if (h.on) { h.on = false; h.spray = 0; const o = h.o; if (!o.off && !h.nozzle) { h.nozzle = lie(Z, h.trail, o); if (o.stair) { const q = spot(o); Object.assign(h.nozzle, { f: q[0], x: q[1], y: q[2] }); } } }  }
    // 불을 덜 끈 채 관창을 두고 떠나려 하면 팀장이 붙잡는다. 사람을 업거나 데리고 가는 길이면 말하지 않는다
    if (Z.half && (Z.hands === 'hose' || Z.done)) Z.half = false;
    if (Z.half && Z.nozzle && (Z.nozzle.f !== Z.me.f || dist(Z.nozzle.x, Z.nozzle.y, Z.me.x, Z.me.y) > 2.5)) { Z.half = false; if (!busy(Z.me) && !fleeing(Z) && Z.t > (Z.said.half || 0)) { Z.said.half = Z.t + 30; const text = Z.out ? EMBER : '불씨가 남았습니다! 제대로 안 끄면 다시 붙습니다!'; buddy(Z, text, () => !fleeing(Z) && !Z.done && Z.hands !== 'hose', hush('진압 2', text, 'mate')); } }
    // 완전 진압하면 진압 3과 4가 한 조로 찾으러 간다(part). 진압 4는 다른 팀 뒷사람처럼 진압 3을 따라다니다(duo) 기절한 사람은 같이 든다. 진압 2는 내 곁에 남아 같이 든다. 그전에는 아무도 저절로 사람을 데려가지 않는다
    if (Z.done && !Z.split && Z.t > Z.done + 40) Z.split = Z.t; // 말할 틈이 없었어도 언제까지나 기다리지 않는다
    if (Z.hands === 'free' && Z.split) { const a = Z.mate2, b = Z.mate3; [a, b].filter((m) => !m.solo && !slot(m) && !m.stair).forEach((m) => Object.assign(m, { solo: true, wait: 0.4, D: null, goal: null, toN: null })); if (!b.duo && a.solo && b.solo) { a.path = [spot(a)]; Object.assign(b, { duo: true, lead: a, join: false }); } }
    const all = seekers(Z); Z.calls = Z.calls.filter(needs); all.forEach((m) => { m.moving = false; }); assist(Z); lend(Z, dt);
    if (Z.answer && Z.t > Z.answer) { Z.answer = 0; const n = Z.calls[Z.calls.length - 1], m = n && all.filter((q) => !busy(q) && !(h.on && q === h.o)).sort((a, b) => away(a, n) - away(b, n))[0]; if (m) say(Z, m.job, '그쪽으로 간다.', RADIO); else if (n) post(Z, all.length ? '지금은 다 손이 찼다. 끝나는 대로 보낸다.' : '다음 팀 도착하면 바로 보낸다.', { ok: () => Z.calls.includes(n) }); }
    all.forEach((m) => {
      if ((m.wait = (m.wait || 0) - dt) > 0) return; if (m.fan) { carryFan(Z, m, dt); return; } if (m.aid) { if (m.aid.load && m.aid.load.aide === m) return; m.aid = null; } if (m.helpTo && !busy(m)) { m.come = false; goHelp(Z, m, dt); return; } if (m.come && !busy(m)) { come(Z, m, dt); return; }
      if (m.escort) { const o = m.escort; if (o.tow) { const a = tail(m, o.path, 2, dt, 4, o); m.stair = null; m.a = D.angle(m.a + D.angle(a - m.a) * Math.min(1, dt * 8)); return; } m.escort = null; m.D = null; } if (h.on && m === h.o) { second(Z, h, dt); return; } if (!Z.done && !busy(m) && Z.pals.includes(m)) { back(Z, m, dt); return; } const o = m.lead; if (!o || m.solo && !m.duo) { seek(Z, m, dt); return; } if (!o.load && !o.tow && !m.load && !m.aid && m.f === 1 && !m.stair && (o.away || o.goal && o.goal.home && G.inYard(o))) { m.join = false; m.own = true; seek(Z, m, dt); return; } /* 쉬는 자리에서는 저마다 제자리에 선다 */ if (m.own) { m.own = false; m.goal = m.D = m.toN = null; }
      // 뒷사람: 앞사람이 한 명을 맡았으면 곁의 다른 사람을 맡고, 빈손이면 앞사람을 따라간다
      if (busy(m) || m.stair) { seek(Z, m, dt); return; } if (m.toN || (onFloor(Z, m) && !(h.on && o === h.o) && spotted(Z, m))) { m.join = false; seek(Z, m, dt); return; }
      if (!m.join) { const q = spot(o); if (!o.stair && q[0] === m.f && dist(m.x, m.y, o.x, o.y) < 2.5 && clear(Z, m.f, m.x, m.y, o.x, o.y)) m.join = true; else { m.far = (m.far || 0) - dt; if (!m.D || m.far <= 0) { m.far = 1; m.D = K.route(S, goal(o), null, true); } follow(Z, m, m.D, 3, dt); } }
    });
    all.forEach((o) => { if (o.path && !o.lead) { const q = spot(o), L = o.path, z = L[L.length - 1]; if (!z || z[0] !== q[0] || dist(z[1], z[2], q[1], q[2]) > 0.15) { L.push(q); if (L.length > 80) L.shift(); } } });
    all.forEach((m) => { if (m.join && !m.aid && (!m.solo || m.duo) && m.lead.path.length > 1) { const a = tail(m, m.lead.path, m.lead.tow ? 2 : 1.1, dt, 4, m.lead); m.a = D.angle(m.a + D.angle(a - m.a) * Math.min(1, dt * 8)); } m.low = D.lerp(m.low, !m.load && !m.aid && S.floors[m.f].smoke[cell(m)] > 0.5 ? 1 : 0, Math.min(1, dt * 3)); });
  }
  // 맡은 사람을 내보내고 나에게 돌아온다
  function back(Z, m, dt) {
    const p = Z.me; m.goal = m.toN = null; if (onFloor(Z, m) && m.f === p.f && dist(m.x, m.y, p.x, p.y) < 2.6 && clear(Z, m.f, m.x, m.y, p.x, p.y)) { m.solo = false; m.D = null; return; }
    if (!m.stair && ((m.far = (m.far || 0) - dt) <= 0 || !m.D)) { m.far = 1; m.D = K.route(Z.S, goal(p), null, true); } follow(Z, m, m.D, m.speed, dt);
  }
  // 2팀의 관창: 보이는 불을 쏘면서 방 안으로 밀고 들어간다. 한 칸만 붙들지 않고 가까운 불부터 옮겨 가며 끈다. 솜씨는 나의 반이다
  function second(Z, h, dt) {
    const o = h.o, S = Z.S, L = Z.fireL; h.used = true; const hot = (k) => L.fire[k] > 0.02 || (Z.out && L.hot[k] > 0.1); h.spray = 0; o.think = (o.think || 0) - dt; o.far = (o.far || 0) - dt;
    const go = (v) => { follow(Z, o, o.D, v, dt); S.B.floors[o.f].doors.forEach((d) => { if (d.open && dist(d.x + 0.5, d.y + 0.5, o.x, o.y) < 0.9) { prop(d); if (d === Z.door && Z.opened === undefined) Z.opened = Z.t; } }); };
    if (h.nozzle) { const q = h.nozzle; if (!o.stair && o.f === q.f && dist(o.x, o.y, q.x, q.y) < 0.9) { h.nozzle = null; o.D = null; Z.ev.push({ n: 'grab' }); return; } if (!o.D || o.far <= 0) { o.far = 1.2; o.D = K.route(S, [[q.f, Math.floor(q.x), Math.floor(q.y)]], null, true); } go(o.speed); return; } // 나와 바꾼 관창을 잡으러 간다
    if (o.think <= 0) { o.think = 0.3; const was = o.aimK; o.aim = null; o.aimK = -1; let bd = 9; if (o.f === Z.ff && !o.stair) for (let k = 0; k < N; k++) { if (!hot(k)) continue; const x = k % W + 0.5, y = (k / W | 0) + 0.5, d = dist(o.x, o.y, x, y); if (d > 7 || (o.skip2 && o.skip2[k] > Z.t)) continue; const v = d - (k === was ? 0.6 : 0); if (v < bd && clear(Z, o.f, o.x, o.y, x, y)) { bd = v; o.aim = [x, y]; o.aimK = k; } } if (o.aimK !== was) o.aimT = 0; }
    if (!o.D || o.far <= 0) { o.far = 1.2; const g = []; for (let k = 0; k < N; k++) if (hot(k)) g.push(...G.beside(S, Z.ff, k % W, k / W | 0)); o.D = K.route(S, g.length ? g : [[Z.ff, ...Z.room.doors[0]]], o.D, true); }
    if (o.aim) {
      const d = dist(o.x, o.y, ...o.aim), a0 = o.a, e = D.angle(Math.atan2(o.aim[1] - o.y, o.aim[0] - o.x) + Math.sin(Z.t * 3) * 0.12 - a0); if ((o.aimT = (o.aimT || 0) + dt) > 5) { (o.skip2 = o.skip2 || {})[o.aimK] = Z.t + 4; o.think = 0; } // 안 꺼지는 칸에 매달리지 않는다
      if (d > 2.2) go(0.9); o.a = D.angle(a0 + D.clamp(e, -3 * dt, 3 * dt)); if (Math.abs(e) < 0.6) { h.spray = 1; h.fought = (h.fought || 0) + dt; jet(Z, o, 'jet', dt, Z.fought > 4 ? E.helper : E.helper * E.alone); } // 1번 관창이 불을 치지 않으면 솜씨가 더 떨어진다
    } else go(2);
    const q = spot(o); lay(Z, h.trail, { f: q[0], x: q[1], y: q[2] }, true);
  }
  // 눈에 들어온 사람. 다른 대원이 가고 있거나 내가 막 데려가려는 사람은 뺀다
  const taken = (Z, o, n) => seekers(Z).some((q) => q !== o && q.toN === n) || (Z.target && (Z.target.n === n || Z.target.t === n) && Z.hold > 0);
  // 연기 속에서 보이는 거리(칸)
  const reach = (Z, o) => { const s = Z.S.floors[o.f].smoke[cell(o)]; return s > 0.5 ? 2.1 : s > 0.2 ? 3.6 : 6.5; };
  function spotted(Z, o) { if (o.eyeT > Z.t) return null; o.eyeT = Z.t + 0.2; const R = reach(Z, o); let best = null, bd = R; Z.S.npcs.forEach((n) => { if (n.f !== o.f || !needs(n) || (o.skip && o.skip.n === n && o.skip.t > Z.t) || taken(Z, o, n)) return; const d = dist(n.x, n.y, o.x, o.y); if (d < bd && (d < 1.6 || clear(Z, o.f, o.x, o.y, n.x, n.y))) { bd = d; best = n; } }); return best; }
  const away = (o, n) => Math.abs(o.f - n.f) * 25 + dist(o.x, o.y, n.x, n.y);
  function called(Z, o) { return Z.calls.find((n) => !taken(Z, o, n) && !(o.skip && o.skip.n === n && o.skip.t > Z.t) && seekers(Z).filter((q) => !busy(q) && !q.toN && !(Z.hose2.on && q === Z.hose2.o)).every((q) => q === o || away(o, n) <= away(q, n))); }
  function seek(Z, o, dt) {
    const S = Z.S;
    if (o.tow) { const who = o.tow.who; if (offSteps(Z, o, 0.8, dt)) return; o.tow.D = wayBack(Z, o); o.tow.dT = 9; K.tow(S, o, o.tow.fit > 0 ? dt : dt * 0.7); if (!o.tow) { who.forEach((n) => deliver(Z, n)); o.D = o.goal = null; } return; }
    if (o.load) { haul(Z, o, dt); return; }
    if (o.stair) { K.follow(S, o, o.D, o.speed, dt); return; } if (offSteps(Z, o, o.speed * 0.5, dt)) return;
    if (o.toN && (!needs(o.toN) || taken(Z, o, o.toN))) o.toN = null; if (o.toN && (o.toT += dt) > 45) { o.skip = { n: o.toN, t: Z.t + 25 }; o.toN = null; } // 길이 막힌 사람에게 매달리지 않는다
    const n = o.toN && o.toN.f !== o.f ? spotted(Z, o) || o.toN : o.toN || spotted(Z, o) || called(Z, o);
    if (n) {
      if (o.toN !== n) { o.toN = n; o.toT = 0; o.goal = null; o.D = K.route(S, G.beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), null, true); o.at = [n.x, n.y]; } else if (dist(...o.at, n.x, n.y) > 1.2) { o.at = [n.x, n.y]; o.D = K.route(S, G.beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), o.D, true); }
      const d = n.f === o.f ? dist(n.x, n.y, o.x, o.y) : 99; if (!(d < 1.4 || (n.f === o.f && o.D[o.f * N + cell(o)] === 0 && d < 2.4))) { K.follow(S, o, o.D, o.speed * (S.floors[o.f].smoke[cell(o)] > 0.5 ? 0.7 : 1), dt); return; }
      o.toN = null; const at0 = NAME[n.f]; if (n.state === 'down') { const m = seekers(Z).find((k) => k !== o && !busy(k) && !k.stair && !(Z.hose2.on && k === Z.hose2.o) && k.f === o.f && dist(k.x, k.y, o.x, o.y) < 2.6); lift(Z, o, n, m); say(Z, o.job, `${at0}, 기절한 사람 발견! ${m ? '둘이 들고 나간다!' : '한 명 더 와 줘!'}`, RADIO); } else { meet(Z, o, n); say(Z, o.job, `${at0}, 구조대상자 발견. 데리고 나간다.`, RADIO); } return;
    }
    if (!o.goal && Z.pickT !== Z.t) { Z.pickT = Z.t; next(Z, o); } if (!o.goal) return; /* 한순간에 한 명씩만 정한다. 여럿이 한꺼번에 길을 찾으면 화면이 멈칫한다 */ const g = o.goal; o.goT += dt; if (g.home && o.goT > 45 && !o.stair && extra(Z, o)) { o.goal = null; return; } /* 내려오던 길이라도 할 일이 생겼으면 돌아선다 */ const w = [o.x, o.y]; if (g.home && o.f === g.f && dist(o.x, o.y, g.x + 0.5, g.y + 0.5) < 1.6) { const r = restAt(Z, o), x = o.x, y = o.y, there = toSpot(Z, o, { x: r[0], y: r[1] }, dt * 0.8), a = there || dist(x, y, o.x, o.y) < 1e-4 ? r[2] : Math.atan2(o.y - y, o.x - x); o.a = D.angle(o.a + D.angle(a - o.a) * Math.min(1, dt * 5)); if (there && r[3] && dist(o.x, o.y, Z.me.x, Z.me.y) > 13 && !left(Z).length && !S.npcs.some(needs) /* 도울 사람이 남아 있으면 안 돌아간다 */) { o.off = o.away = true; o.goal = null; return; } if (o.goT > 45 + (there ? 0 : 6)) o.goal = null; return; } K.follow(S, o, o.D, o.speed * (S.floors[o.f].smoke[cell(o)] > 0.5 ? 0.36 : S.floors[o.f].smoke[cell(o)] > 0.2 ? 0.55 : 0.72) /* 너무 빨리 뒤지지 않게 조금 늦췄다 (2026-12-30, 사용자가 정함) */, dt);
    // 창가에 닿으면 연다
    if (g.win) { if (g.win.open) o.goal = null; else if (o.f === g.f && !o.stair && (o.D[o.f * N + cell(o)] === 0 || dist(o.x, o.y, g.x + 0.5, g.y + 0.5) < 0.6)) { /* 창가 칸에 들어서면 모서리에 섰어도 연다 */ o.a = g.win.fan ? Math.atan2(g.win.ny, g.win.nx) : Math.atan2(-g.win.ny, -g.win.nx); if ((o.look += dt) > 1.6) { openWindow(Z, g.f, g.win); o.goal = null; } } if (o.goT > 60) { g.win.bad = true; o.goal = null; } return; }
    // 방 가운데서 한 번 보고, 안 보인 구석이 남으면 거기까지 가 본다. 연기 속에서는 가까운 데만 보인다
    if (!g.home && !o.stair && o.f === g.f && S.B.floors[o.f].room[cell(o)] === g.id && (g.scan = (g.scan || 0) - dt) <= 0) { g.scan = 0.35; const R = reach(Z, o); g.rest = g.rest.filter(([x, y]) => dist(o.x, o.y, x + 0.5, y + 0.5) > R || !clear(Z, o.f, o.x, o.y, x + 0.5, y + 0.5)); }
    if (!g.home && !o.stair && (!o.moving || dist(...w, o.x, o.y) < 1e-4)) { o.look += dt; o.a += Math.sin(o.look * 2.6) * dt * 2; if (o.look > (S.floors[o.f].smoke[cell(o)] > 0.2 ? 2.1 : 1.4) * (g.pts ? 1 : 1.6) * (o.f === g.f && quiet(Z, g.f) ? E.careful : 1)) { if (o.f === g.f && g.rest.length > 1 && g.pts < 9) { g.pts++; o.look = 0; const q = g.rest.reduce((a, c) => dist(c[0], c[1], o.x, o.y) < dist(a[0], a[1], o.x, o.y) ? c : a); g.rest = g.rest.filter((c) => c !== q); o.D = K.route(S, [[g.f, q[0], q[1]]], null, true); } else { if (o.f === g.f) { Z.swept[g.key] = Z.t; if (!someone(Z, g.f, g.id)) Z.searched[g.key] = Z.t; } o.goal = null; } } } if (o.goT > 110) { Z.swept[g.key] = Z.t; o.goal = null; }
  }
  // 할 일이 끝나 앞마당으로 나온 대원이 서는 자리 [x, y, 보는 쪽]. 네 명씩 둥글게 서서 서로 본다. 먼저 나온 두 팀만 남고, 나머지는 오른쪽 끝으로 나가 화면 밖에서 차로 돌아간다. 왼쪽은 주민, 가운데 앞은 지나다니는 길이라 비워 둔다
  const HUB = [[21.1, 32.3], [26.1, 32.65]], RING = [[-0.95, -0.3, 0.35], [0.05, -0.75, 1.75], [0.95, 0.15, 3.3], [-0.15, 0.85, -1.5]], WALL = [[25.6, 28.55, 1.2], [26.75, 28.6, 2.0], [27.4, 29.35, 2.9]];
  const turned = ([x, y, a, go]) => [...turn(x, y), face(a), go];
  function restAt(Z, o) {
    if (o.rest) return o.rest; const i = Z.pals.indexOf(o); if (i >= 0) return o.rest = turned(WALL[i % 3]); const l = Z.resting = Z.resting || []; let n = l.indexOf(o.job); if (n < 0) n = l.push(o.job) - 1;
    if (n < HUB.length) { const [a, b, c] = RING[o.i % 4], [x, y] = HUB[n]; return o.rest = turned([x + a, y + b, c]); } const s = [[36.45, 28.6], [36.45, 30.0], [36.45, 31.4], [36.45, 32.8]][(o.i + n) % 4]; return o.rest = turned([s[0], s[1], 0, true]);
  }
  // 다음에 할 일. 진압 중: 조마다 정한 층 차례로 가까운 방부터. 진압 뒤: 같은 층 순서로, 그 층에서 아무도 안 맡은 가장 가까운 방이나 창문. 사람 있다는 말이 들어온 방을 먼저 본다
  const waits = (Z, o) => o.late && (Z.below.length ? !(o.plan || Z.order).includes(Z.ff) : !(Z.done && Z.t > Z.done + E.reserve));
  // 덤으로 다른 층을 확인할 때인가. 못 찾은 사람이 있으면 그 사람부터 찾는다. 아직 화점층에 못 들어가는 늦은 팀은 그동안 확인하러 다닌다
  const extra = (Z, o) => left(Z).length > 0 && Z.order.every((f) => f === Z.ff || Z.clearF[f]) && (waits(Z, o) || !Z.S.npcs.some((n) => needs(n) && !taken(Z, o, n)));
  // 화점층 아래에서 사람이 있다는 말도 없는 층. 여기서는 방마다 꼼꼼히 천천히 살피고, 한 층을 한 팀만 맡는다. 아래층이 불난 층보다 먼저 다 끝나서 어색했다 (2026-12-31, 사용자가 정함)
  const quiet = (Z, f) => f < Z.ff && !Z.tips.some((t) => t.told && t.f === f && needs(t.n));
  const theirFloor = (Z, o, f) => { if (!quiet(Z, f)) return false; const q = Z.squads.find((s) => s.men.includes(o)); return !!q && Z.squads.some((s) => s !== q && s.men.some((m) => !m.off && m.goal && !m.goal.home && !m.goal.again && m.goal.f === f)); };
  function next(Z, o) {
    const S = Z.S, D0 = K.route(S, [[o.f, Math.floor(o.x), Math.floor(o.y)]], null, true), rooms = (f, old) => { const F = S.B.floors[f]; return K.roomSpots(S, f, D0).map((q) => { const id = F.room[at(q.x, q.y)], k = key(f, id), tip = Z.tips.some((t) => t.told && t.f === f && t.room === F.rooms[id].name && needs(t.n)); return { f, x: q.x, y: q.y, key: k, d: q.d - (tip ? 40 : 0), id }; }).filter((q) => (!Z.swept[q.key] || old && Z.t - Z.swept[q.key] > 60) && !(f === Z.ff && q.id === Z.room.id && !Z.done) && !seekers(Z).some((m) => m !== o && m.goal && m.goal.key === q.key)); };
    const winL = [], go = (g) => { o.goal = g; o.D = K.route(S, [[g.f, g.x, g.y]], null, true); o.look = o.goT = 0; if (!g.home && !g.win) { const F = S.B.floors[g.f]; g.rest = G.freeCells(F, F.rooms[g.id]).filter(([x, y]) => D0[g.f * N + at(x, y)] < 1e8); g.pts = 0; } };
    if (!o.solo && o.plan && !Z.done) for (let j = o.lv; j < o.plan.length; j++) { const f = o.plan[j], l = rooms(f); if (!l.length) { if (j === o.lv) o.lv++; continue; } if (theirFloor(Z, o, f)) continue; if (!o.told && !o.i) { o.told = 1; say(Z, o.job, `${o.job}, ${f === Z.ff ? '화점층' : f === Z.ff + 1 ? '화점 상층' : NAME[f]}부터 찾는다.`, RADIO); } go(l[0]); return; }
    // 연기 찬 층의 창문. 방 하나에 한 곳만 먼저 연다
    if (Z.out) Z.wins.forEach((v, f) => v.forEach((w, i) => { const q = S.floors[f].smoke[at(w.ax, w.ay)], d = D0[f * N + at(w.ax, w.ay)], k = 'w' + f + '-' + i; if (w.open || w.bad || q < 0.12 || d > 1e8 || v.some((z) => z !== w && z.room === w.room && z.open) || seekers(Z).some((m) => m !== o && m.goal && (m.goal.key === k || (m.goal.win && m.goal.f === f && m.goal.win.room === w.room)))) return; winL.push({ f, x: w.fan ? Math.floor(w.fx) : w.ax, y: w.fan ? Math.floor(w.fy) : w.ay, key: k, win: w, d: d + 6 }); }));
    const plan = o.plan || Z.order, rank = (f) => (plan.includes(f) ? plan.indexOf(f) : 8) + (o.late && f === Z.me.f ? 9 : 0); // 늦게 온 팀은 내가 있는 층을 맨 나중으로 미룬다
    const spare = waits(Z, o); // 아직은 화점층에 끼어들지 않는다
    const l = [0, 1, 2, 3, 4, 5].filter((f) => plan.includes(f) || !(spare && f === Z.ff) && S.npcs.some((n) => n.f === f && needs(n))).filter((f) => !theirFloor(Z, o, f)).flatMap((f) => rooms(f)) /* rooms를 바로 넘기면 순번이 old로 들어간다 */.concat(winL.filter((w) => plan.includes(w.f))).sort((p, q) => rank(p.f) - rank(q.f) || p.d - q.d); if (l.length) { go(l[0]); return; }
    // 다 봤는데 아직 남은 사람이 있으면 처음부터 다시 본다. 다 나왔으면 앞마당으로 나온다
    if (!spare && S.npcs.some((n) => needs(n) && !taken(Z, o, n)) && !seekers(Z).some((m) => m.goal && !m.goal.home && !m.goal.extra /* 덤으로 확인하러 간 대원은 치지 않는다. 치면 남은 사람을 다시 찾는 일이 늦어진다 */ && (!Z.below.length || m.goal.f === Z.ff))) { let wiped = 0; Object.keys(Z.swept).forEach((k) => { if (!Z.below.some((f) => Z.clearF[f] && Math.floor(k / 100) === f)) { delete Z.swept[k]; wiped++; } }); /* 다 찾은 아래층은 다시 안 본다 */ if (Z.census && !(Z.again > Z.t)) { Z.again = Z.t + 40; say(Z, o.job, '한 바퀴 다 봤는데 아직 남았다. 다시 찾는다.', RADIO); } if (wiped) return; /* 바로 다음 순간에 새로 고른다 */ }
    // 아직 다 나오지 않았으면 앞마당에 모여 서 있지 않는다. 불난 층 위를 다 찾았으면 혹시 모르니 아래층을 찾고, 그것도 끝나면 본 지 1분 넘은 방을 다시 확인한다 (2026-12-30, 사용자가 정함)
    if (extra(Z, o)) { const pin = Z.below.length && !Z.done && plan.includes(Z.ff) /* 맨 위층 불을 맡은 조는 끌 때까지 그 층에 남는다 */, low = pin ? [] : Z.levels.filter((f) => f < Z.ff).sort((a, b) => b - a), near = (p, q) => p.d - q.d; for (const f of low) { if (theirFloor(Z, o, f)) continue; const q = rooms(f).sort(near)[0]; if (q) { if (!Z.lowSaid) { Z.lowSaid = 1; say(Z, o.job, '위층은 다 찾았다. 아래층도 확인한다.', RADIO); } q.extra = true; go(q); return; } } const all = (pin ? [Z.ff] : Z.levels.filter((f) => f !== Z.ff || !spare && Z.done)).flatMap((f) => rooms(f, true)).sort(near), q = all.find((g) => !theirFloor(Z, o, g.f)) || all[0]; if (q) { q.extra = true; q.again = !!Z.swept[q.key]; /* 다시 확인하는 것은 그 층을 맡은 것이 아니다 */ go(q); return; } }
    const r = restAt(Z, o); go({ f: 1, x: Math.floor(r[0]), y: Math.floor(r[1]), home: true, key: 'home' }); o.goT = 40;
  }

  // ---- 불 쪽 느낌: 불에서 길을 따라 잰 거리(d)와 불에서 멀어지는 쪽(x, y). 연기 흐름, 타는 소리, 느낌 말이 모두 이것을 쓴다. 닫힌 문은 6칸으로 친다
  function draft(Z) {
    if (Z.me.f !== Z.ff || !(Z.fires > 0)) { if (Z.me.f !== Z.ff || !Z.draft || Z.murk >= 1) Z.draft = null; return; } /* 불이 꺼져도 검은 연기는 식는 동안(murk) 서서히 옅어진다. 바로 지우면 연기가 한순간에 밝아져 불이 켜진 듯 보인다 */ const F = Z.S.B.floors[Z.ff], w = Z.draft || { d: new Float32Array(N), x: new Float32Array(N), y: new Float32Array(N), t: -9 }; if (Z.draft && Z.t - w.t < 1) return; w.t = Z.t; w.d.fill(999); const q = [], door = {}; F.doors.forEach((d) => { if (!d.open && !d.gone) door[at(d.x, d.y)] = 1; }); for (let k = 0; k < N; k++) if (Z.fireL.fire[k] > 0.05) { w.d[k] = 0; q.push(k); }
    const pass = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && F.t[at(X, Y)] !== T.WALL && F.t[at(X, Y)] !== T.LIFT, near = (k, go) => { const x = k % W, y = k / W | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && pass(x + i, y + j) && (!i || !j || pass(x + i, y) && pass(x, y + j))) go(at(x + i, y + j), i && j ? 1.41 : 1); };
    for (let i = 0; i < q.length; i++) near(q[i], (k, c) => { const v = w.d[q[i]] + c + (door[k] ? 6 : 0); if (v < w.d[k] - 0.01) { w.d[k] = v; q.push(k); } });
    for (let k = 0; k < N; k++) { w.x[k] = w.y[k] = 0; if (w.d[k] > 900 || !w.d[k]) continue; let c = k; for (let s = 0; s < 5; s++) { let b = c; near(c, (n) => { if (w.d[n] < w.d[b]) b = n; }); c = b; } const x = k % W - c % W, y = (k / W | 0) - (c / W | 0), l = Math.hypot(x, y) || 1; w.x[k] = x / l; w.y[k] = y / l; }
    Z.draft = w;
  }
  // 불난 층에서 오래 헤매면 느낌으로 알려 준다. 불 쪽으로 가면 세지고, 반대로 가면 약해진다. 실제로 맞는 말만 고른다
  function sense(Z) {
    const p = Z.me, w = Z.draft, q = Z.sense = Z.sense || { t: 0, was: [], next: 0, dir: 0, last: '' }; if (!w || Z.found || Z.out || !p.mask || p.stair || landing(Z, p.f, p.x, p.y)) { q.was.length = 0; return; }
    q.t += Z.t - (q.at > Z.t - 1 ? q.at : Z.t); q.at = Z.t; q.was.push([Z.t, cell(p), p.smoke]); while (q.was.length > 1 && q.was[1][0] <= Z.t - E.sense[2]) q.was.shift(); const old = q.was[0], d = w.d[cell(p)], go = w.d[old[1]] - d; if (q.t < E.sense[0] || d > 900 || Math.abs(go) < 1.8) return;
    const dir = go > 0 ? 1 : -1; if (Z.t < q.next - (dir !== q.dir ? E.sense[1] * 0.6 : 0)) return; const thick = p.smoke > 0.15, l = dir > 0 ? ['타는 냄새가 이쪽에서 강하게 난다.'] : ['타는 냄새가 약해진다. 이쪽이 아닌가?'];
    if (dir > 0) { if (thick) l.push('연기의 흐름이 빨라진다.', '연기가 이쪽에서 밀려온다.'); if (d < 16) l.push('타는 소리가 난다. 이쪽이다.'); if (d < 9) l.push('열기가 세진다. 가깝다.'); } else { l.push('타는 소리가 멀어진다.'); if (old[2] - p.smoke > 0.03) l.push('연기가 옅어진다. 이쪽이 아니다.'); else if (thick) l.push('연기의 흐름이 느려진다.'); if (d < 20) l.push('열기가 덜 느껴진다. 반대쪽인가?'); }
    const text = Z.R.pick(l.length > 1 ? l.filter((s) => s !== q.last) : l); q.last = text; q.dir = dir; q.next = Z.t + E.sense[1]; Z.ev.push({ n: 'sense', text, dir });
  }

  // ---- 지켜보기: 본 불을 도면에 적고, 할 일을 넘기고, 끝을 정한다
  // 안에 몇 명이 남았는지는 완진하고 관계인에게 물어봐야 안다(census). 그 전에는 인원을 화면에도 말에도 안 쓴다 (2026-12-26, 사용자가 정함)
  function census(Z) { if (Z.census) return; Z.census = Z.t; Z.left = left(Z).length; if (Z.left) Z.ev.push({ n: 'census', k: Z.left }); }
  // 완진 뒤 팀장이 남은 사람 수를 알려 주면, 관창수(나)가 무전으로 대답하고 곁의 대원들에게 둘씩 흩어지라고 한다. 그 말이 끝나면 흩어진다(split). 나와 진압 2, 진압 3과 4가 한 조다 (2026-12-27, 사용자가 정함)
  function part(Z) {
    const go = () => { Z.split = Z.split || Z.t; }, by = () => [Z.mate, Z.mate2, Z.mate3].every((o) => !o.solo && !busy(o) && o.f === Z.me.f && dist(o.x, o.y, Z.me.x, Z.me.y) < 7) /* 넷이 다 있을 때만. 둘을 내보내 나와 진압 2만 남았으면 흩어질 사람이 없으니 말 없이 둘이 같이 찾는다 (2026-12-27, 사용자가 정함) */, order = () => { if (Z.split || !by()) { go(); return; } say(Z, '나', PAIRS, 'me', Object.assign({ ok: () => !!Z.left && by(), done: () => { if (by()) [Z.mate2, Z.mate3].forEach((o) => Z.ev.push({ n: 'nod', o, text: '알겠습니다!' })); go(); } /* 흩어질 둘이 말풍선으로 대답한다 (2026-12-28, 사용자가 정함) */ }, hush('나', PAIRS, 'me'))); if (!Z.turns) go(); };
    say(Z, '나', '여긴 관창수. 알겠습니다!', 'me', { ...hush('나', '여긴 관창수. 알겠습니다!', 'me'), done: () => { if (Z.state === 'enter') order(); } }); if (!Z.turns) order();
  }
  // 처음 사람을 꺼내면 팀장이 연락 끊긴 신고자가 있던 자리를 알려 준다. 불을 끄는 중에 대원에게 맡긴 사람이면 불을 끈 뒤에 말한다
  function lead(Z) {
    if (Z.said.lead || Z.done && !Z.split && Z.t < Z.done + 30 /* 완진 무전의 답(못 나온 사람이 몇 명인지)을 먼저 듣는다 (2026-12-28, 사용자가 정함) */ || !(Z.mine || Z.out && Z.S.npcs.some((n) => n.asked && n.safe))) return; const can = (t) => needs(t.n) && (Z.out || t.f === Z.ff) /* 불길을 잡기 전에는 못 가는 층으로 보내지 않는다 */, q = Z.tips.find((t) => can(t) && t.n.state === 'down') || Z.tips.find(can); if (!q && !Z.out) return; Z.said.lead = 1; if (!q) return;
    const x = (q.n.x - G.YARD.left) / (W - G.YARD.left); q.told = q.cut = q.spot = true; q.side = x < 0.36 ? '왼쪽' : x > 0.64 ? '오른쪽' : '가운데'; Z.said['tip' + q.f] = 1; boss(Z, `${NAME[q.f]} ${q.side} ${q.room}에 있다던 신고자가 연락이 끊겼다. 그쪽으로 가 봐!`, () => needs(q.n));
  }
  // 처음 불난 층으로 가는 길에 1층에서 계단을 못 찾고 멀어지면 관창보조가 알려 준다. 1층 불이면 말하지 않는다 (2026-12-28, 사용자가 정함)
  // 계단마다 걸어서 가는 거리를 따로 재서, 어느 계단으로도 가까워지지 않고 다 멀어질 때만 말한다. 먼 쪽 계단으로 돌아가는 사람을 말리지 않는다
  const AWAY = 4, stairMaps = (Z) => Z.toStair || (Z.toStair = G.STAIRS.map((s) => { const F = Z.S.B.floors[1], M = new Int16Array(N).fill(-1), q = [at(...s.door)]; M[q[0]] = 0; for (let i = 0; i < q.length; i++) G.DIR.forEach(([a, b]) => { const x = q[i] % W + a, y = (q[i] / W | 0) + b, k = at(x, y); if (x >= 0 && y >= 0 && x < W && y < BH && M[k] < 0 && !F.solid[k] && (F.t[k] === T.FLOOR || F.t[k] === T.DOOR)) { M[k] = M[q[i]] + 1; q.push(k); } }); return { M, ref: 1e9, top: 0 }; }));
  function offStairs(Z) {
    const p = Z.me; if (p.f !== 1 || p.stair) Z.climbed = true; if (Z.climbed || Z.ff === 1 || !p.mask || out(p) || well(p.x, p.y) || Z.leave || Z.out || held(Z).length) return;
    let away = true; stairMaps(Z).forEach((s) => { const d = s.M[cell(p)]; if (d < 0) { away = false; return; } if (d < s.ref || d < s.top - 1) s.ref = s.top = d; /* 다시 가까워지면 거기서부터 새로 잰다 */ s.top = Math.max(s.top, d); if (d < s.ref + AWAY) away = false; });
    if (!away || Z.t < (Z.strayT || 0)) return; Z.strayT = Z.t + 9; Z.toStair.forEach((s) => { s.ref = s.top = s.M[cell(p)]; }); const text = Z.planSeen ? '주임님, 아까 도면을 보니 이쪽은 계단 방향이 아닙니다!' : '주임님, 이쪽은 계단 방향이 아닙니다!'; buddy(Z, text, () => !Z.climbed && !well(p.x, p.y) && !out(p) && !Z.leave && Z.toStair.every((s) => s.M[cell(p)] >= s.ref - 1), hush('진압 2', text, 'mate'));
  }
  // 처음 불난 층으로 가는 길에 다른 층 안으로 들어가려 하면 관창보조가 말린다. 계속 들어가면 말을 바꿔 가며 더 말린다. 불난 층에 한 번 들어간 뒤나, 눈앞에 구할 사람이 있을 때는 말하지 않는다 (2026-12-28, 사용자가 정함)
  const helpNear = (Z) => Z.S.npcs.some((n) => n.f === Z.me.f && needs(n) && (Z.calls.includes(n) || dist(n.x, n.y, Z.me.x, Z.me.y) < 6 && clear(Z, Z.me.f, Z.me.x, Z.me.y, n.x, n.y))), firstWay = (Z) => { const p = Z.me; return p.mask && p.f !== Z.ff && p.f !== 1 && !Z.inside && !Z.found && !Z.out && !Z.done && !Z.leave && !held(Z).length; };
  function otherFloor(Z) {
    const p = Z.me, w = Z.wrong = Z.wrong || { n: 0, next: 0, back: 0 }; if (!firstWay(Z) || p.stair) { w.n = 0; return; } const door = Z.target && Z.hold > 0 && Z.target.d && Z.target.d.kind === 'fire', inn = !well(p.x, p.y);
    if (!inn && !door) { if (w.n && Z.t > (w.back = w.back || Z.t) + 3) w.n = 0; return; } w.back = 0; if (Z.t < w.next || helpNear(Z)) return; const deep = Math.min(...G.STAIRS.map((s) => dist(p.x, p.y, s.door[0] + 0.5, s.door[1] + 0.5))); if (w.n === 1 && deep < 2) return; /* 문 앞에 서 있기만 하면 거듭 말하지 않는다 */
    const go = p.f < Z.ff ? '올라가시죠' : '내려가시죠', l = [`주임님, 불은 ${Z.name}입니다! 먼저 화점층 화재진압부터 해야 합니다!`, `주임님, 여기는 ${NAME[p.f]}입니다! 계단으로 돌아가서 ${Z.name}으로 ${go}!`, '주임님, 이러다 불이 더 번집니다! 여기 수색은 후착대에 맡기고 화점층으로 가시죠!'], text = l[w.n < 3 ? w.n : 1 + (w.n - 1) % 2], f = p.f;
    buddy(Z, text, () => firstWay(Z) && p.f === f && (!well(p.x, p.y) || w.n < 2), hush('진압 2', text, 'mate')); w.n++; w.next = Z.t + (w.n === 1 ? 5.5 : w.n === 2 ? 8 : 12);
  }
  function watch(Z) {
    const { S } = Z, p = Z.me, FL = Z.fireL, P = Z.per[p.f], room = Z.F.rooms[Z.F.room[cell(p)]], on = p.f === Z.ff; let fires = 0, hot = 0;
    if (on && room && room.type !== 'stair' && !out(p)) Z.inside = Z.inside || Z.t;
    Object.keys(Z.searched).forEach((k) => { if (someone(Z, Math.floor(k / 100), k % 100)) delete Z.searched[k]; }); // 나중에 그 방에서 쓰러진 사람이 있으면 표시를 거둔다
    // 방을 눈으로 훑은 만큼 찾아본 것으로 친다. 짙은 연기 속에서는 가까운 데만 보인다
    if (room && room.w && room.type !== 'stair' && !p.stair && !Z.searched[key(p.f, room.id)]) { const R = Z.murk > 0.5 ? reach(Z, p) : p.smoke > 0.6 ? 3.2 : 6.5; let a = 0, n = 0; for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) { const k = at(x, y); if (Z.F.solid[k]) continue; n++; if (!P.seen[k] && dist(p.x, p.y, x + 0.5, y + 0.5) < R && clear(Z, p.f, p.x, p.y, x + 0.5, y + 0.5)) P.seen[k] = 1; a += P.seen[k]; } if (a > n * 0.85 && !someone(Z, p.f, room.id)) { Z.searched[key(p.f, room.id)] = Z.swept[key(p.f, room.id)] = Z.t; Z.ev.push({ n: 'searched', name: room.name }); } }
    clearFloors(Z); grope(Z); stayUp(Z); offStairs(Z); otherFloor(Z);
    Z.scar = Z.scar || new Uint8Array(N); for (let k = 0; k < N; k++) { const h = FL.fire[k], g = Z.per[Z.ff].known, x = k % W + 0.5, y = (k / W | 0) + 0.5; if (h > 0.02) fires++; if (h > 0.1) Z.scar[k] = 1; if (h > 0.05 || FL.hot[k] > 0.1) { if (h <= 0.02 && FL.hot[k] > 0.1) hot++; if ([p, ...Z.pals].some((o) => !o.solo && o.f === Z.ff && dist(o.x, o.y, x, y) < 9 && clear(Z, Z.ff, o.x, o.y, x, y))) g[k] = h > 0.02 ? 1 : 0.4; } else g[k] = Math.min(g[k], FL.hot[k] > 0 ? 0.2 : 0); }
    strayEmber(Z); Z.fires = fires; Z.peak = Math.max(Z.peak || 0, fires); Z.hotLeft = hot; const see = on && Z.known.some((v, k) => v === 1 && dist(p.x, p.y, k % W + 0.5, (k / W | 0) + 0.5) < 9 && clear(Z, p.f, p.x, p.y, k % W + 0.5, (k / W | 0) + 0.5)); S.npcs.forEach((n) => { if (n.state === 'out' && n.byCrew && !n.safe && !n.carried) deliver(Z, n, n.byMe ? 'me' : ''); }); Z.left = left(Z).length;
    draft(Z); if (!see) sense(Z);
    if (see && !Z.found) { Z.found = Z.t; Z.ev.push({ n: 'found' }); Z.aimCue = !Z.br; /* 문을 열다가 보였으면 화염이 지나간 뒤에 말한다 */ }
    // 쏘라는 말은 쏠 수 있을 때만: 면체를 쓰고, 물이 온 관창을 쥐고, 건물 안에서 불이 보일 때. 1층 불은 정문 밖에서도 보여 준비도 하기 전에 쏘라고 했다 (2026-12-28, 사용자가 찾음)
    if (Z.aimCue && (Z.out || Z.fought > 0.3)) Z.aimCue = false; else if (Z.aimCue && see && p.mask && Z.wet && !Z.await && Z.hands === 'hose' && !out(p)) { Z.aimCue = false; buddy(Z, '화점 확인! 화점을 보고 쏘세요!', () => !Z.out && !(Z.fought > 0.3), { answers: true }); }
    if ((Z.inside || Z.t > 200) && !Z.out) {
      if (!Z.grown && fires > Z.start + E.warn && Z.hands === 'free' && !fleeing(Z) && p.mask && !held(Z).length) { Z.grown = Z.t; buddy(Z, '불이 번집니다! 지금 안 잡으면 이 층이 다 탑니다! 관창 잡으시죠!', () => !fleeing(Z) && Z.hands === 'free' && !held(Z).length); }
      if (!Z.said.big && fires > Z.limit * 0.6) { Z.said.big = 1; post(Z, `밖에서 봐도 ${Z.name} 불길이 커진다. 못 잡으면 철수시킨다.`, { ok: () => !Z.out && Z.fires > Z.limit * 0.5 }); }
      if (fires > Z.limit) { post(Z, `${Z.name} 전체로 번졌다! 전원 철수, 전원 철수!`); lose(Z, 'spread'); return; }
    }
    if (!Z.inside && !Z.out && Z.t > 40 && out(p) && !(Z.goMsg > Z.t) && !held(Z).length && !(p.air < E.air * 0.5)) { Z.goMsg = Z.t + 45; say(Z, '팀장', '뭐 해, 빨리 진입해! 불이 번지고 있어! 아직 준비가 덜 됐나?', 'mate', { ok: () => out(p) }); }
    if (!Z.said.plan && !Z.swaps && Z.t > 3.5 && !p.mask && !Z.planSeen) { Z.said.plan = 1; say(Z, '팀장', '여기 지휘소에 건물 도면 있다! 한번 확인하고 진입해!', 'mate', { ok: () => !Z.planSeen && !p.mask }); }
    if (!Z.said.gate && !Z.swaps && !p.mask && Z.t > (Z.planSeen ? Z.planSeen + 5 : 16)) { Z.said.gate = 1; say(Z, '팀장', '정문 앞에서 면체 쓰고 압력 확인하고 진입해! 나는 여기 지휘소에서 무전으로 지휘한다.', 'mate', { ok: () => !p.mask }); }
    if (!Z.said.line && p.mask && fy(p) < E.gate - 1.5) { Z.said.line = 1; buddy(Z, '주임님, 라이트라인 깔면서 따라가겠습니다!'); }
    if (!Z.said.alone && Z.t > 9) { Z.said.alone = 1; post(Z, '지금 들어갈 사람은 너희 네 명뿐이다. 후착대는 4분쯤 걸린다.', { ok: () => !Z.squads.some((q) => q.here) }); }
    Z.tips.forEach((q) => { if (q.told && !q.cut && q.n.state === 'down' && needs(q.n)) { q.cut = true; post(Z, `${NAME[q.f]} 신고자, 연락이 끊겼다.`, { ok: () => needs(q.n) }); } if (!q.told && !Z.br /* 문을 여는 중에는 끼어들지 않는다 */ && Z.t > q.t && Z.t > (Z.tipAt || 0) && (Z.inside ? Z.t > Z.inside + 5 : Z.t > q.t + 90)) { q.told = true; Z.tipAt = Z.t + 8; /* 들어가기 전에는 팀장 말이 몰려서, 건물에 들어간 뒤에 하나씩 전한다. 오래 안 들어가면 그냥 말한다 (2026-12-28, 사용자가 정함) */ if (needs(q.n) && q.n.state === 'down') { q.cut = true; post(Z, `${NAME[q.f]}에서 신고한 사람이 있는데 연락이 끊겼다.`, { ok: () => needs(q.n) }); } else if (needs(q.n) && !Z.said['tip' + q.f]) { Z.said['tip' + q.f] = 1; post(Z, `대피한 사람 말로는 ${NAME[q.f]}에 사람이 남아 있다.`, { ok: () => Z.tips.some((t) => t.f === q.f && needs(t.n)) }); } } });
    const gate = p.stair ? null : Z.F.doors.find((d) => d.kind === 'fire' && dist(d.x + 0.5, d.y + 0.5, p.x, p.y) < 4.5);
    staging(Z);
    if (Z.fill > 2.6 && !Z.await && !Z.said.door && !Z.inside && !Z.out && on && Z.ff !== 1 && gate) { Z.said.door = 1; if (!gate.bare && gate.open) { if (!Z.looked[gate.stair] || Z.coil.f === Z.ff) buddy(Z, '방화문이 열려 있습니다! 자세 낮추고 그대로 진입하시죠!', () => !Z.inside && !Z.out); } else boss(Z, gate.bare ? '이 층은 방화문이 없다! 물 왔으면 자세 낮추고 그대로 진입해!' : '물 도착했으면 문 온도부터 확인해! 이상 없으면 열고 진입해!', () => !Z.inside && !Z.out && !Z.br && Z.felt[gate.x + ',' + gate.y] === undefined); }
    // 불이 아직 살아 있을 때, 화점층보다 위에서, 그 문으로 정말 연기가 들어오고 있을 때 한 번만 알려 준다. 불을 껐거나 사람을 데리고 나가는 길이면 말하지 않는다
    if (gate && gate.prop && !Z.said.prop && !Z.out && p.f > Z.ff && !Z.leave && !held(Z).length && Z.L.smoke[cell(p)] > E.clean && clear(Z, p.f, p.x, p.y, gate.x + 0.5, gate.y + 0.5)) { Z.said.prop = 1; buddy(Z, `방화문을 ${PROP[gate.prop]} 받쳐 놨습니다! 이리로 연기가 다 들어옵니다!`, () => !Z.out && p.f > Z.ff); }
    if (!Z.said.wall && !Z.leave && on && Z.wet && !Z.out && Z.hands === 'hose' && !p.stair && !landing(Z, p.f, p.x, p.y)) { Z.said.wall = Z.t; report(Z, `${Z.name} 진입합니다!`, null, () => boss(Z, '알았다. 벽을 짚으면서 이동하고, 연기가 어디서 밀려오는지 보고 화점부터 찾아!', () => !Z.out && !Z.leave && !Z.found && !Z.said.shoot && !Z.hose2.fought)); } // 이미 불을 봤거나 쏘고 있으면 찾으라고 하지 않는다
    if (!Z.said.shoot && Z.found && !Z.out && on && Z.hands === 'hose' && Z.spray && Z.fought > 0.3) { Z.said.shoot = Z.tell = Z.t; } tellShot(Z);
    if (!Z.said.status && Z.inside && Z.t - Z.inside > 22 && !(Z.t - Z.said.shoot < 12) && !Z.out) { Z.said.status = 1; asked(Z); }
    if (Z.found && !Z.out && fires > 6 && Z.t - Z.found > 14 && !(Z.fought > 2) && !Z.said.push && !fleeing(Z) && Z.hands === 'hose') { Z.said.push = 1; buddy(Z, '관창 여세요! 방 안까지 물을 넣어야 꺼집니다!', () => !Z.out && !Z.spray && !fleeing(Z)); }
    if (!Z.out && fires === 0 && (Z.inside || Z.hose2.fought)) { Z.out = S.out = Z.t; for (let k = 0; k < N; k++) if (FL.fire[k] > 0) FL.fire[k] = 0; embers(Z); Z.hot0 = Math.max(1, Z.hotLeft); Z.ev.push({ n: 'out' }); Z.outSay = Z.t + 1.5; }
    if (Z.outSay && Z.t > Z.outSay) { Z.outSay = 0; if (!Z.done) { const live = () => !Z.done, answer = '알았다. 재발화 일어나지 않게 꼼꼼하게 잔화정리 실시!' /* 창문부터 열라는 말처럼 들려 뺐다 (2026-12-28, 사용자가 정함) */, next = () => { const v = out(p) && dist(p.x, p.y, ...E.chiefAt) < 12 ? 'mate' : 'radio'; say(Z, '팀장', answer, v, Object.assign({ ok: live }, hush('팀장', answer, v))); }; if (mineOut(Z)) report(Z, '불길 잡았습니다! 잔화정리 실시하겠습니다!', live, () => { Z.mop = Z.mop || Z.t; next(); }, hush('나', '여긴 관창수. 불길 잡았습니다! 잔화정리 실시하겠습니다!', 'me')); else chain(Z, '2팀', `${Z.name} 불길 잡았다. 잔화정리 하겠음.`, 'radio', live, () => { Z.mop = Z.mop || Z.t; next(); }); } } // 바로 완진이면 완진만 말한다
    if (Z.out && !Z.mop && Z.t > Z.out + 9) Z.mop = Z.t; // 말이 어쩌다 안 끝나도 잔화정리는 시작된다
    if (Z.out && !Z.done) {
      if (fires) Z.idle = 0; else if (Z.mop && Z.hotLeft <= 2) { Z.done = Z.t; for (let k = 0; k < N; k++) if (FL.hot[k] > 0) { FL.fire[k] = 0; FL.fuel[k] = 0; } Z.ev.push({ n: 'done' }); const mine = mineOut(Z); Z.doneBy = mine && Z.fought > 0 ? 'me' : Z.hose2.fought ? '2팀' : ''; const next = () => { census(Z); anew(Z, () => (Z.left ? texted('팀장', `알았다. 관계인에게 확인해 보니 건물 안에 못 나온 사람이 ${Z.left}명이다. 흩어져서 찾아! ${Z.ff ? '창문도 열고!' : fanSay(Z)}`, out(p) && dist(p.x, p.y, ...E.chiefAt) < 12 ? 'mate' : 'radio') : null), (said) => { if (said) part(Z); else Z.split = Z.split || Z.t; }); }; if (mine) report(Z, `${Z.name} 완진했습니다! 잔화 없습니다!`, null, next); else chain(Z, '2팀', `${Z.name} 완진. 잔화 없음.`, 'radio', null, next); }
      else { // 적시지 않고 두면 불씨가 다시 붙는다
        Z.idle = Z.spray || Z.hose2.spray ? 0 : (Z.idle || 0) + 0.4; if (Z.idle > 24 && Z.rekindle < 2) { const l = []; for (let k = 0; k < N; k++) if (FL.hot[k] > 0.5 && FL.fuel[k] > 0.15 && FL.wet[k] < 0.3) l.push(k); if (l.length) { const k = l[Math.floor(Z.R() * l.length)]; FL.fire[k] = 0.25; Z.rekindle++; Z.idle = 0; say(Z, '진압 2', '저기 다시 불 붙었습니다!', 'mate', { ok: () => Z.fires > 0 }); } } }
    }
    // 갇힌 사람은 살려 달라고 외친다. 벽 너머라도 가까우면 들린다. 쓰러진 사람은 소리가 없다
    if (Z.t > (Z.cryT || 6)) { const l = S.npcs.filter((n) => n.f === p.f && n.trapped && n.state === 'sleep' && !n.guide && dist(n.x, n.y, p.x, p.y) < E.hear); if (l.length && !p.stair) { const n = l[Math.floor(Z.R() * l.length)]; const weak = n.air < 30 ? 2 : n.air < 65 ? 1 : 0; Z.cryT = Z.t + 6 - weak + Z.R() * (4 - weak); Z.ev.push({ n: 'cry', o: n, weak, again: n.cried === weak, k: n.cried = weak, text: weak > 1 ? Z.R.pick(['콜록... 콜록...', '여기... 콜록...']) : weak ? Z.R.pick(['콜록, 콜록! 숨을... 못 쉬겠어요!', '콜록! 여기... 여기요!']) : n.help === 'leg' ? Z.R.pick(['여기요! 다리를 못 움직여요!', '누구 없어요? 저 못 걸어요!']) : Z.R.pick(['살려 주세요! 여기 있어요!', '여기 사람 있어요!', '연기가 들어와요! 빨리요!']) }); } else Z.cryT = Z.t + 1; }
    if (Z.done && Z.t > Z.done + 12) census(Z); lead(Z);
    if (!Z.left && Z.done && !Z.quiet) { Z.quiet = Z.t + 4; post(Z, '구조대상자 전원 구조완료. 관계인은 경종 정지 바람.'); } // 경종은 대피 신호라 검색이 끝날 때까지 울린다. 지시가 끝나면(4초) 멎는다
    if (Z.done && !Z.left) { Z.took = Z.t; Z.state = 'win'; Z.ev.push({ n: 'win' }); boss(Z, '불도 껐고 사람도 다 나왔다. 수고했다.'); }
  }
  // 어디서 준비할지 팀장이 알려 준다. 화점층 방화문이 받쳐져 있는 것은 올라가서 본 진압 2가 말하고, 연기 찬 곳에서 하려고 해도 진압 2가 말린다
  function staging(Z) {
    const p = Z.me; if (Z.coil || Z.hands !== 'hose' || !p.mask || p.stair || Z.ff === 1 || Z.out) return; const st = nearStair(p); if (!st) return; Z.stairId = st.id; let q = stage(Z, st); if (q.why === 'look' && p.f === Z.ff && !steps(Z, p) && (shutUp(Z, Z.ff, st) || Z.F.doors.some((o) => o.kind === 'fire' && o.stair === st.id && o.bare))) { Z.looked[st.id] = Z.t; q = stage(Z, st); } /* 방화문이 없거나 닫혔는데 연기가 찬 것이면 문 말 대신 아래의 '여기는 연기가 찼습니다'를 말한다 */ if (q.why === 'look') { const d = p.f === Z.ff && !steps(Z, p) && Z.F.doors.find((o) => o.kind === 'fire' && o.stair === st.id); if (!d || (Z.lookN = (Z.lookN || 0) + 1) < 3) return; /* 올라서서 문을 볼 짬을 준다 */ Z.looked[st.id] = Z.t; Z.backMsg = Z.t + 14; /* 내가 올라서자마자 멈추면 진압 2는 한 걸음 뒤 계단에 있다. 그래도 말한다 */ say(Z, '진압 2', `주임님, 방화문${d.prop ? '에 고임목이 있습니다' : '이 열려 있습니다'}! 아래층에 여유 수관을 확보하고 다시 올라오시죠!`, 'mate', { ok: () => !Z.coil && p.f === Z.ff }); return; } if (q.why === 'thin' && !Z.looked[st.id]) { const d = Z.F.doors.find((o) => o.kind === 'fire' && o.stair === st.id); if ((Z.lookN = (Z.lookN || 0) + 1) < 3) return; Z.looked[st.id] = Z.t; say(Z, '진압 2', d && !d.bare ? `주임님, 방화문${d.prop ? '에 고임목이 있습니다' : '이 열려 있습니다'}! 아직 연기가 옅으니 여기서 빨리 여유 수관 확보하시죠!` : '주임님, 아직 연기가 옅습니다! 여기서 빨리 여유 수관 확보하시죠!', 'mate', { ok: () => !Z.coil && p.f === Z.ff }); return; } const k = q.f + (q.yard ? 'y' : '') + q.why, here = atStage(Z, q), past = !here && (q.yard || (Z.ff > 1 ? p.f > q.f : p.f < q.f)); if ((here || past) && (q.yard || q.f !== Z.ff)) Z.kept[st.id] = q;
    if (here && Z.looked[st.id] && q.f !== Z.ff) return; // 보고 내려온 길이라 다시 말할 것이 없다
    if (here && q.why === 'thin') return;
    if (here && Z.ff > 1 && q.f !== Z.ff && !q.yard && !out(p)) return; // 아래층 계단 앞에서는 위 사정을 모른다. 올라가서 보고 말한다(noWater, 아래의 past) (2026-12-28, 사용자가 정함)
    if (here && Z.said.coil !== k) { Z.said.coil = k; const f0 = p.f, go = '여기서 여유 수관 확보해!'; /* 계단에 연기가 찬 것은 눈앞에서 본 진압 2가 말한다 */ if (q.f !== Z.ff && q.why === 'smoke') say(Z, '진압 2', `주임님, 계단에 연기가 찼습니다! ${Z.ff > 1 ? '올라가지' : '내려가지'} 말고 여기서 여유 수관 확보하시죠!`, 'mate', { ok: () => !Z.coil && p.f === f0 }); else if (out(p)) boss(Z, q.why === 'under' ? `지하 불이다! 내려가지 말고 ${go}` : `${Z.name}은 계단에 방화문이 없다! 올라가지 말고 ${go}`, () => !Z.coil && out(p)); else /* 안에 들어간 뒤로는 팀장이 내가 어디까지 왔는지 모른다. 곁에 있는 진압 2가 말한다 */ say(Z, '진압 2', q.f === Z.ff ? '주임님, 화점층입니다! 들어가기 전에 계단참에 여유 수관부터 확보하시죠!' : q.why === 'under' ? '지하 불입니다! 내려가지 말고 여기서 여유 수관 확보하시죠!' : `주임님, ${Z.name}은 계단에 방화문이 없습니다! 올라가지 말고 여기서 여유 수관 확보하시죠!`, 'mate', { ok: () => !Z.coil && p.f === f0 }); }
    else if (past && (q.yard || p.f === Z.ff && !steps(Z, p)) && !(Z.backMsg > Z.t)) { Z.backMsg = Z.t + 20; buddy(Z, q.yard ? '계단에 연기가 다 찼습니다. 정문 밖으로 나가서 준비하시죠!' : `여기는 연기가 찼습니다. ${stageName(q)}으로 ${Z.ff > 1 ? '내려가서' : '올라가서'} 하시죠!`, () => !Z.coil && (q.yard ? !out(p) : p.f === Z.ff)); }
  }
  // 화점층이나 그 위층이 남았는데 내가 아래층 방을 뒤지려 하면 진압 2가 말풍선으로 말린다. 지나가거나 나가는 길, 거기 있는 사람을 구하러 간 길이면 말하지 않는다 (2026-12-27, 사용자가 정함)
  function stayUp(Z) {
    if (firstWay(Z)) { Z.belowT = 0; return; } // 불난 층에 아직 안 갔으면 otherFloor가 말한다
    const p = Z.me, up = Z.order.length > 1, F = Z.F, r = !p.stair && G.roomAt(F, p.x, p.y), away = () => !Z.leave && !mine(Z) && p.f < Z.ff && Z.order.some((f) => !Z.clearF[f]) && !Z.S.npcs.some((n) => n.f === p.f && needs(n) && (Z.calls.includes(n) || Z.tips.some((q) => q.told && q.n === n) || dist(n.x, n.y, p.x, p.y) < 6 && clear(Z, p.f, p.x, p.y, n.x, n.y)));
    if (!p.mask || !r || r.type === 'hall' || r.type === 'stair' || !away()) { Z.belowT = 0; return; } if (!Z.belowT) Z.belowT = Z.t; if (Z.t < Z.belowT + 0.4 || Z.t < (Z.said.stayUp || 0)) return; Z.said.stayUp = Z.t + 40;
    buddy(Z, up ? '후착대에게 아래층 수색은 맡겨두시고 저희는 화점층과 화점 상층을 수색하시죠!' : '후착대에게 아래층 수색은 맡겨두시고 저희는 화점층을 수색하시죠!', away, { mute: true });
  }
  // 한 층의 방을 모두 찾아봤고 남은 사람도 없으면 그 층 계단 방화문에 동그라미를 그린다. 나중에 쓰러진 사람이 있으면 지운다
  function clearFloors(Z) {
    Z.S.B.floors.forEach((F, f) => { if (F.none) return; const all = F.rooms.every((r) => !r.w || r.type === 'stair' || r.type === 'hall' || Z.searched[key(f, r.id)]) && (f !== Z.ff || Z.done) && !Z.S.npcs.some((n) => n.f === f && !n.safe && !n.stair && n.state !== 'out' && (needs(n) || n.carried && !Z.clearF[f] /* 다 찾은 층을 들고 지나가는 것은 괜찮다 */)); if (all && !Z.clearF[f]) { Z.clearF[f] = Z.t; Z.ev.push({ n: 'searched', name: NAME[f], floor: true }); if (!Z.saidF[f]) { Z.saidF[f] = 1; say(Z, '검색조', `${NAME[f]} 검색 끝. ${Z.S.B.floors[f].doors.some((d) => d.kind === 'fire' && d.bare) ? '계단 출입구에 검색 완료 표시했다' : '방화문에 동그라미 표시했다'}.`, 'radio', { soft: true }); } } else if (!all) Z.clearF[f] = 0; });
  }
  // 층마다 수색이 어디까지 됐는지: { f, name, done, rest(안 본 방 수), why(방 수 대신 적을 말), up(뒤 팀이 맡은 층), who(거기서 찾는 팀), here }. 위층부터.
  // 화점층 아래는 맨 위층 불일 때(Z.below)만 찾으므로, 그 밖에는 거기에 도울 사람이 생겼거나 이미 다 본 층만 나온다
  const theirs = (Z, f) => f !== Z.ff && (Z.order.includes(f) || Z.below.includes(f)); // 뒤 팀이 맡은 층
  // 말로 늘어놓을 때: 올라가는 층은 낮은 층부터, 내려가는 층은 가까운 층부터 (2026-12-27, 사용자가 정함). 층별 칸은 건물처럼 위층이 위에 온다
  D.floorSay = (Z, l) => l.slice().sort((a, b) => (a.f < Z.ff && b.f < Z.ff ? b.f - a.f : a.f - b.f));
  D.floorLook = (Z) => Z.levels.filter((f) => f === Z.ff || theirs(Z, f) || Z.clearF[f] || Z.S.npcs.some((n) => n.f === f && needs(n)) || Z.tips.some((q) => q.told && q.f === f && needs(q.n))).sort((a, b) => b - a).map((f) => { const l = Z.S.B.floors[f].rooms.filter((r) => r.w && r.type !== 'stair' && r.type !== 'hall'), rest = l.filter((r) => !Z.searched[key(f, r.id)] || f === Z.ff && r.id === Z.room.id && !Z.done).length, done = !!Z.clearF[f], up = theirs(Z, f), on = up && !done && (l.some((r) => Z.searched[key(f, r.id)]) /* 한 방이라도 찾았으면 그 층은 수색 중이다. 대원이 잠깐 비어도 예정으로 돌아가지 않는다 (2026-12-28, 사용자가 정함) */ || [...Z.team, ...Z.pals.filter((o) => o.solo)].some((m) => !m.off && m.f === f && !m.stair && m.goal && !m.goal.home && m.goal.f === f /* 지나가기만 하는 층은 아니다 */)); /* 여러 팀이 같이 찾으니 팀 이름은 안 쓴다. 정말 그 층에 있을 때만 수색 중이다 (2026-12-27, 사용자가 정함) */ return { f, up, name: NAME[f], done, rest: done ? 0 : rest, why: done ? '' : up ? on ? '수색 중' : '수색 예정' /* '지원 필요'는 와 달라는 말로 읽힌다 (2026-12-27, 사용자가 정함) */ : rest ? '' : f === Z.ff && !Z.done ? '불 끄는 중' : Z.S.npcs.some((n) => n.f === f && n.carried && !n.safe) ? '구조 중' : '복도 확인', here: Z.me.f === f }; });
  // 앞이 안 보일 때 벽을 짚고 가다 문틀이 손에 닿으면 잠깐 보인다. 한 번 닿은 문은 가까이 있는 동안 흐리게 남는다
  function grope(Z) {
    const p = Z.me; if (steps(Z, p)) return; const F = Z.F, X = Math.floor(p.x), Y = Math.floor(p.y), blind = p.smoke > 0.15 || (p.f === Z.ff && Z.murk > 0.3 && p.smoke > 0.05), wallBy = [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => fits(X + i, Y + j) && F.t[at(X + i, Y + j)] === T.WALL && Math.abs(p.x - X - 0.5 - i) < 1.35 && Math.abs(p.y - Y - 0.5 - j) < 1.35)); if (!blind || !wallBy) return;
    F.doors.forEach((d) => { if (d.gone) return; const k = p.f + '|' + d.x + ',' + d.y, x = d.x + 0.5, y = d.y + 0.5, q = dist(p.x, p.y, x, y); if (q > E.touch || !G.DIR.some(([i, j]) => fits(d.x + i, d.y + j) && F.t[at(d.x + i, d.y + j)] !== T.WALL && dist(p.x, p.y, x + i, y + j) < q + 0.3 && clear(Z, p.f, p.x, p.y, x + i * 0.9, y + j * 0.9))) return; const was = Z.groped[k]; Z.groped[k] = Z.t; if (d.open) return; /* 열린 문은 알릴 것이 없다 */ if (was === undefined || Z.t - was > 12) Z.ev.push({ n: 'touch', d }); });
  }
  // "문이 만져진다"를 말할 때인지: 불을 끈 뒤 방을 찾아다닐 때, 닫힌 문이고 아무도 말하지 않을 때만, 한 판에 두 번 (2026-12-27, 사용자가 불 끄는 중에는 방해된다고 함)
  D.feltDoor = (Z, d, still) => { if (!Z.out || d.open || d.gone || !still || (Z.gropes || 0) >= 2) return false; Z.gropes = (Z.gropes || 0) + 1; return true; };
  // 할 일: [글, 끝났는지, 덧붙임, 머리글인지]
  // 결과창의 "내가 한 일": [무엇, 어떻게, 했는지]
  // 데리고 나온 사람이 끝내 못 깨어나도 데리고 나온 것으로 센다. 할 일이 없었던 문 온도 확인(불난 층의 닫힌 문은 온도를 봐야만 열리므로, 0번이면 문이 이미 뚫려 있던 판이다)과 공기용기 교체는 안 했다고 적지 않고 뺀다 (2026-12-28, 사용자가 정함)
  D.myWork = (Z) => {
    const mineN = Z.mine + Z.mineLost, asked = Z.S.npcs.filter((n) => n.asked && n.safe && !n.byMe).length, d = Z.did, shot = (Z.fought || 0) > 2, list = (l, none) => l.filter(([n]) => n).map(([n, t]) => t).join(', ') || none;
    return [['화재 진압', Z.done ? Z.doneBy === 'me' ? '내가 완진시켰다' : Z.doneBy ? `2팀이 완진시켰다${shot ? ' (나도 물을 쐈다)' : ''}` : '완진' : Z.out ? '불길만 잡았다' : shot ? '물을 쐈지만 못 껐다' : '못 했다', !!Z.done && (Z.doneBy !== '2팀' || shot)],
      ['구조한 사람', list([[mineN, `직접 ${mineN}명`], [asked, `대원에게 맡겨 ${asked}명`]], '없음'), mineN + asked > 0], ['환기', list([[d.win, `창문 ${d.win}곳`], [d.fan, `송풍기 ${d.fan}대`]], '안 했다'), d.win + d.fan > 0],
      d.felt && ['문 온도 확인', `${d.felt}번`, true], Z.swaps && ['공기용기 교체', `${Z.swaps}번`, true]].filter(Boolean);
  };
  // [글, 끝났는지, 덧붙임, 머리글인지, 어떻게, 그림(fire, man)]. 화면에는 지금 할 것 하나만 나온다(guide.js의 steps)
  // 사람 그림: 데리고 나온 사람과 아직 안에 있는 사람. 안에 몇 명인지는 완진하고 관계인에게 물어본 뒤에야 안다 (2026-12-28, 사용자가 정함)
  // move: 나나 다른 대원이 지금 데리고 나오는 사람(업거나 끌거나 같이 걷거나). left에는 안 넣는다
  D.headcount = (Z) => { const all = left(Z), move = all.filter((n) => n.carried || n.guide || [Z.me, ...Z.pals, ...Z.team].some((o) => !o.off && (o.load === n || o.led === n))).length; return { out: Z.saved + Z.lost, move, left: Z.census ? all.length - move : -1 }; };
  D.entryFoot = (Z) => { const on = [...new Set(Z.tips.filter((q) => q.told && needs(q.n)).map((q) => NAME[q.f]))].join(', '), nx = Z.squads.find((q) => !q.here), s = nx ? Math.max(0, Math.ceil(nx.at - Z.t)) : 0; return [/* 몇 명인지는 사람 그림(D.headcount)이 보여 준다 */ on && Z.left ? `사람 있다는 신고: ${on}` : '' /* 불난 층으로 읽히지 않게 */, nx ? `${nx.job} 도착까지 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''].filter(Boolean); };
  D.entryTodo = (Z) => {
    const p = Z.me, at0 = Math.abs(p.f - Z.ff), l = [];
    if (mine(Z) && (lastMin(Z) || tight(Z) && Z.help && Z.help.relay)) { const h = Z.help && Z.help.relay && Z.help; l.push([h ? '나가는 쪽으로 계속 옮기기' : '무전으로 대신 들 대원 부르기', false, h ? h.who ? `${h.who.job} 오는 중` : '올 대원을 기다리는 중' : '같이 나갈 공기가 모자란다', false, h ? '대원이 오면 인계하고 먼저 나간다' : 'Q를 누르고 1을 누른다', 'man']); }
    if (Z.leave && held(Z).length) l.push(['구조대상자부터 인계하기', false, p.air <= secs(60) ? '1분 안에' : '2분 안에', false, `임시응급의료소에 데려간다${Z.spare ? '. 공기용기는 그다음에 바꾼다' : ''}`, 'man']); else if (Z.leave && !Z.done || Z.leave && p.mask) l.push([Z.spare ? '정문 밖에서 공기용기 바꾸기' : '정문 밖으로 나가기', false, p.air <= secs(60) ? '1분 안에' : '2분 안에', false, Z.spare ? '공기용기 바로 옆에서 E를 누르고 있는다' : '']); else if (Z.refill && out(p) && Z.spare >= E.pair) l.push(['공기용기 바꾸기', false, '', false, '공기용기 바로 옆에서 E를 누르고 있는다']);
    // 화점층보다 아래에서 준비할 때는 수관과 물이 먼저고, 그다음에 들어간다
    // 도면을 건너뛴 사람도 계단을 찾게, 계단 밖에 있으면 두 계단이 건물 어느 쪽인지 적는다 (2026-12-27)
    const way = p.mask && p.f !== Z.ff && !p.stair && !well(p.x, p.y) ? G.STAIRS.length < 2 ? '계단은 건물 가운데 하나뿐이다' : G.STAIRS.map((s) => `계단${s.id}는 ${s.x + s.w / 2 < W / 2 ? '왼쪽' : '오른쪽'}${G.YARD.left ? '' : s.y + s.h / 2 < BH / 2 ? ' 위' : ' 아래'}`).join(', ') : '';
    const q0 = Z.coil || stage(Z), low = q0.f !== Z.ff || !!q0.yard || Z.ff === 1, go = [`${Z.name}으로 ${Z.ff > 1 ? '올라가기' : Z.ff < 1 ? '내려가기' : '들어가기'}`.replace('1층으로 들어가기', '1층 안쪽으로 들어가기'), (Z.ff === 1 ? !!Z.inside : at0 === 0) || !!Z.found && !!Z.inside, `지금 ${NAME[p.f]}`, false, p.f !== Z.ff ? way : ''], prep = [['여유 수관 확보하기', !!Z.coil, stageName(q0), false, q0.yard ? '그 자리에 서서 E를 누르고 있는다' : p.f !== q0.f && way || `${q0.f === 1 ? '계단 앞' : '계단참'}에 서서 E를 누르고 있는다`], ['호스에 물 채우기', Z.wet, Z.fill && !Z.wet ? '물 오는 중' : '', false, Z.fill ? '' : '여유 수관을 확보하면 저절로 요청한다']];
    if (!Z.done) l.push(['불 끄기', false, '', true], ...(Z.planSeen || !Z.inside && !p.mask ? [['지휘소에서 건물 도면 보기', !!Z.planSeen, '', false, '지휘소 도면 앞에서 E를 누른다']] : []), ['정문 앞에서 면체 쓰고 진입하기', p.mask, '', false, '문 앞에 서서 E를 누르고 있는다'], ...(low ? [...prep, go] : [go, ...prep]), ['불난 곳 찾기', !!Z.found, '', false, '연기가 밀려오는 쪽으로 간다', 'fire'], ['불길 잡기', !!Z.out, Z.found && !Z.out ? Z.hands === 'free' ? '관창 다시 잡아야 한다' : `타는 넓이 ${Math.round((Z.fires || 0) * D.CELL * D.CELL)}㎡` : '', false, '왼쪽 단추로 불 밑동에 끊어 쏜다', 'fire'], ['잔화정리하기', !!Z.done, Z.out && !Z.done ? `남은 자리 ${Z.hotLeft}곳` : '', false, '빨갛게 남은 자리에 다시 물을 뿌린다', 'fire']);
    // 화점층이 끝나면 남은 층으로 지원 가서 다른 팀과 같이 찾는다. 다른 팀이 맡는다고만 쓰면 안 가도 되는 것처럼 읽힌다 (2026-12-27, 사용자가 정함)
    const rest = Z.done && Z.clearF[Z.ff] && Z.left && !held(Z).length ? D.floorLook(Z).filter((q) => q.up && !q.done) : [];
    l.push(['사람 구하기', false, '', true], rest.length ? [`${Z.below.length ? '아래층으로 내려가' : '위층으로 올라가'} 계속 찾기`, false, D.floorSay(Z, rest).map((q) => `${q.name} ${q.why}`).join(', '), false, '화점층은 다 찾았다. 다른 팀과 같이 방마다 찾는다', 'man'] : [held(Z).length ? p.load && !p.load.aide ? '같이 들 대원 기다리며 끌기' : '정문 밖 구급대에 인계하기' : Z.census ? `못 나온 사람 ${Z.left}명 구하기` : '못 나온 사람 찾기', Z.done && !Z.left, Z.census ? `건물 안 구조대상자 ${Z.left}명` : '몇 명인지는 아직 모른다', false, held(Z).length ? '임시응급의료소에 데려간다' : '방에 들어가 구석까지 살핀다', 'man']); // 제보는 몇 층인지만 알려 준다. 어두워서 방 이름은 들어도 쓸 데가 없다
    [...new Set(Z.tips.filter((q) => q.told).map((q) => q.f))].forEach((f) => { const on = Z.tips.filter((q) => q.told && q.f === f && needs(q.n)), cut = on.filter((q) => q.cut).length, at1 = on.find((q) => q.spot); l.push([at1 ? `${NAME[f]} ${at1.side} ${at1.room} 찾아보기` : `${NAME[f]}에 사람 있다는 말`, !on.length, on.length > 1 ? cut === on.length ? `${cut}명 연락 끊김` : `${on.length}명${cut ? `, ${cut}명 연락 끊김` : ''}` : cut ? '연락 끊김' : '']); }); const nx = Z.squads.find((q) => !q.here); if (nx) { const s = Math.max(0, Math.ceil(nx.at - Z.t)); l.push([`${nx.job} 도착까지`, false, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`]); } return l;
  };
  // 앞마당에서 도면을 처음 봤을 때 (상황판이든 단말기든)
  D.sawPlan = (Z) => { if (Z.planSeen || !out(Z.me)) return; Z.planSeen = Z.t; if (!Z.me.mask) say(Z, '팀장', '계단 위치랑 건물 구조 눈에 익혀 둬!', 'mate', { ok: () => !Z.me.mask }); };
  D.entryTarget = target; D.pulled = pulled; D.slackLeft = (Z) => D.clamp(1 - (lenOf(Z.coil.l || Z.trail) - Z.coil.at) / Z.coil.n, 0, 1); D.stillIn = left; D.needsHelp = needs; D.roomKey = key;
})(globalThis.D = globalThis.D || {});
