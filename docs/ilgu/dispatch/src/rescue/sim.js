// 복사본: fire-dispatch/src/rescue/sim.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 복사본: fire-escape/src/sim.js (tools/copy-rules.js가 만든다. 여기서 고치지 말 것)
// 게임 규칙: 위반, 불, 연기, 경보, 사람들, 플레이어. 화면 없이도 돌아간다
(function (G) {
  'use strict';
  const { W, H, T, at, DIR } = G, N = W * H;
  // 연기 시간표는 실제 자료에 맞췄다 (tests/pace.js로 잰다): 불꽃 화재 감지 30~45초, 복도로 1초에 0.2~0.3m씩 옅게 번지고, 불난 층 복도가 시커메지는 것은 3~4분 뒤
  const C = G.C = {
    dayTime: 300, walk: 5.2, dayWalk: 7.6, dayFix: 0.55, crouch: 2.7, sight: 14, reach: 1.75,
    wakeNormal: 32, wakeCast: 55, wakeSilent: 170, ramp: 300, evacRamp: 300, start: 0.1, evacStart: 0.1, leakFire: 0.0006, leakWood: 0.012, stair: 2.8, cap: 10, smoke: 1.1, evacSmoke: 1.1, few: 0.12, haze: 0.2, lift: 0.004, draft: 0.1, thin: 0.9, grow: 0.045, spread: 0.07, brigade: 180, lostCall: 180, othersCall: 150, crewWalk: 3.8,
    hoseLen: 25, hosePower: 0.3, hoseDry: 0.7, hoseWet: 0.17, valve: 1.5, creep: 0.8, evacCreep: 0.8, rise: 0.12, full: 1.8, sink: 0.00004, choke: 14, gas: 9, gasLow: 2.6, thick: 1, thickLow: 1.8, towelWet: 0.5, towelDry: 0.85, lifeTime: 95, extTime: 8, extMax: 9, clearTime: 9,
  };
  const VT = {
    firedoor: { name: '열어 둔 방화문', fix: '고임목 빼고 방화문 닫기', time: 1.6 },
    clutter: { name: '복도 적치물', fix: '적치물 치우기', time: 4 },
    stairjunk: { name: '계단 적치물', fix: '계단 물건 치우기', time: 4 },
    bell: { name: '경종 정지', fix: '', time: 0 },
    cast: { name: '비상방송 정지', fix: '', time: 0 },
    hydrant: { name: '소화전 앞 물건', fix: '소화전 앞 치우기', time: 4 },
    tap: { name: '문어발 콘센트', fix: '플러그 뽑아 정리하기', time: 2 },
    descent: { name: '완강기 앞 가구', fix: '완강기 앞 가구 옮기기', time: 4 },
    descbad: { name: '고장 난 완강기', fix: '', time: 0 },
    ext: { name: '압력 빠진 소화기', fix: '새 소화기로 바꾸기', time: 2 },
    light: { name: '꺼진 피난구유도등', fix: '고장 난 유도등 고치기', time: 2 },
    guide: { name: '꺼진 통로유도등', fix: '고장 난 유도등 고치기', time: 2 },
    turn: { name: '방향이 반대인 통로유도등', fix: '유도등 방향 바로잡기', time: 2 },
    lock: { name: '잠긴 후문', fix: '후문 자물쇠 풀기', time: 2 },
    detector: { name: '커버가 씌워진 감지기', fix: '감지기 커버 벗기기', time: 2 },
    detoff: { name: '떨어져 나간 감지기', fix: '감지기 다시 끼우기', time: 2.5 },
  };
  G.VT = VT;
  // 길을 막는 물건들. 무거울수록 치우는 데 오래 걸린다
  const JUNK = { boxes: ['쌓인 짐', 1], bike: ['자전거', 0.6], stroller: ['유모차', 0.45], rack: ['빨래 건조대', 0.5], parcels: ['택배 상자 더미', 1.1], chairs: ['버려진 의자', 0.8] };
  // 완강기 고장: 이름, 고장 난 부분, 고치는 법, 그대로 매달렸을 때
  const DFAULT = { rope: ['로프 없는 완강기', 'reel', 'swap', ''], gov: ['속도조절기가 깨진 완강기', 'gov', 'swap', '깨진 속도조절기가 속도를 잡아 주지 못했다.'], belt: ['벨트가 뜯어진 완강기', 'belt', 'swap', '뜯어진 벨트가 몸무게를 못 버텼다.'], bolt: ['지지대가 풀린 완강기', 'brac', 'tighten', '풀린 지지대가 벽에서 빠졌다.'] };
  G.DFAULT = DFAULT; G.descFault = (S, h) => S.viol.find((v) => v.type === 'descbad' && v.target === h.id && !v.fixed);
  // 방화문을 괴어 놓은 물건: 이름, 문을 닫는 말
  const PROP = { brick: ['벽돌', '벽돌 치우고'], jug: ['생수통', '생수통 치우고'], ext: ['소화기', '소화기 치우고'], pot: ['화분', '화분 치우고'], wedge: ['나무 쐐기', '나무 쐐기 빼고'] };
  // 소화기 고장: 이름, 교체했을 때 하는 말, 밤에 집어 든 순간, 나오는 시간
  const EFAULT = { low: ['압력 빠진 소화기', '바늘이 노란 칸에 떨어져 있었다. 압력이 빠진 것이다.', '압력 바늘이 바닥이다. 거의 나오지 않을 것 같다.', 1.2], pin: ['안전핀 없는 소화기', '안전핀과 봉인이 없었다. 누가 이미 쓴 것이다.', '안전핀이 없다. 누가 벌써 쓴 소화기다.', 1], hose: ['호스가 갈라진 소화기', '호스가 갈라져 있었다. 분말이 옆으로 샌다.', '호스가 갈라져 있다. 분말이 옆으로 샌다.', 2], old: ['10년 넘은 소화기', '만든 지 10년이 넘었다. 분말이 굳어 있었다.', '너무 오래된 소화기다. 분말이 굳었는지 무겁게 덜그럭거린다.', 2] };
  // 압력계 바늘 각도. 초록 칸은 -36에서 36도. 지도 위 작은 압력계와 가까이서 본 그림이 같은 값을 쓴다
  G.extNo = (S, h) => ([...String(h.id)].reduce((a, q) => a * 31 + q.charCodeAt(0) | 0, S.seed) >>> 8) + (S.extSeen && S.extSeen[h.id] === 'new' ? 1 : 0);
  G.extDeg = (S, h) => { const v = G.extFault(S, h), r = G.rng(G.extNo(S, h) * 31 + 7); return v && v.ef === 'low' ? -78 + r() * 26 : -27 + r() * 54; };
  G.EFAULT = EFAULT; G.extFault = (S, h) => S.viol.find((v) => v.type === 'ext' && v.target === h.id && !v.fixed);
  G.PROP = PROP; G.JUNK = JUNK; G.violName = (v) => v.fault ? DFAULT[v.fault][0] : v.ef ? EFAULT[v.ef][0] : v.type === 'stairjunk' ? `계단 ${v.stair}의 ${JUNK[v.junk][0]}` : v.type === 'clutter' ? `복도의 ${JUNK[v.junk || 'boxes'][0]}` : v.type === 'firedoor' ? `${PROP[v.prop][0]}${v.prop === 'ext' || v.prop === 'wedge' ? '' : '으'}로 괴어 둔 계단 ${v.door.stair} 방화문` : v.room ? `${v.room} ${VT[v.type].name}` : VT[v.type].name;

  G.newGame = function (opt) {
    const seed = opt.seed >>> 0, rnd = G.rng(seed), B = G.makeBuilding();
    const S = {
      seed, rnd, B, role: opt.role || 'evac', practice: !!opt.practice, phase: 'day', t: 0, dayLeft: C.dayTime, nt: 0,
      floors: B.floors.map((F) => ({ smoke: new Float32Array(N), next: new Float32Array(N), fire: new Float32Array(N), fuel: new Float32Array(N), wet: new Float32Array(N), hot: new Float32Array(N), block: new Uint8Array(N) })),
      viol: [], npcs: [], detected: [], ev: [], msg: [], tool: null, taken: {}, hold: null, trans: null, visited: new Set(),
      lines: [], home: B.homes[opt.role] || B.homes.evac, p: { f: (B.homes[opt.role] || B.homes.evac).f, x: (B.homes[opt.role] || B.homes.evac).x, y: (B.homes[opt.role] || B.homes.evac).y, a: Math.PI / 2, air: 100, crouch: false, moving: false, step: 0, burn: 0 },
      log: { woke: 0, receiver: null, seenFire: null, call: null, callRight: false, broadcast: null, sprayed: 0, cleared: 0, clearTime: 0, saved: 0, doorsShut: 0, descent: false },
      alarm: { at: null, bell: true, on: false, cast: true, broadcast: false }, brigadeAt: null, brigade: false, power: true, field: null, fieldT: 0, acc: 0,
    };
    // ---- 완강기: 판마다 다른 창가에 단다. 왼쪽과 오른쪽에 하나씩
    const dr = G.rng(seed + 9111); B.floors.forEach((F) => { if (F.descent.length) { const L = G.windowSpots(F); F.descent = F.descent.map((d, i) => { const c = L.filter((q) => q.ax >= 23 === (i === 0)); return c.length ? Object.assign({}, d, dr.pick(c)) : d; }); } });
    // ---- 위반 고르기: 종류마다 있을 수도 없을 수도 있고, 개수도 판마다 다르다
    const add = (type, f, d) => { S.viol.push(Object.assign({ id: S.viol.length, type, f, fixed: false }, d)); };
    const count = (...w) => { let q = rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < w.length; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
    const floorsOf = (n) => rnd.shuffle([0, 1, 2, 3, 4, 5]).slice(0, n);
    const of = rnd.int(6); S.origin = [of, rnd.pick(B.floors[of].plan.fires)];
    const doors = []; B.floors.forEach((F) => F.doors.forEach((d) => { if (d.kind === 'fire') doors.push(d); }));
    // 불난 층 방화문이 열려 있을 때가 가장 위험하므로 조금 더 자주 고른다
    const list = rnd.shuffle(doors); if (rnd() < 0.6) list.sort((a, b) => (b.f === of) - (a.f === of));
    const nd = count(1, 3, 4, 3); list.slice(0, nd).forEach((d) => { d.open = d.propped = true; add('firedoor', d.f, { door: d, x: d.x, y: d.y }); });
    const lamps = list.slice(nd).map((d) => ['light', d]); B.floors.forEach((F) => F.guides.forEach((g) => { if (!F.plan.clutter.some((c) => [[c[0], c[1]], [c[2], c[3]]].some(([x, y]) => G.dist(x + 0.5, y + 0.5, g.cx, g.cy) < 1))) lamps.push(['guide', g]); }));
    rnd.shuffle(lamps).slice(0, count(3, 4, 3, 1)).forEach(([t, d]) => add(t, d.f, { sign: d, x: d.cx === undefined ? d.x : d.cx - 0.5, y: d.cy === undefined ? d.y : d.cy - 0.5 }));
    floorsOf(count(1, 3, 3, 2)).forEach((f) => { const c = rnd.pick(B.floors[f].plan.clutter), cells = [[c[0], c[1]], [c[2], c[3]]]; add('clutter', f, { cells, x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2 }); cells.forEach(([x, y]) => { S.floors[f].block[at(x, y)] = 1; }); });
    if (rnd() < 0.3) { S.alarm.bell = false; add('bell', B.receiver.f, { x: B.receiver.x + 0.5, y: B.receiver.y }); }
    if (rnd() < 0.22) { S.alarm.cast = false; add('cast', B.receiver.f, { x: B.receiver.x + 0.5, y: B.receiver.y }); }
    floorsOf(count(3, 4, 2)).forEach((f) => { const h = rnd.pick(B.floors[f].hydrants); add('hydrant', f, { cells: [[h.ax, h.ay]], x: h.ax, y: h.ay, target: h.id }); S.floors[f].block[at(h.ax, h.ay)] = 1; });
    [of, ...floorsOf(6).filter((f) => f !== of)].slice(0, count(2, 4, 3)).forEach((f) => { // 있으면 하나는 불날 층에
      const F = B.floors[f], tap = rnd.pick(F.plan.taps); if (f === of && tap === S.origin[1]) return; const r = F.rooms.find((q) => q.name === tap);
      const c = G.freeCells(F, r).filter(([x, y]) => DIR.some(([a, b]) => F.t[at(x + a, y + b)] === T.WALL) && !DIR.some(([a, b]) => F.t[at(x + a, y + b)] === T.DOOR));
      const [x, y] = rnd.pick(c.length ? c : G.freeCells(F, r)); add('tap', f, { x, y, room: r.name });
    });
    const bad = S.viol.find((v) => v.type === 'tap' && v.f === of), spot = bad ? bad.room : S.origin[1];
    if (rnd() < 0.5) { const f = 3 + rnd.int(3), d = rnd.pick(B.floors[f].descent); add('descent', f, { cells: [[d.ax, d.ay]], x: d.ax, y: d.ay, target: d.id }); S.floors[f].block[at(d.ax, d.ay)] = 1; }
    { const q = G.rng(seed + 4409); S.viol.forEach((v) => { if (v.door) v.prop = v.door.prop = q.pick(Object.keys(PROP)); }); }
    floorsOf(count(3, 3, 1)).forEach((f) => { const h = rnd.pick(B.floors[f].ext); add('ext', f, { x: h.ax, y: h.ay, target: h.id }); });
    { const q = G.rng(seed + 5077); S.viol.forEach((v) => { if (v.type === 'ext') v.ef = q.pick(Object.keys(EFAULT)); }); }
    if (rnd() < 0.35) { S.lock = null; add('lock', 1, { x: 0, y: 13.5 }); S.lock = S.viol[S.viol.length - 1]; }
    if (rnd() < 0.4) { // 불날 방일 때도 있고 엉뚱한 방일 때도 있다
      const f = rnd() < 0.5 ? of : rnd.int(6), F = B.floors[f], name = f === of && rnd() < 0.7 ? spot : rnd.pick(F.plan.fires), r = F.rooms.find((q) => q.name === name), cx = r.x + r.w / 2 - 0.5, cy = r.y + r.h / 2 - 0.5;
      const [x, y] = G.freeCells(F, r).sort((a, b) => G.dist(a[0], a[1], cx, cy) - G.dist(b[0], b[1], cx, cy))[0]; add(rnd() < 0.5 ? 'detector' : 'detoff', f, { x, y, room: name });
    }
    // ---- 길 막는 물건의 종류와 계단에 둔 물건. 같은 층의 두 계단을 한꺼번에 막지는 않는다
    { const jr = G.rng(seed + 5519), kinds = jr.shuffle(Object.keys(JUNK)); let n = 0; const next = () => kinds[n++ % kinds.length]; S.viol.forEach((v) => { if (v.type === 'clutter') v.junk = next(); });
      const many = [0, 1, 1, 2, 2, 3][jr.int(6)]; jr.shuffle([1, 2, 3, 4, 5]).slice(0, many).forEach((f) => { const s = jr.pick(G.STAIRS), land = Math.floor(s.land), row = (c) => { const y = c[1] < land ? c[1] + 2 : c[1]; return [[c[0], y], [c[0] + 1, y]]; }; let k = next(); if (k === 'boxes') k = next(); const cells = row(s.down), low = row(s.up);
        add('stairjunk', f, { cells, low, stair: s.id, junk: k, x: cells[0][0] + 0.5, y: cells[0][1] }); cells.forEach(([x, y]) => { S.floors[f].block[at(x, y)] = 1; }); low.forEach(([x, y]) => { S.floors[f - 1].block[at(x, y)] = 1; }); }); }
    S.ownersOf = () => { const q = G.rng(seed + 8123); S.viol.forEach((v) => { if (!v.junk || v.junk === 'boxes' || q() > 0.6) return; const c = S.npcs.filter((n) => (n.f === v.f || n.f === v.f - 1) && !S.viol.some((z) => z.owner === n.id)); if (c.length) v.owner = q.pick(c).id; }); };
    { const q = G.rng(seed + 6301), all = [3, 4, 5].flatMap((f) => B.floors[f].descent.map((d) => [f, d])); q.shuffle(all).slice(0, [0, 1, 1, 2, 2, 3][q.int(6)]).forEach(([f, d]) => add('descbad', f, { x: d.ax, y: d.ay, target: d.id, fault: q.pick(Object.keys(DFAULT)) })); }
    // 화살표를 반대로 달아 둔 통로유도등. 벽만 보고 있는 화살표는 뺀다
    { const q = G.rng(seed + 1231), L = []; B.floors.forEach((F) => F.guides.forEach((g) => { if (S.viol.some((v) => v.sign === g || (v.cells && v.f === g.f && v.cells.some(([x, y]) => x === g.x && y === g.y)))) return; const w = !g.two && wrongWay(F, g); if (w) L.push([g, w]); })); q.shuffle(L).slice(0, [0, 0, 1, 1, 1, 2][q.int(6)]).forEach(([g, w]) => add('turn', g.f, { sign: g, x: g.x, y: g.y, dir: w })); }
    // ---- 탈 것
    B.floors.forEach((F, f) => {
      const fu = S.floors[f].fuel;
      for (let k = 0; k < N; k++) if (F.t[k] === T.FLOOR) { const r = F.rooms[F.room[k]]; fu[k] = r.type === 'stair' ? 0 : r.type === 'hall' ? 0.1 : 0.24; }
      F.items.forEach((i) => { for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) fu[at(x, y)] = G.FUEL[i.kind] || 0.15; });
    });
    // ---- 밤에 건물에 남아 있는 사람
    // awake: 늦게까지 일하거나 공부하는 사람. deep: 흔들어 깨워야 하는 사람. lost: 겁에 질려 어디로 갈지 모르는 사람
    const pr = G.rng(seed + 7703), qr = G.rng(seed + 8123); let who = 0;
    // 지구경종이 울리면 시끄러워서 20초 안에 거의 다 깬다. 하나씩 차례로가 아니라 몇이 한꺼번에 벌떡 일어난다. 경종이 꺼져 있으면 예전처럼 늦게 깬다(wait)
    const jolt = () => { const u = qr(), t = u < 0.45 ? 5 : u < 0.8 ? 10 : u < 0.95 ? 16 : 30; return t + qr.range(-1.3, 1.3); };
    const addNpc = (f, name, awake) => {
      const F = B.floors[f], r = F.rooms.find((q) => q.name === name), c = G.freeCells(F, r).filter(([x, y]) => !S.floors[f].block[at(x, y)] && !S.npcs.some((n) => n.f === f && G.dist(n.x, n.y, x + 0.5, y + 0.5) < 1.2)); if (!c.length) return; const [x, y] = pr.pick(c), deep = !awake && pr() < 0.07;
      const open = (a, b) => F.t[at(a, b)] === T.FLOOR && !F.solid[at(a, b)], h = open(x - 1, y) + open(x + 1, y), v = open(x, y - 1) + open(x, y + 1), lie = (h >= v ? 0 : Math.PI / 2) + (pr() < 0.5 ? Math.PI : 0);
      S.npcs.push({ id: S.npcs.length, f, x: x + 0.5, y: y + 0.5, a: awake ? pr() * 6.28 : lie, room: name, look: who++, state: 'sleep', awake: !!awake, wait: awake ? pr.range(2, 20) : Math.min(170, 7 - Math.log(1 - pr.range(0, 0.995)) * 40), deep, lost: !deep && pr() < 0.14, air: 100, step: 0, speed: pr.range(3, 4.3) });
    };
    const some = (f, names, lo, hi) => { for (let n = lo + pr.int(hi - lo + 1); n > 0; n--) addNpc(f, pr.pick(names), true); };
    pr.shuffle(B.floors[5].rooms.filter((r) => r.type === 'bed').map((r) => r.name)).slice(0, 11 + pr.int(4)).forEach((n) => addNpc(5, n, false));
    some(5, ['열람실'], 2, 3); some(5, ['휴게실', '공용 주방'], 1, 3); some(4, ['소프트웨어 회사', '건축 사무실', '잡지사', '공유 사무실', '번역 회사'], 3, 6); some(3, ['콜센터'], 2, 3); some(3, ['무역 회사', '설계사무소', '광고 회사'], 1, 3); some(2, ['자습실'], 3, 5); some(2, ['교무실'], 0, 1); some(1, ['편의점', '카페', '식당'], 1, 3); some(0, ['휴게실'], 0, 1);
    S.npcs.forEach((n) => { if (!n.awake) n.loud = Math.max(1, n.wait / jolt()); }); S.npcs.filter((n) => n.deep).slice(2).forEach((n) => { n.deep = false; }); // 술에 취했거나 귀마개를 낀 사람은 많아야 둘
    S.ownersOf(); delete S.ownersOf;
    // ---- 그날 밤의 사정: 하나나 둘을 뽑는다
    S.scene = rnd.shuffle(['away', 'dark', 'late', 'trapped', 'fuel', 'early', 'calm']).slice(0, 1 + rnd.int(2)); S.doorShut = rnd() < 0.3;
    return S;
  };

  const say = (S, text, kind) => { S.msg.push({ text, kind: kind || '', t: 0 }); };
  const ev = (S, n, d) => { S.ev.push([n, d]); };
  G.say = say;

  // ---- 지나갈 수 있는지
  G.locked = (S, x) => !!(x === 0 && S.lock && !S.lock.fixed);
  G.guideOff = (S, f, g) => S.viol.some((v) => v.type === 'guide' && v.sign === g && !v.fixed);
  // 화살표가 실제로 가리키는 쪽
  G.guideDir = (S, g) => { const v = S.viol.find((q) => q.type === 'turn' && q.sign === g && !q.fixed); return v ? v.dir : [g.dx, g.dy]; };
  function wrongWay(F, g) { let best = null, run = 3; (g.floor ? DIR.filter(([a, b]) => a !== g.dx || b !== g.dy) : [[-g.dx, -g.dy]]).forEach(([a, b]) => { let n = 0; for (;;) { const X = g.x + a * (n + 1), Y = g.y + b * (n + 1); if (X < 0 || Y < 0 || X >= W || Y >= H || F.t[at(X, Y)] !== T.FLOOR || F.room[at(X, Y)] !== 0) break; n++; } if (n && F.dist[at(g.x + a, g.y + b)] < F.dist[at(g.x, g.y)]) return; if (n > run) { run = n; best = [a, b]; } }); return best; }
  G.doorAt = (S, f, x, y) => { const F = S.B.floors[f]; if (!F.doorMap) { F.doorMap = []; F.doors.forEach((d) => { F.doorMap[at(d.x, d.y)] = d; }); } return F.doorMap[at(x, y)]; };
  function solidAt(S, f, x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    const k = at(x, y), F = S.B.floors[f], t = F.t[k];
    if (t === T.WALL || t === T.LIFT || F.solid[k] || S.floors[f].block[k]) return true;
    if (t === T.DOOR) { const d = G.doorAt(S, f, x, y); return !d.open; }
    if (t === T.EXIT) return S.phase === 'day' || G.locked(S, x);
    return false;
  }
  G.solidAt = solidAt;
  function opaque(S, f, x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    const t = S.B.floors[f].t[at(x, y)]; if (t === T.WALL || t === T.LIFT) return true;
    return t === T.DOOR && !G.doorAt(S, f, x, y).open;
  }
  // 시야 한 줄기: 벽이나 짙은 연기에서 멈춘 거리
  G.ray = function (S, f, x, y, a, max, thick) {
    const dx = Math.cos(a), dy = Math.sin(a), sm = S.floors[f].smoke; let d = 0, o = 0; const st = 0.12;
    while (d < max) { d += st; const X = Math.floor(x + dx * d), Y = Math.floor(y + dy * d); if (opaque(S, f, X, Y)) { let lo = d - st, hi = d; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (opaque(S, f, Math.floor(x + dx * m), Math.floor(y + dy * m))) hi = m; else lo = m; } return { d: hi + 0.45, wall: true }; } o += Math.min(1, sm[at(X, Y)]) * st * thick; if (o > 1) return { d, wall: false }; }
    return { d: max, wall: false };
  };
  G.sees = function (S, x, y, range, thick) {
    const p = S.p, d = G.dist(p.x, p.y, x, y); if (d > range) return false; if (d < 1.6) return true;
    if (S.phase === 'night' && Math.abs(G.angDiff(Math.atan2(y - p.y, x - p.x), p.a)) > 0.95) return false;
    return G.ray(S, p.f, p.x, p.y, Math.atan2(y - p.y, x - p.x), d, thick != null ? thick : p.crouch ? 0.2 : 0.36).d >= d - 0.7;
  };

  // ---- 불과 연기 (0.1초마다)
  // 불은 처음엔 작다가 시간이 지나면 갑자기 커진다 (시간 제곱으로 자라는 화재)
  function burnStep(S, dt) {
    const rnd = S.rnd, own = S.role === 'owner', big = Math.min(1, (own ? C.start : C.evacStart) + Math.pow(S.nt / (own ? C.ramp : C.evacRamp), 2.5)), puff = own ? C.smoke : C.evacSmoke; // 역할마다 따로 바꿀 수 있지만 지금은 같다
    S.B.floors.forEach((F, f) => {
      const L = S.floors[f], { fire, fuel, wet, smoke } = L; let burning = 0; for (let k = 0; k < N; k++) burning += fire[k];
      const thick = G.clamp(C.few + (1 - C.few) * (burning - 2) / 18, C.few, 1); // 연기 양은 불 크기로만 정한다. 두세 칸이면 옅고 스무 칸이면 가장 많다
      for (let k = 0; k < N; k++) {
        if (wet[k] > 0) wet[k] = Math.max(0, wet[k] - dt * 0.025);
        const h = fire[k]; if (h <= 0) continue; L.hot[k] = 1; // 불탄 자리에는 불씨가 남는다
        if (S.brigade) { fire[k] = Math.max(0, h - dt * 0.05); continue; }
        if (fuel[k] > 0) { fuel[k] -= dt * h * 0.0022; fire[k] = Math.min(1, h + dt * C.grow); } else fire[k] = Math.max(0, h - dt * 0.05);
        smoke[k] = Math.min(C.cap, smoke[k] + dt * h * puff * thick);
        const x = k % W, y = k / W | 0;
        if (h < 0.25) continue;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue; const X = x + i, Y = y + j, q = at(X, Y); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          if (F.t[q] === T.DOOR) { const d = G.doorAt(S, f, X, Y); if (d.kind === 'wood' && !d.open) { d.burn += dt * h; if (d.burn > 42) { d.open = d.propped = true; d.gone = true; ev(S, 'crack', [f, X, Y]); } } if (!d.open) continue; if (i && j) continue; const X2 = X + i, Y2 = Y + j, q2 = at(X2, Y2); if (F.t[q2] === T.FLOOR && fire[q2] <= 0 && fuel[q2] > 0 && rnd() < dt * h * 0.03) fire[q2] = 0.06; continue; }
          if (F.t[q] !== T.FLOOR || fire[q] > 0 || fuel[q] <= 0.02 || (i && j && F.t[at(x + i, y)] === T.WALL && F.t[at(x, y + j)] === T.WALL)) continue;
          const fv = L.block[q] ? 1 : fuel[q];
          if (rnd() < dt * h * fv * C.spread * (0.3 + 0.7 * big) * (S.quick === f ? 1.4 : 1) * (1 - wet[q])) { fire[q] = 0.06; if (L.block[q]) fuel[q] = 1; }
        }
      }
    });
  }
  function smokeStep(S) {
    const creep = S.role === 'owner' ? C.creep : C.evacCreep;
    S.B.floors.forEach((F, f) => {
      const L = S.floors[f], a = L.smoke, b = L.next, K = 0.21; let any = false;
      for (let k = 0; k < N; k++) if (a[k] > 0.001) { any = true; break; }
      if (!any && !(f && S.floors[f - 1].smoke[at(G.STAIRS[0].x, 2)] > 0.002) && !(f && S.floors[f - 1].smoke[at(42, 25)] > 0.002)) return;
      if (!L.leak) L.leak = new Float32Array(N);
      const g = L.leak; for (let k = 0; k < N; k++) g[k] = F.t[k] === T.WALL || F.t[k] === T.LIFT ? 0 : 1;
      F.doors.forEach((d) => { g[at(d.x, d.y)] = d.open ? (d.kind === 'fire' && f === S.origin[0] ? 0.25 + 0.75 * (d.flow || 0) : 1) : d.kind === 'fire' ? C.leakFire : C.leakWood; });
      b.set(a);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x; if (!g[k]) continue;
        if (x < W - 1 && g[k + 1]) { const q = (a[k] - a[k + 1]) * K * Math.min(1, 0.012 + Math.max(a[k], a[k + 1]) * creep) * Math.min(g[k], g[k + 1]); b[k] -= q; b[k + 1] += q; }
        if (y < H - 1 && g[k + W]) { const q = (a[k] - a[k + W]) * K * Math.min(1, 0.012 + Math.max(a[k], a[k + W]) * creep) * Math.min(g[k], g[k + W]); b[k] -= q; b[k + W] += q; }
      }
      F.exits.forEach(([x, y]) => { b[at(x, y)] *= 0.93; });
      const keep = S.brigade ? 0.996 : S.out ? 0.998 : S.crew ? 0.9993 : 0.99985; for (let k = 0; k < N; k++) b[k] *= keep;
      L.smoke = b; L.next = a;
    });
    // 계단은 위아래로 이어진 굴뚝이다. 연기는 맨 위층 천장부터 쌓이고(full), 다 차면 아래층으로 차 내려온다. 불난 층보다 아래로는 거의 내려가지 않는다
    // 지나가는 층에도 옅은 연기(haze)가 남고, 그보다 많은 것만 위로 솟는다. 열린 방화문은 굴뚝처럼 복도 연기를 빨아들인다(draft)
    G.STAIRS.forEach((s) => {
      // 불난 층 계단참은 연기가 지나는 길목이라, 문 앞 복도가 짙을수록 짙다(gate)
      let gate = 0; const o = S.origin && S.origin[0]; if (o != null) S.B.floors[o].doors.forEach((d) => { if (d.kind !== 'fire' || d.stair !== s.id) return; d.flow = d.open ? Math.min(1, (d.flow || 0) + 0.004) : 0; if (!d.open) return; /* 바람길은 문이 5초쯤 열려 있어야 제대로 생긴다. 사람이 지나가며 잠깐 연 문으로는 조금만 샌다 */ const sm = S.floors[o].smoke, inn = [], out = []; DIR.forEach(([i, j]) => { const X = d.x + i, Y = d.y + j, k = at(X, Y); if (S.B.floors[o].t[k] !== T.FLOOR) return; (X >= s.x && X < s.x + s.w && Y >= s.y && Y < s.y + s.h ? inn : out).push(k); }); if (inn.length && out.length) { gate = Math.max(gate, Math.min(0.45, sm[out[0]] * 0.6)); const q = Math.max(0, sm[out[0]] - 0.05 - sm[inn[0]] * 0.8) * C.draft * d.flow * d.flow; sm[out[0]] -= q; sm[inn[0]] += q; } });
      for (let f = 4; f >= 0; f--) { const a = S.floors[f].smoke, b = S.floors[f + 1].smoke, above = f >= S.origin[0], haze = f === o ? Math.max(C.haze, gate) : C.haze; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
        const k = at(x, y); if (!S.B.floors[f].t[k] || !S.B.floors[f + 1].t[k]) continue;
        const go = a[k] * C.lift + Math.max(0, a[k] - haze) * C.rise, up = b[k] < C.full ? Math.min(go, (C.full - b[k]) * 0.5) : Math.max(0, a[k] - b[k]) * C.rise, down = b[k] > a[k] ? (above ? Math.max(0, b[k] - C.full) * C.rise : (b[k] - a[k]) * C.sink) : 0; a[k] += down - up; b[k] += up * C.thin - down;
      } }
    });
  }
  function ignite(S, f, x, y) { const L = S.floors[f], k = at(x, y); L.fire[k] = Math.max(L.fire[k], 0.3); L.fuel[k] = Math.max(L.fuel[k], 0.9); ev(S, 'ignite', [f, x, y]); }

  function detect(S) {
    S.B.floors.forEach((F, f) => F.rooms.forEach((r) => {
      if (r.type === 'stair' || r.hit || S.viol.some((v) => (v.type === 'detector' || v.type === 'detoff') && !v.fixed && v.f === f && v.room === r.name)) return; const sm = S.floors[f].smoke;
      const spots = r.type === 'hall' ? F.plan.halls.map((h) => [h[0] + (h[2] >> 1), h[1] + (h[3] >> 1)]) : [[r.x + (r.w >> 1), r.y + (r.h >> 1)]];
      if (spots.some(([x, y]) => sm[at(x, y)] > 0.1)) { r.hit = true; S.detected.push({ f, room: r.name, t: S.nt }); if (S.alarm.at === null) S.alarm.at = S.nt; }
    }));
  }

  // ---- 밤 시작: 깨어날 때까지 미리 흘려보낸다
  const AWAY = { evac: [[5, '휴게실', '잠이 안 와 5층 휴게실에 나와 앉았다가 깜빡 졸았다.'], [5, '열람실', '5층 열람실 책상에 엎드려 잠들었다.'], [4, '공유 사무실', '4층 공유 사무실에서 밀린 일을 하다 잠들었다.'], [2, '자습실', '2층 자습실에 두고 온 책을 가지러 왔다가 잠들었다.']], owner: [[1, '관리사무실', '1층 관리사무실에서 일지를 쓰다 잠들었다.'], [0, '휴게실', '지하 휴게실에서 쉬다 잠들었다.'], [3, '탕비실', '순찰하다 3층 탕비실에서 잠깐 졸았다.']] };
  G.sleep = function (S) {
    S.phase = 'night'; S.nt = 0; S.hold = S.trans = S.tool = null; S.lines = []; S.msg.length = 0; S.notes = [];
    S.B.floors.forEach((F) => F.doors.forEach((d) => { if (!d.propped) d.open = d.closing = d.force = false; }));
    // 불은 한 곳에서만 난다. 감지기를 고치지 않은 방이 있으면 거기서 나고, 그다음은 고치지 않은 문어발 콘센트, 둘 다 없으면 다른 원인.
    // 감지기가 못 느끼는 방이라 연기가 복도나 옆방 감지기에 닿은 뒤에야 경보가 울린다. 그때는 불이 꽤 커져 있다
    const pick = (L) => L.find((v) => v.f === S.origin[0]) || L[0], blind = pick(S.viol.filter((v) => (v.type === 'detector' || v.type === 'detoff') && !v.fixed && v.room !== S.home.name)); if (blind) { S.origin = [blind.f, blind.room]; S.blind = true; }
    const taps = S.viol.filter((v) => v.type === 'tap' && !v.fixed && (!blind || (v.f === blind.f && v.room === blind.room))), tap = pick(taps); if (tap) { S.origin = [tap.f, tap.room]; tap.burned = S.tapFire = true; }
    const rnd = S.rnd, [f, name] = S.origin, F = S.B.floors[f], r = F.rooms.find((q) => q.name === name), has = (n) => S.scene.includes(n);
    const cand = F.items.filter((i) => i.room === r.id), it = tap || (cand.length ? rnd.pick(cand) : { x: r.x, y: r.y });
    const openRoom = (g, n) => S.B.floors[g].rooms.find((q) => q.name === n).doors.forEach(([x, y]) => { const d = G.doorAt(S, g, x, y); d.open = d.force = true; });
    if (has('fuel')) S.quick = f;
    ignite(S, f, it.x, it.y); if (!S.doorShut) openRoom(f, name);
    S.later = [];
    let guard = 0; const wait = (S.alarm.bell ? C.wakeNormal : S.alarm.cast ? C.wakeCast : C.wakeSilent) * (S.role === 'owner' ? 0.37 : 1) * (has('early') ? 0.45 : rnd.range(0.85, 1.1));
    S.power = true; while ((S.alarm.at === null || S.nt < S.alarm.at + wait) && guard++ < 6000) { world(S, 0.1); if (S.alarm.at !== null) { S.alarm.on = S.alarm.bell; S.alarm.broadcast = S.alarm.cast; npcStep(S, 0.1); swing(S, 0.1); } }
    S.alarm.on = S.alarm.bell; S.alarm.broadcast = S.alarm.cast; S.npcs.forEach((n) => { n.talk = null; }); S.msg.length = 0; S.wakeT = S.nt; S.log.woke = S.nt - S.alarm.at;
    S.p.x = S.home.x; S.p.y = S.home.y; S.p.f = S.home.f; S.scene = S.scene.filter((q) => q !== 'calm');
    if (has('away')) {
      const spots = (AWAY[S.role] || AWAY.evac).map(([g, n, text]) => { const Q = S.B.floors[g], c = G.freeCells(Q, Q.rooms.find((q) => q.name === n)).filter(([x, y]) => !S.floors[g].block[at(x, y)] && S.floors[g].smoke[at(x, y)] < 0.05); return { g, text, c }; }).filter((q) => { const Q = S.B.floors[q.g]; return q.g !== f && q.c.length && !Q.descent.some((d) => Q.room[at(d.ax, d.ay)] === Q.room[at(...q.c[0])]); }); // 완강기가 있는 방에서는 깨지 않는다
      if (spots.length) { const q = rnd.pick(spots), [x, y] = rnd.pick(q.c); S.p.f = q.g; S.p.x = x + 0.5; S.p.y = y + 0.5; S.notes.push(q.text); } else S.scene = S.scene.filter((q) => q !== 'away');
    }
    S.power = !(has('dark') || S.origin[1] === '전기실'); S.darkAt = S.wakeT + rnd.range(50, 160); if (!S.power) S.notes.push('불이 켜지지 않는다. 벌써 정전됐다. 휴대폰 불빛에 기대야 한다.');
    if (has('fuel')) S.notes.push('시너 냄새가 섞여 난다. 불이 빨리 번질 것이다.');
    // 혼자 못 나오는 사람: 불난 층에서 연기 때문에 방에 갇혔거나(smoke), 몸이 불편하거나 발목을 다쳐 부축이 필요한 사람(leg)
    if (has('trapped')) { const clear = (n) => S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))] < 0.05, near = S.npcs.filter((n) => n.f === f && n.state === 'sleep' && n.room !== S.origin[1] && clear(n)), far = S.npcs.filter((n) => n.f !== f && n.f > 1 && n.state === 'sleep' && clear(n)), smoky = near.length && (seedOdd(S) || !far.length), q = smoky ? near : far;
      if (q.length) { const n = rnd.pick(q); n.trapped = true; n.deep = true; n.lost = false; n.stuckIn = true; n.help = smoky ? 'smoke' : 'leg'; if (smoky) n.awake = true; else n.speed = 1.1; S.help = n.help; S.notes.push(`${G.FLOOR_NAME[n.f]} ${n.room} 쪽에서 도와 달라는 소리가 들린다.`); } else S.scene = S.scene.filter((q) => q !== 'trapped'); }
    S.ev.length = 0; return S;
  };
  // 결과 그림에 쓸 기록: 층마다 연기가 가장 짙었을 때, 탄 자리
  function mark(S) {
    const P = S.peak || (S.peak = { hall: [0, 0, 0, 0, 0, 0], A: [0, 0, 0, 0, 0, 0], B: [0, 0, 0, 0, 0, 0], burnt: new Uint8Array(N) }); if (S.phase === 'end' && S.how === 'clear') return;
    S.B.floors.forEach((F, f) => { const sm = S.floors[f].smoke; let a = 0, n = 0; for (let k = 0; k < N; k++) if (F.room[k] === 0 && F.t[k] === T.FLOOR) { a += sm[k]; n++; } P.hall[f] = Math.max(P.hall[f], a / n); G.STAIRS.forEach((s) => { P[s.id][f] = Math.max(P[s.id][f], sm[at(s.x + 1, Math.floor(s.land))]); }); });
    const fire = S.floors[S.origin[0]].fire; for (let k = 0; k < N; k++) if (fire[k] > 0.1) P.burnt[k] = 1;
  }
  function world(S, dt) {
    S.nt += dt;
    if (S.later) S.later = S.later.filter((l) => { if (S.nt < l.t) return true; ignite(S, l.v.f, l.v.x, l.v.y); l.v.burned = true; return false; });
    burnStep(S, dt); for (let i = 0; i < 5; i++) smokeStep(S);
    if (Math.round(S.nt * 10) % 5 === 0) { detect(S); mark(S); if (S.hallAt === undefined) { const F = S.B.floors[S.origin[0]], sm = S.floors[S.origin[0]].smoke; let n = 0, m = 0; for (let k = 0; k < N; k++) if (F.t[k] === T.FLOOR && F.rooms[F.room[k]] && F.rooms[F.room[k]].type === 'hall') { n++; if (sm[k] > 1) m++; } if (m > n / 2) S.hallAt = S.nt; } S.viol.forEach((v) => { if (v.door) { const st = G.STAIRS.find((q) => q.id === v.door.stair); v.peak = Math.max(v.peak || 0, ...(v.f === S.origin[0] ? S.floors.slice(v.f) : [S.floors[v.f]]).map((q) => q.smoke[at(st.x + 1, Math.floor(st.land))])); } else if (v.type === 'clutter' && v.cells.some(([x, y]) => S.floors[v.f].fire[at(x, y)] > 0.15)) v.lit = true; }); }
  }

  // ---- 길찾기: 모든 칸에서 출구까지의 비용
  const doorsOut = (S) => S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)).map(([x, y]) => [1, x, y]);
  function flow(S) { S.field = route(S, doorsOut(S), S.field, false, even(S)); if (S.npcs.some((n) => n.flee && n.state === 'go')) detour(S); }
  // 짙은 연기를 피해서 가는 길(clear)과, 나갈 길이 없을 때 물러설 방(refuge: 다른 층, nook: 불난 층)
  function detour(S) {
    S.clearAt = S.nt; S.clear = route(S, doorsOut(S), S.clear, false, even(S), true); const of = S.origin[0], safe = (f) => S.B.floors[f].rooms.filter((r) => r.w && r.doors && r.type !== 'stair' && r.type !== 'hall' && !(f === of && r.name === S.origin[1])).map((r) => { const [x, y] = [r.x + (r.w >> 1), r.y + (r.h >> 1)], c = (S.spots = S.spots || {}), id = f + r.name + r.x; if (!c[id]) c[id] = G.freeCells(S.B.floors[f], r).sort((p, q) => G.dist(...p, x, y) - G.dist(...q, x, y))[0] || 1; return c[id] === 1 ? null : [f, ...c[id]]; }).filter((q) => q && S.floors[f].smoke[at(q[1], q[2])] < 0.12);
    S.refuge = route(S, [1, 2, 3, 4, 5].filter((f) => f !== of).flatMap(safe), S.refuge, false, null, true); S.nook = route(S, safe(of), S.nook, false, null, true);
  }
  // 앞길이 시커먼 연기로 막힌 것이 보이면 대개 멈추고 돌아선다. 예닐곱에 하나쯤은 무리해서 뚫고 간다
  function balk(S, n, FD, base, s) {
    if (n.flee || n.dash || n.mask || n.follow || n.help || n.astray || n.stair || s > 0.85) return false; let X = Math.floor(n.x), Y = Math.floor(n.y), top = 0; const L = S.floors[n.f];
    for (let i = 0; i < 6; i++) { let bd = FD[base + at(X, Y)], go = null; DIR.forEach(([a, b]) => { if (X + a < 0 || Y + b < 0 || X + a >= W || Y + b >= H) return; const q = FD[base + at(X + a, Y + b)]; if (q < bd) { bd = q; go = [X + a, Y + b]; } }); if (!go) break; [X, Y] = go; const d = G.doorAt(S, n.f, X, Y); if (d && !d.open) break; top = Math.max(top, L.smoke[at(X, Y)]); }
    if (top < 0.75 || top < s + 0.15) return false; if (n.nerve === undefined) n.nerve = luck(S); if (n.nerve < 0.15) { n.dash = true; talk(S, n, 'dash'); return false; }
    S.wayR = S.wayR || G.rng(S.seed + 2467); n.flee = { tries: 1, wait: 0.8 + luck(S) * 1.6, pace: 0, f: n.f, from: S.nt }; S.balked = (S.balked || 0) + 1; talk(S, n, 'nope'); if (!(S.clearAt > S.nt - 1.6)) detour(S);
    if (!S.balkMsg && S.phase === 'night' && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 9) { S.balkMsg = true; say(S, '사람들이 연기를 보고 돌아선다. 연기 없는 쪽을 알면 불러서 데려가자.', 'warn'); }
    return true;
  }
  // 돌아선 사람이 갈 길. 맑은 길이 있으면 그리로, 없으면 다른 층이나 맑은 방으로 물러난다. true면 이번에는 움직이지 않는다
  function retreat(S, n, dt, s) {
    const q = n.flee, k = n.f * N + at(Math.floor(n.x), Math.floor(n.y)), lim = WALLED * (s > DENSE ? 4 : 1); if (q.wait > 0) { q.wait -= dt; n.stuck = true; n.a += Math.sin(S.nt * 3 + n.id) * dt * 2.4; return true; }
    if (q.f !== n.f) { q.f = n.f; if (s < 0.3) { q.pace = 2.5 + luck(S) * 4; talk(S, n, 'where'); } }
    const fleeing = !(S.clear[k] < lim); if (fleeing && !q.stuck) { q.stuck = true; } else if (!fleeing && q.stuck) { q.stuck = false; q.pace = 0; talk(S, n, 'found'); }
    if (q.pace > 0 && s < 0.4) { q.pace -= dt; if (n.astray === null || n.astray === undefined) { n.astray = q; pace(S, n, dt); n.astray = null; } return true; }
    if (!fleeing) { q.D = S.clear; return false; } q.D = S.refuge[k] < lim ? S.refuge : S.nook[k] < lim ? S.nook : null;
    if (!q.D) { q.D = S.field; if (s > 0.4) return false; q.pace = 2; return true; } // 사방이 막혔다
    if (q.D[k] < 1.5) { if (!q.end) { q.end = true; q.pace = 4 + luck(S) * 5; return true; } n.state = 'sleep'; n.trapped = n.deep = n.awake = n.hid = true; n.help = 'smoke'; n.lost = false; n.flee = null; talk(S, n, 'smoke2'); return true; }
    return false;
  }
  // 사람은 1층에 내려가서 얼마나 더 걸을지 모른다. 유도등처럼 제 층에서 가까운 계단을 고르도록 두 계단의 1층 쪽 거리 차이를 지운다
  function even(S) {
    const E = S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)); if (S.even && S.even.n === E.length) return S.even.v;
    const F = S.B.floors[1], D = new Float32Array(N).fill(1e9), q = []; E.forEach(([x, y]) => { D[at(x, y)] = 0; q.push(at(x, y)); });
    for (let i = 0; i < q.length; i++) { const k = q[i]; DIR.forEach(([p, r]) => { const X = k % W + p, Y = (k / W | 0) + r, j = at(X, Y); if (X < 0 || Y < 0 || X >= W || Y >= H || D[j] < 1e9 || F.solid[j] || (F.t[j] !== T.FLOOR && F.t[j] !== T.DOOR) || roomIn(F, j)) return; D[j] = D[k] + 1; q.push(j); }); }
    const L = ['up', 'down'].map((w) => G.STAIRS.map((s) => D[at(s[w][0], Math.floor(s.land))])), v = L.map((p) => p.map((d) => Math.max(...p) < 1e8 ? Math.max(...p) - d : 0)); S.even = { n: E.length, v }; return v;
  }
  // 목표 칸들까지의 비용. crew: 방화복과 공기호흡기를 갖춰 연기를 겁내지 않는다
  // 위층이 top인 계단 한 구간이 물건으로 막혔는지
  function flightJunk(S, s, top) { return S.viol.find((v) => v.type === 'stairjunk' && !v.fixed && !v.moved && v.f === top && v.stair === s.id); }
  // 남의 방은 지름길로 쓰지 않는다. 복도가 불로 완전히 막혔을 때만 방을 지난다. 목적지가 있는 방은 그대로 들어간다
  const THRU = 400;
  const roomIn = (F, k) => { const r = F.room[k]; return F.t[k] === T.FLOOR && r > 0 && F.rooms[r] && F.rooms[r].type !== 'stair' && F.rooms[r].type !== 'hall' ? r : 0; };
  const DENSE = 0.6, WALLED = 1e5; // 연기를 보고 돌아선 사람에게는 이보다 짙은 칸이 막힌 길이나 같다
  function route(S, goals, D, crew, add, dread) {
    D = D || new Float64Array(N * 6); D.fill(1e9); const heap = [];
    const push = (k, d) => { if (d >= D[k]) return; D[k] = d; let i = heap.length; heap.push([d, k]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; heap[i] = [d, k]; } };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    const cost = (f, k) => { const F = S.B.floors[f], L = S.floors[f], t = F.t[k]; if (t === T.WALL || t === T.LIFT || F.solid[k] || L.fire[k] > 0.12) return -1; return 1 + (dread && L.smoke[k] > DENSE ? WALLED : 0) + (crew ? 0 : L.smoke[k] * 9) + (L.block[k] ? 25 : 0) + (t === T.DOOR ? 1 : 0); };
    const own = new Set(); goals.forEach(([f, x, y]) => { push(f * N + at(x, y), 0); const r = roomIn(S.B.floors[f], at(x, y)); if (r) own.add(f * 100 + r); });
    while (heap.length) {
      const [d, K] = pop(); if (d > D[K]) continue; const f = K / N | 0, k = K % N, x = k % W, y = k / W | 0, r = roomIn(S.B.floors[f], k), shut = r && !own.has(f * 100 + r);
      DIR.forEach(([a, b]) => { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const q = at(X, Y), t = S.B.floors[f].t[q]; if (t === T.UP || t === T.DOWN) return; if (t === T.EXIT && G.locked(S, X)) return; const c = cost(f, q); if (c > 0) push(f * N + q, d + c + (shut && t === T.DOOR ? (dread ? WALLED * 3 : THRU) : 0)); });
      // 계단: 이 칸이 도착 지점이면 위층의 내려가는 칸(또는 아래층의 올라가는 칸)에서 올 수 있다
      G.STAIRS.forEach((s, si) => {
        if (y !== Math.floor(s.land)) return;
        if (x === s.up[0] && f < 5) stepIn(f + 1, s.down, f + 1); if (x === s.down[0] && f > 0) stepIn(f - 1, s.up, f);
        function stepIn(g, c, top) { const jam = (add && f === 1 ? add[g > f ? 0 : 1][si] : 0) + (flightJunk(S, s, top) ? 25 : 0); const sm = S.floors[g].smoke[at(c[0], Math.floor(s.land))]; const yy = Math.floor(s.land); [0, 1].forEach((i) => { const q = at(c[0] + i, yy); if (S.B.floors[g].t[q] === T.FLOOR) push(g * N + q, d + 7 + jam + (dread && sm > DENSE ? WALLED : 0) + (crew ? 0 : sm * 25)); }); }
      });
    }
    return D;
  }
  G.flow = flow; G.route = route;
  function arrive(o, s, down) { o.f += down ? -1 : 1; const c = down ? s.up : s.down; o.x = c[0] + 0.9; o.y = s.land; }

  function seedOdd(S) { return S.seed % 2 === 1; }
  // 사람들이 하는 말. 어둠 속에서도 들린다
  const TALK = { taught: ['아까 그 계단으로 가요!', '초록 화살표 따라가요!'], go: ['불이야!', '빨리 나가요!', '진짜 불이에요?', '계단으로 가요!', '뛰어요!', '빨리, 빨리!'], smoke: ['콜록, 콜록!', '숨을 못 쉬겠어요!', '앞이 안 보여요!'], fear: ['무서워서 못 움직이겠어요!', '다리가 안 움직여요!', '누가 같이 좀 가 줘요!', '무서워요, 혼자 못 가겠어요!', '몸이 굳었어요, 도와줘요!'], lost: ['어디로 가야 돼요?', '누구 없어요?', '무서워요!', '계단이 어디예요?'], call: ['살려 주세요!', '여기예요! 여기 사람 있어요!', '도와주세요! 못 나가겠어요!', '소방관님! 이쪽이에요!'], saved: ['살았다…! 감사합니다!', '고맙습니다, 고맙습니다!', '못 나가는 줄 알았어요!'], sent: ['네, 바로 나갈게요!', '감사합니다!'], smoke2: ['살려 주세요!', '연기 때문에 못 나가겠어요!', '여기 사람 있어요!', '복도가 안 보여요!'], leg: ['혼자서는 못 걸어요!', '여기 좀 도와주세요!', '부축 좀 해 주세요!'], follow: ['같이 가요!', '뒤에 있어요!'], dark: ['불이 꺼졌어!', '아무것도 안 보여!'], hurt: ['아야!', '발목이…!', '넘어졌어요!'], up: ['무슨 소리야?', '불났다고요?', '어, 뭐야?'], doubt: ['또 오작동 아냐?', '저번에도 오작동이었는데.', '이거 정말 불난 거 맞아?', '에이, 아니겠지.', '누가 좀 꺼 봐요.', '좀 있으면 멈추겠지.'],
    calm: ['거봐, 또 오작동이네.', '멈췄네. 아니었나 봐.', '에이, 아니겠지.'], pack: ['잠깐만, 신발!', '휴대폰 어디 있지?', '옷만 걸치고!', '뭐부터 챙기지?'], stray: ['이 길이 맞나?', '계단이 어디예요?', '어디로 가야 돼요?'], sure: ['다들 나가네. 진짜인가 봐!', '어? 진짜 불이에요?', '나도 나가야겠다!'], sniff: ['타는 냄새 나는데?', '연기잖아! 진짜 불이야!', '어, 이거 연기 아냐?'], nope: ['연기가 너무 많아! 이쪽은 아냐!', '안 돼, 연기 때문에 못 가!', '돌아가요! 이쪽 막혔어요!', '앞이 새까매요! 다른 데로!'], back: ['이쪽은 안 돼요! 돌아가요!', '다른 길 없어요?', '다시 올라가요!'], dash: ['숨 참고 뛰자!', '조금만 가면 출구야!'], where: ['이제 어디로 가요?', '다른 계단 없어요?', '어떡해, 어디로 가야 돼!'], found: ['저쪽은 연기가 없어요!', '이리로 가 봐요!'], ring: ['안 멈추네. 나가 봐야겠다.', '계속 울리잖아. 진짜인가?'] };
  // 하는 행동에 맞는 말만 한다. 의심하며 서 있는 사람이 '불이야' 하고 외치지 않는다
  const mood = (S, n, s) => n.panic > 0 ? 'fear' : s > 0.35 ? 'smoke' : n.follow ? 'follow' : n.flee ? (n.flee.pace > 0 ? 'where' : n.flee.stuck ? 'back' : 'found') : n.doubt ? (loud(S) ? 'doubt' : 'calm') : n.halt > 0 ? (n.hurt || n.stair ? '' : 'pack') : n.astray ? (n.astray.kind === 'quiet' ? '' : 'stray') : n.taught ? 'taught' : 'go';
  function talk(S, n, kind) { S.talkR = S.talkR || G.rng(S.seed + 41); const last = n.talk && n.talk.text, now = S.npcs.filter((o) => o !== n && o.f === n.f && o.talk && o.talk.until > S.t).map((o) => o.talk.text), ok = TALK[kind].filter((t) => t !== last && !(n.f === 1 && t.includes('계단'))), free = ok.filter((t) => !now.includes(t)), L = free.length ? free : ok; // 옆 사람과 같은 말을 동시에 하지 않고, // 1층에서는 계단을 찾지 않는다
    n.talk = { text: S.talkR.pick(L), until: S.t + 1.9, kind }; }
  // 멈춰 있는 사람은 왜 멈췄는지 말로 알 수 있어야 한다. 2.6초 띄우고 잠깐 쉬었다가 다시 띄운다
  function whyStill(S, n, s) { if (!(n.panic > 0 || n.doubt || n.halt > 0) || n.stair || (n.talk && n.talk.until > S.t - 0.9 - n.id * 7 % 5 * 0.2)) return; const m = mood(S, n, s); if (m) { talk(S, n, m); n.talk.until = S.t + 2.6; } }
  const FEAR = 80; // 겁에 질린 사람이 혼자 움직이기까지 걸리는 시간
  // 깨는 때와 반응은 저마다 다르다. 자던 사람은 일어나 챙기는 시간이 걸리고, 셋에 하나쯤은 오작동인 줄 알고 머뭇거린다
  const luck = (S) => (S.wakeR || (S.wakeR = G.rng(S.seed + 5077)))();
  function rise(S, n, alone) {
    if (n.state !== 'sleep') return; n.state = 'go'; n.upAt = S.nt; if (n.lost) n.panic = FEAR; talk(S, n, 'up'); if (!alone) return;
    n.halt = n.awake ? 1 + luck(S) * 9 : 5 + luck(S) * 22; const u = luck(S), t = 35 + luck(S) * 70; if (!n.lost && !n.taught && u < (S.alarm.broadcast ? 0.3 : 0.4)) n.doubt = { t, seen: 0 };
  }
  // 문밖이 시커먼 연기면 대개는 문을 닫고 방이나 계단에서 구조를 기다린다. 몇은 그래도 뛰어든다
  function shelter(S, n, d) {
    if (n.bold === undefined) n.bold = luck(S) < 0.25; if (n.bold) return false; n.state = 'sleep'; n.trapped = n.deep = n.awake = n.hid = true; n.help = 'smoke'; n.lost = false; n.doubt = n.astray = null; if (!d.propped) d.open = d.force = false; talk(S, n, 'smoke2'); return true;
  }
  // 쓰러진 까닭: 고치지 않은 것 가운데 이 사람에게 실제로 영향을 준 것
  function blame(S, n) {
    const of = S.origin[0], open = (v) => !v.fixed || v.night, F = S.B.floors[n.f], room = F.rooms[F.room[at(Math.floor(n.x), Math.floor(n.y))]] || {}, fd = (f, id) => S.viol.find((v) => v.type === 'firedoor' && open(v) && v.f === f && v.peak > 0.12 && (!id || v.door.stair === id)), slow = n.upAt === undefined || S.alarm.at === null || n.upAt > S.alarm.at + 45;
    if (S.quiet && S.quiet.back.includes(n)) return S.quiet;
    if (n.f !== of || room.type === 'stair') { const v = fd(of, room.type === 'stair' ? room.name.slice(-1) : null) || fd(of) || (n.f !== of && fd(n.f)); if (v) return v; }
    const j = S.viol.find((v) => v.jam && v.jam.took > 5 && v.jam.who.includes(n)) || S.viol.find((v) => v.led && v.led.includes(n)); if (j) return j;
    const b = S.viol.find((v) => (v.type === 'detector' || v.type === 'detoff') && open(v) && v.f === of && v.room === S.origin[1]) || (slow && S.viol.find((v) => v.type === 'bell' && open(v))); return b || null;
  }
  function lead(S, n) { n.panic = 0; n.lost = false; n.astray = n.doubt = n.flee = null; n.halt = 0; n.follow = n.f !== 1; n.woken = true; talk(S, n, 'follow'); S.leadT = 0; }

  // 외치기: 목소리는 복도와 열린 문을 따라 퍼지고, 닫힌 문 너머로는 약해진다
  G.shout = function (S) {
    const p = S.p; if (S.phase !== 'night' || S.trans || S.shoutT > S.t) return false; S.shoutT = S.t + 2.5; p.talk = { text: '불이야! 이쪽으로 대피하세요!', until: S.t + 1.6 }; ev(S, 'shout'); if (p.smoke > 0.2) p.air -= 3;
    const F = S.B.floors[p.f], D = new Float32Array(N).fill(99), q = [at(Math.floor(p.x), Math.floor(p.y))]; D[q[0]] = 0;
    for (let i = 0; i < q.length; i++) { const k = q[i]; DIR.forEach(([a, b]) => { const X = k % W + a, Y = (k / W | 0) + b, j = at(X, Y); if (X < 0 || Y < 0 || X >= W || Y >= H || F.t[j] === T.WALL || F.t[j] === T.LIFT) return; const d = D[k] + (F.t[j] === T.DOOR && !G.doorAt(S, p.f, X, Y).open ? 5 : 1); if (d < D[j] - 0.01 && d <= 15) { D[j] = d; q.push(j); } }); }
    let up = 0, led = 0; S.npcs.forEach((n) => {
      if (n.f !== p.f || n.stair) return; const d = D[at(Math.floor(n.x), Math.floor(n.y))]; if (d > 15) return;
      if (n.state === 'sleep' && !n.trapped) { n.heard = (n.heard || 0) + 1; if (n.deep && d > 4 && n.heard < 3) return; n.woken = true; rise(S, n); up++; if (n.panic > 0 && d < 9) { lead(S, n); led++; } } else if (n.state === 'go' && (n.panic > 0 || n.astray || n.doubt || n.flee)) { lead(S, n); led++; }
    });
    if (up || led) say(S, [up ? `${up}명이 듣고 깼다.` : '', led ? `${led}명이 따라온다. 계단으로 데려가자.` : ''].filter(Boolean).join(' '), 'good'); return true;
  };

  // 부축: 바로 곁에 있는 동안만 제 속도로 걷는다. 그동안 나도 느려진다
  function helped(S, n) { return n.help === 'leg' && n.follow && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 3.2; }
  // 길에 둔 물건에 걸려 넘어진다. 어둡거나 연기가 끼면 더 잘 걸린다. 다치면 절뚝이며 느려진다
  // ---- 길을 막은 물건: 맨 앞사람이 잠시 헤매다가 치운다. 나보다 두 배쯤 걸리고, 그동안 뒤에는 줄이 선다
  const JAM = { stall: 4, slow: 1.9 };
  const junkAt = (S, f, x, y) => S.viol.find((v) => !v.fixed && !v.moved && (v.type === 'clutter' || v.type === 'stairjunk') && (v.f === f ? v.cells : v.low && v.f - 1 === f ? v.low : []).some(([X, Y]) => X === x && Y === y));
  function jammed(S, n, v, dt) {
    if (!v || v.fixed || v.moved) return false; const J = v.jam || (v.jam = { t: 0, at: S.nt, who: [], need: JAM.stall + C.clearTime * (v.junk ? JUNK[v.junk][1] : 1) * JAM.slow }); wait(S, n, v);
    if (J.front !== n && J.front && S.nt - J.seen < 0.4) return true; if (J.front !== n) trip(S, n, v); J.front = n; J.seen = S.nt;
    const was = J.t; J.t += dt * (S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))] > 0.5 ? 0.5 : 1) * (n.help === 'leg' ? 0.4 : 1); n.busy = J.t > JAM.stall;
    const near = S.phase === 'night' && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 9; if (was === 0) jamTalk(S, n, 'jam'); if (was < JAM.stall && J.t >= JAM.stall) jamTalk(S, n, 'clear'); if (near && !J.told && J.who.length > 1) { J.told = true; say(S, `${JUNK[v.junk || 'boxes'][0]}에 길이 막혀 사람들이 못 나가고 있다.`, 'warn'); }
    if (J.t < J.need) return true; v.moved = true; J.took = S.nt - J.at; n.busy = false; v.cells.forEach(([x, y]) => { S.floors[v.f].block[at(x, y)] = 0; }); if (v.low) v.low.forEach(([x, y]) => { S.floors[v.f - 1].block[at(x, y)] = 0; }); S.fieldT = 0; if (near) ev(S, 'clear'); jamTalk(S, n, 'open'); return false;
  }
  function wait(S, n, v) { n.stuck = true; n.waitV = v; n.waitAt = S.nt; const J = v.jam; if (!J.who.includes(n)) { J.who.push(n); if (J.who.length > 1) jamTalk(S, n, 'queue'); } else if (!n.busy && S.nt > (n.madT || 0)) jamTalk(S, n, J.front === n ? 'jam' : 'queue'); J.took = S.nt - J.at; }
  const JAMSAY = { jam: ['길을 막아 놨잖아요!', '이걸 왜 여기 둬요!', '누가 여기다 쌓아 놨어!', '아니, 여길 막아 놓으면 어떡해요!'], clear: ['이거 같이 치워요!', '잠깐만요, 치울게요!'], queue: ['왜 안 가요!', '앞에 막혔어요?', '빨리 좀 가요!', '밀지 마세요!', '누가 길을 막아 놨대요!', '이러다 다 죽어요!'], open: ['됐어요, 가요!', '길 났어요!'] };
  function jamTalk(S, n, k) { S.jamR = S.jamR || G.rng(S.seed + 3391); n.talk = { text: fresh(S, n, S.jamR, JAMSAY[k]), until: S.t + 2.2, mad: k === 'jam' || k === 'queue' }; n.madT = S.nt + 3 + S.jamR() * 3.5; }
  // 옆 사람과 같은 말을 동시에 하지 않는다
  function fresh(S, n, r, L) { const now = S.npcs.filter((o) => o.f === n.f && o.talk && (o === n || o.talk.until > S.t)).map((o) => o.talk.text), free = L.filter((t) => !now.includes(t)); return r.pick(free.length ? free : L); }
  // 바로 앞사람이 막혀 서 있으면 그 뒤에 선다
  function queued(S, n, FD, base) { if (n.stair || n.astray) return false; const me = FD[base + at(Math.floor(n.x), Math.floor(n.y))], m = S.npcs.find((o) => o !== n && o.f === n.f && o.state === 'go' && !o.stair && o.waitV && !o.waitV.fixed && !o.waitV.moved && S.nt - o.waitAt < 0.15 && G.dist(o.x, o.y, n.x, n.y) < 1.05 && (() => { const d = FD[base + at(Math.floor(o.x), Math.floor(o.y))]; return d < me || (d === me && o.id < n.id); })()); if (!m) return false; wait(S, n, m.waitV); n.a = Math.atan2(m.y - n.y, m.x - n.x); return true; }
  function trip(S, n, v) {
    if (!v || n.hurt || (n.met || (n.met = {}))[v.id]) return; n.met[v.id] = 1; S.tripR = S.tripR || G.rng(S.seed + 77);
    if (S.tripR() > (S.power ? 0.25 : 0.45) + (S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))] > 0.35 ? 0.15 : 0)) return;
    n.hurt = true; n.hurtAt = { f: v.f, x: v.x, y: v.y }; v.hurt = (v.hurt || 0) + 1; n.speed *= 0.6; n.halt = 1.6; talk(S, n, 'hurt'); if (S.phase === 'night' && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 9) { ev(S, 'bump'); say(S, `누가 ${v.junk ? JUNK[v.junk][0] : '쌓인 물건'}에 걸려 넘어졌다.`, 'warn'); }
  }
  // ---- 유도등을 믿고 가다 길을 잃는다. 화살표가 반대면 그쪽 끝까지 가고, 꺼져 있으면 아무 방에나 들어갔다가 되돌아 나온다
  const LOST = { turn: ['화살표가 이쪽이래요!', '이쪽이 출구예요!'], off: ['출구가 어느 쪽이에요?', '표시가 하나도 없어요!'], door: ['계단이 어디였죠?', '여기 어디쯤인데!'], quiet: ['뭐야, 장난이야?', '오작동인가 봐요.', '에이, 다시 들어가자.', '꺼졌네? 괜찮은가 봐요.'], real: ['진짜 불이에요!', '장난이 아니었어요!'], end: ['어? 여기 아니에요!', '막혔어요! 돌아가요!', '여긴 그냥 방이에요!'], back: ['화살표를 다시 봐요!', '분명 화살표대로 갔는데?', '유도등이 어디 있었지?'], again: ['화살표는 이쪽이 맞는데?', '이쪽이라잖아요!', '다시 가 봐요, 이쪽이래요!'], hunt: ['이쪽이었나?', '아까 온 데 아니에요?', '계단이 안 보여요!', '어느 쪽이에요?'], found: ['저기 계단이다!', '찾았다, 저쪽이에요!'], lock: ['아니, 비상구를 왜 잠가 놔요!', '잠겼어요! 안 열려요!', '문 열어요! 사람 있어요!', '누가 열쇠 없어요?', '자물쇠를 채워 놓으면 어떡해요!'], where: ['이쪽으로 나가는 데 없어요?', '여기 창문 없어요?', '어떡해요, 어디로 가요?', '이 방으로 들어가요!'], tail: ['저 사람 따라가요!', '저쪽으로 나가나 봐요!'] };
  function wayTalk(S, n, kind) { n.talk = { text: fresh(S, n, S.wayR, LOST[kind]), until: S.t + 2.4, mad: kind === 'lock' }; }
  function floorField(S, f, x, y) { const F = S.B.floors[f], L = S.floors[f], D = new Float32Array(N).fill(1e9), q = [at(x, y)], own = roomIn(F, q[0]); D[q[0]] = 0; for (let i = 0; i < q.length; i++) { const k = q[i], r = roomIn(F, k), shut = r && r !== own; DIR.forEach(([a, b]) => { const X = k % W + a, Y = (k / W | 0) + b, j = at(X, Y); if ((shut && F.t[j] === T.DOOR) || X < 0 || Y < 0 || X >= W || Y >= H || D[j] < 1e9 || (F.t[j] !== T.FLOOR && F.t[j] !== T.DOOR) || F.solid[j] || L.block[j] || L.fire[j] > 0.05) return; D[j] = D[k] + 1; q.push(j); }); } return D; }
  function astray(S, n, v) {
    const kind = v.type === 'turn' ? 'turn' : v.type === 'light' ? 'door' : 'off'; S.wayR = S.wayR || G.rng(S.seed + 2467); if (S.wayR() > ({ turn: 0.85, off: 0.5, door: 0.45 })[kind] + (S.power ? 0 : kind === 'turn' ? 0.15 : 0.35)) return; // 깜깜하면 보이는 것은 유도등뿐이라 더 믿는다
    const F = S.B.floors[n.f], L = S.floors[n.f], x = Math.floor(n.x), y = Math.floor(n.y), D = floorField(S, n.f, x, y), L2 = [];
    F.rooms.forEach((r) => { if (!r.w || !r.doors || r.type === 'stair' || r.type === 'hall' || (n.f === S.origin[0] && r.name === S.origin[1])) return; r.doors.forEach(([a, b]) => { const d = D[at(a, b)]; if (d < 3 || d > (kind === 'turn' ? 26 : 11) || L.smoke[at(a, b)] > 0.3) return; if (kind === 'turn' && (a - v.x) * v.dir[0] + (b - v.y) * v.dir[1] < 3) return; const c = G.freeCells(F, r).filter(([p, q]) => D[at(p, q)] < d + 5 && D[at(p, q)] > d + 1); if (c.length) L2.push([d, c]); }); });
    if (!L2.length) return; L2.sort((a, b) => a[0] - b[0]); const c = S.wayR.pick(L2.slice(0, 3))[1], [gx, gy] = S.wayR.pick(c); n.astray = { D: floorField(S, n.f, gx, gy), f: n.f, t: 24, stay: S.wayR.range(2, 4), kind, go: [gx, gy], v, loop: 0, been: [[Math.floor(n.x), Math.floor(n.y)]], tries: 0, most: n.taught ? 1 : 2 + (S.wayR() < 0.5 ? 1 : 0), from: S.nt, forks: {} }; n.strays = (n.strays || 0) + 1; (v.led = v.led || []).push(n); wayTalk(S, n, kind);
    if (!v.told && S.phase === 'night' && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 9) { v.told = true; say(S, kind === 'turn' ? '화살표가 반대로 돼 있어 사람들이 엉뚱한 쪽으로 간다. 불러 세우자.' : '유도등이 꺼져 있어 사람들이 길을 못 찾는다. 불러 세우자.', 'warn'); }
  }
  // 헛걸음한 뒤에도 길을 모른다. 계단 문이나 멀쩡한 유도등이 눈에 들어오거나, 나가는 사람이 보여야 제 길을 찾는다
  const eye = (S, n, x, y, r) => { const d = G.dist(n.x, n.y, x, y); return d < r && G.ray(S, n.f, n.x, n.y, Math.atan2(y - n.y, x - n.x), d, 0).d >= d - 0.8; };
  function spotsWay(S, n) {
    const F = S.B.floors[n.f], s = S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))], r = s > 0.3 ? 2.5 : S.power ? 7 : n.astray.back !== undefined && n.astray.loop && S.nt - n.astray.from < 90 ? 3 : 4.5, broken = (g) => S.viol.some((v) => !v.fixed && v.sign === g);
    if (n.f === 1) { if (F.exits.some(([x, y]) => !G.locked(S, x) && eye(S, n, x + 0.5, y + 0.5, r + 2))) return 'found'; }
    else if (F.doors.some((d) => d.kind === 'fire' && eye(S, n, d.x + 0.5, d.y + 0.5, broken(d) ? 2.6 : r)) || F.guides.some((g) => !broken(g) && eye(S, n, g.x + 0.5, g.y + 0.5, Math.min(r, 4.5)))) return 'found';
    return S.npcs.some((o) => o !== n && o.f === n.f && o.state === 'go' && !o.stair && !o.astray && !o.doubt && !o.stuck && !(o.panic > 0) && eye(S, n, o.x, o.y, S.power ? Math.min(r, 5) : 2.5)) ? 'tail' : '';
  }
  // 다음에 가 볼 곳: 아직 안 가 본 복도 끝이나 방 문 앞. 두세 번 헛걸음하면 결국 길을 알아낸다
  function hunt(S, n) {
    const q = n.astray, F = S.B.floors[n.f], send = (x, y, stay, say) => { Object.assign(q, { D: floorField(S, n.f, x, y), go: [x, y], there: false, t: 26, stay }); wayTalk(S, n, say); return true; };
    // 정전이면 아는 길이 없으니 되돌아와 그 유도등을 다시 보고, 화살표가 가리키는 쪽으로 또 간다. 두세 번 속고서야 의심한다
    if (q.kind === 'turn' && !S.power && !q.v.fixed && S.nt - q.from < 110) {
      if (!q.back && q.loop < (n.taught ? 1 : 2 + n.id % 2)) { q.loop++; q.back = true; q.bad = q.bad || q.go; return send(q.v.sign.x, q.v.sign.y, 0.8 + S.wayR(), 'back'); }
      if (q.back) { q.back = false; return send(...q.bad, S.wayR.range(1.5, 3), 'again'); }
    }
    q.back = false; if (!S.power && !q.dark) { q.dark = true; q.most++; q.from += q.loop * 25; } q.been.push(q.go); if (++q.tries >= q.most || S.nt - q.from > 75) return false;
    const D = floorField(S, n.f, Math.floor(n.x), Math.floor(n.y)), L = [], add = (x, y) => { const d = D[at(x, y)]; if (d > 4 && d < 30 && !q.been.some(([a, b]) => G.dist(a, b, x, y) < 5) && !(n.f === S.origin[0] && S.floors[n.f].smoke[at(x, y)] > 0.5)) L.push([d, x, y]); };
    F.plan.halls.forEach(([x, y, w, h]) => { if (w > h) { add(x, y); add(x + w - 1, y); } else { add(x, y); add(x, y + h - 1); } });
    F.rooms.forEach((r) => { if (r.w && r.doors && r.type !== 'stair' && r.type !== 'hall' && r.name !== n.room) r.doors.forEach(([x, y]) => DIR.forEach(([a, b]) => { if (F.t[at(x + a, y + b)] === T.FLOOR && F.room[at(x + a, y + b)] === 0) add(x + a, y + b); })); });
    if (q.kind === 'lock') { L.length = 0; F.rooms.forEach((r) => { if (!r.w || !r.doors || r.type === 'stair' || r.type === 'hall') return; const c = G.freeCells(F, r).filter(([x, y]) => D[at(x, y)] < 24 && !q.been.some(([a, b]) => F.room[at(a, b)] === F.room[at(x, y)])); if (c.length) L.push([D[at(...c[0])], ...S.wayR.pick(c)]); }); } // 막힌 문 가까이의 아무 방에나 들어가 본다
    if (!L.length) return false; const [, gx, gy] = S.wayR.pick(L.sort((a, b) => a[0] - b[0]).slice(0, q.kind === 'lock' ? 4 : 6)); Object.assign(q, { D: floorField(S, n.f, gx, gy), go: [gx, gy], there: false, t: 26, stay: S.wayR.range(1.2, 2.6) }); wayTalk(S, n, q.kind === 'lock' ? 'where' : 'hunt'); return true;
  }
  // 유도등을 보고 후문으로 나가려다 잠긴 것을 안다. 문을 흔들다가 우왕좌왕하며 가까운 방에도 들어가 본다
  function tryBack(S, n) {
    if (n.f !== 1 || !S.lock || S.lock.fixed || n.backAt || n.taught || n.follow || n.help || n.mask) return; const x = Math.floor(n.x), y = Math.floor(n.y); if (!((x >= 17 && x <= 23 && y >= 9 && y <= 16) || (x < 18 && y >= 13 && y <= 14))) return;
    n.backAt = S.nt; S.wayR = S.wayR || G.rng(S.seed + 2467); if (S.wayR() > (x < 18 ? 0.8 : 0.45)) return; const gy = 13 + (n.id % 2); n.astray = { D: floorField(S, 1, 1, gy), f: 1, t: 26, stay: S.wayR.range(3, 5.5), kind: 'lock', go: [1, gy], been: [], tries: 0, most: 2 + (S.wayR() < 0.5 ? 1 : 0), from: S.nt, forks: {} }; n.strays = (n.strays || 0) + 1; (S.lock.led = S.lock.led || []).push(n);
  }
  // 어쩔 줄 몰라 이리저리 서성인다
  function pace(S, n, dt) { const q = n.astray; q.turn = (q.turn || 0) - dt; if (q.turn <= 0) { q.turn = S.wayR.range(0.35, 0.9); n.a = S.wayR() * 6.28; if (S.wayR() < 0.3) wayTalk(S, n, q.tries ? 'where' : 'lock'); } const v = 1.5 * dt, x = n.x + Math.cos(n.a) * v, y = n.y + Math.sin(n.a) * v; if (![[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].some(([a, b]) => solidAt(S, n.f, Math.floor(x + a), Math.floor(y + b)))) { n.x = x; n.y = y; n.step += v; n.stuck = false; } else q.turn = 0; }
  // 갈림길에서는 멈춰 서서 양쪽을 두리번거린다
  function fork(S, n, dt) {
    const q = n.astray; if (q.look > 0) { q.look -= dt; n.stuck = true; n.a = q.la + Math.sin((q.lt - q.look) * 3.4) * 1.3; return true; }
    const F = S.B.floors[n.f], x = Math.floor(n.x), y = Math.floor(n.y), id = (x >> 2) + ',' + (y >> 2); if (F.room[at(x, y)] !== 0 || q.forks[id]) return false;
    const open = DIR.filter(([a, b]) => { for (let i = 1; i <= 4; i++) { const X = x + a * i, Y = y + b * i; if (X < 0 || Y < 0 || X >= W || Y >= H || F.t[at(X, Y)] !== T.FLOOR || F.room[at(X, Y)] !== 0) return false; } return true; }).length; if (open < 3) return false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) q.forks[((x >> 2) + i) + ',' + ((y >> 2) + j)] = 1; q.look = q.lt = S.wayR.range(1, 2.2); q.la = n.a; if (S.wayR() < 0.6) wayTalk(S, n, 'hunt'); return true;
  }
  function lookSigns(S, n) { S.viol.forEach((v) => { if (n.astray || v.fixed || v.f !== n.f || !v.sign || (n.signs || (n.signs = {}))[v.id] || G.dist(n.x, n.y, v.x + 0.5, v.y + 0.5) > (v.type === 'light' ? 3.2 : 2.2)) return; n.signs[v.id] = 1; if (!n.taught && !n.follow && !n.help && (n.strays || 0) < (S.power ? 2 : 3)) astray(S, n, v); }); }
  // 쓰러진 뒤: 연기 속에 있는 만큼 시간이 줄어든다. 맑은 곳으로 옮기거나 소방대가 찾으면 산다
  function fading(S, n, dt) {
    if (n.dead || (n.gone && !n.mine)) return; const s = S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))], h = S.floors[n.f].fire[at(Math.floor(n.x), Math.floor(n.y))]; if (n.life === undefined) n.life = 1;
    if (s > 0.1) n.life -= dt * G.clamp(s / 0.6, 0.3, 1) / C.lifeTime; if (h > 0.12) n.life -= dt / 12; if (n.life <= 0) { n.dead = true; n.deadAt = S.nt; }
  }
  // 쓰러진 사람의 겨드랑이를 잡고 끈다. 두 손이 묶여 다른 일은 못 하고 느리다
  function lift(S, n) { if (S.tool && S.tool.kind === 'hose') G.dropHose(S); else if (S.tool) { say(S, '소화기를 버리고 두 손으로 잡았다.'); S.tool = null; } S.load = n; n.carried = n.mine = true; ev(S, 'pick'); say(S, n.dead ? '숨을 쉬지 않는다. 그래도 밖으로 데리고 나가자.' : '쓰러진 사람을 잡고 끌기 시작했다. 연기 없는 곳으로, 밖으로 데리고 나가자.', n.dead ? 'warn' : 'good'); }
  function lay(S) { const n = S.load; if (!n) return false; S.load = null; if (n.f !== S.p.f || solidAt(S, n.f, Math.floor(n.x), Math.floor(n.y))) Object.assign(n, { f: S.p.f, x: S.p.x, y: S.p.y }); n.carried = n.mine = false; return true; }
  G.lay = lay;
  function npcStep(S, dt) {
    if (S.npcs.some((n) => n.follow) && !S.trans && S.phase === 'night') { S.leadT = (S.leadT || 0) - dt; if (S.leadT <= 0 || !S.leadD) { S.leadD = route(S, [[S.p.f, Math.floor(S.p.x), Math.floor(S.p.y)]], S.leadD); S.leadT = S.npcs.some((n) => n.follow && n.help === 'leg') ? 0.25 : 0.5; } }
    S.fieldT -= dt; if (S.fieldT <= 0) { flow(S); S.fieldT = 1.6; }
    S.npcs.forEach((n) => {
      if (n.state === 'out') return; if (n.state === 'down') { fading(S, n, dt); return; } if (n.guide) return; // 소방관이 데리고 가는 중이다
      const L = S.floors[n.f], k = at(Math.floor(n.x), Math.floor(n.y)), s = L.smoke[k];
      // 옅은 연기에서는 기침하며 느려지고, 짙은 연기에서는 몇 초 만에 쓰러진다
      n.air -= n.mask ? 0 : dt * (Math.min(s, 0.5) * 2.4 + G.clamp((s - 0.3) / 0.4, 0, 1) * 26 + (L.fire[k] > 0.12 ? 22 : 0)) * (0.8 + n.id * 7 % 6 / 10); if (n.air <= 0) { n.air = n.panic = n.halt = 0; n.state = 'down'; n.fell = true; n.life = 1; n.downT = S.nt; n.downAt = { f: n.f, x: n.x, y: n.y }; n.cause = blame(S, n); n.stair = n.astray = n.doubt = n.flee = null; n.follow = false; return; }
      if (n.state === 'sleep') { if (n.trapped) { if (!n.talk || n.talk.until < S.t - 3) talk(S, n, n.help !== 'smoke' ? 'leg' : S.crew || S.sirenOn ? 'call' : 'smoke2'); return; } if (n.woken) { rise(S, n); return; }
        // 경종과 방송, 옆에서 뛰쳐나가는 소리를 들은 만큼 잠이 깬다
        const stir = S.npcs.reduce((q, o) => q + (o.f === n.f && o.state === 'go' && !o.stair && !o.doubt && !(o.halt > 0) && G.dist(o.x, o.y, n.x, n.y) < 7 ? 1 : 0), 0); n.ring = (n.ring || 0) + dt * ((S.alarm.on ? n.loud || 1 : 0) + (S.alarm.broadcast ? (S.alarm.on ? 0.25 : 0.7) : 0) + Math.min(3, stir) * 0.25);
        if (!n.deep && (n.ring > n.wait || s > (n.awake ? 0.12 : 0.45))) rise(S, n, s < 0.12); return; }
      if (S.talkR && n.talk && n.talk.until < S.t && S.talkR() < dt * 0.16) { const m = mood(S, n, s); if (m) talk(S, n, m); }
      whyStill(S, n, s);
      if (n.halt > 0) { n.halt -= dt; n.stuck = true; return; }
      if (n.panic > 0) { n.panic -= dt; n.stuck = true; n.a += Math.sin(S.nt * 2 + n.id) * dt * 1.6; if (s > 0.3) n.panic = 0; return; }
      if (n.doubt) { // 오작동인 줄 알고 서 있다가, 남들이 뛰어나가는 것을 보고 들으면 따라 나선다
        const q = n.doubt; q.t -= dt * (loud(S) ? 1 : 0); q.seen += dt * S.npcs.reduce((m, o) => m + (o !== n && o.f === n.f && o.state === 'go' && !o.stair && !o.doubt && !o.stuck && G.dist(o.x, o.y, n.x, n.y) < 9 ? 1 : 0), 0);
        if (s < 0.06 && q.seen < 4 + n.id % 5 && q.t > 0 && !n.follow) { n.stuck = true; n.a += Math.sin(S.nt * 1.4 + n.id) * dt * 0.8; if (!q.said || (n.talk && n.talk.until < S.t - 6)) { q.said = true; talk(S, n, loud(S) ? 'doubt' : 'calm'); } return; } n.doubt = null; talk(S, n, s >= 0.06 ? 'sniff' : q.seen >= 4 + n.id % 5 ? 'sure' : 'ring'); }
      // 따라오는 사람은 내 뒤를 쫓는다. 1층에 닿거나 연기가 짙어지면 스스로 간다
      if (n.follow && (n.f === 1 || s > 0.7 || S.phase !== 'night')) n.follow = false;
      if (n.follow && n.f === S.p.f && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 1.4) { n.stuck = true; return; }
      if (n.astray) { const q = n.astray; q.t -= dt; if (n.follow || q.f !== n.f || (q.kind === 'quiet' && (q.t <= 0 || s > 0.5))) n.astray = null; else if (q.kind !== 'quiet' && q.tries && (q.seeT = (q.seeT || 0) - dt) <= 0 && (q.seeT = 0.3, q.see = spotsWay(S, n))) { n.astray = null; wayTalk(S, n, q.see); } else if (q.t <= 0) { if (!hunt(S, n)) { n.astray = null; wayTalk(S, n, 'found'); } return; } else if (q.kind !== 'quiet' && !q.there && (q.kind !== 'lock' || q.tries) && fork(S, n, dt)) return; else if (q.kind === 'quiet' && (loud(S) > q.level || s > 0.12)) { n.astray = null; wayTalk(S, n, 'real'); } else if (q.D[k] === 0 || q.there) { if (!q.there) { q.there = true; q.t = q.stay; if (q.kind === 'lock' && !q.tries) { wayTalk(S, n, 'lock'); if (S.phase === 'night' && S.p.f === 1 && !S.trans && G.dist(n.x, n.y, S.p.x, S.p.y) < 12) { ev(S, 'bump'); if (!S.lock.told) { S.lock.told = true; say(S, '후문이 잠겨 사람들이 못 나가고 우왕좌왕한다. 정문으로 불러내자.', 'warn'); } } } else if (q.kind !== 'quiet') wayTalk(S, n, 'end'); } if (q.kind === 'lock') { pace(S, n, dt); return; } n.stuck = true; n.a += Math.sin(S.nt * 2.6 + n.id) * dt * 2.4; return; } }
      else if (!n.stair && S.B.floors[n.f].room[k] === 0) { lookSigns(S, n); if (!n.astray) tryBack(S, n); }
      // 헤매는 동안에는 제 층만 담긴 길을 쓴다
      const base = n.astray ? 0 : n.f * N, plan = n.astray ? n.astray.D : n.follow && S.leadD ? S.leadD : S.field;
      if (n.stair) { n.stair.t -= dt; if (n.stair.t <= 0) { arrive(n, n.stair.s, n.stair.down); n.stair = null; } return; }
      if (n.flee ? retreat(S, n, dt, s) : balk(S, n, plan, base, s)) return; const FD = n.flee ? n.flee.D : plan;
      const x = Math.floor(n.x), y = Math.floor(n.y); n.busy = false; if (queued(S, n, FD, base)) return;
      if (!n.astray) for (const st of G.STAIRS) if (y === Math.floor(st.land)) {
        const here = FD[n.f * N + k]; const dn = x >= st.down[0] && x < st.down[0] + 2 && n.f > 0 ? FD[(n.f - 1) * N + at(st.up[0], y)] : 1e9, up = x >= st.up[0] && x < st.up[0] + 2 && n.f < 5 ? FD[(n.f + 1) * N + at(st.down[0], y)] : 1e9;
        if (Math.min(dn, up) < here && here < 1e8) { if (jammed(S, n, flightJunk(S, st, dn < up ? n.f : n.f + 1), dt)) { const c = dn < up ? st.down : st.up; n.a = c[1] < st.land ? -Math.PI / 2 : Math.PI / 2; return; } n.stair = { t: C.stair, s: st, down: dn < up }; return; }
      }
      let best = null, bd = FD[base + k];
      DIR.forEach(([a, b]) => { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const q = FD[base + at(X, Y)]; if (q < bd) { bd = q; best = [X, Y]; } });
      if (!best && n.astray) { if (n.astray.kind === 'quiet') n.astray = null; else n.astray.t = 0; return; }
      if (!best) { if (S.B.floors[n.f].t[k] === T.EXIT) n.state = 'out'; n.stuck = true; return; }
      if (L.block[at(best[0], best[1])] && jammed(S, n, junkAt(S, n.f, best[0], best[1]), dt)) { n.a = Math.atan2(best[1] + 0.5 - n.y, best[0] + 0.5 - n.x); return; }
      n.stuck = false;
      const d = G.doorAt(S, n.f, best[0], best[1]); if (d && !d.gone && !n.mask && !n.follow && s < 0.25 && S.B.floors[n.f].room[k] !== 0) { const q = at(G.clamp(best[0] * 2 - x, 0, W - 1), G.clamp(best[1] * 2 - y, 0, H - 1)); if (L.smoke[q] > 0.65 && shelter(S, n, d)) return; }
      if (d && !d.open) { d.open = true; d.timer = 1.2; if (n.f === S.p.f && G.dist(n.x, n.y, S.p.x, S.p.y) < 9) ev(S, 'door'); }
      const tx = best[0] + 0.5, ty = best[1] + 0.5, q = G.dist(n.x, n.y, tx, ty), v = n.speed * (n.help === 'leg' && helped(S, n) ? 2.9 : 1) * (S.power ? 1 : 0.82) * (n.follow ? 1.2 : 1) * (S.alarm.broadcast ? 1.15 : 1) * (L.block[at(best[0], best[1])] ? 0.15 : 1) * (n.mask ? 1 : s > 0.4 ? 0.55 : s > 0.12 ? 0.8 : 1) * dt;
      if (q > 0.001) { n.a = Math.atan2(ty - n.y, tx - n.x); const m = Math.min(q, v); n.x += (tx - n.x) / q * m; n.y += (ty - n.y) / q * m; n.step += m; }
      if (S.B.floors[n.f].t[at(Math.floor(n.x), Math.floor(n.y))] === T.EXIT) { n.state = 'out'; if (n.woken && !n.byCrew) S.log.saved++; }
    });
  }

  // ---- 소방대: 신고하고 3분 뒤 정문으로 들어온다. 둘은 불을 끄고 둘은 사람을 찾는다
  // 가구에 둘러싸인 불은 그 옆의 설 수 있는 자리까지 간다
  function beside(S, f, x, y) { const F = S.B.floors[f], o = [[f, x, y]]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = at(x + i, y + j); if ((i || j) && F.t[k] === T.FLOOR && !F.solid[k]) o.push([f, x + i, y + j]); } return o; }
  G.beside = beside;
  function squad() { return [0, 1, 2, 3].map((i) => ({ f: 1, x: 22.5 + (i % 2), y: 26.6 + (i > 1 ? 0.7 : 0), a: -Math.PI / 2, step: 0, speed: C.crewWalk * (1 - i * 0.04), wait: i * 0.7, hose: i % 2 === 0, gear: i === 1 ? 'axe' : i === 3 ? 'kit' : '', moving: false, trail: [] })); }
  // 불이 다 꺼지면 소방관은 호스를 그 자리에 내려놓고 빈손으로 사람을 찾는다
  function restHose(S, keep) { S.crew.forEach((o) => { if (!o.hose || o.stair || o === keep) return; const last = o.trail[o.trail.length - 1]; if (o.trail.length > 3 && last[0] === o.f) (S.crewLines = S.crewLines || []).push({ trail: o.trail, f: o.f, x: o.x + Math.cos(o.a) * 0.5, y: o.y + Math.sin(o.a) * 0.5, a: o.a + 0.5 }); o.hose = o.spray = false; o.trail = []; }); }
  // 잔화정리: 불길이 꺼져 있어도 호스를 끌고 불난 방까지 들어가, 불탄 자리마다 물을 뿌려 남은 불씨를 잡는다
  const embers = (S) => { const o = []; S.floors.forEach((L, f) => { for (let k = 0; k < N; k++) if (L.hot[k] > 0.05) o.push([f, k % W, k / W | 0]); }); return o; };
  function mop(S, o, dt) {
    const L = S.floors[o.f], F = S.B.floors[o.f], me = F.room[at(Math.floor(o.x), Math.floor(o.y))]; let bk = -1, bd = 4.5, left = 0;
    for (let k = 0; k < N; k++) { if (L.hot[k] <= 0.05) continue; left++; const x = k % W + 0.5, y = (k / W | 0) + 0.5, d = G.dist(o.x, o.y, x, y); if (d < bd && (F.room[k] === me || F.room[k] <= 0) && G.ray(S, o.f, o.x, o.y, Math.atan2(y - o.y, x - o.x), d, 0).d >= d - 1.1) { bd = d; bk = k; } }
    if (bk < 0) return false; const X = bk % W + 0.5, Y = (bk / W | 0) + 0.5; S.mopT = (S.mopT || 0) + dt; o.mopped = true;
    o.a += G.angDiff(Math.atan2(Y - o.y, X - o.x) + Math.sin(S.mopT * 3) * 0.25, o.a) * Math.min(1, dt * 7); o.spray = true;
    for (let k = 0; k < N; k++) if (L.hot[k] > 0.05 && G.dist(k % W + 0.5, (k / W | 0) + 0.5, X, Y) < 1.8) { L.hot[k] = Math.max(0.04, L.hot[k] - dt * G.clamp(left / 16, 0.2, 0.9)); L.wet[k] = 1; } return true;
  }
  // 불길이 잡히면 곧바로 흩어진다. 한 명만 호스를 들고 남아 잔화를 정리하고, 나머지는 방을 나눠 맡아 사람을 찾는다
  function splitUp(S, o) {
    if (S.split) return; const c = S.cine && S.cine.lead; if (c && c.hose && !c.stair && !c.duty && c.f === o.f) o = c; /* 화면에 나오는 맨 앞 사람이 잔화를 맡는다 */ S.split = S.nt; S.mopper = o; restHose(S, o); S.crew.forEach((m) => { if (m !== o && !m.duty) m.spray = false; }); crewSay(S, o, '불길 잡았다! 잔화는 내가 볼게, 흩어져서 사람 찾아!'); if (!S.cine) sweep(S); S.crewT = 0;
    if (S.phase === 'night' && o.f === S.p.f && !S.trans) say(S, '불길이 잡혔다. 한 명은 잔화를 정리하고 나머지는 흩어져 사람을 찾는다.', 'good');
  }
  // 불길이 남았거나 호스가 아직 안 들어갔으면, 장비만 든 사람은 불난 방에 먼저 들어가지 않고 호스 든 사람 뒤에 선다
  function hotRoom(S, f, x, y) { const F = S.B.floors[f], L = S.floors[f], r = F.room[at(x, y)], R = F.rooms[r]; if (!R || R.type === 'hall' || R.type === 'stair' || S.checked) return false; let fire = false, hot = false; for (let k = 0; k < N; k++) if (F.room[k] === r) { if (L.fire[k] > 0) fire = true; if (L.hot[k] > 0.05) hot = true; } return fire || (hot && !S.crew.some((o) => o.hose && o.f === f && !o.stair && F.room[at(Math.floor(o.x), Math.floor(o.y))] === r)); }
  function behind(S, o, D, lost) {
    if (S.checked || o.hose || o.stair) return false; const x = Math.floor(o.x), y = Math.floor(o.y), F = S.B.floors[o.f], here = F.room[at(x, y)]; if (!S.floors[o.f].hot.some((h) => h > 0.05)) return false;
    let X = x, Y = y; for (let i = 0; i < 2; i++) { let bd = D[o.f * N + at(X, Y)], go = null; DIR.forEach(([a, b]) => { if (X + a < 0 || Y + b < 0 || X + a >= W || Y + b >= H) return; const q = D[o.f * N + at(X + a, Y + b)]; if (q < bd) { bd = q; go = [X + a, Y + b]; } }); if (!go) break; [X, Y] = go; if (F.room[at(X, Y)] !== here && hotRoom(S, o.f, X, Y)) return true; }
    if (lost || S.split) return false; const cost = (q) => S.crewFire[q.f * N + at(Math.floor(q.x), Math.floor(q.y))], H2 = S.crew.filter((q) => q.hose && q.f === o.f && !q.stair && !q.duty); return H2.length ? cost(o) < Math.min(...H2.map(cost)) + 1.5 : S.crew.some((q) => q.hose && !q.duty);
  }
  // 그 층에서 찾아볼 방들의 한가운데
  function roomSpots(S, f, D) {
    const F = S.B.floors[f], L = S.floors[f], R = []; F.rooms.forEach((r) => { if (!r.w || !r.doors || r.type === 'stair' || r.type === 'hall') return; const c = G.freeCells(F, r).filter(([x, y]) => !L.block[at(x, y)] && D[f * N + at(x, y)] < 1e8), mx = r.x + r.w / 2, my = r.y + r.h / 2; if (c.length) { const [x, y] = c.sort((p, z) => G.dist(...p, mx, my) - G.dist(...z, mx, my))[0]; R.push({ x, y, d: D[f * N + at(x, y)] }); } }); return R.sort((p, z) => p.d - z.d);
  }
  // 불난 방은 호스 든 사람이 들어가 있으니, 나머지는 다른 방부터 본다
  const burnt = (S, r) => { const R = S.B.floors[S.origin[0]].rooms[S.B.floors[S.origin[0]].room[at(r.x, r.y)]]; return !!R && R.name === S.origin[1]; };
  // 불난 층 방을 나눠 맡아 찾는다. 살려 달라는 소리가 나는 방부터 간다
  // 소리를 내는 사람만 어느 방인지 안다. 쓰러졌거나 잠든 사람은 가서 봐야 안다
  const calls = (n) => stranded(n) && !!(n.awake || n.panic > 0 || n.flee || n.help);
  // 눈에 들어온 사람: 짙은 연기 속에서는 가까이 가야 보인다
  function sight(S, o) { if (o.stair) return null; const s = S.floors[o.f].smoke[at(Math.floor(o.x), Math.floor(o.y))], R = s > 0.6 ? 3.5 : 7; let best = null, bd = R; S.npcs.forEach((n) => { if (n.f !== o.f || !needy(n) || n.job) return; const d = G.dist(n.x, n.y, o.x, o.y); if (d < bd && (d < 1.6 || G.ray(S, o.f, o.x, o.y, Math.atan2(n.y - o.y, n.x - o.x), d, 0).d >= d - 0.6)) { bd = d; best = n; } }); return best; }
  // 쓰러진 사람을 업는다, 업은 사람을 밖에 내려놓고 다시 들어온다
  function hoist(S, o, n) { n.gone = n.carried = true; o.load = n; n.foundT = S.nt; if (!n.dead) { n.state = 'out'; n.byCrew = true; S.crewSaved = (S.crewSaved || 0) + 1; if (S.phase === 'night') say(S, '소방관이 쓰러진 사람을 업고 나갔다.', 'good'); } S.crewT = 0; }
  function haul(S, o, dt) { if (!S.crewOut || S.crewT > 1.45) S.crewOut = route(S, S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)).map(([x, y]) => [1, x, y]), S.crewOut, true); follow(S, o, S.crewOut, o.speed * 0.75, dt); if (o.f === 1 && !o.stair && S.crewOut[N + at(Math.floor(o.x), Math.floor(o.y))] < 2.5) { o.load = null; S.crewT = 0; } }
  const needy = (n) => stranded(n) || (n.state === 'down' && !n.gone && !n.carried);
  function sweep(S) { const f = S.origin[0], me = S.checked ? null : S.mopper, L = S.crew.filter((o) => o !== me && !o.load && !o.tow && !o.esc).sort((a, b) => (b.f === f) - (a.f === f)); if (!L.length) return; const q = me || L[0], F = S.B.floors[f], has = new Set(S.npcs.filter((n) => n.f === f && calls(n)).map((n) => F.room[at(Math.floor(n.x), Math.floor(n.y))])), z = (r) => has.has(F.room[at(r.x, r.y)]) ? 0 : burnt(S, r) ? 2 : 1; roomSpots(S, f, route(S, [[q.f, Math.floor(q.x), Math.floor(q.y)]], null, true)).sort((a, b) => z(a) - z(b)).forEach((r, i) => { const o = L[i % L.length]; (o.go = o.go || []).push(r); }); }
  // 소방대가 올 때까지 못 나온 사람 가운데 길이 짙은 연기로 막힌 사람은 갇힌 것이다. 잠든 척 있지 않고 살려 달라고 외친다
  function strand(S) {
    if (S.strandT > S.nt) return; S.strandT = S.nt + 3; const L = S.npcs.filter((n) => !n.trapped && !n.follow && !n.stair && (n.state === 'sleep' || (n.state === 'go' && (n.doubt || n.halt > 0)))); if (!L.length) return; if (!(S.clearAt > S.nt - 1.6)) detour(S);
    L.forEach((n) => { if (S.clear[cellOf(n)] < WALLED) return; n.state = 'sleep'; n.trapped = n.deep = n.awake = n.hid = true; n.help = 'smoke'; n.lost = false; n.panic = n.halt = 0; n.doubt = n.astray = n.flee = null; talk(S, n, 'call'); });
  }
  const cellOf = (n) => n.f * N + at(Math.floor(n.x), Math.floor(n.y)), crewSay = (S, o, text) => { o.talk = { text, until: S.t + 2.4 }; };
  const stranded = (n) => !n.guide && !n.gone && !n.carried && !n.follow && !n.stair && (n.state === 'sleep' || (n.state === 'go' && (n.panic > 0 || !!n.flee || n.help === 'leg')));
  // 소방관이 사람을 찾았다. 연기 없는 다른 층이면 길을 알려 주고, 아니면 보조마스크를 씌워 같이 나간다. 한 번에 둘까지
  function meet(S, o, n) {
    const go = (m) => { if (m.upAt === undefined) m.upAt = S.nt; m.state = 'go'; m.trapped = m.deep = m.lost = m.hid = false; m.panic = m.halt = 0; m.doubt = m.astray = m.flee = null; m.byCrew = m.woken = true; };
    if (n.f !== S.origin[0] && n.help !== 'leg') { if (!(S.clearAt > S.nt - 1.6)) detour(S); if (S.clear[cellOf(n)] < WALLED && S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))] < 0.2) { go(n); talk(S, n, 'sent'); crewSay(S, o, '소방대입니다! 계단으로 내려가세요. 연기 없습니다!'); return; } }
    const F = S.B.floors[n.f], rm = (m) => F.room[at(Math.floor(m.x), Math.floor(m.y))], who = [n].concat(S.npcs.filter((m) => m !== n && m.f === n.f && stranded(m) && rm(m) === rm(n) && G.dist(m.x, m.y, n.x, n.y) < 5 && straight(S, m, n.x, n.y)).sort((a, b) => G.dist(a.x, a.y, n.x, n.y) - G.dist(b.x, b.y, n.x, n.y)).slice(0, 1)), slow = who.some((m) => m.help === 'leg');
    who.forEach((m) => { go(m); m.guide = o; m.mask = true; m.stuck = true; m.foundT = S.nt; if (m.help === 'leg') m.help = 'crew'; talk(S, m, 'saved'); }); o.tow = { who, fit: 1.4 + who.length * 0.8, slow, path: null, t: 0 }; o.go = null; o.moving = o.spray = false; S.crewT = 0;
    crewSay(S, o, '소방대입니다! 이 마스크 쓰고 같이 나갑시다!'); if (S.phase === 'night' && !S.towMsg) { S.towMsg = true; say(S, '소방관이 갇힌 사람을 찾아 보조마스크를 씌웠다. 같이 밖으로 나간다.', 'good'); }
  }
  // 보조마스크를 씌운 사람을 뒤에 붙이고 정문까지 간다. 뒷사람은 소방관이 지나간 자리를 그대로 밟는다
  function tow(S, o, dt) {
    const q = o.tow; q.t += dt; o.spray = o.moving = false;
    if (q.fit > 0) { q.fit -= dt; const n = q.who[q.who.length > 1 && q.fit < 1.2 ? 1 : 0]; o.a += G.angDiff(Math.atan2(n.y - o.y, n.x - o.x), o.a) * Math.min(1, dt * 8); q.who.forEach((m, i) => { m.a += G.angDiff(Math.atan2(o.y - m.y, o.x - m.x), m.a) * Math.min(1, dt * 6); if (q.fit < (q.who.length - 1 - i) * 1.2 + 0.4) m.hood = true; }); return; }
    if (!q.path) { q.path = q.who.slice().reverse().map((m) => [m.f, m.x, m.y, m.a]).concat([[o.f, o.x, o.y, o.a]]); let d = G.dist(o.x, o.y, q.who[0].x, q.who[0].y); q.lag = q.who.map((m, i) => i ? d += G.dist(m.x, m.y, q.who[i - 1].x, q.who[i - 1].y) : d); q.who.forEach((m) => { m.hood = true; }); }
    q.dT = (q.dT || 0) - dt; if (!q.D || q.dT <= 0) { q.dT = 1; q.D = route(S, S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)).map(([x, y]) => [1, x, y]), q.D, true); }
    follow(S, o, q.D, q.slow ? 2.3 : 3.2, dt); const far = tread(o, q.path);
    q.who.forEach((n, i) => { q.lag[i] = Math.max(0.85 * (i + 1), q.lag[i] + far - 4.6 * dt); const [f, x, y, a] = back(q.path, q.lag[i]), m = f === n.f ? G.dist(x, y, n.x, n.y) : 0; Object.assign(n, { f, x, y, a, stuck: m < 0.003 }); n.step += Math.min(m, 0.3); });
    if (o.f === 1 && !o.stair && q.D[cellOf(o)] < 1) { q.who.forEach((n) => { n.state = 'out'; n.guide = null; }); S.crewSaved = (S.crewSaved || 0) + q.who.length; S.towed = (S.towed || 0) + q.who.length; o.tow = null; S.crewT = 0; }
  }
  // 앞사람이 밟은 자리를 적어 두고(tread), 그 길을 따라 gap만큼 뒤처진 자리를 찾는다(back)
  function tread(o, L) { let P = [o.f, o.x, o.y, o.a]; if (o.stair) { const q = G.onStair(o, o.f), to = o.f + (o.stair.down ? -1 : 1), z = q || G.onStair(o, to); P = [q ? o.f : to, z[0], z[1], z[2]]; } const e = L[L.length - 1]; if (e[0] !== P[0] || G.dist(e[1], e[2], P[1], P[2]) > 0.04) L.push(P); else return 0; if (L.length > 160) L.splice(0, L.length - 160); return e[0] === P[0] ? G.dist(e[1], e[2], P[1], P[2]) : 0; }
  function back(L, gap) { let i = L.length - 1, d = 0; while (i > 0 && d < gap) { const A = L[i], B = L[i - 1]; if (A[0] === B[0]) { const e = G.dist(A[1], A[2], B[1], B[2]); if (d + e >= gap && e > 0) { const u = (gap - d) / e; return [A[0], G.lerp(A[1], B[1], u), G.lerp(A[2], B[2], u), A[3]]; } d += e; } else if (d > gap - 0.45) break; i--; } return L[i]; }
  function crewStep(S, dt) {
    if (!S.crew) { S.crew = squad(); S.crewT = 0; }
    strand(S);
    S.crewT -= dt;
    if (S.crewT <= 0) {
      S.crewT = 1.5; const left = !S.checked && !(S.later && S.later.length) && G.fireCount(S) === 0, warm = left ? embers(S) : [];
      if (left && (!warm.length || S.mopT > 20)) { S.checked = S.nt; S.floors.forEach((L) => { for (let k = 0; k < N; k++) L.hot[k] = Math.min(L.hot[k], 0.04); }); if (!S.cine) { if (!S.split) sweep(S); else { const big = S.crew.filter((o) => o.go && o.go.length > 1).sort((a, b) => b.go.length - a.go.length)[0]; if (big && S.mopper && !S.mopper.go) S.mopper.go = big.go.splice(Math.ceil(big.go.length / 2)); } } S.split = S.split || S.nt; if (S.phase === 'night' && S.crew.some((o) => o.mopped && o.f === S.p.f)) say(S, '"잔화정리 끝! 나도 찾으러 간다."'); }
      if (S.checked && G.fireCount(S) === 0) restHose(S); const fires = []; warm.forEach(([f, x, y]) => fires.push(...beside(S, f, x, y))); S.floors.forEach((L, f) => { for (let k = 0; k < N; k++) if (L.fire[k] > 0.03) fires.push(...beside(S, f, k % W, k / W | 0)); });
      const told = S.told != null && !S.toldDone && !S.cine; let g = told ? (S.log.callRight === null ? [[1, 23, 14], [1, 22, 14]] : [[S.told, 23, 5], [S.told, 22, 5]]) : fires; if (S.cine && !fires.length) g = [[S.origin[0], 23, 5], [S.origin[0], 22, 5]]; if (!g.length) g = [[1, 23, 14]];
      S.crewFire = route(S, g, S.crewFire, true);
      const lost = S.npcs.filter((n) => n.state !== 'out' && (n.state === 'sleep' || n.panic > 0 || n.doubt || n.flee) || (n.state === 'down' && !n.gone && !n.carried)).map((n) => [n.f, Math.floor(n.x), Math.floor(n.y)]); if ((S.role !== 'owner' || S.seenMe) && S.phase === 'night' && !S.trans && !S.led) { const me = [S.p.f, Math.floor(S.p.x), Math.floor(S.p.y)]; if (S.log.stuck || S.seenMe) lost.length = 0; lost.push(me); }
      if (S.log.call !== null && !S.log.people && !S.log.stuck && !S.seenMe && S.nt < S.brigadeAt + 25) lost.length = 0; // 사람이 있다는 말을 못 들었으면 먼저 불부터 본다
      S.crewFind = route(S, lost.length ? lost : g, S.crewFind, true); S.crewLost = lost.length > 0;
    }
    S.crew.forEach((o) => {
      if (o.duty) return; o.moving = o.spray = false; if (o.hold) return; if (o.esc && S.phase === 'night') { escort(S, o, dt); return; }
      if (o.load) { haul(S, o, dt); return; }
      if (o.tow) { tow(S, o, dt); return; }
      if (o.wait > 0) { o.wait -= dt; return; }
      if (S.told != null && !S.toldDone && o.f === S.told && !o.stair) { S.lookT = (S.lookT || 0) + dt / S.crew.length; if (S.lookT > (S.lookFor || 24)) { S.toldDone = true; S.crewT = 0; } }
      if (!o.stair) {
        if (o.hose) { // 물이 닿는 불이 있으면 멈춰서 끈다
          const L = S.floors[o.f]; let bk = -1, bd = 7; for (let y = Math.max(0, Math.floor(o.y) - 7); y < Math.min(H, o.y + 7); y++) for (let x = Math.max(0, Math.floor(o.x) - 7); x < Math.min(W, o.x + 7); x++) { const k = at(x, y); if (L.fire[k] <= 0) continue; const d = G.dist(o.x, o.y, x + 0.5, y + 0.5); if (d < bd && G.ray(S, o.f, o.x, o.y, Math.atan2(y + 0.5 - o.y, x + 0.5 - o.x), d, 0).d >= d - 0.6) { bd = d; bk = k; } }
          if (bk < 0 && !S.checked && G.fireCount(S) === 0 && !(S.later && S.later.length)) { if (S.fought && o.f === S.origin[0]) splitUp(S, o); if ((!S.split || S.mopper === o) && mop(S, o, dt)) { splitUp(S, o); return; } }
          if (bk >= 0) { o.a += G.angDiff(Math.atan2((bk / W | 0) + 0.5 - o.y, bk % W + 0.5 - o.x), o.a) * Math.min(1, dt * 8); o.spray = true; water(S, o.f, o.x, o.y, o.a, 7.5, 0.24, 0.8 * dt, dt); S.fought = true; return; }
        }
        S.npcs.forEach((n) => { if (n.f !== o.f || G.dist(n.x, n.y, o.x, o.y) > 1.5 || n.gone || n.carried || o.tow || n.guide || (n.state === 'down' && (o.hose || o.load || (S.cine && !S.cine.done)))) return; n.doubt = null; if (stranded(n)) { if (o.hose) { if (!n.seenBy) { n.seenBy = true; crewSay(S, o, '여기 사람 있다! 이쪽으로!'); } } else if (!o.load) meet(S, o, n); } else if (n.state === 'down') hoist(S, o, n); });
      }
      if (o.go && o.go.length && !S.log.stuck && !S.seenMe && S.phase === 'night') { const g = o.go[0], n = sight(S, o); if (n) { if (o.toN !== n) { o.toN = n; o.toD = route(S, beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), null, true); } if (o.toD[cellOf(o)] > 0 && o.toD[cellOf(o)] < 1e8) { if (!behind(S, o, o.toD, true)) follow(S, o, o.toD, o.speed, dt); return; } } if (!g.D) g.D = route(S, [[S.origin[0], g.x, g.y]], null, true); if (behind(S, o, g.D, true)) return; follow(S, o, g.D, o.speed, dt); if (!o.moving) { o.look = (o.look || 0) + dt; o.a += Math.sin(o.look * 3.2) * dt * 2.6; if (o.look > 1.6) { o.look = 0; o.go.shift(); } } return; }
      { const fire = o.hose || (S.cine && S.cine.team.includes(o)) || (!S.split && !S.log.stuck && !S.seenMe) /* 어디 있는지 모르는 사람을 찾아 먼저 가지 않는다. 불을 끄기 전에는 모두 불 쪽으로 간다. 갇힌 자리를 119에 알린 사람은 다르다 */, D = fire ? S.crewFire : S.crewFind; if (behind(S, o, D, !fire && S.crewLost)) return; follow(S, o, D, o.speed, dt); }
    });
  }
  // 소방관이 나에게 다가와 팔을 붙잡고 밖까지 데리고 나간다. 잡힌 뒤로는 내 마음대로 움직일 수 없다
  function escort(S, o, dt) {
    const p = S.p; o.escT += dt; if (o.escT > 120) { finish(S, 'rescued'); return; }
    if (!S.led) {
      if (S.trans || (p.f !== o.f && !o.stair) || o.escT > 25) { if (!S.trans) o.esc = false; return; }
      if (!o.stair && G.dist(o.x, o.y, p.x, p.y) < 1 && G.sees(S, o.x, o.y, 1.5)) { S.led = o; S.path = [[p.f, p.x, p.y, p.a], [o.f, o.x, o.y, o.a]]; S.tool = S.hold = S.cl = null; S.spraying = false; o.D = null; p.crouch = false; ev(S, 'pick'); say(S, '소방관이 팔을 붙잡고 보조 마스크를 씌웠다. "저랑 나갑니다. 손 놓지 마세요!"', 'good'); return; }
      o.dT = (o.dT || 0) - dt; if (!o.D || o.dT <= 0) { o.dT = 0.4; o.D = route(S, [[p.f, Math.floor(p.x), Math.floor(p.y)]], o.D, true); }
      if (o.D[o.f * N + at(Math.floor(o.x), Math.floor(o.y))] > 0) follow(S, o, o.D, 4.8, dt); else { const d = G.dist(o.x, o.y, p.x, p.y), m = Math.min(d, 3 * dt); if (d > 0.01) { o.x += (p.x - o.x) / d * m; o.y += (p.y - o.y) / d * m; } } return;
    }
    o.dT = (o.dT || 0) - dt; if (!o.D || o.dT <= 0) { o.dT = 0.6; o.D = route(S, S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)).map(([x, y]) => [1, x, y]), o.D, true); }
    follow(S, o, o.D, 3.3, dt); tread(o, S.path);
    const [f, x, y, a] = back(S.path, 0.85), m = f === p.f ? G.dist(x, y, p.x, p.y) : 0; if (f !== p.f) ev(S, 'stairs'); Object.assign(p, { f, x, y, a, moving: m > 0.003 || !!o.stair }); p.step += Math.min(m, 0.3);
    if (o.f === 1 && !o.stair && S.B.floors[1].t[at(Math.floor(o.x), Math.floor(o.y))] === T.EXIT) finish(S, 'rescued');
  }
  // 몸이 걸리지 않고 곧장 갈 수 있는가
  function straight(S, o, x, y) { const F = S.B.floors[o.f], L = S.floors[o.f], d = G.dist(o.x, o.y, x, y), n = Math.ceil(d / 0.25); for (let i = 1; i <= n; i++) { const X = G.lerp(o.x, x, i / n), Y = G.lerp(o.y, y, i / n); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const p = Math.floor(X + a), q = Math.floor(Y + b), k = at(p, q); if (p < 0 || q < 0 || p >= W || q >= H || F.t[k] !== T.FLOOR || F.solid[k] || L.block[k] || L.fire[k] > 0.05) return false; } } return true; }
  function follow(S, o, D, speed, dt) {
    if (o.stair) { o.stair.t -= dt; if (o.stair.t <= 0) { arrive(o, o.stair.s, o.stair.down); o.stair = null; } return; }
    const x = Math.floor(o.x), y = Math.floor(o.y), here = D[o.f * N + at(x, y)];
    for (const st of G.STAIRS) if (y === Math.floor(st.land)) {
      const dn = x >= st.down[0] && x < st.down[0] + 2 && o.f > 0 ? D[(o.f - 1) * N + at(st.up[0], y)] : 1e9, up = x >= st.up[0] && x < st.up[0] + 2 && o.f < 5 ? D[(o.f + 1) * N + at(st.down[0], y)] : 1e9;
      if (Math.min(dn, up) < here && Math.min(dn, up) < 1e8) { o.stair = { t: C.stair, s: st, down: dn < up }; return; }
    }
    let best = null, bd = here; DIR.forEach(([a, b]) => { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const q = D[o.f * N + at(X, Y)]; if (q < bd) { bd = q; best = [X, Y]; } }); if (!best) return;
    const d = G.doorAt(S, o.f, best[0], best[1]); if (d && !d.open) { d.open = true; d.timer = 1.2; d.hot = false; }
    // 칸을 따라 꺾지 않고, 보이는 데까지 질러간다
    let [X, Y] = best; for (let i = 0; i < 14; i++) { let go = null, low = D[o.f * N + at(X, Y)]; DIR.forEach(([a, b]) => { const p = X + a, r = Y + b; if (p < 0 || r < 0 || p >= W || r >= H) return; const q = D[o.f * N + at(p, r)]; if (q < low) { low = q; go = [p, r]; } }); if (!go || !straight(S, o, go[0] + 0.5, go[1] + 0.5)) break; [X, Y] = best = go; }
    const tx = best[0] + 0.5, ty = best[1] + 0.5, q = G.dist(o.x, o.y, tx, ty); if (q < 0.001) return; const m = Math.min(q, speed * (S.floors[o.f].block[at(best[0], best[1])] ? 0.25 : 1) * dt);
    o.a += G.angDiff(Math.atan2(ty - o.y, tx - o.x), o.a) * Math.min(1, dt * 10); o.x += (tx - o.x) / q * m; o.y += (ty - o.y) / q * m; o.step += m; o.moving = true;
    if (o.trail && o.hose) { const e = o.trail[o.trail.length - 1]; if (!e || e[0] !== o.f || G.dist(e[1], e[2], o.x, o.y) > 0.5) o.trail.push([o.f, o.x, o.y]); }
  }

  // ---- 낮의 대화: 사람마다 처지가 다르고, 몇몇은 위험한 곳을 알고 있거나 길에 둔 물건의 주인이다
  const HINT = {
    firedoor: (v, w) => `${w} 계단 ${v.door.stair} 방화문이요, 누가 ${PROP[v.prop][0]}${v.prop === 'ext' || v.prop === 'wedge' ? '' : '으'}로 괴어 놔서 늘 열려 있던데요.`, clutter: (v, w) => `${w} 복도에 ${JUNK[v.junk || 'boxes'][0]} 때문에 지나다니기 힘들어요.`, stairjunk: (v, w) => `${w} 계단 ${v.stair}에 ${JUNK[v.junk][0]} 있는 거 봤어요? 밤에 걸리면 큰일 나겠던데.`,
    bell: () => '지하 당직실 수신기에 불이 하나 깜빡이던데, 원래 그래요?', cast: () => '비상방송 시험을 한다더니 요즘 통 안 하네요. 당직실에서 꺼 놨나?', hydrant: (v, w) => `${w} 소화전 앞에 짐이 쌓여서 문도 못 열겠더라고요.`, tap: (v, w) => `${w} ${v.room} 콘센트 봤어요? 하나에 몇 개를 꽂아 놨는지.`, descent: (v, w) => `${w} 완강기 앞에 누가 가구를 갖다 놨어요.`, descbad: (v, w) => `${w} 완강기함, 한번 열어 봐요. 누가 만지고 간 것 같던데.`,
    ext: (v, w) => `${w} 소화기 하나가 좀 이상하던데요. 가까이서 한번 봐요.`, light: (v, w) => `${w} 계단 쪽 초록불이 꺼졌던데요.`, guide: (v, w) => `${w} 복도 초록 화살표 하나가 안 켜져요.`, turn: (v, w) => `${w} 복도 화살표 하나가 이상해요. 따라가면 계단에서 더 멀어지던데요.`, lock: () => '1층 후문에 자물쇠를 채워 놨던데, 밤에 불나면 어떡해요?', detector: (v, w) => `${w} ${v.room} 천장에 감지기요, 뚜껑이 씌워진 채예요.`, detoff: (v, w) => `${w} ${v.room} 감지기가 떨어져 있던데요.` };
  const LIFE = { bed: ['고시원 사람', ['내일 시험이라 오늘은 일찍 자려고요.', '벽이 얇아서 옆방 코 고는 소리까지 다 들려요.', '야간 일을 마치고 와서 귀마개를 끼고 자요. 웬만한 소리엔 안 깨요.', '이사 온 지 사흘 됐어요. 아직 길도 잘 몰라요.', '라면 끓이러 가던 길이에요. 불은 꼭 끄고 올게요.']], class: ['공부하는 사람', ['문 닫을 때까지 있을 거예요. 집에 가면 안 하거든요.', '세 시간째 같은 쪽을 보고 있어요.', '조용히 좀… 아, 네. 말씀하세요.']], office: ['직원', ['마감이 내일이라 오늘은 여기서 밤새워요.', '커피만 다섯 잔째예요.', '사장님은 여섯 시에 퇴근하셨어요. 저만 남았네요.']], shop: ['가게 사람', ['밤에는 손님보다 배달이 더 많아요.', '이 시간엔 저 혼자예요.', '문 닫고 정리하는 중이에요.']], lounge: ['쉬는 사람', ['잠깐 앉았는데 벌써 한 시간이 지났네요.', '여기 소파가 제 방 침대보다 편해요.', '전기난로 켜 놓고 자면 안 되죠? 알아요, 끄고 갈게요.']] };
  const EXITQ = [['글쎄요, 승강기 타고 내려가면 되지 않아요?', '승강기는 멈추면 갇혀요. 가까운 건 계단 {s}예요.'], ['생각해 본 적이 없네요. 어디로 가야 돼요?', '이 문 나가서 초록 화살표를 따라가면 계단 {s}예요.'], ['경보 울려도 보통 가짜 아니에요?', '진짜일 때 늦어요. 울리면 바로 계단 {s}로 가세요.']];
  G.talkInfo = function (S, n) {
    const r = S.B.floors[n.f].rooms.find((q) => q.name === n.room) || {}, [who, L] = LIFE[{ food: 'shop', kitchen: 'lounge', meeting: 'office', laundry: 'lounge', store: 'shop' }[r.type] || r.type] || LIFE.office, near = n.x < 23 ? 'A' : 'B';
    const own = S.viol.find((v) => v.owner === n.id && !v.fixed), W2 = (v) => G.FLOOR_NAME[v.f], asks = [];
    asks.push(['위험해 보이는 데 없었어요?', () => {
      if (own) { const nm = JUNK[own.junk][0], at2 = own.type === 'stairjunk' ? `계단 ${own.stair}에` : '복도에'; return [`실은 ${W2(own)} ${at2} ${nm}, 그거 제가 둔 거예요. 치울까요?`, [['네, 지금 바로 치워 주세요.', () => { G.fixViol(S, own); S.log.asked = (S.log.asked || 0) + 1; return ['죄송해요. 바로 옮겨 놓을게요.', []]; }], ['나중에 치우셔도 돼요.', () => ['네, 내일 꼭 치울게요.', []]]]]; }
      if (n.hint === undefined) { const free = S.viol.filter((v) => !v.fixed && !v.hinted && HINT[v.type]), mine = free.filter((v) => v.f === n.f), c = mine.length ? mine : free; n.hint = c.length && (n.id * 7 + S.seed) % 5 < 4 ? c[(n.id * 13 + S.seed) % c.length] : null; if (n.hint) n.hint.hinted = true; }
      return [n.hint && !n.hint.fixed ? HINT[n.hint.type](n.hint, W2(n.hint)) : n.hint ? '아까 말한 거 벌써 고쳤네요. 고마워요.' : '글쎄요, 늘 다니는 길만 다녀서 잘 모르겠어요.'];
    }]);
    if (!n.taught) asks.push(['불나면 어디로 나갈지 알아요?', () => { const [q, t] = EXITQ[n.id % 3]; return [q, [[t.replace('{s}', near), () => { n.taught = true; n.lost = false; n.wait *= 0.55; n.deep = false; S.log.taught = (S.log.taught || 0) + 1; return [['고마워요. 문 앞에 신발부터 놔둬야겠네요.', '아, 그쪽이었구나. 기억해 둘게요.', '알겠어요. 옆 사람한테도 말해 줄게요.'][n.id % 3]]; }]]]; }]);
    asks.push([S.role === 'owner' ? '오늘도 늦게까지 계시네요.' : '안녕하세요.', () => [L[(n.id + S.seed) % L.length]]]); return { who, hello: n.taught ? '아까 알려 준 계단, 가 봤어요.' : ['네?', '안녕하세요.', '저요?', '무슨 일이세요?'][n.id % 4], asks };
  };

  // ---- 플레이어가 지금 할 수 있는 일
  G.actions = function (S) {
    const p = S.p, F = S.B.floors[p.f], o = [], night = S.phase === 'night';
    if (S.trans || S.led) return o;
    const near = (x, y, r) => { const d = G.dist(p.x, p.y, x + 0.5, y + 0.5); return d < (r || C.reach) ? Math.max(d, 0.01) : 0; };
    const put = (d, label, time, run, busy, keep) => { if (d) o.push({ d, label, time, run, busy, keep }); };
    S.viol.forEach((v) => {
      const cells = v.f === p.f ? v.cells : v.low && v.f - 1 === p.f ? v.low : null; if (v.fixed || v.moved || (v.f !== p.f && !cells) || v.type === 'bell' || v.type === 'cast' || v.type === 'descbad' || v.type === 'ext' || (night && ['tap', 'ext', 'light', 'guide', 'turn', 'detector', 'detoff'].includes(v.type))) return;
      if (night && v.type === 'hydrant') return; // 불이 난 뒤에는 치우면서 바로 꺼낸다
      const d = cells ? Math.min(...cells.map(([x, y]) => near(x, y, 1.9) || 99)) : near(v.x, v.y, 1.8); if (d > 90 || !d) return;
      if (cells && cells.some(([x, y]) => S.floors[p.f].fire[at(x, y)] > 0.1)) { o.push({ d, label: '불이 붙어 치울 수 없다', off: true }); return; }
      if (v.type === 'lock' && night) { o.push({ d: d * 0.8, label: '자물쇠로 잠겨 열 수 없다. 정문으로 돌아가자', off: true }); return; } // 낮에 풀어 두지 않았으면 끝이다
      put(d * 0.8, v.type === 'hydrant' && night ? '물건 치우기' : v.junk ? JUNK[v.junk][0] + ' 치우기' : v.prop ? PROP[v.prop][1] + ' 방화문 닫기' : VT[v.type].fix, night && v.cells ? C.clearTime * (v.junk ? JUNK[v.junk][1] : 1) : VT[v.type].time * (night ? 1 : C.dayFix), () => G.fixViol(S, v), v.cells ? '치우고 있습니다' : '조치하고 있습니다', v);
    });
    F.doors.forEach((d) => {
      if (d.gone) return; const q = near(d.x, d.y, 1.5); if (!q || (d.propped && d.kind === 'fire')) return;
      if (!d.open) { if (d.hot) put(q, '뜨겁지만 문 열기', 0.8, () => { d.open = true; d.hot = false; d.force = true; ev(S, 'door'); }, '문을 여는 중'); return; }
      if (night && d.kind === 'wood' && !d.closing) put(q + 0.5, '문 닫기', 0, () => { d.closing = true; shut(S, d); if (night) S.log.doorsShut++; });
    });
    if (night) S.npcs.forEach((n) => { if (n.f === p.f && n.state === 'sleep') { const d = Math.max(0.01, G.dist(p.x, p.y, n.x, n.y)); if (d < 1.9 && n.trapped) put(d * 0.6, n.help === 'smoke' ? '안심시키고 데려가기' : '부축해서 데려가기', n.help === 'smoke' ? 1.5 : 2.5, () => { n.trapped = false; rise(S, n); lead(S, n); ev(S, 'wake'); say(S, n.help === 'smoke' ? '"낮은 자세로 저만 따라오세요."' : '어깨를 빌려주었다. 함께 걷는 동안은 느리다. 너무 앞서가면 뒤처진다.', 'good'); }, n.help === 'smoke' ? '안심시키는 중' : '일으켜 세우는 중', n); else if (d < 1.9) put(d * 0.6, '깨워서 대피시키기', 1.5, () => { n.woken = true; n.lost = false; rise(S, n); ev(S, 'wake'); say(S, '"불이에요! 일어나세요!"'); }, '깨우고 있습니다'); } else if (n.f === p.f && n.panic > 0) put(G.dist(p.x, p.y, n.x, n.y) < 1.9 ? G.dist(p.x, p.y, n.x, n.y) * 0.6 : 0, '손잡고 데려가기', 0.8, () => { lead(S, n); say(S, '"저를 따라오세요!"', 'good'); }, '손을 잡는 중'); else if (n.f === p.f && n.doubt) put(G.dist(p.x, p.y, n.x, n.y) < 1.9 ? G.dist(p.x, p.y, n.x, n.y) * 0.6 : 0, '진짜 불이라고 알려서 데려가기', 0.8, () => { lead(S, n); say(S, '"진짜 불이에요! 저랑 나가요!"', 'good'); }, '알리는 중'); else if (n.f === p.f && n.state === 'down' && !n.gone && !n.carried && !S.load) put(G.dist(p.x, p.y, n.x, n.y) < 1.7 ? 0.02 + G.dist(p.x, p.y, n.x, n.y) * 0.5 : 0, '쓰러진 사람 끌고 나가기', 2.5, () => lift(S, n), '일으켜 잡는 중'); });
    // 수건: 침대마다 하나씩 있고, 세면대나 싱크대에서 적신다
    if (night) F.items.forEach((i) => { const gap = () => Math.hypot(Math.max(i.x - p.x, 0, p.x - i.x - i.w), Math.max(i.y - p.y, 0, p.y - i.y - i.h)), id = `towel${p.f}-${i.x}-${i.y}`; if (!p.towel && /bed$/.test(i.kind) && !S.taken[id] && gap() < 0.9) put(gap() + 0.7, '수건 집기', 0, () => { S.taken[id] = 1; p.a = Math.atan2(i.y + i.h - 0.35 - p.y, i.x + i.w - 0.38 - p.x); S.reachT = S.t + 0.45; S.reachId = id; p.towel = 'dry'; ev(S, 'pick'); say(S, '수건을 집었다. 화장실이나 싱크대에서 물에 적시면 더 오래 버틴다.'); }); if (p.towel === 'dry' && i.kind === 'sink' && gap() < 0.9) put(gap() + 0.3, '수건 물에 적시기', 1.5, () => { p.towel = 'wet'; S.log.towel = true; ev(S, 'valve'); say(S, '젖은 수건으로 입과 코를 막았다. 연기를 덜 마신다.', 'good'); }, '수건을 적시는 중'); });
    if (!night) S.npcs.forEach((n) => { if (n.f !== p.f) return; const d = G.dist(p.x, p.y, n.x, n.y); if (d < 1.5) put(d + 1.2, '말 걸기', 0, () => { n.a = Math.atan2(p.y - n.y, p.x - n.x); S.talkTo = n; ev(S, 'ui', 'talk'); }); });
    const rc = near(S.B.receiver.x + 0.5, S.B.receiver.y + 0.5, 2.2); if (p.f === S.B.receiver.f) put(rc, '화재수신기 보기', 0, () => ev(S, 'ui', 'receiver'));
    if (!night && p.f === S.home.f) put(near(S.home.bed.x, S.home.bed.y + 0.5, 1.8), '침대에 눕기', 0, () => ev(S, 'ui', 'sleep'));
    { const q = near(F.plan0.ax, F.plan0.ay, 1.5); if (night) put(q, '피난안내도 보기', 0, () => ev(S, 'ui', 'plan')); }
    F.hydrants.forEach((h) => { const pile0 = S.floors[p.f].block[at(h.ax, h.ay)], q = near(h.ax, h.ay, pile0 ? 1.9 : 1.5); const pile = S.viol.find((v) => v.type === 'hydrant' && v.target === h.id && !v.fixed); if (pile && !night) return; if (!night) put(q, '옥내소화전 살펴보기', 0, () => ev(S, 'ui', 'hydrant')); else if (!(S.tool && S.tool.kind === 'hose') && !S.lines.some((l) => l.h === h)) { if (pile) put(q, '앞에 쌓인 물건 치우고 호스 꺼내기', C.clearTime + 2.5, () => { G.fixViol(S, pile); takeHose(S, h); }, '물건을 치우고 함을 여는 중', pile); else put(q, '소방호스 꺼내기', 2.5, () => takeHose(S, h), '함을 열고 호스를 펴는 중'); } });
    // 바닥에 놓아둔 호스는 다시 집을 수 있다
    if (night && !(S.tool && S.tool.kind === 'hose')) S.lines.forEach((l) => { if (l.f === p.f) put(near(l.x - 0.5, l.y - 0.5, 1.3), '호스 다시 잡기', 0, () => { S.lines = S.lines.filter((z) => z !== l); S.tool = l; ev(S, 'pick'); }); });
    F.ext.forEach((h) => { if (S.taken[h.id]) return; const q = near(h.ax, h.ay, 1.5); if (!night) put(q, '소화기 살펴보기', 0, () => { S.extAt = h; ev(S, 'ui', 'extInfo'); }); if (night && !S.tool) put(q, '소화기 들기', 0.6, () => { S.taken[h.id] = 1; const dud = G.extFault(S, h); S.tool = { kind: 'ext', left: dud ? EFAULT[dud.ef][3] : C.extTime }; say(S, dud ? EFAULT[dud.ef][2] : '안전핀을 뽑았다. 누르고 있으면 분사한다.', dud ? 'warn' : ''); if (dud) { S.log.dud = true; dud.used = true; } ev(S, 'pick'); }, '소화기를 드는 중'); });
    F.descent.forEach((h) => { const q = near(h.ax, h.ay, 1.5); if (S.floors[p.f].block[at(h.ax, h.ay)]) return; put(q, night ? '완강기로 탈출하기' : '완강기함 열어 보기', 0, () => ev(S, 'ui', night ? 'descent' : 'descentInfo')); });
    { const q = Math.min(near(22, 5, 1.4) || 99, near(23, 5, 1.4) || 99); if (q < 90) { if (night) o.push({ d: q + 0.6, label: '불이 났을 때 승강기는 타지 않는다', off: true }); else put(q + 0.3, '승강기 타기', 0, () => ev(S, 'ui', 'lift')); } }
    // 호스를 쥐고 있으면 물 틀기가 먼저. 다만 길을 치우거나 사람을 깨우는 일이 앞에 있으면 그것부터
    if (night && S.tool && S.tool.kind === 'hose' && !S.tool.on) o.push({ d: o.some((a) => a.busy === '치우고 있습니다' || /깨우|데려가기/.test(a.label)) ? 9 : 0, label: '물 틀기', time: C.valve, busy: '밸브를 여는 중', run: () => { S.tool.on = true; ev(S, 'valve'); say(S, '물이 찼다. 호스가 무거워 거의 움직일 수 없다. 불을 보고 쏘자.'); } });
    // 물이 찼거나 호스가 다 늘어났으면, 가까이에 다른 할 일이 없을 때 E로도 그 자리에 놓을 수 있다
    if (night && S.tool && S.tool.kind === 'hose' && (S.tool.on || S.tool.D[at(Math.floor(p.x), Math.floor(p.y))] >= C.hoseLen - 1)) o.push({ d: 50, label: '호스 내려놓기', run: () => G.dropHose(S) });
    if (S.load) return o.filter((a) => a.off || /문 (열기|닫기)$/.test(a.label)).concat({ d: 50, label: '내려놓기', run: () => G.dropHose(S) }).sort((a, b) => a.d - b.d); // 끄는 동안에는 두 손이 없다
    return o.sort((a, b) => a.d - b.d);
  };
  // 문턱에 몸이 걸쳐 있으면 다 빠져나온 뒤에 닫힌다
  const inDoor = (o, d) => o.x > d.x - 0.32 && o.x < d.x + 1.32 && o.y > d.y - 0.32 && o.y < d.y + 1.32;
  function shut(S, d) {
    if (d.gone || !d.open) { d.closing = false; return; } if ((S.p.f === d.f && !S.trans && inDoor(S.p, d)) || (S.phase === 'night' && S.npcs.some((n) => n.f === d.f && n.state === 'go' && !n.stair && inDoor(n, d)))) return;
    d.open = d.closing = d.force = false; if (d.f === S.p.f) ev(S, 'doorShut');
  }
  G.fixViol = function (S, v) {
    v.fixed = true; const night = S.phase === 'night'; v.night = night;
    if (v.door) { v.door.propped = v.door.force = false; v.door.closing = true; shut(S, v.door); if (night) S.log.doorsShut++; } else ev(S, 'clear');
    if (v.cells) v.cells.forEach(([x, y]) => { S.floors[v.f].block[at(x, y)] = 0; }); if (v.low) v.low.forEach(([x, y]) => { S.floors[v.f - 1].block[at(x, y)] = 0; });
    if (v.type === 'bell') S.alarm.bell = true; if (v.type === 'cast') { S.alarm.cast = true; if (night) S.alarm.broadcast = true; }
    if (night) { S.log.cleared++; } else say(S, G.violName(v) + ' 조치 완료', 'good');
  };
  // ---- 수신기 스위치. 낮에 꺼 두면 밤에 안 울리고, 밤에 울리는 것을 끄면 사람들이 장난인 줄 알고 되돌아간다
  const loud = (S) => (S.alarm.on ? 1 : 0) + (S.alarm.broadcast ? 1 : 0);
  G.switchAlarm = function (S, type) {
    const night = S.phase === 'night', bell = type === 'bell', name = bell ? '지구경종' : '비상방송', v = S.viol.find((q) => q.type === type && !q.fixed);
    if (v && v.made && !night) { S.viol.splice(S.viol.indexOf(v), 1); S.alarm[type] = true; say(S, name + '을 정상으로 돌려놓았다.', 'good'); return; }
    if (v) { G.fixViol(S, v); if (bell) S.alarm.hush = false; if (night && bell) S.alarm.on = true; else if (night) say(S, '건물 전체에 대피방송이 나간다.', 'good'); return; }
    if (!night) { S.alarm[type] = false; const old = S.viol.find((q) => q.type === type); if (old) { old.fixed = false; old.mine = true; } else S.viol.push({ id: S.viol.reduce((m, q) => Math.max(m, q.id), -1) + 1, type, f: S.B.receiver.f, fixed: false, x: S.B.receiver.x + 0.5, y: S.B.receiver.y, mine: true, made: true }); say(S, `${name}을 껐다. 이대로면 불이 나도 울리지 않는다.`, 'warn'); return; }
    const was = loud(S); if (bell) { S.alarm.hush = !S.alarm.hush; S.alarm.on = !S.alarm.hush; } else S.alarm.broadcast = !S.alarm.broadcast;
    if (loud(S) > was) { say(S, name + '을 다시 켰다. 사람들이 진짜 불인 줄 안다.', 'good'); return; }
    const Q = S.quiet || (S.quiet = { type: 'quiet', t: 0, back: [], off: {} }); Q.off[type] = true; S.wayR = S.wayR || G.rng(S.seed + 2467); let k = 0;
    S.npcs.forEach((n) => { if (n.state !== 'go' || n.follow || n.help || n.panic > 0 || n.stair || S.B.floors[n.f].t[at(Math.floor(n.x), Math.floor(n.y))] !== T.FLOOR || S.floors[n.f].smoke[at(Math.floor(n.x), Math.floor(n.y))] > 0.12 || (n.astray && n.astray.kind === 'quiet')) return; if (S.wayR() > (loud(S) ? 0.2 : 0.75) * (n.taught ? 0.4 : 1)) return;
      // 제 층이면 방으로 돌아가고, 이미 다른 층이면 그 자리에 서서 망설인다
      const F = S.B.floors[n.f], r = F.rooms.find((q) => q.name === n.room), c = r && G.freeCells(F, r).filter(([x, y]) => !S.floors[n.f].block[at(x, y)]), [x, y] = c && c.length ? S.wayR.pick(c) : [Math.floor(n.x), Math.floor(n.y)], D = floorField(S, n.f, x, y), ok = D[at(Math.floor(n.x), Math.floor(n.y))] < 1e8; n.doubt = null; n.astray = { D: ok ? D : floorField(S, n.f, Math.floor(n.x), Math.floor(n.y)), f: n.f, t: 40, stay: S.wayR.range(45, 90), kind: 'quiet', level: loud(S) }; if (!Q.back.includes(n)) Q.back.push(n); wayTalk(S, n, 'quiet'); k++; });
    say(S, k ? `${name}을 껐다. 장난인 줄 알고 되돌아가는 사람들이 있다.` : name + '을 껐다.', 'warn');
  };
  // 문이 저절로 닫힌다
  function swing(S, dt) {
    const p = S.p, night = S.phase !== 'day';
    S.B.floors.forEach((F, f) => F.doors.forEach((d) => {
      if (d.closing) shut(S, d);
      // 낮에는 모든 문이 저절로 닫힌다. 밤에는 방화문만 닫히고, 방문은 한 번 열면 열린 채다
      if ((d.kind !== 'fire' && night) || !d.open || d.propped || d.gone) return; const busy = (p.f === f && G.dist(p.x, p.y, d.x + 0.5, d.y + 0.5) < 1.1) || S.npcs.some((n) => n.f === f && n.state === 'go' && G.dist(n.x, n.y, d.x + 0.5, d.y + 0.5) < 1.1);
      if (busy) d.timer = 0.7; else { d.timer = (d.timer || 0) - dt; if (d.timer <= 0) { d.open = d.force = false; if (f === p.f && S.phase !== 'end') ev(S, 'doorShut'); } }
    }));
  }
  // 호스를 그 자리에 놓는다. 물이 차 있어도 관창을 잠그고 놓으므로 물은 나오지 않는다
  G.dropHose = function (S) { if (S.load && !S.trans) { say(S, '끌던 사람을 내려놓았다.'); ev(S, 'clear'); return lay(S); } const t = S.tool; if (!t || t.kind !== 'hose' || S.trans) return false; S.lines.push(Object.assign(t, { f: S.p.f, x: S.p.x, y: S.p.y, a: S.p.a })); S.tool = S.hold = null; S.spraying = false; ev(S, 'clear'); say(S, '호스를 내려놓았다. 가까이 가면 다시 잡을 수 있다.'); return true; };
  function takeHose(S, h) {
    const F = S.B.floors[S.p.f], D = new Int16Array(N).fill(-1), q = [at(h.ax, h.ay)]; D[q[0]] = 0;
    for (let i = 0; i < q.length; i++) { const k = q[i]; DIR.forEach(([a, b]) => { const j = at(k % W + a, (k / W | 0) + b); if (D[j] >= 0 || F.t[j] === T.WALL || F.t[j] === T.LIFT || F.t[j] === T.UP || F.t[j] === T.DOWN || F.t[j] === T.EXIT || F.solid[j]) return; D[j] = D[k] + 1; q.push(j); }); }
    S.tool = { kind: 'hose', h, D, on: false, trail: [[h.ax + 0.5, h.ay + 0.5]] }; ev(S, 'pick'); say(S, `호스를 잡았다. ${C.hoseLen}m까지 끌고 갈 수 있다. 불 앞까지 가서 E를 꾹 눌러 물을 틀자.`);
  }
  // 사람끼리는 통과하지 못하고 서로 밀린다. 한참 맞서면 몸을 틀어 비집고 지나간다
  function bump(S, dt) {
    const p = S.p, still = (n) => n.state === 'sleep', all = S.npcs.filter((n) => (n.state === 'go' && !n.stair && !n.guide) || (still(n) && (n.awake || S.phase === 'day'))); if (S.crew) S.crew.forEach((o) => { if (!o.stair && o.wait <= 0) all.push(o); }); if (!S.trans) all.push(p);
    const fits = (o, x, y) => [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].every(([a, b]) => !solidAt(S, o.f, Math.floor(x + a), Math.floor(y + b)));
    const push = (o, x, y) => { if (still(o)) return; if (fits(o, o.x + x, o.y + y)) { o.x += x; o.y += y; } else if (fits(o, o.x + x, o.y)) o.x += x; else if (fits(o, o.x, o.y + y)) o.y += y; };
    all.forEach((o) => { o.squeeze = Math.max(0, (o.squeeze || 0) - dt); o.touch = false; }); p.bumped = false;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (a.f !== b.f || a.squeeze > 0 || b.squeeze > 0) continue; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 0.6) continue;
      if (d < 0.01) { dx = 0.7; dy = 0.7; d = 1; } const q = still(a) || still(b) ? 0.6 - Math.min(d, 0.6) + 0.01 : Math.min((0.6 - Math.min(d, 0.6)) / 2 + 0.002, dt * 4), side = q * 0.35; dx /= d; dy /= d; // 조금 옆으로도 비켜서 서로 돌아가게
      push(a, -dx * q + dy * side, -dy * q - dx * side); push(b, dx * q - dy * side, dy * q + dx * side); a.touch = b.touch = true; if (b === p) { p.bumped = true; if (!(S.bumpT > S.t)) { S.bumpT = S.t + 0.7; ev(S, 'bump'); } }
    }
    all.forEach((o) => { o.jam = o.touch ? (o.jam || 0) + dt : 0; if (o.jam > 1.6) { o.jam = 0; o.squeeze = 1.2; } });
  }
  // 물줄기가 닿는 칸과 세기. 곧게 지나간 칸은 1, 벽이나 가구에 부딪혀 튄 물이 떨어지는 둘레는 그보다 약하다
  function wetted(S, f, px, py, pa, R, wide, splash) {
    const M = new Map(), put = (k, v) => { if (v > (M.get(k) || 0)) M.set(k, v); }, n = 11;
    for (let i = 0; i < n; i++) {
      const a = pa - wide + i / (n - 1) * wide * 2, dx = Math.cos(a), dy = Math.sin(a); let d = 0, x = px, y = py;
      while (d < R) { const X = px + dx * (d + 0.15), Y = py + dy * (d + 0.15); if (opaque(S, f, Math.floor(X), Math.floor(Y))) break; d += 0.15; x = X; y = Y; put(at(Math.floor(x), Math.floor(y)), 1); }
      if (!splash || i % 2) continue; const cx = x - dx * 0.2, cy = y - dy * 0.2, r = Math.ceil(splash);
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = Math.floor(cx) + u, Y = Math.floor(cy) + v, q = G.dist(cx, cy, X + 0.5, Y + 0.5); if (q > splash || opaque(S, f, X, Y)) continue; if (q > 0.7 && G.ray(S, f, cx, cy, Math.atan2(Y + 0.5 - cy, X + 0.5 - cx), q, 0).d < q - 0.6) continue; put(at(X, Y), 0.75 - 0.35 * q / splash); }
    }
    return M;
  }
  G.wetted = wetted;
  function water(S, f, px, py, pa, R, wide, power, dt, dry, low) {
    const L = S.floors[f], F = S.B.floors[f], M = wetted(S, f, px, py, pa, R, wide, dry ? 0 : 2.8), into = {}; let hit = 0;
    M.forEach((v, k) => {
      if (!dry && F.room[k] > 0) into[F.room[k]] = (into[F.room[k]] || 0) + 1;
      if (L.fire[k] > 0) { L.fire[k] = Math.max(low ? Math.min(L.fire[k], low) : 0, L.fire[k] - power * v); hit++; if (L.fire[k] === 0) L.fuel[k] *= 0.6; if (!dry) L.smoke[k] *= 1 - dt * 0.6; }
      if (!dry) L.wet[k] = Math.min(1, L.wet[k] + dt * 2.5 * v); else if (!low) L.wet[k] = Math.min(0.7, L.wet[k] + dt);
    });
    // 방 안으로 물이 계속 들어가면 수증기와 물기로 방 전체가 식는다. 안 보이는 구석의 불도 천천히 줄어든다. 방이 클수록 약하다
    Object.keys(into).forEach((id) => { const r = F.rooms[id]; if (!r.w || into[id] < 2) return; const cool = Math.min(1, into[id] / (r.w * r.h) * 1.6); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = at(x, y); if (M.has(k)) continue; L.wet[k] = Math.min(0.9, L.wet[k] + dt * 0.35 * cool); if (L.fire[k] > 0) { L.fire[k] = Math.max(0, L.fire[k] - power * 0.4 * cool); hit++; if (L.fire[k] === 0) L.fuel[k] *= 0.6; } } });
    return hit;
  }
  G.spray = function (S, dt) {
    const o = S.tool, p = S.p; if (!o || S.trans) return false; const hose = o.kind === 'hose', R = hose ? 8 : 4.2, wide = hose ? 0.2 : 0.42;
    if (hose && !o.on) { if (!(S.dryMsg > S.t)) { S.dryMsg = S.t + 4; say(S, '아직 물이 안 나온다. E를 꾹 눌러 물부터 틀자.', 'warn'); } return false; }
    if (!hose) { o.left -= dt; if (o.left <= 0) { S.tool = null; (S.empties = S.empties || []).push({ f: p.f, x: p.x - Math.sin(p.a) * 0.45, y: p.y + Math.cos(p.a) * 0.45, a: p.a + 0.7 }); say(S, G.fireCount(S) ? '소화기가 비었다. 불이 남아 있다. 소화전을 쓰거나 나가자.' : '소화기가 비었다.', 'warn'); return false; } }
    // 소화기는 작은 불에만 듣는다. 불이 크면 불길이 잠깐 낮아질 뿐 다시 살아난다. 작을 때 끄기 시작했으면 조금 번져도 끌 수 있다
    const size = hose ? 0 : S.floors[p.f].fire.reduce((n, h) => n + (h > 0.1 ? 1 : 0), 0), big = size > C.extMax + (o.good ? 4 : 0);
    const hit = water(S, p.f, p.x, p.y, p.a, R, wide, (hose ? C.hosePower : 0.95) * dt, dt, !hose, big ? 0.65 : 0);
    if (hit && !hose) { if (!big) o.good = true; else { S.log.tooBig = true; if (!(S.bigMsg > S.t)) { S.bigMsg = S.t + 6; say(S, '불이 너무 크다. 소화기로는 안 꺼진다. 소화전을 쓰거나 나가자.', 'warn'); } } }
    if (hit) S.log.sprayed += dt; if (hose) { S.kick = 1; } return true;
  };
  // ---- 119. 층을 몰라도 신고부터 한다. 주소를 말한 순간 소방차가 떠나고, 나머지는 통화하면서 알린다
  G.PLACE = { addr: '중앙로 12', name: '한빛빌딩' };
  function dispatch(S) { if (S.log.call !== null) return; S.log.call = S.nt - S.wakeT; S.brigadeAt = Math.min(S.brigadeAt || 1e9, S.nt + C.brigade + (S.scene.includes('late') ? 60 : 0)); }
  // floor가 null이면 모른다고 한 것: 소방대가 1층에서 몇 층인지 알아보느라 늦어진다
  function tellFloor(S, floor) { const L = S.log; if (floor === null) { L.callRight = null; S.told = 1; S.lookFor = 10; } else { L.callRight = S.floors[floor].fire.some((h) => h > 0.05); S.told = L.callRight ? null : floor; S.lookFor = 24; } S.toldDone = false; S.lookT = 0; }
  G.call119 = function (S, floor) { if (S.log.call !== null) return; dispatch(S); tellFloor(S, floor); S.log.people = true; };
  const BYE = '소방차가 가고 있습니다. 승강기는 타지 말고, 자세를 낮추고 계단으로 나가세요. 나온 뒤에는 다시 들어가지 마세요.';
  const BYE2 = '소방차가 가고 있습니다. 불이 작을 때만 소화기나 소화전으로 끄세요. 천장까지 번졌으면 두고 바로 나오세요.', bye = (S) => S.role === 'owner' ? BYE2 : BYE;
  // 연기에 막혀 못 나가는 대피자인가. 이때만 갇혔는지 묻는다
  G.cornered = function (S) { const f = S.p.f, F = S.B.floors[f], sm = S.floors[f].smoke; if (S.role === 'owner' || f === 1 || S.trans || (G.roomAt(F, S.p.x, S.p.y) || {}).type === 'stair') return false; let a = 0, n = 0; for (let k = 0; k < N; k++) if (F.room[k] === 0 && F.t[k] === T.FLOOR) { a += sm[k]; n++; } return a / n > 0.35; };
  const SELF = '지금 나올 수 있습니까?', next = (S, t) => G.cornered(S) ? ['self', t + SELF] : ['end', t + bye(S)];
  const ASK = {
    what: { q: '119입니다. 무슨 일이십니까?', tip: '무슨 일인지부터 짧게. 불을 못 봤으면 경보가 울린다고만 해도 된다.', a: () => ['빨리 좀 와 주세요! 큰일 났어요!', '경보가 울려요. 불이 난 것 같아요.', '건물에 불이 났어요.'], go: (S, i) => i ? 'where' : ['what', '진정하시고 말씀해 주세요. 불입니까, 다친 사람이 있습니까?'] },
    where: { q: '위치가 어디십니까?', tip: '가장 중요한 말. 주소나 건물 이름을 말해야 소방차가 떠난다.', a: () => [`${G.PLACE.addr}, ${G.PLACE.name}입니다.`, '여기 고시원 있는 건물이요.'], go: (S, i) => { if (i) return ['where', '그것만으로는 찾기 어렵습니다. 주소나 건물 이름, 옆에 보이는 간판을 말씀해 주세요.']; dispatch(S); tellFloor(S, null); return ['floor', '소방차가 지금 출동합니다. 끊지 마세요. 몇 층에서 불이 났습니까?']; } },
    floor: { q: '몇 층에서 불이 났습니까?', tip: '모르면 모른다고 한다. 짐작으로 말하면 소방대가 엉뚱한 층부터 간다.', a: () => ['아직 모르겠어요. 지하 1층, 지상 5층 건물이에요.', ...[5, 4, 3, 2, 1, 0].map((f) => G.FLOOR_NAME[f])], go: (S, i) => { tellFloor(S, i ? 6 - i : null); const say = i ? '확인했습니다. ' : '괜찮습니다. 알게 되면 다시 전화 주세요. '; return S.cl.again ? next(S, i ? '확인했습니다. ' : '알겠습니다. ') : ['people', say + '안에 사람이 있습니까?']; } },
    people: { q: '안에 사람이 있습니까?', tip: '사람이 있을 만한 곳을 알려 주면 소방관이 곧바로 찾으러 간다.', a: () => ['잘 모르겠어요.', '5층이 고시원이라 자는 사람이 많아요.'], go: (S, i) => { S.log.people = !!i; return next(S, '알겠습니다. '); } },
    self: { q: SELF, tip: '못 나간다고 하면 소방관이 그 자리부터 찾아온다.', a: (S) => ['네, 지금 나가고 있어요.', `연기 때문에 못 나가요. ${G.FLOOR_NAME[S.p.f]} ${(G.roomAt(S.B.floors[S.p.f], S.p.x, S.p.y) || {}).name || '복도'}에 갇혔어요.`], go: (S, i) => { S.log.stuck = !!i; return ['end', i ? '그리로 찾아가겠습니다. 문을 닫고 틈을 옷이나 이불로 막으세요. 창가에서 자세를 낮추고 기다리세요.' : bye(S)]; } },
    end: { a: () => [] },
  };
  G.callStart = function (S) { if (S.cl || S.phase !== 'night' || S.crew) return false; const again = S.log.call !== null; S.cl = { at: again ? 'floor' : 'what', q: again ? `${G.PLACE.name} 신고하신 분이죠? 몇 층에서 불이 났습니까?` : ASK.what.q, wait: 1.4, again, ring: true }; return true; };
  G.callAsk = (S) => { const c = S.cl; return !c ? null : { q: c.q, tip: ASK[c.at].tip || '', a: c.wait > 0 ? [] : ASK[c.at].a(S), wait: c.wait > 0, ring: c.ring && c.wait > 0, end: c.at === 'end' }; };
  G.callSay = function (S, i) { const c = S.cl, o = G.callAsk(S); if (!o || !o.a[i]) return false; const r = ASK[c.at].go(S, i), [at2, q] = Array.isArray(r) ? r : [r, ASK[r].q]; if (at2 === c.at) S.log.fumble = (S.log.fumble || 0) + 1; Object.assign(c, { at: at2, q, wait: at2 === 'end' ? 6 : 0.9, ring: false }); return true; };
  G.callEnd = function (S) { if (!S.cl) return; const ring = S.cl.ring && S.cl.wait > 0; S.cl = null; if (S.log.call !== null) return; if (ring) { say(S, '연결되기 전에 끊었다. 다시 걸자.', 'warn'); return; }
    // 위치를 못 들어도 소방대는 찾아 나서지만 3분 더 걸린다. 다시 걸어 제대로 말하면 그때부터 제 속도로 온다
    if (S.log.hung == null) { S.log.hung = S.nt - S.wakeT; S.brigadeAt = Math.min(S.brigadeAt || 1e9, S.nt + C.brigade + C.lostCall + (S.scene.includes('late') ? 60 : 0)); tellFloor(S, null); } say(S, '위치를 말하기 전에 끊었다. 소방대가 찾아오는 데 3분은 더 걸린다. 다시 걸어 위치를 말하자.', 'warn'); };
  G.fireCount = (S) => { let n = 0; S.floors.forEach((L) => { for (let k = 0; k < N; k++) if (L.fire[k] > 0) n++; }); return n; };

  // ---- 한 장면 진행. inp: {x, y(이동), aim(바라보는 각), spray}
  G.step = function (S, dt, inp) {
    const p = S.p, night = S.phase === 'night'; if (S.phase === 'end') return;
    S.t += dt; S.kick = 0;
    if (!night && !S.practice) { S.dayLeft = Math.max(0, S.dayLeft - dt); if (S.dayLeft === 0 && !S.dayOver) { S.dayOver = true; ev(S, 'ui', 'dayover'); return; } }
    if (S.trans) { S.trans.t -= dt; if (S.trans.t <= 0) { // 내려온 사람은 또 내려가는 계단 앞에, 올라온 사람은 또 올라가는 계단 앞에 선다. 누르던 방향으로 계속 가면 된다
      const { s, down } = S.trans, A = s.id === 'A', more = down ? p.f > 1 : p.f < 4; arrive(p, s, down); if (more) p.x = (down ? s.down : s.up)[0] + 1; p.a = more === A ? -Math.PI / 2 : Math.PI / 2; S.trans = null; ev(S, 'floor');
      // 맨 끝 층과, 내려오다 만난 1층에서는 손을 뗐다 다시 눌러야 계단을 탄다. 출구 층을 지나치지 않게
      S.stairStop = !more || (down && p.f === 1); if (down && p.f === 1 && S.phase === 'night' && S.role === 'evac') say(S, '1층이다. 계단 문으로 나가 출구로 가자.', 'good');
    } } else if (S.led) inp = {}; else move(S, dt, inp);
    if (inp.spray && night) S.spraying = G.spray(S, dt); else S.spraying = false;
    S.visited.add(p.f);
    // 진행 중인 행동
    if (S.hold) { const h = S.hold; if ((p.moving && !h.grace) || S.trans || inp.act === false) S.hold = null; else { h.t += dt; if (night) S.log.clearTime += dt; if (h.t >= h.time) { S.hold = null; h.run(); } } }
    swing(S, dt);
    if (!night) { bump(S, dt); return; }
    if (S.load) { const n = S.load; if (n.f !== p.f || S.trans || G.dist(n.x, n.y, p.x, p.y) > 2) Object.assign(n, { f: p.f, x: p.x - Math.cos(p.a) * 0.1, y: p.y - Math.sin(p.a) * 0.1 }); const d = G.dist(n.x, n.y, p.x, p.y); if (d > 1) { n.x = p.x + (n.x - p.x) / d; n.y = p.y + (n.y - p.y) / d; } if (d > 0.05) n.a = Math.atan2(p.y - n.y, p.x - n.x); }
    S.acc += dt; while (S.acc >= 0.1) { S.acc -= 0.1; world(S, 0.1); }
    npcStep(S, dt); if (!S.led) bump(S, dt);
    if (S.power && S.nt > S.darkAt) { S.power = false; S.offT = S.nt; ev(S, 'blackout'); say(S, '정전됐다. 전등이 모두 꺼졌다. 휴대폰 불빛과 유도등만 보고 가야 한다.', 'warn'); S.npcs.forEach((n) => { if (n.state !== 'go' || n.panic > 0) return; talk(S, n, 'dark'); n.halt = 0.8 + (n.id * 37 % 20) / 10; if (!n.follow && !n.woken && !n.stair && n.id % 6 === 0) n.panic = FEAR * 0.5; /* 계단을 내려가던 사람은 난간을 잡고 잠깐 멈칫할 뿐, 계단 한가운데서 굳지 않는다 */ }); }
    if (S.alarm.bell && !S.alarm.on && !S.alarm.hush && S.nt > S.wakeT + 1) S.alarm.on = true;
    if (S.quiet && ((S.quiet.off.bell && !S.alarm.on) || (S.quiet.off.cast && !S.alarm.broadcast))) S.quiet.t += dt;
    if (S.cl) { if (S.cl.wait > 0) S.cl.wait -= dt; else if (S.cl.at === 'end') S.cl = null; }
    if (S.brigadeAt === null && S.nt - S.wakeT > C.othersCall) { S.brigadeAt = S.nt + C.brigade; S.othersCalled = true; }
    if (S.brigadeAt && !S.sirenOn && S.nt > S.brigadeAt - 13) { S.sirenOn = true; ev(S, 'sirenFar'); say(S, '멀리서 소방차 사이렌이 들린다.'); }
    if (S.brigadeAt && S.nt > S.brigadeAt) {
      if (!S.crew) { ev(S, 'siren'); say(S, '소방대가 도착했다. 소방관들이 정문으로 들어온다.', 'good'); } crewStep(S, dt); if (S.nt > S.brigadeAt + 200) S.brigade = true;
      if (S.phase !== 'night') return;
      const near = S.trans || S.led ? [] : S.crew.filter((o) => o.f === p.f && !o.stair && !o.load && !o.tow && !(o.wait > 0) && G.dist(o.x, o.y, p.x, p.y) < 7 && G.sees(S, o.x, o.y, 7)).sort((a, b) => a.hose - b.hose || G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y)), by = near[0];
      // 소방대가 나를 보면 한 명이 붙어 밖으로 데리고 나간다. 호스를 잡은 대원은 다른 대원을 부르고, 올 사람이 없으면 직접 온다
      if (by && !S.out && !S.led && !S.crew.some((o) => o.esc)) { if (!S.seenMe) { S.seenMe = S.nt; S.crewT = 0; say(S, '"사람 있다! 거기 그대로 계세요!"', 'good'); } if (!by.hose || S.nt - S.seenMe > 6) { by.esc = true; by.escT = 0; by.spray = false; } }
      if (by && S.out && !S.metCrew) { S.metCrew = true; say(S, '"소방대입니다. 불씨가 남았는지 저희가 확인하겠습니다. 밖으로 나가세요."', 'good'); }
    }
    // 숨
    const L = S.floors[p.f], k = at(Math.floor(p.x), Math.floor(p.y)), s = S.trans ? Math.max(L.smoke[k], S.floors[p.f + (S.trans.down ? -1 : 1)].smoke[k]) : L.smoke[k];
    p.smoke = S.led ? s * 0.6 : s; // 옅으면 서서히, 시커먼 연기 속이면 몇 초 만에 정신을 잃는다
    let hurt = Math.pow(Math.min(1, s), 1.2) * (p.crouch ? 1.4 : 4.5) + G.clamp((s - 0.45) / 0.55, 0, 1) * (p.crouch ? C.gasLow : C.gas) + G.clamp(s - 1, 0, 1.5) * C.choke * (p.crouch ? 0.3 : 1), heat = 0; hurt *= S.led ? 0 : G.mask(S);
    if (s > 0.7 && !(S.chokeMsg > S.t)) { S.chokeMsg = S.t + 6; say(S, '연기가 너무 짙다. 이대로면 곧 쓰러진다.', 'warn'); }
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const h = L.fire[at(G.clamp(Math.floor(p.x) + i, 0, W - 1), G.clamp(Math.floor(p.y) + j, 0, H - 1))]; if (h > 0.15) heat += h * (i || j ? 1.6 : 26); }
    if (S.led) heat = 0; p.burn = heat; p.air = Math.min(100, p.air - (hurt + heat) * dt + (s < 0.02 && !heat ? dt * 0.8 : 0));
    if (S.log.seenFire === null) for (let y = Math.max(0, Math.floor(p.y) - 9); y < Math.min(H, p.y + 9) && S.log.seenFire === null; y++) for (let x = Math.max(0, Math.floor(p.x) - 9); x < Math.min(W, p.x + 9); x++) if (L.fire[at(x, y)] > 0.2 && G.sees(S, x + 0.5, y + 0.5, 9)) { S.log.seenFire = S.nt - S.wakeT; ev(S, 'seen'); say(S, G.FLOOR_NAME[p.f] + ' ' + ((G.roomAt(S.B.floors[p.f], x, y) || {}).name || '') + '에서 불을 확인했다.', 'warn'); break; }
    if (S.log.seenFire === null && !(S.glowT > S.t)) { S.glowT = S.t + 0.4; if (glow(S)) { S.log.seenFire = S.nt - S.wakeT; ev(S, 'seen'); say(S, G.FLOOR_NAME[p.f] + ' 복도 저쪽이 불빛으로 붉다. 불이 저기 있다.', 'warn'); } }
    if (p.air <= 0) { p.air = 0; return finish(S, heat > hurt ? 'burned' : s > 1.4 ? 'faint' : 'smoke'); }
    if (S.B.floors[p.f].t[k] === T.EXIT) return finish(S, 'exit');
    // 불을 다 끄면 끝이 아니라 밖으로 나가야 끝난다. 소방대가 끈 것은 내가 끈 것이 아니다
    if (!S.out && (S.log.sprayed > 0 || S.crew) && !(S.crew && (S.led || S.crew.some((o) => o.esc))) && !S.later.length && G.fireCount(S) === 0) { if (S.crew && (S.fought || !S.log.sprayed)) { /* 소방대가 불을 끈 뒤에도 흩어져 사람을 찾는다. 걸어 나가거나, 찾아낸 대원과 함께 나가면 끝난다 */ if (!S.deadT) { S.deadT = S.nt; say(S, '소방대가 불을 껐다. 밖으로 나가거나 소방관이 찾을 때까지 기다리자.', 'good'); } if (S.nt - S.deadT > 170) return finish(S, 'brigade'); return; } S.out = S.nt; ev(S, 'clear'); say(S, '불을 다 껐다. 이제 1층 밖으로 나가자.', 'good'); }
    // 불길이나 연기에 막혀 더는 못 다가가는 때
    if (!S.out && !S.log.blocked && p.f === S.origin[0] && !(S.blockT > S.t)) { S.blockT = S.t + 0.5; const big = L.fire.reduce((n, h) => n + (h > 0.1 ? 1 : 0), 0); if (big > C.extMax && (S.thickMsg > S.t || (heat > 2 && big > 25))) { S.log.blocked = S.nt - S.wakeT; say(S, '불이 너무 커졌다. 여기서는 더 못 간다. 1층으로 대피하자.', 'warn'); } }
  };
  function finish(S, how) {
    if (S.phase === 'end') return; const away = how === 'exit' || how === 'descent'; S.phase = 'end'; S.how = away && S.out ? 'clear' : how; S.took = S.nt - S.wakeT; S.hold = null; S.spraying = false;
    if (S.load) { const n = S.load; if (away || how === 'rescued' || how === 'brigade') { S.load = null; n.gone = true; n.mine = false; if (!n.dead) { n.state = 'out'; n.byMe = true; S.log.saved++; S.log.carried = (S.log.carried || 0) + 1; } } else lay(S); }
    S.inside = S.npcs.filter((n) => n.state !== 'out').map((n) => ({ n, f: n.f, x: n.x, y: n.y }));
    if (S.cinema && away) return cineStart(S); settle(S);
  }
  // ---- 끝 장면: 내가 밖으로 나온 뒤 소방대가 호스와 장비를 들고 불난 층까지 올라간다. 화면은 앞장선 소방관을 따라간다
  function cineStart(S) {
    { if (S.brigadeAt === null) S.brigadeAt = S.nt + C.brigade; let g = 0; while (!S.crew && S.nt < S.brigadeAt && g++ < 6000) { world(S, 0.1); npcStep(S, 0.1); swing(S, 0.1); } }
    const more = squad(); S.crew = (S.crew || []).concat(more); S.crewT = 0; const o = more[0];
    S.cine = { t: 0, lead: o, team: more, jobs: [], spray: 0, still: 0, step: 0, eye: { f: 1, x: o.x, y: o.y, a: -Math.PI / 2, air: 100, smoke: 0, burn: 0, step: 0 } }; ev(S, 'cine');
  }
  // 구조: 뒤따르던 두 사람이 쓰러진 사람을 들것에 싣고 나간다
  function track(S, f, x, y, goal) { const D = route(S, [[f, ...goal]], null, true), P = [[x, y]]; let X = Math.floor(x), Y = Math.floor(y); for (let i = 0; i < 120; i++) { const here = D[f * N + at(X, Y)]; if (here >= 1e8) return null; if (here === 0) return P; let go = null, bd = here; DIR.forEach(([a, b]) => { if (X + a < 0 || Y + b < 0 || X + a >= W || Y + b >= H) return; const q = D[f * N + at(X + a, Y + b)]; if (q < bd) { bd = q; go = [X + a, Y + b]; } }); if (!go) return null; [X, Y] = go; P.push([X + 0.5, Y + 0.5]); } return null; }
  function along(P, s) { s = Math.max(0, s); for (let i = 1; i < P.length; i++) { const d = G.dist(...P[i - 1], ...P[i]); if (s <= d || i === P.length - 1) { const u = Math.min(1, s / Math.max(d, 0.01)); return [G.lerp(P[i - 1][0], P[i][0], u), G.lerp(P[i - 1][1], P[i][1], u), Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0])]; } s -= d; } return [P[0][0], P[0][1], 0]; }
  const size = (P) => P.reduce((n, p, i) => n + (i ? G.dist(...P[i - 1], ...p) : 0), 0);
  // 쓰러진 사람 하나에 두 사람이 붙는다. 앞에 있던 둘이 이미 맡은 사람이 있으면 밖에서 더 불러온다
  const lying = (S, f) => S.npcs.filter((n) => n.state === 'down' && n.f === f && !n.carried && !n.job && (n.cause !== undefined || !n.gone));
  function newJob(S, n, from, main, late) {
    const q = S.cine, P = track(S, n.f, from[0], from[1], [Math.floor(n.x), Math.floor(n.y)]); if (!P) return null; const last = P[P.length - 1]; let out = P.slice().reverse(); if (n.f === 1) S.B.floors[1].exits.filter(([x]) => !G.locked(S, x)).map((e) => track(S, 1, last[0], last[1], e)).filter(Boolean).sort((p, r) => size(p) - size(r)).slice(0, 1).forEach((p) => { out = p; });
    let two = [q.team[1], q.team[3]]; if (two.some((o) => o.duty || o.tow || o.f !== n.f || o.stair)) { two = squad().filter((o) => !o.hose); two.forEach((o) => { Object.assign(o, { f: n.f, x: from[0], y: from[1], wait: 99 }); S.crew.push(o); }); } else late = 0; two.forEach((o) => { o.duty = true; o.moving = false; });
    if (!n.dead) n.sick = true; if (!n.gone) n.foundT = S.nt; n.gone = true; if (!n.downAt) n.downAt = { f: n.f, x: n.x, y: n.y }; const r = n.job = { n, f: n.f, at: 'in', s: 0, t: 0, P, out, two, main, late, mid: from }; q.jobs.push(r); return r;
  }
  function carry(S, r, d) {
    if (r.done) return; if (r.late > 0) { r.late -= d; return; }
    const q = S.cine, two = r.two, put = (o, P, s) => { const [x, y, a] = along(P, s), m = G.dist(o.x, o.y, x, y), mv = m > 0.004; if (mv && m < 1) o.step += m; Object.assign(o, { f: r.f, x, y, a: mv || !r.t ? a : o.a, moving: mv, wait: 0 }); const dr = G.doorAt(S, r.f, Math.floor(x), Math.floor(y)); if (dr && !dr.open) { dr.open = true; dr.timer = 2; } }, end = () => { r.done = true; two.forEach((o) => { o.wait = 1e9; o.moving = false; }); };
    r.t += d;
    if (r.at === 'in') { const far = Math.max(0.05, size(r.P) - 1.5), [hx, hy] = along(r.P, Math.min(far, r.s + 1.6)); r.held = hotRoom(S, r.f, Math.floor(hx), Math.floor(hy)) && S.B.floors[r.f].room[at(Math.floor(hx), Math.floor(hy))] !== S.B.floors[r.f].room[at(Math.floor(two[0].x), Math.floor(two[0].y))]; if (!r.held) r.s = Math.min(far, r.s + 4.4 * d); put(two[0], r.P, r.s); put(two[1], r.P, r.s - 1.1); if (r.s >= far && (!r.main || q.view === 'res')) { r.at = 'pick'; r.t = 0; } }
    else if (r.at === 'pick') { two.forEach((o) => { o.moving = false; }); if (r.t > 1.1) r.n.carried = true; if (r.t > 2) { r.at = 'out'; r.s = 0; two.forEach((o) => { o.gear = ''; }); } }
    else { const P = r.at === 'exit' ? r.last : r.out, far = size(P); r.s += 3.6 * d; put(two[0], P, Math.min(far, r.s + 2.7)); put(two[1], P, Math.max(0, Math.min(far - 2.7, r.s))); r.fade = G.clamp((r.s + 2.7 - far + 1.6) / 1.6, 0, 1); if (r.s + 2.7 >= far) { if (r.at === 'exit' || r.f === 1 || !r.main) end(); else { r.at = 'exit'; r.f = 1; r.s = 0; r.fade = 0; q.dark = 1; r.last = []; for (let y = 17; y <= 27; y++) r.last.push([22.9, y + 0.5]); } } }
    r.mid = r.at === 'in' || r.at === 'pick' ? [two[0].x, two[0].y] : [(two[0].x + two[1].x) / 2, (two[0].y + two[1].y) / 2];
  }
  // 불로 가는 길에 쓰러진 사람이 눈에 들어오면 멈춰서 뒤에 오는 대원에게 맡긴 다음 계속 간다
  function spot(S) {
    const q = S.cine, o = q.lead; if (q.hold) { const r = q.hold; if (r.done || r.at === 'out' || (r.at === 'pick' && r.t > 1.3) || S.nt - q.holdT > 14) { q.hold = null; q.team.forEach((m) => { m.hold = false; }); } return; }
    if (S.split || o.stair || (o.f !== 1 && !q.landed)) return; const R = S.floors[o.f].smoke[at(Math.floor(o.x), Math.floor(o.y))] > 0.6 ? 3.5 : 7, n = lying(S, o.f).find((m) => { const d = G.dist(m.x, m.y, o.x, o.y); return d < R && G.ray(S, o.f, o.x, o.y, Math.atan2(m.y - o.y, m.x - o.x), d, 0).d >= d - 0.6; }); if (!n) return;
    const back = q.team[1], free = !back.duty && !back.tow && !q.team[3].duty && !q.team[3].tow && back.f === o.f && !back.stair, r = newJob(S, n, free ? [back.x, back.y] : o.f === 1 ? [22.5, 26.5] : q.st, false, 0.4); if (!r) { n.job = true; return; } q.hold = r; q.holdT = S.nt; q.called = !free; q.team.forEach((m) => { if (!m.duty) m.hold = true; }); o.a = Math.atan2(n.y - o.y, n.x - o.x);
  }
  // 불을 끈 뒤: 저마다 다른 방으로 흩어져 사람이 남아 있는지 찾는다
  function searchStart(S) {
    const mopper = S.checked ? null : S.mopper; restHose(S, mopper);
    const q = S.cine, f = S.origin[0], o = q.lead, free = q.team.filter((m) => m !== mopper && !m.duty && !m.tow), R = roomSpots(S, f, route(S, [[f, Math.floor(o.x), Math.floor(o.y)]], null, true)), F = S.B.floors[f];
    // 살려 달라는 소리가 나는 방부터 간다
    const cry = new Set(S.npcs.filter((n) => n.f === f && calls(n)).map((n) => F.room[at(Math.floor(n.x), Math.floor(n.y))])), loudR = R.filter((r) => cry.has(F.room[at(r.x, r.y)])).slice(0, free.length), near = R.filter((r) => !loudR.includes(r) && !(mopper && burnt(S, r))).slice(0, 16), pick = loudR.length ? loudR : near.splice(0, 1); while (pick.length < free.length * 4 && near.length) { near.sort((p, z) => Math.min(...pick.map((e) => G.dist(e.x, e.y, z.x, z.y))) - Math.min(...pick.map((e) => G.dist(e.x, e.y, p.x, p.y)))); pick.push(near.shift()); }
    q.search = { t: 0, rest: near, who: free.map((m, i) => ({ m, go: [0, 1, 2, 3].map((j) => pick[i + j * free.length]).filter(Boolean), look: 0 })) }; free.forEach((m, i) => { m.duty = true; m.spray = m.moving = false; m.stair = null; m.late = m.f !== f || m.wait > 0 ? i * 0.5 : i * 0.25; if (m.f !== f) Object.assign(m, { f, x: o.x, y: o.y, trail: [] }); });
  }
  function searchStep(S, d) {
    const q = S.cine.search; q.t += d; if (S.checked && S.mopper && !S.mopper.duty && !S.mopper.tow && S.cine.team.includes(S.mopper)) { restHose(S); S.mopper.duty = true; S.mopper.spray = false; S.mopper.late = 0.3; q.who.push({ m: S.mopper, go: q.rest.splice(0, 2), look: 0 }); } // 잔화정리를 마친 사람도 찾으러 간다
    q.who.forEach((w) => { const m = w.m; m.moving = false; if (m.late > 0) { m.late -= d; return; } m.wait = 0; if (m.tow) { S.cine.met = S.cine.met || m; tow(S, m, d); return; } if (m.load) { haul(S, m, d); return; }
      if (!m.stair) { const n = sight(S, m), take = () => { S.cine.news = { t: S.cine.t + 5, down: n.state === 'down' }; if (n.state === 'down') hoist(S, m, n); else meet(S, m, n); }; if (n && G.dist(n.x, n.y, m.x, m.y) < 1.6) { take(); return; } if (n) { if (w.to !== n) { w.to = n; w.toD = route(S, beside(S, n.f, Math.floor(n.x), Math.floor(n.y)), null, true); } if (w.toD[cellOf(m)] > 0 && w.toD[cellOf(m)] < 1e8) { if (!behind(S, m, w.toD, true)) follow(S, m, w.toD, m.speed, d); return; } if (G.dist(n.x, n.y, m.x, m.y) < 2.3) { take(); return; } } }
      const g = w.go[0]; if (!g) return;
      if (!g.D) g.D = route(S, [[m.f, g.x, g.y]], null, true); if (behind(S, m, g.D, true)) return; if (g.D[m.f * N + at(Math.floor(m.x), Math.floor(m.y))] > 0) follow(S, m, g.D, m.speed, d); if (!m.moving) { w.look += d; m.a += Math.sin(w.look * 3.2) * d * 2.6; if (w.look > 1.6 && w.go.length > 1) { w.look = 0; w.go.shift(); } } });
  }
  // 불이 다 꺼질 때까지 걸리는 시간은 건너뛴다
  function quenched(S) { const q = S.cine; for (let i = 0; i < 900 && G.fireCount(S); i++) { S.nt += 0.1; world(S, 0.1); crewStep(S, 0.1); npcStep(S, 0.1); } S.floors.forEach((L) => L.fire.fill(0)); q.dark = 1; }
  G.cineStep = function (S, dt) {
    const q = S.cine, o = q.lead, of = S.origin[0]; if (q.done) return; q.t += dt; spot(S); const idle = !o.moving && !o.stair && !o.spray && o.wait <= 0 && o.f !== of && !q.hold;
    let left = dt * (idle ? 6 : 1.45); while (left > 0) { const d = Math.min(0.05, left); left -= d; S.t += d; S.nt += d; S.acc += d; if (S.acc >= 0.1) { S.acc -= 0.1; world(S, 0.1); } crewStep(S, d); npcStep(S, d); q.jobs.forEach((r) => carry(S, r, d)); if (q.search) searchStep(S, d); }
    // 1층 계단을 오르는 것까지만 보여 주고 중간층은 건너뛴다. 그사이 걸리는 시간만큼 불과 사람들은 그대로 흘려보낸다
    if (!q.landed && !o.stair && (of === 1 || o.f !== 1)) { q.landed = true; const s = o.x < 23 ? G.STAIRS[0] : G.STAIRS[1];
      if (of !== 1) { let w = o.f === of ? 0 : Math.abs(of - o.f) * (C.stair + 1) + (S.told != null && !S.toldDone ? S.lookFor || 0 : 0); S.toldDone = true; for (; w > 0; w -= 0.1) { S.nt += 0.1; world(S, 0.1); npcStep(S, 0.1); } q.jobs.forEach((r) => { r.done = r.n.carried = true; r.two.forEach((m) => { m.wait = 1e9; }); }); q.team.forEach((m, i) => { if (m.duty || m.tow) return; Object.assign(m, { f: of, stair: null, x: s.up[0] + 0.9, y: s.land, wait: i * 0.8, trail: [] }); }); S.crewT = 0; q.dark = 1; }
      q.st = [o.x, o.y]; }
    if (o.spray) q.spray += dt; q.still = o.f === of && !o.moving && !o.stair && !o.spray ? q.still + dt : 0; q.here = q.landed ? (q.here || 0) + dt : 0;
    if (q.landed && !q.search) { if ((q.spray > 2.6 || q.still > 1.5 || q.here > 14) && G.fireCount(S)) quenched(S); if (!G.fireCount(S)) { q.mop = (q.mop || 0) + dt; if (q.mop > 16 && !S.checked) { S.checked = S.nt; S.floors.forEach((L) => { for (let k = 0; k < N; k++) L.hot[k] = Math.min(L.hot[k], 0.04); }); } if (S.split || S.checked) searchStart(S); } }
    // 화면은 처음부터 끝까지 맨 앞에서 관창을 든 소방관을 따라간다
    const p = G.climb(o), m = o; q.dark = o.stair ? G.clamp(1 - o.stair.t / 0.8, 0, 1) : Math.max(0, (q.dark || 0) - dt * 3); Object.assign(q.eye, { f: o.f, x: p[0], y: p[1], a: o.stair ? p[2] : o.a });
    if (Math.floor(m.step / 1.15) !== q.step) { q.step = Math.floor(m.step / 1.15); ev(S, 'step'); } if (o.stair && !q.on) ev(S, 'stairs'); q.on = !!o.stair;
    const F = FNAME(of), out = !!S.out; q.text = q.news && q.news.t > q.t ? (q.news.down ? '흩어진 대원이 쓰러진 사람을 찾았다. 업고 밖으로 나간다.' : '흩어진 대원이 갇힌 사람을 찾았다. 보조마스크를 씌워 데리고 나간다.') : q.hold ? (q.hold.at === 'pick' ? '뒤에 온 대원이 들것에 싣는다.' : q.called ? '쓰러진 사람을 찾았다. 밖에 있는 대원을 부른다.' : '쓰러진 사람을 찾았다. 뒤에 오는 대원에게 맡긴다.') : q.search ? (S.checked ? '잔화정리도 끝났다. 모두 남은 사람을 찾는다.' : '한 명은 남아 잔화를 정리하고, 나머지는 흩어져 남은 사람을 찾는다.') : q.landed && !G.fireCount(S) ? (o.spray ? '남은 불씨에 물을 뿌려 잔화를 정리한다.' : '불이 다 꺼졌는지 호스를 들고 확인하러 간다.') : o.spray ? '소방대가 불을 끄기 시작했다.' : o.f === of && of !== 1 ? `불난 ${F}에 닿았다.` : idle ? '불난 층을 듣지 못해 여기부터 찾고 있다.' : o.stair ? `${F}${F.endsWith('층') ? '으' : ''}로 ${of ? '올라간다' : '내려간다'}.` : out ? '불이 다 꺼졌는지 확인하러 소방대가 호스를 들고 들어간다.' : '소방대가 호스와 장비를 들고 들어간다.';
    if (q.search && q.search.t > 12 && (S.checked || q.search.t > 20)) G.cineEnd(S); else if (q.t > 75) G.cineEnd(S);
  };
  const FNAME = (f) => G.FLOOR_NAME[f];
  G.cineEnd = function (S) { if (!S.cine || S.cine.done) return; S.cine.done = true; settle(S); };
  // 계단을 오르내리는 동안 밟고 있는 자리. [x, y, 방향]
  G.climb = function (o) { if (!o.stair) return [o.x, o.y, o.a]; const s = o.stair.s, c = o.stair.down ? s.down : s.up, u = 1 - o.stair.t / C.stair, d = c[1] < s.land ? -1 : 1; return [G.lerp(o.x, c[0] + 1, Math.min(1, u * 4)), o.y + d * u * 3.4, d * Math.PI / 2]; };
  // 층 사이를 오가는 사람이 f층에서 보이는 자리: 앞 절반은 떠나는 층 계단을 밟고 멀어지고, 뒤 절반은 닿는 층 계단에서 나온다. 안 보이면 null
  G.onStair = function (o, f) {
    const s = o.stair.s, down = o.stair.down, u = G.clamp(1 - o.stair.t / C.stair, 0, 1), to = o.f + (down ? -1 : 1), run = 3.4;
    if (f === o.f && u < 0.5) { const c = down ? s.down : s.up, d = c[1] < s.land ? -1 : 1, v = u * 2; return [G.lerp(o.x, c[0] + 1, Math.min(1, v * 3)), G.lerp(o.y, s.land + d * run, v), d * Math.PI / 2]; }
    if (f === to && u >= 0.5) { const c = down ? s.up : s.down, d = c[1] < s.land ? -1 : 1, v = u * 2 - 1; return [c[0] + 0.9, s.land + d * run * (1 - v), -d * Math.PI / 2]; } return null;
  };
  function settle(S) {
    const how = S.how; if (S.cine && S.cine.search) S.cine.search.who.forEach((w) => { w.m.duty = false; w.m.late = 0; });
    // 남은 사람은 소방대가 올 때까지 그대로 흘려보내 결과를 정한다
    { if (S.brigadeAt === null) S.brigadeAt = S.nt + C.brigade; let g = 0, more = false; while (S.nt < S.brigadeAt + 260 && g++ < 6000) { if (S.nt > S.brigadeAt) { crewStep(S, 0.1); if (!more && (S.cine || S.nt > S.brigadeAt + 40)) { more = true; S.crew.push(...squad().filter((o) => !o.hose), ...squad().filter((o) => !o.hose)); } if (S.nt > S.brigadeAt + 110) S.brigade = true; if (g % 20 === 0 && G.fireCount(S) === 0 && S.npcs.every((n) => n.state === 'out' || n.gone)) break; } world(S, 0.1); npcStep(S, 0.1); swing(S, 0.1); } }
    S.npcs.forEach((n) => { if (n.state !== 'down' || !n.dead) n.state = 'out'; }); ev(S, 'end');
  }
  G.finish = finish;

  // 불꽃이 안 보여도 붉은 불빛이 눈에 들어오면 불난 쪽을 안 것이다. 불빛은 열린 문과 복도를 따라 번진다
  function glow(S) {
    const p = S.p, F = S.B.floors[p.f], fire = S.floors[p.f].fire, D = new Int16Array(N).fill(-1), q = []; for (let k = 0; k < N; k++) if (fire[k] > 0.2) { D[k] = 0; q.push(k); }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % W, y = k / W | 0; if (D[k] >= 14) break; if (G.dist(p.x, p.y, x + 0.5, y + 0.5) < 9 && G.ray(S, p.f, p.x, p.y, Math.atan2(y + 0.5 - p.y, x + 0.5 - p.x), 9, 0.1).d >= G.dist(p.x, p.y, x + 0.5, y + 0.5) - 0.7) return true; DIR.forEach(([a, b]) => { const X = x + a, Y = y + b, j = at(X, Y); if (X < 0 || Y < 0 || X >= W || Y >= H || D[j] >= 0 || opaque(S, p.f, X, Y)) return; D[j] = D[k] + 1; q.push(j); }); }
    return false;
  }
  // 수건으로 입과 코를 막으면 연기를 덜 마신다. 젖은 것이 훨씬 낫다. 소화기나 호스를 든 동안에는 손이 없어 막지 못한다
  G.mask = (S) => !S.p.towel || S.tool || S.load ? 1 : S.p.towel === 'wet' ? C.towelWet : C.towelDry;
  // 너무 짙은 연기 속으로는 더 들어가지 않는다. 연기가 옅어지는 쪽으로는 언제나 움직일 수 있다
  // 이미 연기 속에 있으면 나가는 쪽으로는 아무리 짙어도 막지 않는다. 대신 몇 초 못 버틴다
  function leaving(S, x, y) { const p = S.p; if (!(S.wayT > S.t) || S.wayF !== p.f) { S.wayT = S.t + 0.5; S.wayF = p.f; S.way = route(S, S.B.floors[1].exits.filter((e) => !G.locked(S, e[0])).map((e) => [1, e[0], e[1]]), S.way); } return S.way[p.f * N + at(x, y)] <= S.way[p.f * N + at(Math.floor(p.x), Math.floor(p.y))] + 4; }
  function tooThick(S, f, x, y) {
    const p = S.p; if (S.phase !== 'night') return false; const s = S.floors[f].smoke[at(x, y)], cur = S.floors[p.f].smoke[at(Math.floor(p.x), Math.floor(p.y))]; if (s <= (p.crouch ? C.thickLow : C.thick) || s <= cur + 0.01) return false;
    if (cur > 0.25 && (f === p.f ? leaving(S, x, y) : f < p.f ? f >= 1 : p.f === 0)) return false;
    if (!(S.thickMsg > S.t)) { S.thickMsg = S.t + 4; ev(S, 'cough'); say(S, S.tool && S.tool.kind === 'hose' ? '연기가 짙어 호스를 들고는 더 못 간다. 여기서 물을 쏘거나 내려놓자.' : !p.crouch && s <= C.thickLow ? '서서는 못 가겠다. [낮추기]로 자세를 낮추면 지나갈 수 있다.' : '연기가 너무 짙다. 더는 못 가겠다…', 'warn'); } return true;
  }

  function move(S, dt, inp) {
    const p = S.p, night = S.phase === 'night', L = S.floors[p.f], F = S.B.floors[p.f]; let mx = inp.x || 0, my = inp.y || 0; const m = Math.hypot(mx, my);
    p.moving = m > 0.15; const hose = S.tool && S.tool.kind === 'hose'; p.crouch = !!inp.crouch && !hose && !S.load; // 물 찬 호스는 무거워서 기면서 끌 수 없다
    if (inp.crouch && hose && !(S.hoseMsg > S.t)) { S.hoseMsg = S.t + 8; say(S, '호스를 든 채로는 낮출 수 없다. [Q]로 내려놓아야 한다.', 'warn'); }
    if (inp.aim != null) p.a = inp.aim; else if (p.moving) p.a += G.angDiff(Math.atan2(my, mx), p.a) * Math.min(1, dt * 12);
    if (!p.moving || (p.x < 10 ? my > -0.1 : my < 0.1)) S.stairStop = false;
    if (!p.moving) return; if (m > 1) { mx /= m; my /= m; }
    const sm = L.smoke[at(Math.floor(p.x), Math.floor(p.y))]; let v = (p.crouch ? C.crouch : night ? C.walk : C.dayWalk) * (sm > 0.4 && !p.crouch ? 0.72 : 1) * (S.tool && S.tool.kind === 'hose' ? (S.tool.on ? C.hoseWet : C.hoseDry * (S.tool.D[at(Math.floor(p.x), Math.floor(p.y))] > C.hoseLen - 3 ? 0.6 : 1)) : S.spraying ? 0.5 : 1) * (night && p.air < 30 ? 0.85 : 1) * (night && S.npcs.some((n) => helped(S, n)) ? 0.62 : 1) * (S.load ? 0.5 : 1) * (p.bumped ? 0.55 : p.squeeze > 0 ? 0.7 : 1);
    const R = 0.29, free = (x, y) => { for (const [a, b] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (solidAt(S, p.f, Math.floor(x + a), Math.floor(y + b))) return false; if (tooThick(S, p.f, Math.floor(x), Math.floor(y))) return false; if (S.tool && S.tool.kind === 'hose') { const d = S.tool.D[at(Math.floor(x), Math.floor(y))]; if (d < 0 || d > C.hoseLen) { if (!S.hoseMsg || S.t > S.hoseMsg) { S.hoseMsg = S.t + 4; say(S, d < 0 ? '호스를 든 채로는 갈 수 없다.' : `호스가 팽팽하다. ${C.hoseLen}m가 끝이다. 여기에 내려놓고 갈 수 있다.`, 'warn'); } return false; } } return true; };
    // 어쩌다 벽이나 문에 몸이 겹쳤으면 가까운 빈칸으로 빼 준다
    if ([[-R, -R], [R, -R], [-R, R], [R, R]].some(([a, b]) => solidAt(S, p.f, Math.floor(p.x + a), Math.floor(p.y + b)))) { let best = null, bd = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.floor(p.x) + i, Y = Math.floor(p.y) + j, d = G.dist(p.x, p.y, X + 0.5, Y + 0.5); if (!solidAt(S, p.f, X, Y) && d < bd) { bd = d; best = [X + 0.5, Y + 0.5]; } } if (best) { const q = Math.min(1, dt * 6 / Math.max(bd, 0.01)); p.x += (best[0] - p.x) * q; p.y += (best[1] - p.y) * q; return; } }
    // 닫힌 문에 몸을 대면 연다
    const ax = Math.floor(p.x + Math.sign(mx) * (Math.abs(mx) > 0.3 ? 0.62 : 0)), ay = Math.floor(p.y + Math.sign(my) * (Math.abs(my) > 0.3 ? 0.62 : 0));
    [[ax, Math.floor(p.y)], [Math.floor(p.x), ay]].forEach(([x, y]) => {
      const d = G.doorAt(S, p.f, x, y); if (!d || d.open) return;
      if (night && !d.force) { let hot = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = d.x + i, Y = d.y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) hot = Math.max(hot, L.fire[at(X, Y)]); } if (hot > 0.3) { if (!d.hot) { d.hot = true; if (S.log.seenFire === null) S.log.seenFire = S.nt - S.wakeT; say(S, '손잡이가 뜨겁다. 문 너머에 불이 있다.', 'warn'); ev(S, 'hot'); } return; } d.hot = false; }
      d.open = true; d.timer = 0.9; ev(S, 'door');
    });
    const ox = p.x, oy = p.y; v *= dt;
    if (free(p.x + mx * v, p.y)) p.x += mx * v; else if (!my && !free(p.x + mx * v, p.y)) nudge('y');
    if (free(p.x, p.y + my * v)) p.y += my * v; else if (!mx) nudge('x');
    function nudge(axis) { // 문틀 모서리에 걸리면 살짝 밀어 준다
      const c = Math.floor(p[axis]) + 0.5, d = c - p[axis]; if (Math.abs(d) < 0.02) return; const s = Math.sign(d) * Math.min(Math.abs(d), v * 0.7); if (axis === 'x' ? free(p.x + s, p.y) : free(p.x, p.y + s)) p[axis] += s;
    }
    p.step += G.dist(ox, oy, p.x, p.y);
    if (S.tool && S.tool.trail) { const tr = S.tool.trail, e = tr[tr.length - 1]; if (G.dist(e[0], e[1], p.x, p.y) > 0.5) { const back = tr.findIndex((q, i) => i < tr.length - 3 && G.dist(q[0], q[1], p.x, p.y) < 0.7); if (back >= 0) tr.length = back + 1; else tr.push([p.x, p.y]); } }
    const t = F.t[at(Math.floor(p.x), Math.floor(p.y))];
    if ((t === T.UP || t === T.DOWN) && S.stairStop) { p.x = ox; p.y = oy; return; }
    if (t === T.UP || t === T.DOWN) { const s = p.x < 10 ? G.STAIRS[0] : G.STAIRS[1], c = t === T.DOWN ? s.up : s.down; if (tooThick(S, p.f + (t === T.DOWN ? -1 : 1), c[0], Math.floor(s.land))) { p.x = ox; p.y = oy; return; } S.trans = { s, down: t === T.DOWN, t: night ? C.stair : 0.7, max: night ? C.stair : 0.7 }; S.hold = null; ev(S, 'stairs'); }
  }

  // ---- 결과: 무엇 때문에 무슨 일이 생겼는지
  // 결과: 무엇이 실제로 피해로 이어졌는지(bad), 잘한 일(good), 층마다 점검한 것(lines)
  // 내가 입은 피해. 다른 사람과 같은 잣대로 본다. 떨어지면 높이에 따라, 쓰러지면 소방대가 얼마나 빨리 닿았는지에 따라 갈린다
  function selfHarm(S) {
    const f = S.p.f, where = G.FLOOR_NAME[f], air = S.p.air;
    if (S.how === 'fell') return f > 3 ? { kind: 'down', text: `나는 ${where}에서 떨어져 숨졌다.` } : { kind: 'hurt', text: `나는 ${where}에서 떨어져 ${f > 2 ? '크게 ' : ''}다쳤다.` };
    if (S.how === 'burned') return { kind: 'down', text: '나는 불길에 갇혀 숨졌다.' };
    if (S.how === 'smoke' || S.how === 'faint') { const late = (S.brigadeAt || S.wakeT + S.took + C.brigade) + 40 - (S.wakeT + S.took); return late * G.clamp((S.p.smoke || 0.6) / 0.6, 0.3, 1) > C.lifeTime ? { kind: 'down', text: `나는 ${where}에서 연기에 쓰러져 숨졌다. 소방대가 닿기까지 너무 오래 걸렸다.` } : { kind: 'gas', text: `나는 ${where}에서 연기에 쓰러졌다가 소방대에 구조됐다.` }; }
    return air < 70 ? { kind: 'gas', text: '나는 빠져나왔지만 연기를 마셨다.' } : { kind: 'safe', text: '' };
  }
  G.selfHarm = selfHarm;
  G.report = function (S) {
    const L = S.log, bad = [], good = [], FN = G.FLOOR_NAME, of = S.origin[0], say2 = (rank, title, text) => bad.push({ rank, title, text });
    const downs = S.npcs.filter((n) => n.state === 'down'), gas = S.npcs.filter((n) => n.state !== 'down' && !n.hurt && (n.fell || n.air < 70)), hurt = S.npcs.filter((n) => n.state !== 'down' && n.hurt), safe = S.npcs.length - downs.length - gas.length - hurt.length;
    const harm = (v) => { const by = S.npcs.filter((n) => n.cause === v), kd = by.filter((n) => n.state === 'down').length, hd = by.length - kd; return { by, kd, hd, tail: by.length ? ` 이 때문에 ${kd ? `${kd}명이 숨${hd ? '지고 ' : '졌다.'}` : ''}${hd ? `${hd}명이 연기를 마셨다.` : ''}` : '' }; };
    const lines = S.viol.map((v) => {
      const o = { v, f: v.f, x: v.x, y: v.y, name: G.violName(v), ok: v.fixed && !v.night, hit: '' }, where = FN[v.f] + ' ' + o.name; if (o.ok) return o; const { by, kd, tail } = harm(v), hit = (rank, text) => { if (by.length) { text += tail; rank = Math.min(rank, kd ? 0.5 : 1.5); } if (v.mine) { text = '내가 꺼 두었다. ' + text; rank = Math.min(rank, 0.3); } o.hit = text; say2(rank, where, text); };
      const inStair = (id) => S.npcs.filter((n) => n.downAt && (S.B.floors[n.downAt.f].rooms[S.B.floors[n.downAt.f].room[at(Math.floor(n.downAt.x), Math.floor(n.downAt.y))]] || {}).name === '계단 ' + id).length;
      if (v.type === 'tap' && v.burned) hit(0, '여기서 불이 시작됐다.');
      else if (v.type === 'firedoor' && v.peak > 0.12) { const n = inStair(v.door.stair); hit(n && !by.length ? 1 : 3, n && !by.length ? `연기가 계단으로 들어가 ${n}명이 쓰러졌다.` : v.f === of ? '연기가 계단으로 들어가 위층까지 올라갔다.' : '계단에 찬 연기가 이 층으로 들어왔다.'); }
      else if (v.jam && v.jam.who.length && (v.jam.took > 2 || v.hurt)) { hit(v.jam.who.length > 2 ? 1.6 : 2, `${v.jam.who.length}명이 앞에서 ${Math.max(1, Math.round(v.jam.took))}초 동안 막혔다.${v.moved ? ' 사람들이 직접 치우고서야 지나갔다.' : v.fixed ? ' 내가 치운 뒤에야 지나갔다.' : ''}${v.hurt ? ` ${v.hurt}명은 걸려 넘어져 다쳤다.` : ''}`); }
      else if (v.hurt) hit(2, `대피하던 ${v.hurt}명이 걸려 넘어져 다쳤다.`);
      else if (v.led) { const m = v.led.length, k = v.led.filter((n) => n.state === 'down').length; hit(k ? 1 : 2, (v.type === 'lock' ? `유도등을 보고 온 ${m}명이 문이 잠겨 되돌아갔다. 우왕좌왕하다 가까운 방에도 들어갔다.` : v.type === 'turn' ? `화살표를 믿은 ${m}명이 반대쪽으로 갔다가 복도에서 헤맸다.` : `${m}명이 ${v.f === 1 ? '출구를' : '계단을'} 못 찾고 엉뚱한 곳을 헤맸다.`) + (k && !by.length ? ` 그중 ${k}명이 끝내 못 나왔다.` : '')); }
      else if (v.lit) hit(3, '불이 옮겨붙어 복도를 막았다.');
      else if (v.type === 'bell') hit(3, S.alarm.cast && !S.viol.some((q) => q.type === 'cast') ? '경종이 울리지 않아 방송을 듣고서야 깼다.' : `경종이 울리지 않아 감지된 지 ${Math.round(L.woke)}초 뒤에야 깼다.`);
      else if (v.type === 'cast') hit(4, '대피방송이 바로 나오지 않았다.');
      else if ((v.type === 'detector' || v.type === 'detoff') && v.f === of && v.room === S.origin[1]) hit(0, '여기서 불이 났는데 감지기가 못 느꼈다. 불이 커진 뒤에야 경보가 울렸다.');
      else if (v.type === 'descbad' && S.fellBy === v) hit(0, '고장 난 줄 모르고 매달렸다가 떨어졌다.');
      else if (v.type === 'descbad' && v.met) hit(2, '탈출하려고 열었지만 쓸 수 없었다.');
      else if (v.type === 'ext' && L.dud && v.used) hit(2, '집어 들었지만 거의 나오지 않았다.');
      else if (v.night) hit(4, '대피하다 말고 치우느라 시간을 썼다.');
      return o;
    });
    // 내가 경보를 끈 탓에 생긴 피해: 밤에 끈 것과 낮에 꺼 둔 것
    const Q = S.quiet && (S.quiet.back.length || S.quiet.t > 10) ? S.quiet : null; let muted = null; if (Q) say2(0, '울리던 경보를 끈 것', `${Q.off.bell && Q.off.cast ? '지구경종과 비상방송을' : Q.off.bell ? '지구경종을' : '비상방송을'} ${Math.round(Q.t)}초 동안 꺼 두었다.${Q.back.length ? ` ${Q.back.length}명이 장난인 줄 알고 되돌아가 대피가 늦어졌다.` : ''}${harm(Q).tail}`);
    { const own = [Q, ...S.viol.filter((v) => v.mine && (!v.fixed || v.night))].filter(Boolean); if (own.length) { muted = { kd: 0, hd: 0, back: Q ? Q.back.length : 0 }; own.forEach((v) => { const h = harm(v); muted.kd += h.kd; muted.hd += h.hd; }); } }
    if (S.scene.includes('fuel')) say2(2, S.origin[1] + '의 시너통', '불이 훨씬 빨리 번졌다.'); if (S.scene.includes('late') && S.crew) say2(4, '골목에 세운 차', '소방차가 늦게 도착했다.');
    if (L.tooBig && !S.out) say2(3, '소화기', '불이 이미 커서 소화기로는 끌 수 없었다.');
    if (L.call === null && L.hung != null) say2(1, '119 신고', '위치를 말하기 전에 끊었다. 그러면 불난 곳을 찾기 어려워 소방대가 훨씬 늦게 온다. 침착하게 위치부터 말해야 한다.'); else if (L.call === null) say2(1, '119 신고', S.out ? '신고하지 않았다. 불을 끄더라도 신고가 먼저다.' : '신고하지 않았다. 층을 몰라도 바로 신고해야 한다.'); else { if (L.call >= 60) say2(2, '119 신고', `깬 지 ${Math.floor(L.call / 60)}분 ${Math.round(L.call % 60)}초 뒤에야 신고했다.`); if (L.callRight === false) say2(2, '119 신고', '불난 층을 잘못 말했다. 소방대가 다른 층부터 갔다.'); else if (L.callRight === null) say2(4, '119 신고', '불난 층을 끝까지 알려 주지 않았다.'); }
    const left = S.how === 'exit' || S.how === 'descent', tried = L.sprayed > 0.5; if (left) say2(tried ? 2 : 1, '초기 진화', tried ? (L.blocked ? '불길과 연기에 막혀 끝내 끄지 못했다. 불이 작을 때 시작해야 한다.' : '불을 다 끄지 못하고 나왔다.') : L.blocked ? '불 앞까지 갔지만 손쓸 수 없을 만큼 커져 있었다.' : '불을 끄려 하지 않고 나왔다. 그사이 불이 번졌다.');
    if (S.how === 'brigade' || S.how === 'rescued') say2(0, '스스로 대피하지 않음', tried ? '불을 끄려 했지만 끝내 못 끄고, 소방대가 올 때까지 건물 안에 있었다. 못 끌 것 같으면 바로 나가야 한다.' : '불을 끄지도, 밖으로 나가지도 않고 건물 안에 머물렀다. 그사이 불이 번졌다.');
    { const kin = downs.filter((n) => n.downT !== undefined), found = S.npcs.filter((n) => n.fell && n.state !== 'down').length; if (kin.length) { const m = kin.reduce((q, n) => q + ((n.foundT || n.deadAt || n.downT) - n.downT), 0) / kin.length, late = L.call === null || L.call >= 60; say2(1.2, '늦은 구조', `${kin.length}명은 연기 속에 쓰러진 채 ${m < 60 ? Math.round(m) + '초' : Math.round(m / 60) + '분'}이 넘도록 구조되지 못했다.${late ? ' 신고가 빨랐으면 소방대가 더 일찍 찾았다.' : ''}`); } if (found) good.push(`쓰러진 ${found}명이 늦지 않게 구조돼 살았다.`); }
    bad.sort((a, b) => a.rank - b.rank);
    const day = S.viol.filter((v) => v.fixed && !v.night).length, alive = !['smoke', 'faint', 'burned', 'fell'].includes(S.how);
    if (S.out) good.push('소방대가 오기 전에 불을 껐다.'); if (day) good.push(`위험한 곳 ${day}군데를 미리 고쳤다.`); if (L.call !== null && L.call < 60) good.push(`깬 지 ${Math.round(L.call)}초 만에 119에 신고했다.`); if (L.callRight) good.push('119에 불난 층을 정확히 알렸다.'); if (L.people) good.push('안에 사람이 있다고 119에 알렸다.'); if (L.saved) good.push(`${L.saved}명을 깨우거나 데리고 나왔다.`); if (L.taught) good.push(`${L.taught}명에게 대피할 계단을 미리 알려 주었다.`); if (L.towel) good.push('젖은 수건으로 입과 코를 막았다.'); if (L.doorsShut) good.push('문을 닫아 연기를 막았다.');
    // 점수: 미리 고친 것 30, 살아 나온 것 20, 불 끈 것 15, 사람들 25, 신고 10. 불까지 꺼야 S가 나온다
    const n1 = hurt.length + gas.length, clear = S.how === 'clear', got = alive && S.how !== 'rescued' && S.how !== 'brigade'; // 소방대가 끝낸 판은 성공이 아니라 생존이다
    let score = Math.round(day / Math.max(1, S.viol.length) * 30) + (alive ? 20 : 0) + (S.out ? 15 : L.sprayed > 1 ? 5 : 0) + Math.max(0, 25 - downs.length * 5 - n1) - Math.min(15, downs.length * 3) + (L.call !== null ? 6 + (L.call < 60 ? 2 : 0) + (L.callRight !== false ? 1 : 0) + (L.people ? 1 : 0) : 0);
    score = clear ? Math.max(50, score) : got ? G.clamp(score, 35, 89) : alive ? G.clamp(score - 10, 20, L.sprayed > 2 ? 60 : 49) : Math.min(34, score); score = G.clamp(score, 0, 100);
    const grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'F';
    const kind = (S.B.floors[of].rooms.find((r) => r.name === S.origin[1]) || {}).type, cause = S.tapFire ? '문어발 콘센트에서' : { electric: '배전 설비가 과열돼', kitchen: '켜 둔 가스레인지에서', laundry: '건조기에 쌓인 먼지에서', shop: '낡은 전선에서', store: '덜 꺼진 담배꽁초에서', lounge: '끄지 않은 전기난로에서', class: '컴퓨터 멀티탭에서', office: '책상 밑 전기난로에서', meeting: '뜨거워진 조명에서' }[kind] || '알 수 없는 까닭으로';
    return { cause, lines, bad, good, down: downs.length, hurt: hurt.length, gas: gas.length, safe, muted, clear, got, grade, tried, total: S.npcs.length, alive, day, all: S.viol.length, score };
  };
  G.core = { world, npcStep, swing, water, follow, route, roomSpots, sight, meet, tow, hoist, haul, stranded, tread, back, shut, ignite, opaque };
})(typeof window !== 'undefined' ? (window.G = window.G || {}) : (globalThis.G = globalThis.G || {}));
