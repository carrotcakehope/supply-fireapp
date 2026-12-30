// 도착지 셋의 운전 진행. 원래 규칙(game.js)을 바탕으로 도착지마다 다른 길 안내, 언덕, 시장 사람을 더했다
// D.newGame(seed)처럼 도착지를 안 적으면 예전 규칙 그대로 돈다(예전 시험용)
(function (D) {
  'use strict';
  const T = D.TRUCK, K = D.K, A = D.ALLEY, new0 = D.newGame, step0 = D.step, half = T.width / 2;

  // 대사 속 주소와 층을 도착지에 맞게 바꾼다. 원래 대사는 talk.js
  const line0 = D.line; D.line = function (text, f, id) {
    const P = D.place(id); let s = line0(text, f === P.top ? 5 : f === 5 ? 4 : f); if (P.id === 'villa') return line0(text, f); s = s.replace(/행복로 12,? 불꽃빌딩/g, (q) => P.addr + (q.includes(',') ? ', ' : ' ') + P.name).replace(/행복로 12/g, P.addr).replace(/불꽃빌딩/g, P.name); return f === P.top ? s.replace(/5층/g, globalThis.G.FLOOR_NAME[f]) : s;
  };
  const RADIO = [
    [0.8, '행복로 12 불꽃빌딩, 3층 화재. 3층에 사람이 남아 있다는 신고.'], [40, '신고자가 3층 창문으로 연기가 나온다고 합니다.'], /* 이 판의 신고(calls.js)가 있으면 이 자리에 "동일 신고 다수 접수 중"이 나온다 (2026-12-27, 사용자가 정함) */ [125, '3층 창밖으로 불길이 보인다는 신고가 이어집니다.'],
    [155, '불이 4층으로 번지고 있습니다. 도착 예정 시간 보고 바랍니다.'], [185, '4층까지 불길. 위층에서 구조 요청이 들어옵니다.'],
  ];
  D.WIDE = '크게 돌아! 작게 돌면 벽에 붙는다!';
  const NAME = { house: '건물', target: '건물', station: '차고', parked: '세워 둔 차', pole: '전봇대', lamp: '가로등', tree: '가로수', sign: '표지판', stall: '좌판' };
  // 도착 시간: 2분 안이면 불길이 없고, 3분까지 커져서 완전히 번지고, 5분이면 끝난다. 부딪히면 시간이 더해진다(초)
  D.LIMIT = 320 /* 시계로 8분 (2026-12-28, 사용자가 정함) */; D.AWAY = 30; /* 시계는 지령부터 잰다. 운전부터 시작하면 차고에서 30초를 쓴 것으로 친다(운전 1분 30초면 딱 2분) */ const COST = [0, 10, 20, 30];
  D.spent = (G) => G.time + (G.extra || 0) + Math.max(0, G.pre || 0);
  D.fireSize = (t) => D.clamp((t - 120) / 60, 0, 1);
  D.fireWord = (t, n) => (t <= 120 ? `${n}에서 연기만 조금 나온다. 불은 거의 번지지 않았다.` : t < 180 ? `${n} 창밖으로 불길이 나오고 있다. 불이 커지는 중이다.` : `${n}이 완전히 불길에 휩싸였다.`);
  // 현장에 멈추면 팀장이 외치는 도착 보고(2026-12-27, 사용자가 정함). 창에 그려지는 불길과 말이 맞게, 불 크기와 층에 따라 바뀐다. t는 지령부터 걸린 시간, ff는 불난 층(0은 지하), n은 그 층 이름
  // 전원 하차: 펌프차에 탄 5명이 문에서 내려 차 양옆에 선다 (2026-12-27, 사용자가 정함). k: "전원 하차!"부터 지난 초, to: 불난 건물 자리(다 서면 그쪽을 본다)
  // [헬멧, 옆(1 오른쪽, -1 왼쪽), 나오는 문, 서는 자리(뒷바퀴에서 앞으로 몇 m), 내리기 시작하는 초]
  const OFF = [['boss', 1, 4.35, 4.7, 0.25], ['driver', -1, 4.35, 4.7, 0.35], ['crew', 1, 3.15, 3.2, 0.6], ['nozzle', -1, 3.15, 3.2, 0.75] /* 왼쪽 뒤: 관창수 */, ['crew', 1, 3.15, 1.7, 1.25]]; D.OFFTIME = 3.6;
  D.alight = (t, k, to) => { const c = Math.cos(t.a), s = Math.sin(t.a), at = (u, v) => [t.x + c * u - s * v, t.y + s * u + c * v]; return OFF.map(([who, side, door, stand, from]) => {
    const e = k - from; if (e <= 0) return null; const out = Math.min(1, e / 0.45), go = Math.max(0, e - 0.45), way = stand - door, far = Math.min(Math.abs(way), go * 2.2), u = door + Math.sign(way) * far, v = side * D.lerp(1.05, 2.6, out), [x, y] = at(u, v), still = out >= 1 && far >= Math.abs(way), walk = out < 1 ? t.a + side * Math.PI / 2 : t.a + (way < 0 ? Math.PI : 0), look = Math.atan2(to[1] - y, to[0] - x), turn = still ? Math.min(1, (go - Math.abs(way) / 2.2) / 0.35) : 0;
    return { who, side, x, y, a: walk + D.angle(look - walk) * turn, moving: !still, step: e * 2.6 };
  }).filter(Boolean); };
  // 문이 열린 만큼(0~1): 앞문 둘, 뒷문 둘
  D.offDoor = (k) => D.clamp(k / 0.3, 0, 1);
  D.comeTalk = (t, ff, n) => { const f = D.fireSize(t); return ['하나펌프 현장 도착!', !ff ? f > 0.5 ? `${n} 화재! 입구로 검은 연기 많이 분출 중!` : `${n} 화재! 입구에서 검은 연기 보임!` : f > 0.5 ? '건물 밖으로 화염 분출 중이며 검은 연기 많이 보임!' : f > 0 ? `${n} 창밖으로 화염 보임! 검은 연기 나오는 중!` : `${n}에서 검은 연기 보임! 화염은 아직 안 보임!`, '전원 하차!']; };
  const say = (G, who, text, voice, ok) => G.ev.push(Object.assign({ n: 'say', who, text, voice }, ok && { ok })); // ok: 차례가 왔을 때도 아직 맞는 말인지

  D.newGame = function (seed, id) {
    if (!id) return new0(seed); const city = D.makeTown(id), F = D.makeTraffic(city, seed), R = D.rng(seed + 909), G = { seed, place: city.place.id, city, F, truck: null, time: 0, state: 'drive', hits: [], thumps: 0, park: null, ev: [], moved: false, radio: 0, talk: { gap: -9 }, touch: 0, off: 0, gaps: [9, 9], warn: [0, 0, 0], slope: 0, roll: 0, pre: D.AWAY, body: D.newBody() };
    G.folk = (city.folk || []).map((p, i) => ({ id: 'm' + i, x: p.x, y: p.y, a: 0, step: R() * 9, look: (R() * 1e6) | 0, moving: false, p, i: 0, hear: 0, cart: !!p.cart, state: 'work', pause: R() * 3 }));
    for (let i = 0; i < 700; i++) D.stepTraffic(F, G, 0.1); G.truck = D.makeTruck(city.start); return G;
  };

  D.step = function (G, inp, dt) {
    if (!G.place) { step0(G, inp, dt); return; } if (G.state !== 'drive') return; const t = G.truck, C = G.city; G.time += dt; if (inp.siren) { t.siren = !t.siren; G.ev.push({ n: 'siren' }); }
    // 차가 퍼지면 페달이 듣지 않는다. 굴러가다 서면 끝난다
    const B = G.body; if (B.dead) { B.dead += dt; inp = { gas: 0, brake: 0, steer: inp.steer }; t.v *= Math.exp(-dt * 1.3); t.siren = G.lights = false; if (B.dead > D.BROKE.stop) t.v = 0; if (B.dead > D.BROKE.end) { G.state = 'fail'; G.why = '소방차가 부서져 퍼졌다'; G.ev.push({ n: 'end' }); return; } }
    climb(G, inp, dt); D.driveTruck(t, inp, dt); if (Math.abs(t.v) > 0.3) G.moved = true; hump(G, dt); give(G); D.stepTraffic(G.F, G, dt); folk(G, dt); bump(G); if (G.state !== 'drive') return;
    while (G.radio < RADIO.length && D.spent(G) >= RADIO[G.radio][0] && (!G.radio || G.time > 14)) { const i = G.radio++; if (i === 1 && G.news) G.ev.push(Object.assign({ n: 'say', who: '상황실', text: G.news.same, voice: 'radio' }, G.news.more)); else say(G, '상황실', RADIO[i][1], 'radio'); }
    guide(G, dt); const [mx, my] = D.truckMid(t), Y = G.place === 'market' ? D.MARKET.yard : G.place === 'gosi' ? D.HILL.yard : A.yard; G.touch = Math.max(0, G.touch - dt);
    if (mx > Y[0] - 0.5 && mx < Y[2] && my > Y[1] - (G.place === 'villa' ? 3 : 0) && my < Y[3]) park(G, dt); else G.park = null; if (G.state !== 'drive') return;
    if (mx < K.x0 + 60 || mx > K.x1 - 60 || Math.abs(my) > K.cy - 30) { G.state = 'fail'; G.why = '출동 구역을 벗어났다'; G.ev.push({ n: 'end' }); return; }
    if (D.spent(G) >= D.LIMIT && !B.dead) { G.state = 'fail'; G.why = '8분이 지나도록 도착하지 못했다'; G.ev.push({ n: 'end' }); }
  };

  // ---- 언덕: 앞뒤 바퀴 높이 차이만큼 뒤로 당긴다. 페달에서 발을 떼면 밀리고, 브레이크를 밟고 있으면 서 있다
  function climb(G, inp, dt) {
    const t = G.truck, c = Math.cos(t.a), s = Math.sin(t.a), g = (D.hill(t.x + c * T.base, t.y + s * T.base) - D.hill(t.x, t.y)) / T.base; G.slope = g; if (!g) { G.foot = false; return; }
    if (inp.brake > 0) { if (Math.abs(t.v) > 0.05) G.foot = true; if (G.foot && !t.rev) t.hold = 0; } else G.foot = false; /* 멈춘 뒤 S를 떼었다 다시 눌러야 후진한다 */
    const hold = t.brake > 0.05 && !t.rev || t.rev && t.gas < 0.05 && inp.gas > 0; if (!(hold && Math.abs(t.v) < 0.12)) t.v -= 9.8 * g * dt; else t.v = 0;
    if (G.time > 0 && !G.hillTold && g > 0.03) { G.hillTold = true; say(G, '조수석', '언덕길이다. 멈출 때는 브레이크 꾹 밟아. 떼면 뒤로 밀린다.', 'mate'); }
    G.roll = !t.rev && t.v * Math.sign(g) < -0.25 ? G.roll + dt : 0; if (G.roll > 0.35 && G.time > (G.rollAt || 0)) { G.rollAt = G.time + 7; say(G, '조수석', '밀린다! 브레이크!', 'mate', () => G.roll > 0); }
  }

  function hump(G, dt) {
    const t = G.truck, c = Math.cos(t.a), s = Math.sin(t.a), v = Math.abs(t.v) * 3.6;
    for (const k of D.rideTruck(t, dt)) { const u = k === 'f' ? T.base : 0, b = D.bumpAt(t.x + c * u, t.y + s * u); if (!b || v < 1) continue; const hard = D.clamp((v - b.soft) / (b.soft * 0.9), 0, 1); t.v *= 1 - 0.1 * hard; G.ev.push({ n: 'bump', hard, v }); if (hard > 0.12) D.hurt(G, 'under', 1 + hard * 6); if (k === 'f') G.humps = (G.humps || 0) + 1; if (k === 'f' && hard > 0.3) { G.thumps++; if (G.time > (G.thumpAt || 0)) { G.thumpAt = G.time + 6; say(G, '조수석', '어이쿠, 방지턱! 너무 빠르다, 천천히 가자!', 'mate'); } } }
    for (const b of D.BUMPS) { const d = (b.x - t.x) * c + (b.y - t.y) * s - T.base, side = Math.abs(-(b.x - t.x) * s + (b.y - t.y) * c); if (b === G.humpTold || d < 4 || side > b.half || Math.abs(Math.sin(b.a - t.a)) > 0.4) continue; const need = Math.max(0, (v * v - b.soft * b.soft) / 12.96 / 2 / 2.4); if (v > b.soft + 3 && d < need + t.v * 1.8 + 4) { G.humpTold = b; say(G, '조수석', '앞에 방지턱 있다, 속도 좀 줄이자.', 'mate', () => (b.x - t.x) * Math.cos(t.a) + (b.y - t.y) * Math.sin(t.a) > T.base + 1); } }
  }

  // ---- 좌회전할 때 맞은편 차: 사이렌을 들은 차부터 멈춰서 길을 내준다. 못 듣는 차는 그냥 지나간다. 꺾어 들어갈 입구에 선 차는 앞으로 뺀다
  D.giveWay = give; function give(G) {
    const C = G.city, t = G.truck, L = C.left; if (C.clear) for (const c of G.F.cars) if (c.yield && C.clear(c)) c.held = 6; if (!L) return;
    const loud = t.siren || t.spin > 0.55, blast = t.spin > 0.55, onW = L.id === 'W', on = loud && (onW ? Math.abs(t.y) < 11 && t.x > L.x - 48 && t.x < L.x + 5 : Math.abs(t.x - K.cross) < 11 && t.y > L.y - 48 && t.y < L.y + 5);
    for (const c of G.F.cars) { if (c.lane.id[0] !== L.id) continue; const d = (onW ? c.x : c.y) - c.len / 2 - L.stop; if (on && c.yield && d < 0 && d > -36) { c.held = 6; c.froze = 0; } /* 입구를 지나던 차는 놀라서 서지 않고 앞으로 빠진다. 앞차가 서면 뒤차가 입구에 갇힌다 (2026-12-28, 사용자가 찾음) */ if (!on || d < 0 || d > 90 || (c.deaf && !blast)) { c.lh = c.wait = 0; continue; } c.lh = (c.lh || 0) + 1 / 60; c.wait = c.lh > c.react * 0.5 && (c.wait > 0 || c.v * c.v / 9 < d) ? Math.max(0.01, d) : 0; /* 이 앞에서 선다. 너무 가까워 못 서는 차는 그냥 지나간다 */ }
  }

  // ---- 시장 사람: 왔다 갔다 하며 짐을 나른다. 사이렌을 들으면 좌판 사이로 비켜선다. 못 들은 사람은 모터사이렌으로 부른다
  function folk(G, dt) {
    const t = G.truck, C = G.city, [tx, ty] = D.truckMid(t), c = Math.cos(t.a), s = Math.sin(t.a), nose = T.base + T.front, blast = t.spin > 0.5; let block = null;
    for (const p of G.folk) {
      const d = Math.hypot(p.x - tx, p.y - ty), ahead = (p.x - t.x) * c + (p.y - t.y) * s - nose, lat = -(p.x - t.x) * s + (p.y - t.y) * c, wide = p.cart ? 0.75 : 0.3; let v = 0, go = null;
      const hears = d < 34 && ((t.siren && !p.p.deaf) || blast || p.p.deaf && d < 7.5); if (hears) p.hear += dt * (blast ? 2.5 : 1); else if (d > 40) p.hear = 0;
      if (p.state === 'work' && p.hear > p.p.react) { p.state = 'aside'; let best = null, bd = 1e9; for (const q of C.side) { const e = Math.abs(q[0] - p.x) + Math.abs(q[1] - p.y) * 0.8 + (G.folk.some((o) => o !== p && o.spot === q) ? 50 : 0) + (ahead > 0 && ahead < 14 && q[0] < p.x - 1 ? 6 : 0); if (e < bd) { bd = e; best = q; } } p.spot = best; }
      if (p.state === 'aside') { const q = p.spot, far = Math.abs(q[0] - p.x) > 0.25; go = far ? [q[0], p.y] : q; v = p.cart ? 1.25 : 2; if (d > 14 && ahead < -14) { p.state = 'work'; p.hear = 0; p.spot = null; } }
      else { const q = p.p.to[p.i]; if (p.pause > 0) p.pause -= dt; else { go = q; v = p.p.v; } if (Math.hypot(q[0] - p.x, q[1] - p.y) < 0.2) { p.i = 1 - p.i; p.pause = 1.5 + (p.look % 7) * 0.5; } }
      if (go) { const ex = go[0] - p.x, ey = go[1] - p.y, l = Math.hypot(ex, ey); if (l > 0.12) { const w = Math.atan2(ey, ex); p.a = D.angle(p.a + D.angle(w - p.a) * Math.min(1, dt * 7)); const m = Math.min(l, v * dt); p.x += ex / l * m; p.y += ey / l * m; p.moving = true; p.run = v > 1.7; p.step += m; } else { p.moving = false; if (p.state === 'aside') p.a = D.angle(p.a + D.angle(Math.atan2(ty - p.y, tx - p.x) - p.a) * Math.min(1, dt * 4)); } } else p.moving = false;
      if (ahead > -1 && ahead < 15 && Math.abs(lat) < half + wide + 0.15 && p.state === 'work') block = p;
    }
    G.block = block ? (G.block || 0) + dt : 0; if (G.block > 1.8 && G.time > (G.callAt || 0)) { G.callAt = G.time + 9; say(G, '조수석', '앞에 사람 있다! 못 들었나 봐. 모터사이렌 울려!', 'mate', () => G.block > 0); }
  }

  function park(G, dt) {
    const t = G.truck, P = D.PARK, b = D.bounds(D.truckBox(t)), pad = 0.12, c = Math.cos(t.a), s = Math.sin(t.a), x = b[0] < P[0] - pad ? P[0] - b[0] : b[2] > P[2] + pad ? P[2] - b[2] : 0, y = b[1] < P[1] - pad ? P[1] - b[1] : b[3] > P[3] + pad ? P[3] - b[3] : 0;
    const ahead = x * c + y * s, right = -x * s + y * c, q = G.park || { still: 0, told: -9 }; G.park = Object.assign(q, { ahead, right, ok: !x && !y }); const slow = Math.abs(t.v) < 0.3; q.still = slow ? q.still + dt : 0;
    q.text = q.ok ? '좋아요, 여기 멈추세요' : Math.abs(right) > 0.12 ? `${right > 0 ? '오른쪽' : '왼쪽'}으로 ${Math.max(0.1, Math.abs(right)).toFixed(1)}m` : `${ahead > 0 ? '앞으로' : '뒤로'} ${Math.max(0.1, Math.abs(ahead)).toFixed(1)}m`;
    if (q.ok && slow && !G.body.dead) { G.state = 'done'; G.ev.push({ n: 'end' }); return; }
    if (q.still > 0.9 && G.time - q.told > 6) { q.told = G.time; say(G, '조수석', Math.abs(right) > 0.12 ? `노란 칸 밖이야. ${right > 0 ? '오른쪽' : '왼쪽'}으로 조금만 더.` : ahead > 0 ? '노란 칸까지 조금만 더 앞으로!' : '너무 나갔어. 조금만 뒤로!', 'mate', () => q.still > 0); }
  }

  function bump(G) {
    const v0 = G.truck.v, t = G.truck, near = G.city.around(D.bounds(D.truckBox(t)), 0.1);
    const note = (o, what, person, poly) => {
      if (!o) return; if (!person && !o.head && o.side && (Math.abs(v0) > 0.6 || o.hit > 0.05)) G.bang = { side: o.side < 0 ? 0 : 1, what, t: G.time, big: o.hit * 3.6 > 8 }; /* 어느 쪽 옆구리를 박았는지 */ const zone = poly ? D.bodyZone(t, poly) : 'front', speed = o.hit * 3.6, grade = person || speed > 24 ? 3 : speed > 8 ? 2 : 1; if (grade === 1 && G.touch > 0) { G.touch = 0.8; G.scrape = 1; if (!person && Math.abs(v0) > 0.6) D.hurt(G, zone, Math.min(5, Math.abs(v0)) * 0.012); return; } /* 벽을 긁으며 계속 가면 조금씩 깎인다 */ G.touch = 0.8; G.scrape = 1; if (grade === 1 && Math.abs(t.v) < 0.08 && o.hit < 0.05) return;
      if (!person && G.time < (G.safe || 0)) return; G.safe = G.time + 2.5; // 한 번 부딪힌 자리에서 거듭 세지 않는다
      if (!person) D.hurt(G, zone, D.bodyCost(speed)); const add = person ? 0 : COST[grade === 3 && what !== '건물' && what !== '차고' ? 2 : grade] * (G.ease || 1); G.extra = (G.extra || 0) + add; if (add) { G.plus = add; G.plusAt = G.time; }
      G.hits.push({ t: G.time, what, grade, speed, add }); G.ev.push({ n: 'hit', grade, what, side: o.side, head: !!o.head }); if (grade >= 2 && !person) { t.stun = 2.5; t.v *= grade === 3 ? 0 : 0.2; say(G, '조수석', `${what}에 부딪쳤다. 잠깐, 차 좀 보자.`, 'mate'); }
      if (person) { t.v = 0; G.state = 'fail'; G.why = '사람을 치었다'; G.ev.push({ n: 'end' }); }
    };
    G.scrape = 0; for (let i = 0; i < 3; i++) near.forEach((s) => { const o = D.pushTruck(t, s.poly); if (o) note(o, NAME[s.kind] || '벽', false, s.poly); });
    for (const c of G.F.cars) { if (Math.abs(c.x - t.x) + Math.abs(c.y - t.y) > 22) continue; const P = D.carBox(c), o = D.pushTruck(t, P, c.v * Math.cos(c.a), c.v * Math.sin(c.a)); if (o) {
      // 서 있거나 앞서가는 소방차를 다른 차가 와서 받은 것은 내 탓이 아니다. 그 차만 비켜난다
      const mine = -v0 * (Math.cos(t.a) * o.nx + Math.sin(t.a) * o.ny), theirs = c.v * (Math.cos(c.a) * o.nx + Math.sin(c.a) * o.ny) + Math.abs((c.lat || 0) * (Math.cos(c.a) * o.ny - Math.sin(c.a) * o.nx)); if (Math.abs(v0) < 0.4 || theirs > mine + 0.2) o.hit = 0; else note(o, '다른 차', false, P); const k = (t.x - c.x) * -Math.sin(c.a) + (t.y - c.y) * Math.cos(c.a) > 0 ? -1 : 1; if (o.hit > 0.6) { c.crash = 3; c.hurt = true; c.away = k; } else { c.v *= 0.5; c.nudge = 1.5; c.away = k; } } }
    const box = D.truckBox(t); for (const p of G.F.peds.concat(G.city.people, G.folk)) { if (Math.abs(p.x - t.x) + Math.abs(p.y - t.y) > 14) continue; const o = D.overlap(box, D.box(p.x, p.y, 0, 0.22, 0.22, 0.22)); if (o && Math.abs(t.v) > 0.7) { note({ hit: Math.abs(t.v), side: 1 }, '사람', true); return; } if (o && p.p) { p.x -= o.nx * o.depth; p.y -= o.ny * o.depth; p.hear = 9; } if (p.cart) { const q = D.pushTruck(t, D.box(p.x + Math.cos(p.a) * -1.1, p.y + Math.sin(p.a) * -1.1, p.a, 0.65, 0.65, 0.4)); if (q) note(q, '손수레', false, D.box(p.x + Math.cos(p.a) * -1.1, p.y + Math.sin(p.a) * -1.1, p.a, 0.65, 0.65, 0.4)); } }
  }

  // ---- 내비와 조수석. 안내 말은 도착지의 turns에 적혀 있다
  function guide(G, dt) {
    const t = G.truck, C = G.city, fx = t.x + Math.cos(t.a) * T.base, fy = t.y + Math.sin(t.a) * T.base, n = C.route.near(fx, fy), alley = C.narrow(fx, fy);
    G.along = n.s; G.left = C.route.len - n.s; G.alley = alley; let i = C.turns.findIndex((q) => q.s > n.s - 1); if (i < 0) i = C.turns.length - 1; G.nextTurn = C.turns[i]; G.toTurn = Math.max(0, G.nextTurn.s - n.s);
    G.off = n.d > 12 ? G.off + dt : 0; G.lost = G.off > 1; if (G.lost && !G.wasLost) say(G, '내비', '경로를 벗어났습니다. 되돌아가세요.', 'navi', () => G.lost); G.wasLost = G.lost;
    const key = i * 10, q = G.nextTurn, d = G.toTurn, tell = (k, text) => { if (G.told === k) return; G.told = k; say(G, '내비', text, 'navi', () => G.nextTurn === q && !G.lost); };
    if (!G.lost && q.turn && Math.abs(t.v) > 0.5) {
      if (q.far && d < 300 && d > 176) tell(key + 1, `${Math.round(d / 50) * 50}미터 앞, ${q.far}`); else if (q.near && d < (q.in || 90)) tell(key + 2, q.near);
    }
    // 골목에 들어가서 처음 꺾을 때: 작게 돌면 안쪽 벽에 뒷바퀴가 붙는다. 내비가 방향을 말한 바로 뒤에 팀장이 한 번 알려 준다 (2026-12-27, 사용자가 정함)
    if (alley && !G.wideTold && !G.lost && Math.abs(q.turn) === 1 && !q.cross && G.told === key + 2 && G.alleyAt > 1 && d > 3) { G.wideTold = true; G.ev.push({ n: 'say', who: '조수석', text: D.WIDE, voice: 'mate', quiet: true, ok: () => G.nextTurn === q && G.toTurn > 1.5 }); } G.alleyAt = alley ? (G.alleyAt || 0) + dt : 0;
    if (q.cross) if (d < 110 && d > 40 && t.v > 6 && !G.crossTold) { G.crossTold = true; const go = D.signal(G.F.clock, 'main') === 'g'; say(G, '조수석', go ? '앞에 사거리다. 초록불이네.' : '앞에 사거리, 빨간불이다! 속도 줄이고 좌우 잘 봐.', 'mate', () => G.nextTurn === q && G.toTurn > 15 && (D.signal(G.F.clock, 'main') === 'g') === go); }
    const b = D.bounds(D.truckBox(t)), polys = [...C.around(b, 1.6)].map((s) => s.poly); G.F.cars.forEach((c) => { if ((!alley || c.alley) && Math.abs(c.x - t.x) + Math.abs(c.y - t.y) < 14) polys.push(D.carBox(c)); }); G.gaps = [D.sideGap(t, -1, polys, 1.6), D.sideGap(t, 1, polys, 1.6)];
    const ca = Math.cos(t.a), sa = Math.sin(t.a), nose = T.base + T.front; let front = 4; for (const s of C.around([t.x - 12, t.y - 12, t.x + 12, t.y + 12], 0)) polys.push(s.poly); for (const k of [-1.2, -0.6, 0, 0.6, 1.2]) for (const P of polys) front = D.ray(t.x + ca * nose - sa * k, t.y + sa * nose + ca * k, ca, sa, P, front); G.front = front;
    const lim = alley ? 0.6 : 0.9, level = (g, l) => D.clamp((l - g) / (l - 0.1), 0, 1); G.warn = [level(G.gaps[0], lim), level(G.gaps[1], lim), level(front, alley ? 1.4 : 1)];
    const stuck = !alley && Math.abs(t.y) < 9 && !(t.spin > 0.4) && G.F.cars.some((c) => { const dx = (c.x - t.x) * ca + (c.y - t.y) * sa, dy = -(c.x - t.x) * sa + (c.y - t.y) * ca; return dx > 6 && dx < 24 && Math.abs(dy) < 2.2 && Math.cos(c.a - t.a) > 0.5 && c.v < 14; }); G.stuck = stuck ? (G.stuck || 0) + dt : 0;
    if (G.stuck > 1.6 && G.time > (G.hintAt || 0)) { G.hintAt = G.time + 16; say(G, '조수석', '앞이 막혔네. 모터사이렌 한번 울려 줘!', 'mate', () => G.stuck > 0); }
    // 옆이 붙었다는 말. 왼쪽과 오른쪽을 따로 센다. 왼쪽을 말한 뒤 5초 안에 오른쪽을 박으면 아무 말이 없어 "왼쪽 붙었다"만 들렸다. 이제 반대쪽을 박거나 반대쪽이 더 붙으면 하던 말을 끊고 그쪽을 말한다 (2026-12-28, 사용자가 찾음)
    const N = ['왼쪽', '오른쪽'], K = G.close = G.close || { near: [-9, -9], hit: [-9, -9] }, B = G.bang, fresh = !!B && G.time - B.t < 0.05;
    if (fresh) { if (!B.big && G.time - K.hit[B.side] > 5) G.ev.push({ n: 'say', who: '조수석', text: `${N[B.side]} 박았다! ${B.what}에 긁혔다!`, voice: 'mate', quiet: true, ok: () => G.time - B.t < 3 }); K.hit[B.side] = K.near[B.side] = G.time; }
    if (Math.abs(t.v) > 0.2) { const [l, r] = G.gaps, k = l < r ? 0 : 1, t0 = G.time, other = () => (!!G.bang && G.bang.side !== k && G.bang.t >= t0) || (G.gaps[1 - k] < 0.17 && G.gaps[1 - k] < G.gaps[k]); if (G.gaps[k] < 0.17 && G.time - K.near[k] > 5 && !(B && B.side !== k && G.time - B.t < 1.5)) { K.near[k] = G.time; G.ev.push({ n: 'say', who: '조수석', text: `${N[k]} 붙었다!`, voice: 'mate', ok: () => G.gaps[k] < 0.35 && !other(), gone: other }); } }
  }
})(globalThis.D = globalThis.D || {});
