// 현장 규칙(3페이즈 진압, 4페이즈 인명 구조): 지하 1층부터 5층까지 건물 전체.
// 불, 연기, 문, 사람은 경종 게임의 규칙(src/rescue)을 그대로 돌리고, 여기서는 소방대원의 일만 더한다.
// 자리 단위는 칸이다. 한 칸은 D.CELL m. 그림은 없고 규칙만 있어 화면 없이도 돈다
(function (D) {
  'use strict';
  const E = D.ENTER = {
    f: 1, stand: 2.7, low: 1.1, puff: 1.5, r: 0.24, eye: [1.6, 0.78], hose: 150, more: 50, link: 10, // 지금 있는 층, 걷는 빠르기와 기는 빠르기(칸/초), 기는 동안 공기가 닳는 배수, 몸 반지름(칸), 눈높이(m), 호스 길이(칸), 다 됐을 때 한 번에 잇는 길이(칸)와 잇는 데 걸리는 초
    air: 300, last: 300, alarm: 60, spare: 4, // 공기: 면체를 쓰고부터 5분(last초)이면 바닥난다. 4분이 지나 60바가 남으면 탈출 경보. 바꿀 공기통 수
    soak: 0.6, leak: 0.12, push: 4, // 닫힌 나무 문 틈으로 새는 정도, 불난 방 압력으로 밀려 나오는 연기(초마다)
    jet: { R: 10, wide: 0.1, power: 0.24 }, fog: { R: 5, wide: 0.5, power: 0.09 }, // 직사는 멀리 한곳에, 분무는 가까이 넓게
    base: 165, late: 0.62, // 차고를 나선 뒤 걸린 시간이 불이 자란 시간으로 바뀌는 비율
    stairs: 0.5, carry: 0.5, drag: 0.2, lead: 0.8, leg: 0.6, gate: 23.2, helper: 0.5, touch: 1.2, // 계단에서, 둘이 들 때, 혼자 끌 때, 걷는 사람을 데리고 갈 때, 부축할 때 빠르기. 면체 없이는 이 줄(y)보다 안으로 못 들어간다. 벽을 짚고 문틀을 알아채는 거리(칸)
    alone: 0.85, helper2: 0.7, life: 180, vent: 0.3, choke: 4, feed: 0.35, spread: 4.5, warn: 34, lost: 220, // helper는 2팀 관창의 솜씨, alone은 1번 관창이 불을 치지 않을 때 거기에 곱하는 값, helper2는 다른 대원이 남을 옮기는 빠르기에 곱하는 값, 연기 속에 쓰러진 사람이 버티는 초, 열린 창가에서 초마다 빠지는 연기, 갇힌 사람의 숨(100)이 초마다 줄어드는 한도. 안 끈 불은 탈 것이 남아(feed) 도착한 뒤에도 빨리 번진다(spread배). 불이 이만큼(칸) 늘면 팀장이 부르고, lost칸을 넘으면 층을 포기하고 철수한다
    swap: [19.6, 25.2], medic: [26.2, 25.2], chiefAt: [20.9, 26.2], // 1층 입구: 공기통, 구급대, 지휘대
  };
  D.CELL = 0.85; D.CEIL = 2.6;
  const G = globalThis.G, W = G.W, H = G.H, T = G.T, at = G.at, N = W * H, K = G.core, dist = G.dist, NAME = G.FLOOR_NAME;
  const SPREAD = G.C.spread;
  const say = (Z, who, text, voice) => { Z.ev.push({ n: 'say', who, text, voice: voice || 'mate' }); };
  const cell = (o) => at(Math.floor(o.x), Math.floor(o.y)), key = (f, id) => f * 100 + id, fits = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  // 불나는 층: 판마다 다르다. 지령, 운전, 현장이 같은 층을 쓴다
  const FIRE = { market: [1, 1, 1, 2, 2, 2, 3], gosi: [4, 4, 4, 3, 3, 3, 2, 2, 1] };
  D.fireFloor = (seed, id) => G.rng(seed * 7 + 501).pick(FIRE[id] || [3, 3, 3, 4, 4, 5, 5, 2, 2, 1, 0]);

  D.newEntry = function (seed, opt) {
    G.C.leakWood = E.leak; G.C.lifeTime = E.life; const o = opt || {}, house = D.HOUSES && D.HOUSES[o.place], quick = SPREAD * (house ? house.fast : 1); G.C.spread = SPREAD; const R = G.rng(seed + 77), S = house ? D.newHouse(seed % 100000 + 1, o.place) : G.newGame({ seed: seed % 100000 + 1, role: 'evac' }), ff = o.floor === undefined || o.floor === null ? D.fireFloor(seed, o.place) : o.floor, F = S.B.floors[ff];
    S.viol = []; S.lock = null; S.alarm.bell = S.alarm.cast = true; S.scene = ['calm']; S.doorShut = false; S.floors.forEach((L) => L.block.fill(0)); S.B.floors.forEach((q) => q.doors.forEach((d) => { d.open = d.propped = false; }));
    const room = o.room || R.pick(F.plan.fires); S.origin = [ff, room]; const r = F.rooms.find((q) => q.name === room), door = G.doorAt(S, ff, ...r.doors[0]);
    const tips = victims(S, ff, room, R);
    // 문이 열린 채 달아난 방과, 누가 나오며 문을 닫아 둔 방. 닫힌 문은 뜨겁고, 열면 불길이 밀려 나온다
    const closed = o.closed !== undefined ? o.closed : R() < 0.6, until = D.clamp(E.base + (o.late === undefined ? 100 : o.late) * E.late, 170, 330);
    G.sleep(S); S.ev.length = S.msg.length = 0; S.p.f = 1; S.p.x = 22.5; S.p.y = 26; S.p.smoke = 0;
    const hall = () => { const L = S.floors[ff]; let a = 0, n = 0; for (let k = 0; k < N; k++) if (F.room[k] === 0 && F.t[k] === T.FLOOR) { a += L.smoke[k]; n++; } return a / n; }; let shut = false;
    // 불난 층에서 불과 떨어진 방에 갇힌 한 명은 문을 닫고 버티고 있다. 소리 나는 방이 판마다 하나쯤 있게 한다
    const calm = S.npcs.find((n) => n.f === ff && n.trapped && Math.hypot(Math.max(r.x - n.x, n.x - r.x - r.w, 0), Math.max(r.y - n.y, n.y - r.y - r.h, 0)) >= 4), nook = calm && F.rooms[F.room[cell(calm)]], hush = () => { if (!nook) return; (nook.doors || []).forEach(([x, y]) => { const d = G.doorAt(S, ff, x, y); if (d && !d.gone) d.open = d.force = false; }); for (let y = nook.y; y < nook.y + nook.h; y++) for (let x = nook.x; x < nook.x + nook.w; x++) { const k = at(x, y); S.floors[ff].smoke[k] = Math.min(S.floors[ff].smoke[k], 0.25); } if (calm.state === 'sleep') calm.air = Math.max(calm.air, 60); };
    while (S.nt < until) { world(S); K.npcStep(S, 0.1); K.swing(S, 0.1); hush(); if (closed && !shut && !door.gone && (hall() > 0.75 || S.nt > until - 35)) { shut = true; door.open = door.force = false; } if (shut) { door.burn = 0; if (door.gone) break; press(S, ff, r, door, 0.1); } }
    S.power = false; S.ev.length = S.msg.length = 0; faint(S, ff, r, R); hushed(S, ff, r); S.npcs.forEach((n) => { if (n.state === 'down') n.life = D.clamp(1.45 - S.floors[n.f].smoke[cell(n)] * 0.3, 0.7, 1.45) + R() * 0.2 - 0.1; });
    const per = S.floors.map(() => ({ temp: new Float32Array(N), tnext: new Float32Array(N), lift: new Float32Array(N), lnext: new Float32Array(N), char: new Uint8Array(N), known: new Float32Array(N), open: new Uint8Array(N), seen: new Uint8Array(N) }));
    const Z = { seed, S, ff, name: NAME[ff], room: r, door, closedAt: shut, per, state: 'enter', t: 0, ev: [], hold: 0, target: null, lock: false, wet: false, fill: 0, spray: 0, water: 0, burst: 0, steam: [], felt: {}, searched: {}, saved: 0, mine: 0, lost: 0, jetT: 0, acc: 0, slow: 0, start: 0, found: 0, out: 0, done: 0, rekindle: 0, late: until, R, alarm: true, said: {}, hands: 'hose', nozzle: null, hoseMax: E.hose, link: 0, swept: {}, spare: E.spare, swaps: 0, tips, calls: [], top: 0, nt0: S.nt, spread0: quick, limit: (house && house.lost) || E.lost, place: house ? o.place : 'villa', levels: S.B.floors.map((q, i) => i).filter((i) => !S.B.floors[i].none) };
    // 화면과 도면은 늘 내가 있는 층을 본다
    const here = (n, get) => Object.defineProperty(Z, n, { get }); here('F', () => S.B.floors[Z.me.f]); here('L', () => S.floors[Z.me.f]); ['temp', 'lift', 'char', 'known', 'open'].forEach((n) => here(n, () => per[Z.me.f][n]));
    Z.fireF = F; Z.fireL = S.floors[ff]; Z.start = Z.fireL.fire.reduce((n, h) => n + (h > 0.05 ? 1 : 0), 0);
    Z.me = { f: 1, x: 23, y: 24.2, a: -Math.PI / 2, pitch: 0, low: 0, crouch: false, v: 0, vx: 0, vy: 0, step: 0, air: E.air, heat: 0, hot: 0, smoke: 0, mask: false, stair: null, led: null, load: null }; E.f = 1;
    Z.trail = []; for (let y = 27.4; y > 24.2; y -= 0.2) Z.trail.push([1, 23, y]); Z.walk = Z.trail.map((q) => q.slice());
    // 관창수인 내가 1번으로 맨 앞이다. 진압 2와 3은 내 뒤에서 호스를 잡는다. led는 보조마스크를 씌워 데려가는 사람, load는 옮기는 사람(aide는 같이 드는 대원), aid는 내가 거드는 대원
    const man = (job, x, y) => ({ job, f: 1, x, y, a: -Math.PI / 2, step: 0, low: 0, moving: false, speed: 2.6, led: null, load: null, solo: false }); Z.mate = man('진압 2', 23.1, 25.4); Z.mate2 = man('진압 3', 23, 26.4); Z.chief = man('팀장', ...E.chiefAt); Z.pals = [Z.mate, Z.mate2]; // 팀장은 1층 입구에 남아 무전으로 지휘한다
    // 우리가 1팀. 나머지 다섯 팀은 네 명씩 차례로 도착한다. 두 명이 한 조로 움직인다(lead가 앞사람)
    // 수색 순서: 화점층이 1순위, 바로 위층이 2순위. 그다음은 더 위층, 끝으로 아래층
    Z.order = [ff, ...[1, 2, 3, 4, 5].map((i) => ff + i), ...[1, 2, 3, 4, 5].map((i) => ff - i)].filter((f) => Z.levels.includes(f));
    Z.squads = [['구조대', 120], ['2팀', 155], ['3팀', 190], ['4팀', 225], ['5팀', 260]].map(([job, at0]) => {
      const men = [0, 1, 2, 3].map((i) => Object.assign(man(job, 22.5 + i % 2, 26.4), { i, off: true, wait: i * 0.7, path: [], lv: 0, plan: Z.order, join: i % 2 === 1 })); men[1].lead = men[0]; men[3].lead = men[2]; return { job, at: at0, here: false, men }; });
    Z.team = Z.squads.flatMap((q) => q.men); Z.hose2 = { o: Z.squads[1].men[0], on: true, spray: 0, trail: [[1, 22.5, 27.4]], nozzle: null }; S.crewT = 0; S.crewSaved = 0; Z.murk = 0; Z.clearF = {}; Z.saidF = {}; Z.groped = {}; Z.wins = S.B.floors.map((q) => windows(q));
    for (let k = 0; k < N; k++) if (Z.fireL.hot[k] > 0.02) per[ff].char[k] = 1; for (let i = 0; i < 120; i++) heatStep(Z, ff); gaps(Z, 1); Z.left = left(Z).length; return Z;
  };
  // 연기는 경종 규칙대로 흐르지만, 소방대가 왔다고 저절로 사라지지는 않는다. 창문을 열어야 빠진다
  function world(S) { const o = S.out, c = S.crew; S.out = 0; S.crew = null; K.world(S, 0.1); S.out = o; S.crew = c; S.floors.forEach((L) => { const a = L.smoke; for (let k = 0; k < N; k++) if (a[k] > 0.1) a[k] *= 1.0005; }); }
  // 물을 맞지 않은 불은 사그라들지 않고 옆으로 번진다. 천장 밑 열기로 가구와 바닥재가 차례로 붙는다. 물로 거의 잡은 불은 남은 것만 타고 만다
  function feed(Z) { const L = Z.fireL, base = Z.spread0; if (Z.out || (Z.fires < 7 && Z.fought > 4)) { G.C.spread = base; if (!Z.out) for (let k = 0; k < N; k++) if (L.fire[k] > 0) L.fuel[k] = Math.max(0, L.fuel[k] - 0.002); return; } for (let k = 0; k < N; k++) if (L.fire[k] > 0.1 && L.wet[k] < 0.2 && L.fuel[k] < E.feed) L.fuel[k] = E.feed; G.C.spread = base * E.spread; }
  // 바깥벽 창문. 지하에는 창문이 없어 계단 문 앞에 송풍기를 놓는다
  function windows(F) {
    const l = [], open = (x, y) => F.t[at(x, y)] === T.FLOOR && !F.solid[at(x, y)], add = (x, y, nx, ny) => { const ax = x + nx, ay = y + ny, r = F.rooms[F.room[at(ax, ay)]]; if (!r || r.type === 'stair' || F.t[at(x, y)] !== T.WALL || !open(ax, ay) || [...F.exits.map(([a, b]) => ({ x: a, y: b })), ...F.hydrants, ...F.ext, ...F.descent].some((d) => dist(d.x, d.y, x, y) < 2) || l.some((w) => dist(w.x, w.y, x, y) < 4.5)) return; l.push({ x, y, nx, ny, ax, ay, room: r.id, open: false }); };
    if (!F.f) { F.doors.forEach((d) => { if (d.kind !== 'fire') return; const q = G.DIR.map(([i, j]) => [d.x + i, d.y + j, i, j]).find(([a, b]) => open(a, b) && F.room[at(a, b)] === 0); if (q) l.push({ x: d.x, y: d.y, nx: q[2], ny: q[3], ax: q[0], ay: q[1], room: 0, fan: true, open: false }); }); return l; }
    for (let y = 1; y < H - 1; y++) { add(0, y, 1, 0); add(W - 1, y, -1, 0); } for (let x = 1; x < W - 1; x++) { add(x, 0, 0, 1); add(x, H - 1, 0, -1); } return l;
  }
  // 창문을 열면 그 방 문도 받쳐 둔다. 복도 연기가 그쪽으로 천천히 빠진다
  function openWindow(Z, f, w, who) {
    w.open = true; Z.vents = (Z.vents || 0) + 1; const F = Z.S.B.floors[f]; (F.rooms[w.room].doors || []).forEach(([x, y]) => { const d = G.doorAt(Z.S, f, x, y); if (d) prop(d); }); if (f === Z.me.f) Z.ev.push({ n: 'door' });
    if (who || !Z.said.vent) { if (!who) return; if (who === '나') report(Z, `${NAME[f]} ${w.fan ? '송풍기 켰다' : '창문 열었다'}. 연기 뺀다.`); else if (!Z.said.vent) say(Z, who, `${NAME[f]} ${w.fan ? '송풍기 켰다' : '창문 열었다'}. 연기 빠지는 데 좀 걸린다.`, 'radio'); Z.said.vent = 1; }
  }
  function vent(Z, dt) { Z.wins.forEach((l, f) => { const L = Z.S.floors[f], F = Z.S.B.floors[f]; l.forEach((w) => { if (!w.open) return; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = w.ax + i, y = w.ay + j, d = Math.hypot(i, j); if (!fits(x, y) || d > 3 || F.room[at(x, y)] !== w.room) continue; L.smoke[at(x, y)] *= 1 - E.vent * (1 - d / 4) * dt; } }); }); }
  // 소리 없이 기절한 사람. 도착했을 때 이미 쓰러져 있다. 불난 층에 둘, 다른 층에 하나나 둘. 살려 달라는 말도, 들어온 정보도 없다
  function faint(S, ff, room, R) {
    const kept = new Set(S.npcs.filter((n) => n.trapped && n.state === 'sleep').map((n) => n.f * 100 + S.B.floors[n.f].room[cell(n)])), used = [], put = (n, f, hall) => { const F = S.B.floors[f], L = S.floors[f], c = []; for (let k = 0; k < N; k++) { const x = k % W, y = k / W | 0, r = F.rooms[F.room[k]]; if (F.t[k] !== T.FLOOR || F.solid[k] || !r || r.type === 'stair' || L.fire[k] > 0 || (f === ff && F.room[k] === room.id) || kept.has(f * 100 + F.room[k]) || (hall ? r.type !== 'hall' : r.type === 'hall')) continue; if (f === ff && dist(x, y, room.x + room.w / 2, room.y + room.h / 2) < 6) continue; if (f === 1 && y > 18 && r.type === 'hall') continue; if (used.some((q) => q[0] === f && dist(q[1], q[2], x, y) < 5)) continue; c.push([x, y]); }
      if (!c.length) return; const [x, y] = R.pick(c); used.push([f, x, y]); Object.assign(n, { f, x: x + 0.5, y: y + 0.5, a: R() * 6.28, state: 'down', fell: true, faint: true, key: true, lost: false, life: 1, dead: false, gone: false, carried: false, guide: null, air: 0, panic: 0, halt: 0, help: null, stair: null, trapped: false, awake: false, astray: null, doubt: null, flee: null, follow: false, room: F.rooms[F.room[at(x, y)]].name, downAt: { f, x: x + 0.5, y: y + 0.5 } }); };
    const l = R.shuffle(S.npcs.filter((n) => !n.key && !n.carried)), other = R.shuffle([0, 1, 2, 3, 4, 5].filter((f) => !S.B.floors[f].none && f !== ff && Math.abs(f - ff) < 3)); if (l[0]) put(l[0], ff, R() < 0.5); if (l[1]) put(l[1], ff, false); if (l[2]) put(l[2], other[0], false); if (l[3] && R() < 0.5) put(l[3], other[1], R() < 0.4); S.npcs.forEach((n) => { if (n.state === 'down') { n.life = 1; n.dead = false; } }); // hushed가 연기에 맞춰 다시 정한다
  }
  // 불난 방에서 가깝거나 연기가 들어온 방인데 문이 열려 있으면, 도착했을 때 벌써 기절해 있다. 소리치는 사람은 닫힌 문이 연기를 막아 준 방에만 남는다
  const ajar = (S, f, r) => (r.doors || []).map(([x, y]) => G.doorAt(S, f, x, y)).filter((d) => d && (d.open || d.gone));
  function hushed(S, ff, room) {
    const F = S.B.floors[ff], L = S.floors[ff]; S.npcs.forEach((n) => {
      if (n.f !== ff || !n.key || n.stair) return; const r = F.rooms[F.room[cell(n)]]; if (!r || r.type === 'hall' || r.type === 'stair') return;
      if (n.state === 'down') { (r.doors || []).forEach(([x, y]) => { const d = G.doorAt(S, ff, x, y); if (d) prop(d); }); let s = 0; ajar(S, ff, r).forEach((d) => G.DIR.forEach(([i, j]) => { const k = at(d.x + i, d.y + j); if (F.t[k] === T.FLOOR && F.room[k] !== r.id) s = Math.max(s, L.smoke[k]); })); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = at(x, y); if (F.t[k] === T.FLOOR) L.smoke[k] = Math.max(L.smoke[k], s * 0.7); } return; }
      const gap = Math.hypot(Math.max(room.x - n.x, n.x - room.x - room.w, 0), Math.max(room.y - n.y, n.y - room.y - room.h, 0));
      if (n.trapped && ajar(S, ff, r).length && (gap < 8 || L.smoke[cell(n)] > 0.1)) Object.assign(n, { state: 'down', fell: true, faint: true, life: 1, dead: false, air: 0, panic: 0, halt: 0, help: null, trapped: false, awake: false, downAt: { f: n.f, x: n.x, y: n.y } });
    });
  }
  // 못 나올 사람을 미리 정한다. 갇혀서 소리치는 사람, 다쳐서 못 걷는 사람. 소리 없이 기절한 사람은 faint가 더한다
  function victims(S, ff, room, R) {
    const far = (n) => n.room !== room, on = R.shuffle(S.npcs.filter((n) => n.f === ff && far(n))), over = R.shuffle(S.npcs.filter((n) => n.f > Math.max(1, ff))), low = R.shuffle(S.npcs.filter((n) => n.f !== ff && n.f > 1 && n.f < ff)), a = on.slice(0, 2), list = a.concat(over.concat(low).slice(0, 4 - a.length)); if (list.length < 4) list.push(...on.slice(2, 6 - list.length));
    list.forEach((n, i) => { n.lost = false; n.key = true; n.state = 'sleep'; n.trapped = n.deep = n.awake = n.hid = true; n.help = i === 1 ? 'leg' : 'smoke'; if (i === 1) n.speed = 1.1; });
    return R.shuffle(list).slice(0, 2).map((n, i) => ({ n, f: n.f, room: n.room, t: i ? 34 : 4 }));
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
  D.degrees = (v) => Math.round(24 + 560 * Math.min(1.5, v));
  // 문 너머의 열
  const doorHeat = D.doorHeat = (Z, d) => { let m = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = d.x + i, Y = d.y + j; if (!fits(X, Y)) continue; const k = at(X, Y); m = Math.max(m, Z.L.fire[k] * 0.9, Z.temp[k] * 0.55); } return m; };

  // ---- 지나갈 수 있는지. 계단 칸은 나와 나를 바짝 따르는 사람만 밟는다. 올라가는 쪽과 내려가는 쪽 사이는 난간이 막는다(foot)
  const flight = (Z, f, x, y) => { const t = fits(x, y) ? Z.S.B.floors[f].t[at(x, y)] : 0; return t === T.UP || t === T.DOWN ? t : 0; };
  const steps = D.onSteps = (Z, o) => (o.stair ? 0 : flight(Z, o.f, Math.floor(o.x), Math.floor(o.y))), well = (x, y) => G.STAIRS.find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  const wall = (Z, f, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return !fits(X, Y) || Z.S.B.floors[f].t[at(X, Y)] === T.EXIT || G.solidAt(Z.S, f, X, Y); }, blocked = (Z, f, x, y) => wall(Z, f, x, y) || !!flight(Z, f, Math.floor(x), Math.floor(y));
  const free = (Z, f, x, y, r) => !(blocked(Z, f, x - r, y - r) || blocked(Z, f, x + r, y - r) || blocked(Z, f, x - r, y + r) || blocked(Z, f, x + r, y + r));
  const foot = D.floorFree = (Z, f, x, y, r) => { let m = 0; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { if (wall(Z, f, x + a, y + b)) return false; const t = flight(Z, f, Math.floor(x + a), Math.floor(y + b)); if (t && m && t !== m) return false; m = t || m; } return true; };
  // 불까지 보이는지: 가구는 가리지 않고 벽과 닫힌 문만 가린다
  const clear = (Z, f, x, y, X, Y) => { const d = dist(x, y, X, Y); return d < 1 || G.ray(Z.S, f, x, y, Math.atan2(Y - y, X - x), d, 0).d >= d - 0.7; };
  const L0 = (Z) => (Z.trail.length - 1) * 0.2;

  // ---- 못 나온 사람
  const left = (Z) => Z.S.npcs.filter((n) => !n.safe && (n.state !== 'out' || n.carried));
  const needs = (n) => !n.guide && !n.gone && !n.carried && !n.stair && n.state !== 'out' && (n.state === 'down' || n.state === 'sleep' || n.panic > 0 || !!n.flee || !!n.doubt || n.help === 'leg');
  function deliver(Z, n, by) { if (n.aide) { n.aide.aid = null; n.aide = null; } Z.last = n; n.safe = n.gone = true; n.carried = n.mine = false; n.guide = null; n.state = 'out'; if (n.dead) Z.lost++; else { Z.saved++; if (by === 'me') Z.mine++; } }

  // ---- 우리 조(나, 진압 2, 진압 3). 걷는 사람은 대원 한 명이 한 명씩, 기절한 사람은 둘이 든다. 불을 다 끄면 진압 2와 3은 따로 다닌다(solo)
  const slot = (o) => o.led || o.load || o.aid, crew3 = (Z) => [Z.me, ...Z.pals].filter((o) => !o.solo), held = D.heldBy = (Z) => crew3(Z).map((o) => o.led || o.load).filter(Boolean);
  const nearMe = (Z, o) => !slot(o) && (o === Z.me || (o.f === Z.me.f && !Z.me.stair && dist(o.x, o.y, Z.me.x, Z.me.y) < 7)), freeHand = (Z) => crew3(Z).find((o) => nearMe(Z, o));
  // 기절한 사람 하나를 둘이 든다. 앞사람(o)이 길을 잡고, 거드는 대원(m)은 뒤를 든다
  function lift(Z, o, n, m) { o.load = n; n.carried = n.gone = true; n.mine = false; n.foundT = Z.t; n.hood = true; n.aide = null; o.lane = [[n.f, n.x, n.y], [o.f, o.x, o.y]]; if (m) join(Z, o, m); }
  function join(Z, o, m) { o.load.aide = m; m.aid = o; m.join = false; m.goal = m.toN = m.helpTo = null; m.D = null; }
  function setDown(Z, o) { const n = o.load; if (!n) return; if (n.aide) { n.aide.aid = null; n.aide = null; } o.load = null; n.carried = n.gone = false; n.stair = null; if (n.f !== o.f || steps(Z, n)) Object.assign(n, { f: o.f, x: o.x, y: o.y }); }
  const canTake = D.canTake = (Z) => Z.hands === 'free' && !Z.done && !Z.me.stair && !held(Z).length && Z.nozzle.f === Z.me.f && dist(Z.me.x, Z.me.y, Z.nozzle.x, Z.nozzle.y) < 1.5;
  const canTrade = D.canTrade = (Z) => { const p = Z.me, h = Z.hose2, o = h.o; return Z.hands === 'free' && !Z.done && !p.stair && !slot(p) && !held(Z).length && h.on && h.used && !h.nozzle && !o.off && !o.stair && o.f === p.f && dist(o.x, o.y, p.x, p.y) < 1.7 && clear(Z, p.f, p.x, p.y, o.x, o.y); };

  // ---- 지금 앞에 있는 할 일
  const atGate = (p) => p.f === 1 && !p.stair && p.y > 24.8 && p.x > 21.2 && p.x < 26.4;
  function target(Z) {
    const p = Z.me, S = Z.S; if (Z.state !== 'enter' || steps(Z, p)) return null; const fireFloor = p.f === Z.ff;
    if (!p.mask) return { id: 'mask', name: '면체 쓰고 진입하기', hold: 1.3 };
    if (fireFloor && Z.hands === 'hose' && !Z.wet && !Z.fill) return { id: 'charge', name: '물 보내 달라고 무전하기', hold: 0.6 };
    let best = null, bd = 9; const see = (x, y, max) => { const d = dist(p.x, p.y, x, y); return d < max && Math.abs(D.angle(Math.atan2(y - p.y, x - p.x) - p.a)) < (d < 0.8 ? 1.3 : 0.7) ? d : 9; };
    Z.F.doors.forEach((d) => { if (d.open || d.gone) return; const q = see(d.x + 0.5, d.y + 0.5, 1.75); if (q < bd) { bd = q; best = fireFloor && !Z.out && Z.felt[d.x + ',' + d.y] === undefined ? { id: 'feel', d, name: '문 온도 확인하기', hold: 0.55 } : { id: 'open', d, name: '문 열기', hold: fireFloor ? 0.45 : 0.25 }; } });
    const by = freeHand(Z), send = Z.hands === 'hose' ? Z.pals.filter((o) => !o.solo && nearMe(Z, o)) : []; S.npcs.forEach((n) => {
      if (n.f !== p.f || !needs(n)) return; const q = see(n.x, n.y, 1.9); if (q >= bd || !clear(Z, p.f, p.x, p.y, n.x, n.y)) return; bd = q; const down = n.state === 'down';
      // 관창을 쥐고 있으면 나는 그대로 있고, 뒤의 진압 2와 3이 데리고 나간다
      if (send.length) { best = { id: 'send', n, men: send, name: `${send.map((o) => o.job).join(', ')}에게 맡겨 ${down ? '들고' : n.help === 'leg' ? '부축해서' : '데리고'} 나가게 하기`, hold: 0.8 }; return; }
      if (!by || (down && by !== p)) { best = { id: 'full', n, none: true, name: `${p.load ? '이미 한 명 옮기는 중이다' : '이미 한 명 맡았다'}. Q로 다른 대원 부르기`, hold: 1e9 }; return; }
      const h = (Z.hands === 'hose' ? '관창 내려놓고 ' : '') + (by === p ? '' : by.job + (by === Z.mate ? '가 ' : '이 ')), two = down && crew3(Z).some((o) => o !== p && nearMe(Z, o)); best = down ? { id: 'lift', n, by, name: h + (two ? '기절한 사람 둘이 들고 나가기' : '기절한 사람 혼자 끌고 가기 (느리다)'), hold: 1.2 } : { id: 'hood', n, by, name: h + (n.help === 'leg' ? '면체 씌워 부축해서 나가기' : '면체 씌워 데리고 나가기'), hold: 1.2 };
    });
    // 다른 대원이 혼자 끌고 있으면 같이 든다
    if (!slot(p)) seekers(Z).forEach((o) => { const n = o.load; if (!n || n.aide || o.f !== p.f || o.stair) return; const q = Math.min(see(n.x, n.y, 2), see(o.x, o.y, 2)); if (q < bd) { bd = q; best = { id: 'join', o, n, name: (Z.hands === 'hose' ? '관창 내려놓고 ' : '') + '같이 들기', hold: 0.5 }; } });
    // 정문 앞에서도 바로 간다. 문 밖으로 걸어 나가려 하면 저절로 갈기 시작한다(stepEntry). 남은 통이 없으면 다음 팀에 넘기고 나간다
    const gate = atGate(p); if (!best && p.f === 1 && p.air < E.air * 0.85 && (gate || dist(p.x, p.y, ...E.swap) < 2.1)) { if (Z.spare > 0) best = { id: 'swap', name: `새 공기통으로 바꾸기 (${Z.spare}개 남음)`, hold: 2.4 }; else if (gate) best = { id: 'quit', name: '밖으로 나가 다른 팀에 넘기기', hold: 1.6 }; }
    if (!best && Z.out) Z.wins[p.f].forEach((w) => { if (!w.open && dist(p.x, p.y, w.ax + 0.5, w.ay + 0.5) < 1.3 && (Z.L.smoke[at(w.ax, w.ay)] > 0.04 || p.smoke > 0.04) && Math.abs(D.angle(Math.atan2(w.y + 0.5 - p.y, w.x + 0.5 - p.x) - p.a)) < 1) best = { id: 'window', w, name: w.fan ? '송풍기 켜기' : '창문 열기', hold: 1 }; });
    if (!best && canTake(Z)) best = { id: 'take', name: '관창 다시 잡기', hold: 0.4 };
    if (!best && canTrade(Z)) best = { id: 'trade', name: '2팀 관창 넘겨받기', hold: 0.5 };
    return best;
  }
  // 우리 조가 한 일을 다른 팀처럼 무전으로 알린다
  const report = (Z, text) => say(Z, '1팀', text, 'radio');
  function act(Z, q) {
    const p = Z.me, d = q.d;
    if (q.id === 'mask') { p.mask = true; Z.ev.push({ n: 'mask' }); say(Z, '팀장', '면체 확인. 압력 300바. 진입!'); return; }
    if (q.id === 'charge') { Z.fill = 0.01; say(Z, '나', '송현펌프, 방수 개시!', 'me'); return; }
    if (q.id === 'feel') { const h = doorHeat(Z, d); Z.felt[d.x + ',' + d.y] = h; Z.ev.push({ n: 'feel', hot: h > 0.25 }); if (d.kind === 'fire') boss(Z, `문 표면 ${h > 0.25 ? '뜨겁다' : '미지근하다'}. 열어도 된다. 자세 낮추고, 문 옆으로 비켜서 열어.`); else boss(Z, h > 0.25 ? '문이 뜨겁다. 바로 안쪽이 불이야. 낮게 붙어서, 물 준비하고 열어!' : h > 0.08 ? '미지근해. 안쪽에 연기는 찼을 거야.' : '차갑다. 불난 방은 아니야. 사람 있는지 보자.'); return; }
    if (q.id === 'open') {
      prop(d); const h = p.f === Z.ff ? doorHeat(Z, d) : 0; Z.ev.push({ n: 'door', hot: h > 0.25 }); if (d === Z.door) Z.opened = Z.t;
      if (h > 0.25 && d.kind !== 'fire') { Z.burst = 1; Z.burstAt = d; for (let i = 0; i < 6; i++) heatStep(Z, p.f); if (p.crouch) { p.heat = Math.min(0.75, p.heat + 0.06); } else { p.heat = Math.min(0.82, p.heat + 0.42); buddy(Z, '숙이세요! 문 열 때 서 있으면 안 됩니다!'); Z.ev.push({ n: 'blast' }); Z.stood = true; } }
      return;
    }
    if (q.id === 'swap') { Z.spare--; Z.swaps++; p.air = E.air; p.mask = false; Z.leave = 0; Z.said.air = Z.said.air2 = 0; Z.ev.push({ n: 'swap' }); say(Z, '팀장', '공기통 교체 끝. 면체 쓰고 다시 진입해!'); return; }
    if (q.id === 'take') { Z.hands = 'hose'; Z.nozzle = null; Z.ev.push({ n: 'grab' }); say(Z, '진압 2', Z.mate.solo ? '호스로 돌아갑니다!' : '호스 잡았습니다!', Z.mate.solo ? 'radio' : 'mate'); return; }
    if (q.id === 'quit') { lose(Z, 'exit'); return; } if (q.id === 'window') { openWindow(Z, p.f, q.w, '나'); return; }
    if (q.id === 'send') { sendOut(Z, q.n, q.men); return; } if (q.id === 'trade') { trade(Z); return; }
    if (q.id === 'full') return; const n = q.n, o = q.by, mine = o === p;
    if (q.id === 'lift') { drop(Z); const m = crew3(Z).find((k) => k !== p && nearMe(Z, k)); n.byMe = true; lift(Z, p, n, m); Z.ev.push({ n: 'grab' }); if (m) { report(Z, `${NAME[n.f]}, 기절한 사람 발견! 둘이 들고 나간다!`); say(Z, m.job, '제가 뒤를 들겠습니다! 앞장서 주십시오!'); } else report(Z, `${NAME[n.f]}, 기절한 사람 발견! 한 명 더 와 줘!`); return; }
    if (q.id === 'join') { const a = q.o; drop(Z); n.byMe = true; a.load = null; a.path2 = null; lift(Z, p, n, a); Z.ev.push({ n: 'grab' }); say(Z, a.job, '살았다. 앞에서 끌어 줘!'); return; }
    if (q.id === 'hood') { n.byMe = true; hood(Z, n); drop(Z); o.led = n; n.guide = o; Z.ev.push({ n: 'mask' }); report(Z, `${NAME[n.f]}, 구조대상자 발견. 데리고 나간다.`); if (mine) say(Z, '나', '이 마스크 쓰고 저랑 나갑니다!', 'me'); else say(Z, o.job, '이분은 제가 모시겠습니다!'); }
  }
  // 관창을 쥔 채 뒤의 두 대원에게 맡긴다. 기절한 사람은 둘이 들고, 걷는 사람은 한 명이 데리고 한 명이 뒤를 지킨다. 넘기고 나면 나에게 돌아온다(back)
  function sendOut(Z, n, men) {
    const [a, b] = men, down = n.state === 'down'; men.forEach((m) => Object.assign(m, { solo: true, wait: 0, D: null, goal: null, toN: null, helpTo: null, join: false, escort: null })); Z.ev.push({ n: down ? 'grab' : 'mask' });
    if (down) lift(Z, a, n, b); else { meet(Z, a, n); if (b) { b.escort = a; a.path = [[b.f, b.x, b.y], [a.f, a.x, a.y]]; } }
    report(Z, `${NAME[n.f]}, 구조대상자 발견! ${men.length > 1 ? '두 명이' : '한 명이'} 데리고 나간다!`); say(Z, a.job, men.length > 1 ? '저희 둘이 모시고 나갔다가 바로 돌아오겠습니다!' : '제가 모시고 나갔다가 바로 돌아오겠습니다!');
  }
  // 2팀 관창을 넘겨받는다. 바닥에 둔 1번 관창은 2팀 대원이 가서 잡는다
  function trade(Z) {
    const h = Z.hose2, o = h.o, t = Z.trail; Z.trail = h.trail; h.trail = t; h.nozzle = Z.nozzle; h.spray = 0; Z.nozzle = null; Z.hands = 'hose'; Z.wet = true; Z.fill = 3; Z.link = 0; Z.hoseMax = Math.max(E.hose, L0(Z) + 20); Object.assign(o, { D: null, aim: null, far: 0 });
    Z.ev.push({ n: 'grab' }); say(Z, '나', '관창 이리 줘! 내가 잡는다!', 'me'); say(Z, o.job, '넘겼다! 나는 저쪽 관창을 잡겠다!');
  }
  // 걸을 수 있는 사람: 어느 층이든 내려가라고만 하지 않는다. 보조마스크를 씌워 대원 한 명이 1층까지 데려간다
  function hood(Z, n) { const S = Z.S; if (n.upAt === undefined) n.upAt = S.nt; Object.assign(n, { state: 'go', trapped: false, deep: false, lost: false, hid: false, panic: 0, halt: 0, doubt: null, astray: null, flee: null, byCrew: true, woken: true, mask: true, hood: true, stuck: true, foundT: S.nt }); if (n.help === 'leg') n.help = 'crew'; n.guide = Z.me; }
  function meet(Z, o, n) { hood(Z, n); n.hood = false; n.guide = o; o.tow = { who: [n], fit: 2.2, slow: n.help === 'crew', path: null, t: 0 }; o.go = null; o.moving = false; Z.S.crewT = 0; }
  // 팀장은 1층 입구에 있다. 가까이 있으면 말로, 멀면 무전으로 말한다. buddy는 내 바로 뒤의 대원이 해 주는 말이다. 곁에 아무도 없으면 말이 없다
  const boss = (Z, text) => say(Z, '팀장', text, Z.me.f === 1 && !Z.me.stair && dist(Z.me.x, Z.me.y, ...E.chiefAt) < 9 ? 'mate' : 'radio'), buddy = (Z, text) => { const m = Z.pals.find((o) => o.f === Z.me.f && dist(o.x, o.y, Z.me.x, Z.me.y) < 7); if (m) say(Z, m.job, text); };
  const prop = (d) => { d.open = d.force = true; d.timer = 1e9; if (d.kind === 'fire') d.propped = true; };
  // 관창을 선 자리에 내려놓는다. 물은 잠기고, 불은 그동안 다시 자란다. 진압 2도 호스를 놓고 나를 따라온다
  function drop(Z) {
    const p = Z.me; if (Z.hands !== 'hose') return; let x = p.x + Math.cos(p.a) * 0.5, y = p.y + Math.sin(p.a) * 0.5; if (!free(Z, p.f, x, y, 0.15)) { x = p.x; y = p.y; } Z.hands = 'free'; Z.spray = 0; Z.nozzle = { f: p.f, x, y, a: p.a + 0.5 }; Z.ev.push({ n: 'grab' });
    if (Z.done) return; Z.half = !!Z.out || Z.fought > 3; if (Z.half) return; if (Z.found && !Z.said.drop) { Z.said.drop = 1; boss(Z, '물이 끊기면 불이 다시 큰다. 빨리 찾고 관창으로 돌아가!'); } else say(Z, '진압 2', '관창이랑 라이트라인 놨습니다. 같이 찾겠습니다!');
  }

  // ---- 한 순간. inp: go, side, turn, low, use, jet, fog, pass(관창 내려놓기, 다시 잡기), call(다른 대원 부르기)
  D.stepEntry = function (Z, inp, dt) {
    const { S } = Z, p = Z.me; if (Z.state === 'over') return; Z.t += dt; S.t += dt; const live = Z.state === 'enter';
    // 몸
    p.crouch = !!inp.low && !p.load && !p.aid; p.low = D.toward(p.low, p.crouch ? 1 : 0, dt * 2.8); p.a = D.angle(p.a + (inp.turn || 0) * dt * 2.1);
    const hose = Z.hands === 'hose', spraying = live && hose && Z.wet && (inp.jet || inp.fog), ox = p.x, oy = p.y, stuck = hose && Z.link > 0; // 호스를 잇는 동안은 못 움직인다
    if (Z.link > 0 && (Z.link -= dt) <= 0) { Z.link = 0; Z.hoseMax += E.more; Z.ev.push({ n: 'charge' }); say(Z, ...linker(Z), '호스 연장 끝! 다시 전진!'); }
    walk(Z, inp, dt, live && !stuck, spraying);
    p.v = dist(ox, oy, p.x, p.y) / dt; if (p.v > 9) p.v = 2; const was = Math.floor(p.step); p.step += p.v * dt / (p.low > 0.5 ? 0.62 : 0.85); if (Math.floor(p.step) !== was && p.v > 0.4) Z.ev.push({ n: 'step', low: p.low > 0.5 });
    if (hose) lay(Z, Z.trail, p, true); lay(Z, Z.walk, p, false);
    // 손
    const q = target(Z), same = q && Z.target && q.id === Z.target.id && q.d === Z.target.d && q.n === Z.target.n && q.w === Z.target.w; if (!inp.use) Z.lock = false; if (!same) Z.hold = 0; Z.target = q;
    const push = q && (q.id === 'swap' || q.id === 'quit') && p.y > 26.2 && atGate(p) && p.wy > 0.5; if (q && (inp.use || push) && !Z.lock) { Z.hold += dt; if (Z.hold >= q.hold) { Z.hold = 0; Z.lock = true; act(Z, q); } } else Z.hold = Math.max(0, Z.hold - dt * 3);
    if (inp.pass && !Z.passKey && live) { if (steps(Z, p)) { if (p.load || hose) buddy(Z, p.load ? '계단에는 못 눕힙니다. 평평한 데까지 갑시다!' : '계단에서는 못 놓습니다. 평평한 데까지 갑시다!'); } else if (p.load) { setDown(Z, p); Z.lock = true; } else if (Z.hands === 'hose') drop(Z); else if (canTake(Z)) act(Z, { id: 'take' }); else if (canTrade(Z)) trade(Z); } Z.passKey = !!inp.pass; if (Z.done && live && !steps(Z, p)) drop(Z);
    if (inp.call && !Z.callKey && live) summon(Z); Z.callKey = !!inp.call;
    if (Z.fill && !Z.wet) { Z.fill += dt; if (Z.fill > 0.5 && !Z.said.fill) { Z.said.fill = 1; say(Z, '기관원', '송현펌프, 방수 개시 완료!', 'radio'); } if (Z.fill > 2.6) { Z.wet = true; Z.ev.push({ n: 'charge' }); say(Z, '진압 2', '물 왔습니다!'); } }
    // 물
    Z.spray = 0; Z.jetT = spraying && !(inp.fog && !inp.jet) ? Math.min(12, Z.jetT + dt) : Math.max(0, Z.jetT - dt * 3); if (spraying) { const kind = inp.fog && !inp.jet ? 'fog' : 'jet'; Z.spray = kind === 'jet' ? 1 : 2; Z.hit = jet(Z, p, kind, dt, 1); if (Z.hit) Z.fought = (Z.fought || 0) + dt; } else Z.hit = 0;
    // 세상
    const L = Z.fireL; Z.acc += dt; while (Z.acc >= 0.1) { Z.acc -= 0.1; feed(Z); world(S); vent(Z, 0.1); Z.murk = Z.out ? Math.min(1, Z.murk + 0.1 / 20) : 0; for (let k = 0; k < N; k++) if (L.fire[k] > 0 && L.wet[k] > 0.3) L.fire[k] = Math.max(0, L.fire[k] - 0.1 * G.C.grow * E.soak * L.wet[k]); heatStep(Z, Z.ff); if (p.f !== Z.ff) gaps(Z, p.f); // 젖은 자리의 불은 천천히 되살아난다(soak)
      layer(Z, Z.ff, 0.1); Z.seep = press(S, Z.ff, Z.room, Z.door, 0.1); cool(Z); if (Z.opened === undefined && !Z.door.open && Z.t < 150) Z.door.burn = Math.min(Z.door.burn, 20); }
    const wait = S.npcs.filter((n) => n.trapped && n.state === 'sleep' && S.floors[n.f].fire[cell(n)] <= 0.12).map((n) => [n, n.air]); K.swing(S, dt); K.npcStep(S, dt); wait.forEach(([n, a]) => { if (n.state === 'sleep') n.air = Math.max(n.air, a - E.choke * dt); }); S.ev.forEach((e) => { if (e[0] === 'crack' && e[1][0] === p.f) Z.ev.push({ n: 'crack' }); }); S.ev.length = S.msg.length = 0; Z.burst = Math.max(0, Z.burst - dt * 0.55);
    body(Z, dt, spraying); crew(Z, dt); if (Z.state === 'enter') { handOver(Z); rescue(Z, dt); Z.slow -= dt; if (Z.slow <= 0) { Z.slow = 0.4; watch(Z); } }
    if (Z.state === 'win' || Z.state === 'fail') { Z.after = (Z.after || 0) + dt; if (Z.after > (Z.state === 'win' ? 4.2 : 3)) { Z.ev.push({ n: 'end' }); Z.state2 = Z.state; Z.state = 'over'; } }
  };
  // 우리 조가 업었거나 부축하면 다 같이 느려진다
  const lame = (o) => o.led && (o.led.help === 'leg' || o.led.help === 'crew'), pace = (Z) => { const l = crew3(Z), n = Z.me.load; return n ? (n.aide ? E.carry : E.drag) : l.some(lame) ? E.leg : l.some((o) => o.led) ? E.lead : Z.hands === 'hose' && l.length < 2 ? 0.75 : 1; }; // 잡아 주는 사람 없이 혼자 끌면 호스가 무겁다
  function walk(Z, inp, dt, live, spraying) {
    const p = Z.me, f = p.f, len = Z.hands === 'hose' ? L0(Z) : 0, g = live ? inp.go : 0, s = live ? inp.side : 0, m = Math.hypot(g, s) || 1;
    const top = D.lerp(E.stand, E.low, p.low) * (Z.hold > 0 ? 0.15 : 1) * (Z.hands === 'hose' ? Z.wet && f === Z.ff ? 0.86 : 0.95 : 1.12) * (1 - 0.22 * Math.min(1, len / 110)) * pace(Z) * (steps(Z, p) ? D.lerp(E.stairs, 0.8, p.low) : 1) * (spraying ? 0.42 : 1) * (g < 0 ? 0.7 : 1) * (p.heat > 0.7 ? 0.85 : 1);
    // 면체를 안 쓰고는 입구 안쪽으로 못 들어간다
    if (!p.mask && f === 1 && g + s) { const vy = (Math.sin(p.a) * g + Math.cos(p.a) * s) / m; if (vy < -0.2 && p.y < E.gate + 0.4 && !(Z.maskMsg > Z.t)) { Z.maskMsg = Z.t + 6; say(Z, '팀장', '면체부터 써! 한 모금만 마셔도 쓰러진다!'); } }
    const wx = (Math.cos(p.a) * g - Math.sin(p.a) * s) / m * top, wy = (Math.sin(p.a) * g + Math.cos(p.a) * s) / m * top, k0 = 1 - Math.exp(-dt * 8); p.wy = wy / (top || 1); p.vx += (wx - p.vx) * k0; p.vy += (wy - p.vy) * k0;
    const n = 2; for (let i = 0; i < n; i++) { const X = p.x + p.vx * dt / n, Y = !p.mask && f === 1 && p.y >= E.gate - 2 ? Math.max(Math.min(E.gate, p.y), p.y + p.vy * dt / n) : p.y + p.vy * dt / n; if (len >= Z.hoseMax && !homeward(Z)) { const e = Z.trail[Z.trail.length - 2]; if (dist(X, Y, e[1], e[2]) >= dist(p.x, p.y, e[1], e[2])) { short(Z); break; } } if (foot(Z, f, X, p.y, E.r)) p.x = X; else if (!slip(Z, p, 0, dt)) p.vx = 0; if (foot(Z, f, p.x, Y, E.r)) p.y = Y; else if (!slip(Z, p, 1, dt)) p.vy = 0; }
    const t = steps(Z, p); if (t) { const st = well(p.x, p.y), Y = st.up[1]; if (Y < st.land ? p.y < Y + E.r + 0.1 : p.y > Y + 3 - E.r - 0.1) climb(Z, st, t === T.DOWN); }
  }
  // 호스가 같은 계단실을 지나 이웃 층에서 왔으면 그 층의 마지막 자리(없으면 -1). 그 층으로 돌아가는 길에는 호스가 모자라지 않는다
  const before = (Z, f, st) => { const L = Z.trail; let i = L.length - 1; while (i >= 0 && L[i][0] === f) i--; return i >= 0 && st && L.length - i < 90 && well(L[i][1], L[i][2]) === st ? i : -1; }, homeward = (Z) => { const p = Z.me, i = before(Z, p.f, well(p.x, p.y)), t = steps(Z, p); return i >= 0 && (!t || Z.trail[i][0] === p.f + (t === T.UP ? 1 : -1)); };
  const linker = (Z) => { const m = Z.pals.find((o) => !o.solo && nearMe(Z, o)); return m ? [m.job] : ['나']; };
  // 호스가 다 되면 그 자리에서 한 본을 더 잇는다
  const short = (Z) => { if (Z.link > 0) return; Z.link = E.link; Z.me.vx = Z.me.vy = 0; Z.ev.push({ n: 'grab' }); say(Z, ...linker(Z), '호스가 다 됐다! 한 본 더 잇는다. 잠깐 대기!'); };
  // 계단 끝에 닿으면 다음 층의 같은 쪽 계단 앞에 선다. 방향이 그대로라 계속 앞으로 가면 또 한 층을 간다. 왔던 층으로 돌아가면 호스를 그만큼 거둔다
  function climb(Z, st, down) {
    const p = Z.me, to = p.f + (down ? -1 : 1), L = Z.trail, i = Z.hands === 'hose' ? before(Z, p.f, st) : -1; if (i >= 0 && L[i][0] === to) { let j = i; while (j > 0 && L[j][0] === to && flight(Z, to, Math.floor(L[j][1]), Math.floor(L[j][2]))) j--; L.length = j + 1; }
    p.f = E.f = to; p.y = st.land; Z.ev.push({ n: 'floor', f: to }); if (!Z.top || Math.abs(to - 1) > Math.abs(Z.top - 1)) Z.top = to; gaps(Z, to);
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
  // 길 끝에서 gap만큼 뒤: [층, x, y, 방향]
  const along = D.along = (L, gap) => { let i = L.length - 1, d = 0; while (i > 0) { const A = L[i], B = L[i - 1]; if (A[0] === B[0]) { const e = dist(A[1], A[2], B[1], B[2]); if (d + e >= gap && e > 0) { const u = (gap - d) / e; return [A[0], A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, Math.atan2(A[2] - B[2], A[1] - B[1])]; } d += e; } i--; } return [L[0][0], L[0][1], L[0][2], 0]; };
  // 앞사람이 간 길을 gap만큼 뒤에서 밟는다
  function tail(o, L, gap, dt, v) { const [f, x, y, a] = along(L, gap), d = f === o.f ? dist(x, y, o.x, o.y) : 0; if (f !== o.f || d > 6) { o.f = f; o.x = x; o.y = y; o.moving = true; o.a = a; return a; } const m = Math.min(d, v * dt); if (d > 0.01) { o.x += (x - o.x) / d * m; o.y += (y - o.y) / d * m; } o.moving = m > dt * 0.35; if (o.moving) o.step += m; return a; }

  // ---- 물줄기: 경종 게임의 물 규칙에 직사와 분무를 얹었다
  function jet(Z, o, kind, dt, skill) { // o는 관창을 쥔 사람
    const q = E[kind], f = o.f, P = Z.per[f], L = Z.S.floors[f]; Z.water += dt * (kind === 'jet' ? 7.5 : 6); const hit = K.water(Z.S, f, o.x, o.y, o.a, q.R, q.wide, q.power * dt * skill, dt), M = G.wetted(Z.S, f, o.x, o.y, o.a, q.R, q.wide, 1.6);
    M.forEach((v, k) => { if (L.hot[k] > 0 && L.fire[k] <= 0) L.hot[k] = Math.max(0, L.hot[k] - dt * 1.3 * v * skill); if (f === Z.me.f && (L.fire[k] > 0.02 || L.hot[k] > 0.3)) if (Math.random() < dt * 5 * v) Z.steam.push({ k, s: L.fire[k] > 0.02 ? 1 : 0.5 }); P.temp[k] *= 1 - dt * (kind === 'fog' ? 1.3 : 0.5) * v; if (kind === 'fog') L.smoke[k] *= 1 - dt * 0.12 * v; }); if (Z.steam.length > 40) Z.steam.splice(0, Z.steam.length - 40);
    if (o !== Z.me) return hit;
    // 분무는 층을 띄운다. 직사는 4초 넘게 이어 쏠 때부터 층이 내려앉는다
    const goal = kind === 'fog' ? 0.55 : D.clamp((Z.jetT - 4) / 5, 0, 1) * -0.95; if (goal) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = Math.floor(o.x) + i, Y = Math.floor(o.y) + j, d = Math.hypot(X + 0.5 - o.x, Y + 0.5 - o.y); if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1 || d > 7) continue; const k = at(X, Y); if (!P.open[k]) continue; const w = Math.max(Math.min(1, M.get(k) || 0), d < 1.6 ? 0.8 : 0); if (w && (goal > 0 ? P.lift[k] < goal : P.lift[k] > goal)) P.lift[k] += (goal - P.lift[k]) * Math.min(1, dt * (goal > 0 ? 2.6 : 1.1) * w); }
    if (Z.jetT > 5.5 && !Z.said.sink && o.smoke > 0.4) { Z.said.sink = 1; buddy(Z, '직사를 길게 오래 쏘면 연기층이 깨져서 시야가 나빠집니다!'); } return hit;
  }
  function cool(Z) { const L = Z.fireL; for (let k = 0; k < N; k++) if (L.hot[k] > 0 && L.fire[k] <= 0) L.hot[k] = Math.max(0, L.hot[k] - 0.0004); }
  // 계단을 오르내리는 중이면 계단 위의 자리
  const spot = (o) => { if (!o.stair) return [o.f, o.x, o.y]; const a = G.onStair(o, o.f), to = o.f + (o.stair.down ? -1 : 1), b = a || G.onStair(o, to); return b ? [a ? o.f : to, b[0], b[1]] : [o.f, o.x, o.y]; };
  // 길 찾기의 목적지: 계단 위에 있으면 계단 앞. 다른 대원의 길 찾기는 계단 칸을 밟지 않는다
  const goal = (o) => { const [f, x, y] = spot(o), X = Math.floor(x), Y = Math.floor(y), st = well(X, Y); return [[f, X, st && Y >= st.up[1] && Y < st.up[1] + 3 ? Math.floor(st.land) : Y]]; };
  // 나를 따라 계단을 밟던 대원이 따로 움직이게 되면 먼저 계단 앞으로 내려선다
  const offSteps = (Z, o, v, dt) => { if (!steps(Z, o)) return false; const d = Math.sign(well(o.x, o.y).land - o.y); o.y += d * v * dt; o.a = D.angle(o.a + D.angle(d * Math.PI / 2 - o.a) * Math.min(1, dt * 8)); o.step += v * dt; o.moving = true; return true; }, follow = (Z, o, way, v, dt) => { if (!offSteps(Z, o, v * 0.5, dt)) K.follow(Z.S, o, way, v, dt); };

  // ---- 몸에 닿는 열과 공기
  function body(Z, dt, spraying) {
    const p = Z.me, L = Z.L, k = cell(p); p.smoke = L.smoke[k]; let near = 0; const cx = Math.floor(p.x), cy = Math.floor(p.y);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = cx + i, Y = cy + j; if (!fits(X, Y)) continue; const h = L.fire[at(X, Y)]; if (h < 0.1) continue; const d = Math.max(0.6, dist(p.x, p.y, X + 0.5, Y + 0.5)); if (d < 4 && clear(Z, p.f, p.x, p.y, X + 0.5, Y + 0.5)) near += h / (d * d) * 0.55; }
    // 뜨거운 공기는 위에 있다. 낮추면 훨씬 덜 뜨겁다. 분무는 앞을 가려 준다
    p.hot = Z.temp[k] * D.lerp(1, 0.3, p.low) + near * D.lerp(1, 0.7, p.low) * (spraying ? (Z.spray === 2 ? 0.45 : 0.75) : 1);
    const go = p.hot > 0.36 ? (p.hot - 0.36) * 0.28 : -0.09 * (1 - p.hot); if (Z.state !== 'enter') return; p.heat = D.clamp(p.heat + go * dt, 0, 1);
    if (p.heat > 0.55 && !(Z.heatMsg > Z.t)) { Z.heatMsg = Z.t + 9; buddy(Z, p.crouch ? Z.hands === 'hose' ? '너무 뜨겁습니다! 한 발 물러나서 연기층에 분무주수!' : '너무 뜨겁습니다! 물러나세요!' : '숙이세요! 연기가 너무 뜨겁습니다!'); }
    if (p.mask) { p.air = Math.max(0, p.air - dt * E.air / E.last * D.lerp(1, E.puff, p.low)); // 엎드려 기면 숨이 가빠 공기가 빨리 닳는다
      if (p.air <= E.alarm && !Z.said.air) { Z.said.air = 1; Z.leave = Z.t; Z.ev.push({ n: 'low' }); boss(Z, Z.spare ? '공기 1분 남았다! 1층으로 탈출해서 공기통 교체!' : '공기 1분 남았다! 남은 공기통이 없다. 외부로 탈출!'); } if (p.air <= 25 && !Z.said.air2) { Z.said.air2 = 1; boss(Z, '25초! 다 내려놓고 나와!'); }
      if (p.f === 1 && p.mask && Z.leave && !Z.spare && dist(p.x, p.y, 23, 25.5) < 3) { lose(Z, 'exit'); return; } // 갈아 낄 공기통도 없으면 다음 조에 넘긴다
    } else if (p.smoke > 0.25) { p.heat = Math.min(1, p.heat + dt * 0.13); if (!(Z.maskMsg > Z.t)) { Z.maskMsg = Z.t + 6; say(Z, '팀장', '면체부터 써! 한 모금만 마셔도 쓰러진다!'); } }
    if (p.heat >= 1) lose(Z, p.mask ? 'heat' : 'smoke'); else if (p.air <= 0) lose(Z, 'air');
  }
  function lose(Z, why) { Z.state = 'fail'; Z.why = why; Z.took = Z.t; boss(Z, why === 'spread' ? '다 두고 나와! 계단으로!' : why === 'heat' ? '안 되겠다, 철수! 끌고 나와!' : why === 'exit' ? '우리 조는 여기까지다. 다음 조, 이어서 들어가라!' : '관창수 쓰러졌다! 끌고 나와!'); if (why !== 'exit' && why !== 'spread') Z.ev.push({ n: 'lost' }); }

  // ---- 내 뒤를 따르는 줄: 내가 맡은 사람, 팀장, 진압 2, 진압 3과 저마다 맡은 사람. 앞사람이 간 길을 밟는다. 관창을 쥐었을 때 진압 2와 3은 호스를 따라온다
  function crew(Z, dt) {
    const e = 1 - Math.exp(-dt * 7), p = Z.me, S = Z.S, hose = Z.hands === 'hose', eye = (o, a) => { o.a = D.angle(o.a + D.angle((o.moving ? a : o.f === p.f ? Math.atan2(p.y + Math.sin(p.a) * 2 - o.y, p.x + Math.cos(p.a) * 2 - o.x) : a) - o.a) * e); o.low = D.lerp(o.low, !o.load && ((p.crouch && dist(o.x, o.y, p.x, p.y) < 4) || S.floors[o.f].smoke[cell(o)] > 0.9) ? 1 : 0, e * 0.6); };
    let gap = 1; crew3(Z).forEach((o) => {
      if (o.aid) return; // 사람을 같이 드는 중이면 bear가 자리를 정한다
      if (o === p && p.load) { bear(Z, p, Z.walk, dt); gap = 3.4; return; }
      if (hose && (o === Z.mate || o === Z.mate2)) { eye(o, tail(o, Z.trail, o === Z.mate ? 1.35 : 2.6, dt, 3.6)); return; } if (o !== p) { gap = Math.max(hose ? 3.7 : 1.5, gap + 0.4); eye(o, tail(o, Z.walk, gap, dt, 3.9)); gap += 0.9; }
      const n = o.led; if (n) { const a = tail(n, Z.walk, gap, dt, 3.9); n.a = D.angle(n.a + D.angle(a - n.a) * e); n.stuck = !n.moving; gap += 0.85; }
    });
  }
  // 옮기는 사람은 앞사람이 지난 길을 따라 뒤에 온다. 머리가 앞, 거드는 대원은 발쪽을 든다
  function bear(Z, o, L, dt) {
    const n = o.load, m = n.aide, a = tail(n, L, m ? 1.28 : 1.12, dt, 3.6); n.stair = null; n.a = D.angle(n.a + D.angle(a - n.a) * (1 - Math.exp(-dt * 6))); if (!m || m === Z.me) return;
    const b = tail(m, L, 2.55, dt, 3.6); m.stair = null; m.a = D.angle(m.a + D.angle(b - m.a) * (1 - Math.exp(-dt * 7))); m.low = D.lerp(m.low, 0, Math.min(1, dt * 4));
  }
  // 1층 출구 앞까지 데려오면 구급대가 받는다
  function handOver(Z) {
    const p = Z.me; if (p.f !== 1 || !held(Z).length || !Z.S.B.floors[1].exits.some(([x, y]) => dist(p.x, p.y, x + 0.5, y + 0.5) < 2.4)) return; const all = held(Z), dead = all.filter((n) => n.dead).length; all.forEach((n) => deliver(Z, n, 'me')); crew3(Z).forEach((o) => { o.led = o.load = null; }); Z.me.lane = null; Z.ev.push({ n: 'safe', k: all.length }); const l = Z.left = left(Z).length;
    say(Z, '구급대', dead ? '받았습니다. 심폐소생술 시작합니다!' : '구조대상자 인계 받았습니다. 상태 파악 후 병원으로 옮깁니다!'); report(Z, l ? '구조대상자 구급대에 인계 완료! 재진입하겠음.' : '구조대상자 모두 인계 완료.'); if (l) say(Z, '지휘대', `아직 안 나온 사람 ${l}명.`, 'radio');
  }
  // ---- 다른 대원 부르기: 눈앞의 사람을 맡긴다. 가장 가까운 빈손 대원이 온다
  function summon(Z) { const q = Z.target && Z.target.n; let n = q; if (!n) { let bd = 4; Z.S.npcs.forEach((m) => { const d = m.f === Z.me.f && needs(m) ? dist(m.x, m.y, Z.me.x, Z.me.y) : 9; if (d < bd && clear(Z, m.f, Z.me.x, Z.me.y, m.x, m.y)) { bd = d; n = m; } }); } if (!n || Z.calls.includes(n)) return; Z.calls.push(n); report(Z, `${NAME[n.f]}에 사람 있다. 한 명 이쪽으로!`); Z.answer = Z.t + 2.5; }
  // 그 방에 아직 데려가지 않은 사람이 있는지. 있으면 다 찾은 방으로 치지 않는다
  const someone = (Z, f, id) => Z.S.npcs.some((n) => n.f === f && needs(n) && Z.S.B.floors[f].room[cell(n)] === id);

  // ---- 사람 찾기. 팀마다 두 명이 한 조로 맡은 층을 뒤진다. 2팀 첫 조는 호스를 하나 더 끌고 와 불을 거든다.
  // 완전 진압하면 모두 저마다 흩어져 아무도 안 본 방을 나눠 맡고, 연기 찬 층에서는 창문을 연다. 찾으면 한 명씩 1층 밖까지 데려간다
  const busy = (o) => !!(o.tow || slot(o)), seekers = (Z) => [...Z.team.filter((o) => !o.off), ...Z.pals.filter((o) => o.solo)], RADIO = 'radio', loaders = (Z) => [Z.me, ...seekers(Z)].filter((o) => o.load && !o.load.aide);
  // 혼자 끌고 있는 대원에게 손을 보탠다. 지나가다 마주치면 바로 같이 들고, 아무도 안 오면 가장 가까운 빈손 대원 한 명이 간다
  function lend(Z, dt) {
    const l = loaders(Z), ok = (m) => !busy(m) && !m.escort && !(Z.pals.includes(m) && Z.hands === 'hose' && !Z.done) && !(Z.hose2.on && m === Z.hose2.o) && !m.stair && !(m.wait > 0); seekers(Z).forEach((m) => { if (m.helpTo && !l.includes(m.helpTo)) { m.helpTo = null; m.D = null; } });
    l.forEach((o) => {
      const n = o.load; n.alone = (n.alone || 0) + dt; if (o.stair) return; const meetR = Math.min(4.5, reach(Z, o) + 0.6), near = seekers(Z).filter((m) => m !== o && ok(m) && m.f === o.f && dist(m.x, m.y, o.x, o.y) < meetR && (dist(m.x, m.y, o.x, o.y) < 1.6 || clear(Z, o.f, m.x, m.y, o.x, o.y))).sort((a, b) => dist(a.x, a.y, o.x, o.y) - dist(b.x, b.y, o.x, o.y))[0];
      if (near && dist(near.x, near.y, n.x, n.y) < 1.9) { if (near.solo === false && Z.pals.includes(near)) return; join(Z, o, near); n.alone = 0; return; }
      if (seekers(Z).some((m) => m.helpTo === o)) return; const m = near || (n.alone > 5 && seekers(Z).filter((q) => q !== o && ok(q) && !q.helpTo && !q.toN).sort((a, b) => away(a, o) - away(b, o))[0]); if (m) { m.helpTo = o; m.goal = m.toN = null; m.join = false; m.D = null; m.far = 0; if (!near) { say(Z, m.job, '그쪽으로 간다.', RADIO); } }
    });
  }
  function goHelp(Z, m, dt) { const o = m.helpTo; if (!m.stair && ((m.far = (m.far || 0) - dt) <= 0 || !m.D)) { m.far = 0.8; m.D = K.route(Z.S, goal(o), null, true); } follow(Z, m, m.D, m.speed * (Z.S.floors[m.f].smoke[cell(m)] > 0.5 ? 0.7 : 1), dt); }
  // 다른 대원이 기절한 사람을 옮긴다. 둘이면 걷는 빠르기의 절반쯤, 혼자면 질질 끌어 아주 느리다
  function haul(Z, o, dt) {
    const n = o.load, L = o.lane; if (!offSteps(Z, o, 0.5, dt)) K.haul(Z.S, o, dt * (n.aide ? E.helper2 : 0.25)); const q = spot(o), e = L[L.length - 1]; if (e[0] !== q[0] || dist(e[1], e[2], q[1], q[2]) > 0.08) L.push(q); if (L.length > 160) L.splice(0, L.length - 160); if (o.load) { bear(Z, o, L, dt); return; } deliver(Z, n); o.D = o.goal = null;
  }
  const onFloor = (Z, o) => !o.stair && [T.FLOOR, T.DOOR].includes(Z.S.B.floors[o.f].t[cell(o)]);
  function rescue(Z, dt) {
    const S = Z.S, h = Z.hose2; S.crewT = 0; if ((Z.outT = (Z.outT || 0) - dt) <= 0) { Z.outT = 1.5; S.crewOut = null; }
    Z.squads.forEach((q) => { if (!q.here && Z.t > q.at) { q.here = true; S.crew = S.crew || q.men; say(Z, '지휘대', `${q.job} 도착. 네 명 들어간다.${q.job === '2팀' && !Z.out ? ' 호스 하나 더 붙인다.' : ''}`, RADIO); } if (q.here) q.men.forEach((m) => { if (m.off && (m.wait -= dt) <= 0) m.off = false; }); });
    if (Z.done) { if (h.on) { h.on = false; h.spray = 0; const o = h.o; if (!o.off && !h.nozzle) { h.nozzle = { f: o.f, x: o.x, y: o.y, a: o.a + 0.4 }; if (o.stair) { const q = spot(o); Object.assign(h.nozzle, { f: q[0], x: q[1], y: q[2] }); } } }  }
    // 완전 진압했거나, 불난 층에서 관창을 내려놓으면 우리 조도 흩어져 찾는다. 다시 잡으면 맡은 사람을 내보내고 돌아온다
    Z.freeT = Z.hands === 'free' && Z.me.f === Z.ff && !Z.me.stair && Z.inside ? (Z.freeT || 0) + dt : Z.hands === 'free' && Z.freeT ? Z.freeT : 0;
    // 불을 덜 끈 채 관창을 두고 떠나려 하면 팀장이 붙잡는다. 사람을 업거나 데리고 가는 길이면 말하지 않는다
    if (Z.half && (Z.hands === 'hose' || Z.done || Z.freeT > 6)) Z.half = false;
    if (Z.half && Z.nozzle && (Z.nozzle.f !== Z.me.f || dist(Z.nozzle.x, Z.nozzle.y, Z.me.x, Z.me.y) > 2.5)) { Z.half = false; if (!busy(Z.me) && Z.t > (Z.said.half || 0)) { Z.said.half = Z.t + 30; Z.freeT = Math.min(Z.freeT, -3); boss(Z, '제대로 불을 끄지 않으면 재발화한다! 제대로 불을 꺼!'); } }
    if (Z.hands === 'free' && (Z.done || Z.freeT > 1 && !Z.half)) { const l = Z.pals.filter((m) => !m.solo && !slot(m) && onFloor(Z, m)); l.forEach((m, i) => Object.assign(m, { solo: true, wait: 0.4 + i * 0.7, D: null, goal: null, toN: null })); if (l.length && !Z.done && !Z.said.split) { Z.said.split = 1; boss(Z, '흩어져서 찾아! 불이 커지니까 오래는 못 있어!'); } }
    const all = seekers(Z); Z.calls = Z.calls.filter(needs); all.forEach((m) => { m.moving = false; }); lend(Z, dt);
    if (Z.answer && Z.t > Z.answer) { Z.answer = 0; const n = Z.calls[Z.calls.length - 1], m = n && all.filter((q) => !busy(q) && !(h.on && q === h.o)).sort((a, b) => away(a, n) - away(b, n))[0]; if (m) say(Z, m.job, '그쪽으로 간다.', RADIO); else if (n) say(Z, '지휘대', all.length ? '지금은 다 손이 찼다. 끝나는 대로 보낸다.' : '다음 팀 도착하면 바로 보낸다.', RADIO); }
    all.forEach((m) => {
      if ((m.wait = (m.wait || 0) - dt) > 0) return; if (m.aid) { if (m.aid.load && m.aid.load.aide === m) return; m.aid = null; } if (m.helpTo && !busy(m)) { goHelp(Z, m, dt); return; }
      if (m.escort) { const o = m.escort; if (o.tow) { const a = tail(m, o.path, 2, dt, 4); m.stair = null; m.a = D.angle(m.a + D.angle(a - m.a) * Math.min(1, dt * 8)); return; } m.escort = null; m.D = null; } if (h.on && m === h.o) { second(Z, h, dt); return; } if (Z.hands === 'hose' && !Z.done && !busy(m) && Z.pals.includes(m)) { back(Z, m, dt); return; } const o = m.lead; if (!o || m.solo) { seek(Z, m, dt); return; }
      // 뒷사람: 앞사람이 한 명을 맡았으면 곁의 다른 사람을 맡고, 빈손이면 앞사람을 따라간다
      if (busy(m) || m.stair) { seek(Z, m, dt); return; } if (m.toN || (onFloor(Z, m) && !(h.on && o === h.o) && spotted(Z, m))) { m.join = false; seek(Z, m, dt); return; }
      if (!m.join) { const q = spot(o); if (!o.stair && q[0] === m.f && dist(m.x, m.y, o.x, o.y) < 2.5 && clear(Z, m.f, m.x, m.y, o.x, o.y)) m.join = true; else { m.far = (m.far || 0) - dt; if (!m.D || m.far <= 0) { m.far = 1; m.D = K.route(S, goal(o), null, true); } follow(Z, m, m.D, 3, dt); } }
    });
    all.forEach((o) => { if (o.path && !o.lead) { const q = spot(o), L = o.path, z = L[L.length - 1]; if (!z || z[0] !== q[0] || dist(z[1], z[2], q[1], q[2]) > 0.15) { L.push(q); if (L.length > 80) L.shift(); } } });
    all.forEach((m) => { if (m.join && !m.aid && !m.solo && m.lead.path.length > 1) { const a = tail(m, m.lead.path, m.lead.tow ? 2 : 1.1, dt, 4); m.a = D.angle(m.a + D.angle(a - m.a) * Math.min(1, dt * 8)); } m.low = D.lerp(m.low, !m.load && !m.aid && S.floors[m.f].smoke[cell(m)] > 0.5 ? 1 : 0, Math.min(1, dt * 3)); });
  }
  // 관창을 다시 잡은 나에게 돌아온다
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
  const taken = (Z, o, n) => seekers(Z).some((q) => q !== o && q.toN === n) || (Z.target && Z.target.n === n && Z.hold > 0);
  // 연기 속에서 보이는 거리(칸)
  const reach = (Z, o) => { const s = Z.S.floors[o.f].smoke[cell(o)]; return s > 0.5 ? 2.1 : s > 0.2 ? 3.6 : 6.5; };
  function spotted(Z, o) { if (o.eyeT > Z.t) return null; o.eyeT = Z.t + 0.2; const R = reach(Z, o); let best = null, bd = R; Z.S.npcs.forEach((n) => { if (n.f !== o.f || !needs(n) || (o.skip && o.skip.n === n && o.skip.t > Z.t) || taken(Z, o, n)) return; const d = dist(n.x, n.y, o.x, o.y); if (d < bd && (d < 1.6 || clear(Z, o.f, o.x, o.y, n.x, n.y))) { bd = d; best = n; } }); return best; }
  const away = (o, n) => Math.abs(o.f - n.f) * 25 + dist(o.x, o.y, n.x, n.y);
  function called(Z, o) { return Z.calls.find((n) => !taken(Z, o, n) && !(o.skip && o.skip.n === n && o.skip.t > Z.t) && seekers(Z).filter((q) => !busy(q) && !q.toN && !(Z.hose2.on && q === Z.hose2.o)).every((q) => q === o || away(o, n) <= away(q, n))); }
  function seek(Z, o, dt) {
    const S = Z.S;
    if (o.tow) { const who = o.tow.who; if (offSteps(Z, o, 0.8, dt)) return; K.tow(S, o, o.tow.fit > 0 ? dt : dt * 0.7); if (!o.tow) { who.forEach((n) => deliver(Z, n)); o.D = o.goal = null; } return; }
    if (o.load) { haul(Z, o, dt); return; }
    if (o.stair) { K.follow(S, o, o.D, o.speed, dt); return; } if (offSteps(Z, o, o.speed * 0.5, dt)) return;
    if (o.toN && (!needs(o.toN) || taken(Z, o, o.toN))) o.toN = null; if (o.toN && (o.toT += dt) > 45) { o.skip = { n: o.toN, t: Z.t + 25 }; o.toN = null; } // 길이 막힌 사람에게 매달리지 않는다
    const n = o.toN && o.toN.f !== o.f ? spotted(Z, o) || o.toN : o.toN || spotted(Z, o) || called(Z, o);
    if (n) {
      if (o.toN !== n) { o.toN = n; o.toT = 0; o.goal = null; o.D = K.route(S, G.beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), null, true); o.at = [n.x, n.y]; } else if (dist(...o.at, n.x, n.y) > 1.2) { o.at = [n.x, n.y]; o.D = K.route(S, G.beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), o.D, true); }
      const d = n.f === o.f ? dist(n.x, n.y, o.x, o.y) : 99; if (!(d < 1.4 || (n.f === o.f && o.D[o.f * N + cell(o)] === 0 && d < 2.4))) { K.follow(S, o, o.D, o.speed * (S.floors[o.f].smoke[cell(o)] > 0.5 ? 0.7 : 1), dt); return; }
      o.toN = null; const at0 = NAME[n.f]; if (n.state === 'down') { const m = seekers(Z).find((k) => k !== o && !busy(k) && !k.stair && !(Z.hose2.on && k === Z.hose2.o) && k.f === o.f && dist(k.x, k.y, o.x, o.y) < 2.6); lift(Z, o, n, m); say(Z, o.job, `${at0}, 기절한 사람 발견! ${m ? '둘이 들고 나간다!' : '한 명 더 와 줘!'}`, RADIO); } else { meet(Z, o, n); say(Z, o.job, `${at0}, 구조대상자 발견. 데리고 나간다.`, RADIO); } return;
    }
    if (!o.goal && Z.pickT !== Z.t) { Z.pickT = Z.t; next(Z, o); } if (!o.goal) return; /* 한순간에 한 명씩만 정한다. 여럿이 한꺼번에 길을 찾으면 화면이 멈칫한다 */ const g = o.goal; o.goT += dt; const w = [o.x, o.y]; if (g.home && dist(o.x, o.y, g.x + 0.5, g.y + 0.5) < 1.6 && o.f === g.f) { if (o.goT > 45) o.goal = null; return; } K.follow(S, o, o.D, o.speed * (S.floors[o.f].smoke[cell(o)] > 0.5 ? 0.42 : S.floors[o.f].smoke[cell(o)] > 0.2 ? 0.65 : 0.85), dt);
    // 창가에 닿으면 연다
    if (g.win) { if (g.win.open) o.goal = null; else if (o.f === g.f && !o.stair && dist(o.x, o.y, g.x + 0.5, g.y + 0.5) < 0.6) { o.a = Math.atan2(-g.win.ny, -g.win.nx); if ((o.look += dt) > 1.6) { openWindow(Z, g.f, g.win, o.job); o.goal = null; } } if (o.goT > 60) { g.win.bad = true; o.goal = null; } return; }
    // 방 가운데서 한 번 보고, 안 보인 구석이 남으면 거기까지 가 본다. 연기 속에서는 가까운 데만 보인다
    if (!g.home && !o.stair && o.f === g.f && S.B.floors[o.f].room[cell(o)] === g.id && (g.scan = (g.scan || 0) - dt) <= 0) { g.scan = 0.35; const R = reach(Z, o); g.rest = g.rest.filter(([x, y]) => dist(o.x, o.y, x + 0.5, y + 0.5) > R || !clear(Z, o.f, o.x, o.y, x + 0.5, y + 0.5)); }
    if (!g.home && !o.stair && (!o.moving || dist(...w, o.x, o.y) < 1e-4)) { o.look += dt; o.a += Math.sin(o.look * 2.6) * dt * 2; if (o.look > (S.floors[o.f].smoke[cell(o)] > 0.2 ? 1.7 : 1.1) * (g.pts ? 1 : 1.6)) { if (o.f === g.f && g.rest.length > 1 && g.pts < 9) { g.pts++; o.look = 0; const q = g.rest.reduce((a, c) => dist(c[0], c[1], o.x, o.y) < dist(a[0], a[1], o.x, o.y) ? c : a); g.rest = g.rest.filter((c) => c !== q); o.D = K.route(S, [[g.f, q[0], q[1]]], null, true); } else { if (o.f === g.f) { Z.swept[g.key] = Z.t; if (!someone(Z, g.f, g.id)) Z.searched[g.key] = Z.t; } o.goal = null; } } } if (o.goT > 110) { Z.swept[g.key] = Z.t; o.goal = null; }
  }
  // 다음에 할 일. 진압 중: 조마다 정한 층 차례로 가까운 방부터. 진압 뒤: 같은 층 순서로, 그 층에서 아무도 안 맡은 가장 가까운 방이나 창문. 사람 있다는 말이 들어온 방을 먼저 본다
  function next(Z, o) {
    const S = Z.S, D0 = K.route(S, [[o.f, Math.floor(o.x), Math.floor(o.y)]], null, true), rooms = (f) => { const F = S.B.floors[f]; return K.roomSpots(S, f, D0).map((q) => { const id = F.room[at(q.x, q.y)], k = key(f, id), tip = Z.tips.some((t) => t.told && t.f === f && t.room === F.rooms[id].name && needs(t.n)); return { f, x: q.x, y: q.y, key: k, d: q.d - (tip ? 40 : 0), id }; }).filter((q) => !Z.swept[q.key] && !(f === Z.ff && q.id === Z.room.id && !Z.done) && !seekers(Z).some((m) => m !== o && m.goal && m.goal.key === q.key)); };
    const winL = [], go = (g) => { o.goal = g; o.D = K.route(S, [[g.f, g.x, g.y]], null, true); o.look = o.goT = 0; if (!g.home && !g.win) { const F = S.B.floors[g.f]; g.rest = G.freeCells(F, F.rooms[g.id]).filter(([x, y]) => D0[g.f * N + at(x, y)] < 1e8); g.pts = 0; } };
    if (!o.solo && o.plan && !Z.done) for (; o.lv < o.plan.length; o.lv++) { const f = o.plan[o.lv], l = rooms(f); if (!l.length) continue; if (!o.told && !o.i) { o.told = 1; say(Z, o.job, `${o.job}, ${f === Z.ff ? '화점층' : f === Z.ff + 1 ? '화점 상층' : NAME[f]}부터 찾는다.`, RADIO); } go(l[0]); return; }
    // 연기 찬 층의 창문. 방 하나에 한 곳만 먼저 연다
    if (Z.out) Z.wins.forEach((v, f) => v.forEach((w, i) => { const q = S.floors[f].smoke[at(w.ax, w.ay)], d = D0[f * N + at(w.ax, w.ay)], k = 'w' + f + '-' + i; if (w.open || w.bad || q < 0.12 || d > 1e8 || v.some((z) => z !== w && z.room === w.room && z.open) || seekers(Z).some((m) => m !== o && m.goal && (m.goal.key === k || (m.goal.win && m.goal.f === f && m.goal.win.room === w.room)))) return; winL.push({ f, x: w.ax, y: w.ay, key: k, win: w, d: d + 6 }); }));
    const l = [0, 1, 2, 3, 4, 5].flatMap(rooms).concat(winL).sort((p, q) => Z.order.indexOf(p.f) - Z.order.indexOf(q.f) || p.d - q.d); if (l.length) { go(l[0]); return; }
    // 다 봤는데 아직 남은 사람이 있으면 처음부터 다시 본다. 다 나왔으면 1층으로 내려온다
    if (S.npcs.some((n) => needs(n) && !taken(Z, o, n)) && !seekers(Z).some((m) => m.goal && !m.goal.home)) { Z.swept = {}; if (!(Z.again > Z.t)) { Z.again = Z.t + 40; say(Z, o.job, '한 바퀴 다 봤는데 아직 남았다. 다시 찾는다.', RADIO); } } { const i = Math.max(0, seekers(Z).indexOf(o)); go({ f: 1, x: 18 + i % 9, y: 18 + (i / 9 | 0) * 2, home: true, key: 'home' }); } o.goT = 40;
  }

  // ---- 지켜보기: 본 불을 도면에 적고, 할 일을 넘기고, 끝을 정한다
  function watch(Z) {
    const { S } = Z, p = Z.me, FL = Z.fireL, P = Z.per[p.f], room = Z.F.rooms[Z.F.room[cell(p)]], on = p.f === Z.ff; let fires = 0, hot = 0;
    if (on && room && room.type !== 'stair') Z.inside = Z.inside || Z.t;
    Object.keys(Z.searched).forEach((k) => { if (someone(Z, Math.floor(k / 100), k % 100)) delete Z.searched[k]; }); // 나중에 그 방에서 쓰러진 사람이 있으면 표시를 거둔다
    // 방을 눈으로 훑은 만큼 찾아본 것으로 친다. 짙은 연기 속에서는 가까운 데만 보인다
    if (room && room.w && room.type !== 'stair' && !p.stair && !Z.searched[key(p.f, room.id)]) { const R = Z.murk > 0.5 ? reach(Z, p) : p.smoke > 0.6 ? 3.2 : 6.5; let a = 0, n = 0; for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) { const k = at(x, y); if (Z.F.solid[k]) continue; n++; if (!P.seen[k] && dist(p.x, p.y, x + 0.5, y + 0.5) < R && clear(Z, p.f, p.x, p.y, x + 0.5, y + 0.5)) P.seen[k] = 1; a += P.seen[k]; } if (a > n * 0.85 && !someone(Z, p.f, room.id)) { Z.searched[key(p.f, room.id)] = Z.swept[key(p.f, room.id)] = Z.t; Z.ev.push({ n: 'searched', name: room.name }); } }
    clearFloors(Z); grope(Z);
    for (let k = 0; k < N; k++) { const h = FL.fire[k], g = Z.per[Z.ff].known, x = k % W + 0.5, y = (k / W | 0) + 0.5; if (h > 0.02) fires++; if (h > 0.05 || FL.hot[k] > 0.1) { if (h <= 0.02 && FL.hot[k] > 0.1) hot++; if ([p, Z.mate, Z.mate2].some((o) => !o.solo && o.f === Z.ff && dist(o.x, o.y, x, y) < 9 && clear(Z, Z.ff, o.x, o.y, x, y))) g[k] = h > 0.02 ? 1 : 0.4; } else g[k] = Math.min(g[k], FL.hot[k] > 0 ? 0.2 : 0); }
    Z.fires = fires; Z.peak = Math.max(Z.peak || 0, fires); Z.hotLeft = hot; const see = on && Z.known.some((v, k) => v === 1 && dist(p.x, p.y, k % W + 0.5, (k / W | 0) + 0.5) < 9 && clear(Z, p.f, p.x, p.y, k % W + 0.5, (k / W | 0) + 0.5)), was = Z.left; S.npcs.forEach((n) => { if (n.state === 'out' && n.byCrew && !n.safe && !n.carried) deliver(Z, n, n.byMe ? 'me' : ''); }); Z.left = left(Z).length;
    if (see && !Z.found) { Z.found = Z.t; Z.ev.push({ n: 'found' }); buddy(Z, '화점 확인! 화점을 보고 쏘세요!'); }
    if ((Z.inside || Z.t > 200) && !Z.out) {
      if (!Z.grown && fires > Z.start + E.warn && Z.hands === 'free') { Z.grown = Z.t; boss(Z, '불이 번진다! 지금 안 잡으면 이 층을 잃는다! 관창 잡아!'); }
      if (!Z.said.big && fires > Z.limit * 0.6) { Z.said.big = 1; say(Z, '지휘대', `밖에서 봐도 ${Z.name} 불길이 커진다. 못 잡으면 철수시킨다.`, 'radio'); }
      if (fires > Z.limit) { say(Z, '지휘대', `${Z.name} 전체로 번졌다! 전원 철수, 전원 철수!`, 'radio'); lose(Z, 'spread'); return; }
    }
    if (!Z.inside && !Z.out && Z.t > 40 && p.f === 1 && p.y > 20 && !(Z.goMsg > Z.t) && !held(Z).length && !(p.air < E.air * 0.5)) { Z.goMsg = Z.t + 45; say(Z, '팀장', '뭐 해, 빨리 진입해! 2팀 호스만으로는 못 끈다!'); }
    if (!Z.said.gate && Z.t > 3.5 && !p.mask) { Z.said.gate = 1; say(Z, '팀장', '여기서 면체 쓰고 진입해! 나는 1층에서 무전으로 지휘한다.'); }
    if (!Z.said.line && p.mask && p.y < E.gate - 1.5) { Z.said.line = 1; buddy(Z, '라이트라인 깔면서 따라가겠습니다!'); }
    if (!Z.said.alone && Z.t > 9) { Z.said.alone = 1; say(Z, '지휘대', '지금은 너희 네 명뿐이다. 후착대는 2분쯤 걸린다.', 'radio'); }
    Z.tips.forEach((q) => { if (q.told && !q.cut && q.n.state === 'down' && needs(q.n)) { q.cut = true; say(Z, '지휘대', `${NAME[q.f]} 신고자, 연락이 끊겼다.`, 'radio'); } if (!q.told && Z.t > q.t) { q.told = true; if (needs(q.n) && q.n.state === 'down') { q.cut = true; say(Z, '지휘대', `${NAME[q.f]}에서 신고한 사람이 있는데 연락이 끊겼다.`, 'radio'); } else if (needs(q.n)) say(Z, '지휘대', `대피한 사람 말로는 ${NAME[q.f]}에 사람이 남아 있다.`, 'radio'); } });
    if (Z.fill > 2.6 && !Z.said.door && !Z.inside) { Z.said.door = 1; boss(Z, '문부터 만져 보고 열어!'); }
    if (Z.alarm && Z.inside && Z.t - Z.inside > 22) { Z.alarm = false; say(Z, '지휘대', `관계인이 수신기에서 경종을 껐다. ${Z.name} 진압조, 상황 송신바람.`, 'radio'); }
    if (Z.found && !Z.out && fires > 6 && Z.t - Z.found > 14 && !(Z.fought > 2) && !Z.said.push && Z.hands === 'hose') { Z.said.push = 1; buddy(Z, '관창 여세요! 방 안까지 물을 넣어야 꺼집니다!'); }
    if (!Z.out && fires === 0 && (Z.inside || Z.hose2.fought)) { Z.out = S.out = Z.t; for (let k = 0; k < N; k++) if (FL.fire[k] > 0) FL.fire[k] = 0; Z.hot0 = Math.max(1, hot); Z.ev.push({ n: 'out' }); boss(Z, '불길 잡았다! 진입 대원 창문 열어 연기 빼고, 남은 불씨 찾아 적셔!'); }
    if (Z.out && !Z.done) {
      if (fires) Z.idle = 0; else if (Z.hotLeft <= Math.max(2, Z.hot0 * 0.12)) { Z.done = Z.t; for (let k = 0; k < N; k++) if (FL.hot[k] > 0) { FL.fire[k] = 0; FL.fuel[k] = 0; } Z.ev.push({ n: 'done' }); boss(Z, Z.left ? `${Z.name} 완전 진압! 관창 내려놓고 흩어져서 사람 찾아! 창문도 열고!` : `지휘대, ${Z.name} 완전 진압. 잔화 없음.`); if (Z.left) say(Z, '지휘대', `아직 안 나온 사람 ${Z.left > 1 ? '다수' : '1명'}. 전 대원 인명 검색.`, 'radio'); }
      else { // 적시지 않고 두면 불씨가 다시 붙는다
        Z.idle = Z.spray || Z.hose2.spray ? 0 : (Z.idle || 0) + 0.4; if (Z.idle > 24 && Z.rekindle < 2) { const l = []; for (let k = 0; k < N; k++) if (FL.hot[k] > 0.5 && FL.fuel[k] > 0.15 && FL.wet[k] < 0.3) l.push(k); if (l.length) { const k = l[Math.floor(Z.R() * l.length)]; FL.fire[k] = 0.25; Z.rekindle++; Z.idle = 0; say(Z, '진압 2', '저기 다시 불 붙었습니다!'); } } }
    }
    // 갇힌 사람은 살려 달라고 외친다. 벽 너머라도 가까우면 들린다. 쓰러진 사람은 소리가 없다
    if (Z.t > (Z.cryT || 6)) { const l = S.npcs.filter((n) => n.f === p.f && n.trapped && n.state === 'sleep' && !n.guide && dist(n.x, n.y, p.x, p.y) < 13); if (l.length && !p.stair) { const n = l[Math.floor(Z.R() * l.length)]; const weak = n.air < 30 ? 2 : n.air < 65 ? 1 : 0; Z.cryT = Z.t + 6 - weak + Z.R() * (4 - weak); Z.ev.push({ n: 'cry', o: n, weak, text: weak > 1 ? Z.R.pick(['콜록... 콜록...', '여기... 콜록...']) : weak ? Z.R.pick(['콜록, 콜록! 숨을... 못 쉬겠어요!', '콜록! 여기... 여기요!']) : n.help === 'leg' ? Z.R.pick(['여기요! 다리를 못 움직여요!', '누구 없어요? 저 못 걸어요!']) : Z.R.pick(['살려 주세요! 여기 있어요!', '여기 사람 있어요!', '연기가 들어와요! 빨리요!']) }); } else Z.cryT = Z.t + 1; }
    if (Z.left !== was && !Z.left) say(Z, '지휘대', '구조대상자 전원 구조완료.', 'radio');
    if (Z.done && !Z.left) { Z.took = Z.t; Z.state = 'win'; Z.ev.push({ n: 'win' }); boss(Z, '불도 껐고 사람도 다 나왔다. 수고했다.'); }
  }
  // 한 층의 방을 모두 찾아봤고 남은 사람도 없으면 그 층 계단 방화문에 동그라미를 그린다. 나중에 쓰러진 사람이 있으면 지운다
  function clearFloors(Z) {
    Z.S.B.floors.forEach((F, f) => { if (F.none) return; const all = F.rooms.every((r) => !r.w || r.type === 'stair' || r.type === 'hall' || Z.searched[key(f, r.id)]) && (f !== Z.ff || Z.done) && !Z.S.npcs.some((n) => n.f === f && !n.safe && !n.stair && n.state !== 'out' && (needs(n) || n.carried)); if (all && !Z.clearF[f]) { Z.clearF[f] = Z.t; Z.ev.push({ n: 'searched', name: NAME[f] }); if (!Z.saidF[f]) { Z.saidF[f] = 1; say(Z, '지휘대', `${NAME[f]} 검색 끝. 방화문에 동그라미 표시했다.`, 'radio'); } } else if (!all) Z.clearF[f] = 0; });
  }
  // 앞이 안 보일 때 벽을 짚고 가다 문틀이 손에 닿으면 잠깐 보인다. 한 번 닿은 문은 가까이 있는 동안 흐리게 남는다
  function grope(Z) {
    const p = Z.me; if (steps(Z, p)) return; const F = Z.F, X = Math.floor(p.x), Y = Math.floor(p.y), blind = p.smoke > 0.15 || (p.f === Z.ff && Z.murk > 0.3 && p.smoke > 0.05), wallBy = [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => fits(X + i, Y + j) && F.t[at(X + i, Y + j)] === T.WALL && Math.abs(p.x - X - 0.5 - i) < 1.35 && Math.abs(p.y - Y - 0.5 - j) < 1.35)); if (!blind || !wallBy) return;
    F.doors.forEach((d) => { if (d.gone) return; const k = p.f + '|' + d.x + ',' + d.y, x = d.x + 0.5, y = d.y + 0.5, q = dist(p.x, p.y, x, y); if (q > E.touch || !G.DIR.some(([i, j]) => fits(d.x + i, d.y + j) && F.t[at(d.x + i, d.y + j)] !== T.WALL && dist(p.x, p.y, x + i, y + j) < q + 0.3 && clear(Z, p.f, p.x, p.y, x + i * 0.9, y + j * 0.9))) return; const was = Z.groped[k]; Z.groped[k] = Z.t; if (was === undefined || Z.t - was > 12) { Z.ev.push({ n: 'touch', d }); } });
  }
  // 할 일: [글, 끝났는지, 덧붙임, 머리글인지]
  D.entryTodo = (Z) => {
    const p = Z.me, at0 = Math.abs(p.f - Z.ff), l = [];
    if (Z.leave && !Z.done || Z.leave && p.mask) l.push([Z.spare ? '1층 정문에서 공기통 바꾸기' : '1층 정문으로 나가기', false, '1분 안에']);
    if (!Z.done) l.push(['불 끄기', false, '', true], ['1층에서 면체 쓰고 진입하기', p.mask], [`${Z.name}으로 ${Z.ff > 1 ? '올라가기' : Z.ff < 1 ? '내려가기' : '들어가기'}`.replace('1층으로 들어가기', '1층 안쪽으로 들어가기'), at0 === 0 || !!Z.found, `지금 ${NAME[p.f]}`], ['호스에 물 채우기', Z.wet, Z.fill && !Z.wet ? '물 오는 중' : ''], ['불난 곳 찾기', !!Z.found], ['불길 잡기', !!Z.out, Z.found && !Z.out ? Z.hands === 'free' ? '관창 다시 잡아야 한다' : `타는 넓이 ${Math.round((Z.fires || 0) * D.CELL * D.CELL)}㎡` : ''], ['남은 불씨 적시기', !!Z.done, Z.out && !Z.done ? `남은 자리 ${Z.hotLeft}곳` : '']);
    l.push(['사람 구하기', false, '', true], [held(Z).length ? p.load && !p.load.aide ? '같이 들 대원 기다리며 끌기' : '1층 구급대에 넘기기' : '못 나온 사람 찾기', !Z.left, `안 나온 사람 ${Z.left}명`]); // 제보는 몇 층인지만 알려 준다. 어두워서 방 이름은 들어도 쓸 데가 없다
    [...new Set(Z.tips.filter((q) => q.told).map((q) => q.f))].forEach((f) => { const on = Z.tips.filter((q) => q.told && q.f === f && needs(q.n)), cut = on.filter((q) => q.cut).length; l.push([`${NAME[f]}에 사람 있다는 말`, !on.length, on.length > 1 ? cut === on.length ? `${cut}명 연락 끊김` : `${on.length}명${cut ? `, ${cut}명 연락 끊김` : ''}` : cut ? '연락 끊김' : '']); }); const nx = Z.squads.find((q) => !q.here); if (nx) { const s = Math.max(0, Math.ceil(nx.at - Z.t)); l.push([`${nx.job} 도착까지`, false, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`]); } return l;
  };
  D.stillIn = left; D.needsHelp = needs; D.roomKey = key;
})(globalThis.D = globalThis.D || {});
