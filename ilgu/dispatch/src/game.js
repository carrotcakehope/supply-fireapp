// 복사본: fire-dispatch/src/game.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 한 판의 진행: 시간, 부딪힘, 도착, 무전과 동료의 말
(function (D) {
  'use strict';
  const T = D.TRUCK, A = D.ALLEY;
  D.GOAL = 120; D.LATE = 160;
  // 무전: [지난 시간, 누가, 말]. 늦을수록 나쁜 소식이 들어온다
  const RADIO = [
    [0.8, '상황실', '중앙로 12 한빛빌딩, 3층 화재. 3층에 사람이 남아 있다는 신고.'],
    [40, '상황실', '신고자가 3층 창문으로 연기가 나온다고 합니다.'],
    [80, '상황실', '3층 창밖으로 불길이 보인다는 신고가 이어집니다.'],
    [122, '상황실', '불이 4층으로 번지고 있습니다. 도착 예정 시간 보고 바랍니다.'],
    [165, '상황실', '4층까지 불길. 위층에서 구조 요청이 들어옵니다.'],
  ];
  const NAME = { house: '건물', target: '건물', station: '차고', wall: '차고 기둥', parked: '세워 둔 차', pole: '전봇대', lamp: '가로등', tree: '가로수', sign: '표지판' };

  D.newGame = function (seed) {
    const city = D.makeCity(), F = D.makeTraffic(city, seed), G = { seed, city, F, truck: null, time: 0, state: 'drive', hits: [], thumps: 0, park: null, ev: [], moved: false, radio: 0, turnAt: 0, talk: { gap: -9, side: 0 }, touch: 0, off: 0, gaps: [9, 9], warn: [0, 0, 0] };
    for (let i = 0; i < 700; i++) D.stepTraffic(F, G, 0.1); // 차들이 이미 다니고 있는 거리에서 시작한다
    G.truck = D.makeTruck(city.start); return G;
  };
  const say = (G, who, text, voice) => G.ev.push({ n: 'say', who, text, voice });
  G_fire(D); // 불의 크기는 시간만으로 정한다
  function G_fire(d) { d.fireSize = (t) => D.clamp(0.16 + t / 210, 0, 1); }

  D.step = function (G, inp, dt) {
    if (G.state !== 'drive') return; const t = G.truck; G.time += dt;
    if (inp.siren) { t.siren = !t.siren; G.ev.push({ n: 'siren' }); }
    D.driveTruck(t, inp, dt); if (Math.abs(t.v) > 0.3) G.moved = true; hump(G, dt);
    D.stepTraffic(G.F, G, dt); bump(G); if (G.state !== 'drive') return;
    while (G.radio < RADIO.length && G.time + (G.pre || 0) >= RADIO[G.radio][0]) { const [, who, text] = RADIO[G.radio++]; say(G, who, text, 'radio'); }
    guide(G, dt);
    const [mx, my] = D.truckMid(t), Y = A.yard; G.touch = Math.max(0, G.touch - dt);
    if (my > Y[1] - 3 && my < Y[3] && mx > Y[0] && mx < Y[2]) park(G, dt); else G.park = null; if (G.state !== 'drive') return;
    if (mx < D.K.x0 + 60 || mx > D.K.x1 - 60 || Math.abs(my) > D.K.cy - 30) { G.state = 'fail'; G.why = '출동 구역을 벗어났다'; G.ev.push({ n: 'end' }); }
  };

  // 방지턱: 빠르게 넘을수록 세게 덜컹거린다. 빠르기도 조금 잃는다
  function hump(G, dt) {
    const t = G.truck, c = Math.cos(t.a), s = Math.sin(t.a), v = Math.abs(t.v) * 3.6;
    for (const k of D.rideTruck(t, dt)) {
      const u = k === 'f' ? T.base : 0, b = D.bumpAt(t.x + c * u, t.y + s * u); if (!b || v < 1) continue; const hard = D.clamp((v - b.soft) / (b.soft * 0.9), 0, 1); t.v *= 1 - 0.1 * hard; G.ev.push({ n: 'bump', hard, v });
      if (k === 'f' && hard > 0.3) { G.thumps++; if (G.time > (G.thumpAt || 0)) { G.thumpAt = G.time + 6; say(G, '조수석', '방지턱! 너무 빨라요, 천천히!', 'mate'); } }
    }
    // 다가가는 방지턱을 미리 알려 준다
    for (const b of D.BUMPS) { const d = (b.x - t.x) * c + (b.y - t.y) * s - T.base, side = Math.abs(-(b.x - t.x) * s + (b.y - t.y) * c); if (b === G.humpTold || d < 4 || side > b.half || Math.abs(Math.sin(b.a - t.a)) > 0.4) continue; const need = Math.max(0, (v * v - b.soft * b.soft) / 12.96 / 2 / 2.4); if (v > b.soft + 3 && d < need + t.v * 1.8 + 4) { G.humpTold = b; say(G, '조수석', '앞에 방지턱! 속도 줄이세요.', 'mate'); } }
  }

  // 노란 칸에 차 전체가 들어온 채 멈추면 도착이다. 모자라면 어느 쪽으로 얼마나인지 알려 준다
  function park(G, dt) {
    const t = G.truck, P = D.PARK, b = D.bounds(D.truckBox(t)), pad = 0.12, c = Math.cos(t.a), s = Math.sin(t.a), x = b[0] < P[0] - pad ? P[0] - b[0] : b[2] > P[2] + pad ? P[2] - b[2] : 0, y = b[1] < P[1] - pad ? P[1] - b[1] : b[3] > P[3] + pad ? P[3] - b[3] : 0;
    const ahead = x * c + y * s, right = -x * s + y * c, q = G.park || { still: 0, told: -9 }; G.park = Object.assign(q, { ahead, right, ok: !x && !y }); const slow = Math.abs(t.v) < 0.3; q.still = slow ? q.still + dt : 0;
    q.text = q.ok ? '좋아요, 여기 멈추세요' : Math.abs(right) > 0.12 ? `${right > 0 ? '오른쪽' : '왼쪽'}으로 ${Math.max(0.1, Math.abs(right)).toFixed(1)}m` : `${ahead > 0 ? '앞으로' : '뒤로'} ${Math.max(0.1, Math.abs(ahead)).toFixed(1)}m`;
    if (q.ok && slow) { G.state = 'done'; G.ev.push({ n: 'end' }); return; }
    if (q.still > 0.9 && G.time - q.told > 6) { q.told = G.time; say(G, '조수석', Math.abs(right) > 0.12 ? `노란 칸 밖이에요. ${right > 0 ? '오른쪽' : '왼쪽'}으로 조금 더.` : ahead > 0 ? '노란 칸까지 조금 더 앞으로!' : '너무 나갔어요. 조금 뒤로!', 'mate'); }
  }

  function bump(G) {
    const t = G.truck, near = G.city.around(D.bounds(D.truckBox(t)), 0.1);
    const note = (o, what, person) => {
      if (!o) return; const speed = o.hit * 3.6;
      // 스치기(시속 8km 아래), 충돌, 그리고 더 달릴 수 없는 큰 사고(시속 24km 위)
      const grade = person || speed > 24 ? 3 : speed > 8 ? 2 : 1;
      if (grade === 1 && G.touch > 0) { G.touch = 0.8; G.scrape = 1; return; }
      G.touch = 0.8; G.scrape = 1; if (grade === 1 && Math.abs(t.v) < 0.08 && o.hit < 0.05) return;
      G.hits.push({ t: G.time, what, grade, speed }); G.ev.push({ n: 'hit', grade, what, side: o.side });
      if (grade === 2) { t.stun = 2.5; t.v *= 0.2; say(G, '조수석', `${what}에 부딪쳤습니다. 잠깐, 확인할게요.`, 'mate'); }
      if (grade === 3) { t.v = 0; G.state = 'fail'; G.why = person ? '사람을 치었다' : `${what}에 크게 부딪혀 더 달릴 수 없다`; G.ev.push({ n: 'end' }); }
    };
    G.scrape = 0;
    for (let i = 0; i < 3; i++) near.forEach((s) => { const o = D.pushTruck(t, s.poly); if (o) note(o, NAME[s.kind] || '벽'); });
    for (const c of G.F.cars) { if (Math.abs(c.x - t.x) + Math.abs(c.y - t.y) > 22) continue; const o = D.pushTruck(t, D.carBox(c), c.v * Math.cos(c.a), c.v * Math.sin(c.a)); if (o) { note(o, '다른 차'); if (o.hit > 0.6) { c.crash = 3; c.hurt = true; c.away = (t.x - c.x) * -Math.sin(c.a) + (t.y - c.y) * Math.cos(c.a) > 0 ? -1 : 1; } else { c.v *= 0.5; c.nudge = 1.5; c.away = (t.x - c.x) * -Math.sin(c.a) + (t.y - c.y) * Math.cos(c.a) > 0 ? -1 : 1; } } }
    const box = D.truckBox(t); for (const p of G.F.peds.concat(G.city.people)) { if (Math.abs(p.x - t.x) + Math.abs(p.y - t.y) > 14) continue; const o = D.overlap(box, D.box(p.x, p.y, 0, 0.22, 0.22, 0.22)); if (o && Math.abs(t.v) > 0.7) { note({ hit: Math.abs(t.v), side: 1 }, '사람', true); return; } }
  }

  // 내비게이션 계산과 조수석 동료의 안내
  function guide(G, dt) {
    const t = G.truck, C = G.city, fx = t.x + Math.cos(t.a) * T.base, fy = t.y + Math.sin(t.a) * T.base, n = C.route.near(fx, fy), alley = fy > 13 && fx > 690;
    G.along = n.s; G.left = C.route.len - n.s; G.alley = alley; let i = C.turns.findIndex((q) => q.s > n.s - 1); if (i < 0) i = C.turns.length - 1; G.nextTurn = C.turns[i]; G.toTurn = Math.max(0, G.nextTurn.s - n.s);
    G.off = n.d > 12 ? G.off + dt : 0; G.lost = G.off > 1; if (G.lost && !G.wasLost) say(G, '내비', '경로를 벗어났습니다. 되돌아가세요.', 'navi'); G.wasLost = G.lost;
    const key = i * 10, q = G.nextTurn, tell = (k, text) => { if (G.told === k) return; G.told = k; say(G, '내비', text, 'navi'); };
    if (!G.lost && q.turn && Math.abs(t.v) > 0.5) { if (i === 2 && G.toTurn < 300 && G.toTurn > 200) tell(key + 1, `${Math.round(G.toTurn / 50) * 50}미터 앞, 우회전입니다.`); else if (i === 2 && G.toTurn < 75) tell(key + 2, '잠시 후 우회전, 좁은 골목입니다.'); else if (i > 2 && i < 5 && G.toTurn < 24) tell(key + 2, `골목 끝에서 ${q.text}입니다.`); else if (i === 5 && G.toTurn < 34) tell(key + 2, '목적지 부근입니다.'); }
    if (i === 1 && G.toTurn < 110 && G.toTurn > 40 && t.v > 6) { const s = D.signal(G.F.clock, 'main'); if (!G.crossTold) { G.crossTold = true; say(G, '조수석', s === 'g' ? '앞에 사거리. 초록불입니다.' : '앞에 사거리, 빨간불! 속도 줄이고 좌우 보세요.', 'mate'); } }
    // 옆 틈
    const b = D.bounds(D.truckBox(t)), polys = [...C.around(b, 1.6)].map((s) => s.poly); if (!alley) G.F.cars.forEach((c) => { if (Math.abs(c.x - t.x) + Math.abs(c.y - t.y) < 14) polys.push(D.carBox(c)); });
    G.gaps = [D.sideGap(t, -1, polys, 1.6), D.sideGap(t, 1, polys, 1.6)];
    const ca = Math.cos(t.a), sa = Math.sin(t.a), nose = T.base + T.front; let front = 4; for (const s of C.around([t.x - 12, t.y - 12, t.x + 12, t.y + 12], 0)) polys.push(s.poly); for (const k of [-1.2, -0.6, 0, 0.6, 1.2]) for (const P of polys) front = D.ray(t.x + ca * nose - sa * k, t.y + sa * nose + ca * k, ca, sa, P, front); G.front = front;
    // 경고등 세기: 왼쪽, 오른쪽, 앞. 골목은 60cm, 큰길은 옆 차가 90cm 안에 들면 켜지기 시작한다
    const lim = alley ? 0.6 : 0.9, level = (g, l) => D.clamp((l - g) / (l - 0.1), 0, 1); G.warn = [level(G.gaps[0], lim), level(G.gaps[1], lim), level(front, alley ? 1.4 : 1)];
    // 앞차에 막혀 있으면 엔진사이렌을 권한다
    const stuck = !alley && t.y < 9 && !(t.spin > 0.4) && G.F.cars.some((c) => { const dx = (c.x - t.x) * ca + (c.y - t.y) * sa, dy = -(c.x - t.x) * sa + (c.y - t.y) * ca; return dx > 6 && dx < 24 && Math.abs(dy) < 2.2 && Math.cos(c.a - t.a) > 0.5 && c.v < 14; }); G.stuck = stuck ? (G.stuck || 0) + dt : 0;
    if (G.stuck > 1.6 && G.time > (G.hintAt || 0)) { G.hintAt = G.time + 16; say(G, '조수석', '앞이 막혔어요. 엔진사이렌 울려요! 스페이스바!', 'mate'); }
    if (Math.abs(t.v) > 0.2 && G.time - G.talk.gap > 5) { const [l, r] = G.gaps, m = Math.min(l, r); if (m < 0.17) { G.talk.gap = G.time; say(G, '조수석', `${l < r ? '왼쪽' : '오른쪽'} 붙었어요!`, 'mate'); } }
  }
})(globalThis.D = globalThis.D || {});
