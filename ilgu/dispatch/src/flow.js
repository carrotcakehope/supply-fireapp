// 다른 차의 움직임. 도착지가 있는 판(trip.js)은 traffic.js 대신 이 규칙을 쓴다. 신호와 걷는 사람은 traffic.js 것 그대로다
// 1) 차고를 나서면 사거리까지 앞에 차가 있다  2) 사이렌을 들으면 소방차가 있는 차로를 비운다(역주행이면 마주 오는 차로)  3) 사거리에 들어선 차는 서지 않고 빠져나간다
(function (D) {
  'use strict';
  const K = D.K, X = K.cross, T = D.TRUCK, KIND = D.KIND, step0 = D.stepTraffic, DIR = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] }, SIDE = 3.2, OUT = 14; // OUT: 사거리를 지나 이만큼 더 빠져나간 뒤에야 비켜선다

  // ---- 차 한 대. s를 적으면 그 자리에, 안 적으면 길 끝에서 들어온다
  function car(F, city, id, s, v) {
    const R = F.R, base = city.lanes[id], outer = !base.inner; if (F.cars.some((c) => c.lane.id[0] === id[0] && !!c.lane.inner === !!base.inner && Math.abs(c.s - (s || 2)) < (s ? 15 : 26))) return false;
    const q = R(), kind = outer && base.axis === 'main' && q < 0.09 ? 'bus' : q < 0.42 ? 'sedan' : q < 0.55 ? 'taxi' : q < 0.72 ? 'suv' : q < 0.82 ? 'small' : q < 0.92 ? 'van' : 'truck', lane = outer && kind !== 'bus' && R() < 0.18 ? city.lanes[id + 'R'] : base, y = R();
    const c = Object.assign({ id: F.id++, kind, lane, home: id, s: s || 2, v: v || 11, off: 0, lat: 0, top: R.range(11.5, 15.5), color: (R() * 9) | 0, hear: 0, yield: false, habit: y < 0.6 ? 'quick' : y < 0.86 ? 'late' : 'freeze', react: y < 0.6 ? R.range(0.5, 1.3) : y < 0.86 ? R.range(1.6, 2.8) : R.range(0.8, 1.6), deaf: R() < 0.28, deep: R() < 0.3, aware: R() < 0.35, slow: R.range(7.2, 9.4) }, KIND[kind]);
    Object.assign(c, D.carPose(c)); F.cars.push(c); return true;
  }
  // 차고를 나서는 순간 사거리까지 두 차로에 차를 띄엄띄엄 채운다. 이때는 차고 안이라 큰길이 안 보인다
  function fill(F, city) { for (const id of ['E1', 'E2']) for (let x = F.R.range(48, 66); x < X - 26; x += F.R.range(24, 40)) car(F, city, id, x - K.x0, 8); }

  // 사거리에서 다 꺾은 차는 새 길의 바깥 차로 차가 된다
  const TO = { S2R: ['W2', (c) => K.x1 - c.x], N2R: ['E2', (c) => c.x - K.x0], E2R: ['S2', (c) => c.y + K.cy], W2R: ['N2', (c) => K.cy - c.y] };
  // 소방차가 차지한 차로. q는 길 가운데 선에서 옆으로 떨어진 거리(큰길은 y, 교차 도로는 x)
  const mid = (L) => (L.axis === 'main' ? L.pts[0][1] : L.pts[0][0] - X), takes = (F, m) => { const s = Math.sign(m), a = Math.abs(m) < 3.35 ? 0 : 3.35, b = a ? 7.4 : 3.35, lo = F.q * s - T.width / 2, hi = F.q * s + T.width / 2; return Math.min(hi, b) - Math.max(lo, a) > 0.7; };

  // 움직여서 다른 차와 닿거나 더 겹치게 되는지. 옆 차로에 등록된 차가 아니라 정말 그 자리에 있는 차를 본다
  const NEAR = 0.05, deepest = (F, c, p) => { const me = D.box(p.x, p.y, p.a, c.len / 2 + NEAR, c.len / 2 + NEAR, c.w / 2 + NEAR); let d = 0; for (const o of F.cars) { if (o === c || Math.abs(o.x - p.x) + Math.abs(o.y - p.y) > (o.len + c.len) / 2 + 4) continue; const q = D.overlap(me, D.carBox(o)); if (q && q.depth > d) d = q.depth; } return d; };
  // 차를 옮긴다. 옆으로 가다 닿으면 옆으로는 그만 가고, 앞으로 가도 닿으면 그 자리에 선다. 소방차가 중앙선을 들락날락하며 모터사이렌을 울리면 서로 엇갈려 비키다 겹치던 것을 막는다 (2026-12-28, 사용자가 찾음)
  function move(F, c, was, lat0, ds) {
    const off0 = c.off, lean = c.lane.turn ? 0.9 : Math.abs(off0) > 1.3 || Math.abs(was) > 1.3 ? 0.4 : 0.17 /* 차로 안에서 비켜설 때는 10도까지만 튼다. 더 틀면 코가 중앙선을 넘어 맞은편 차 앞에 낀다 (2026-12-28, 사용자가 찾음) */, base = Math.max(2.5, c.v) * Math.max(1, c.len / 4.8) /* 긴 차는 덜 틀어진다. 많이 틀면 코가 반대 차로로 넘어가 걸린다 */, put = (d, off, lat) => { const p = c.lane.pose(c.s + d, off); p.a += D.clamp(Math.atan2(lat || 0, base), -lean, lean); return p; }, now = deepest(F, c, c) + 1e-4, tilt = Math.tan(D.clamp(D.angle(c.a - c.lane.pose(c.s, was).a), -0.9, 0.9)) * base; // tilt: 지금 몸이 틀어진 만큼
    // 차례로 해 본다: 하려던 대로, 옆으로는 안 가고 몸을 펴며 앞으로, 틀어진 그대로 앞으로, 제자리에서 몸 펴기. 다 닿으면 그대로 선다
    const tries = [[ds, c.off, c.lat], [ds, was, tilt * 0.9], [ds, was, tilt], [0, was, tilt * 0.9], [ds, was + 0.02, tilt], [ds, was - 0.02, tilt], [ds * 0.5, was, tilt]] /* 뒤의 셋: 옆 차에 스치면 살짝 떨어져서, 또는 반만 간다 */, order = c.open ? [0, 1, 2, 4, 5, 6, 3] : [0, 1, 2, 3]; for (const i of order) { const [d, off, lat] = tries[i], p = put(d, off, lat); if (deepest(F, c, p) > now + (i === 3 ? 0.02 : 0) /* 몸을 펼 때 코가 아주 조금 앞으로 나가는 것은 봐준다 */) continue; c.s += d; c.off = off; c.lat = lat; if (i === 3) c.v *= 0.85; c.tight = i ? (c.tight || 0) + 1 : 0; Object.assign(c, p); return; }
    c.off = was; c.lat = tilt; c.v *= 0.85; /* 앞이 비었는데 옆 차에 스쳤다고 뚝 서지 않는다. 초록불에 갑자기 서던 까닭 (2026-12-28, 사용자가 찾음) */ c.tight = (c.tight || 0) + 1;
  }

  // ---- 사이렌을 듣고도 사거리를 밀고 지나가는 차 (2026-12-28, 사용자가 정함). 소방차가 다가올 때 한 판에 한 번, 반쯤의 확률로 옆길 맨 앞차 하나가 앞을 가로지른다
  // 소방차가 그대로 달려도 1초쯤 먼저 지나가고, 경적과 조수석 말로 미리 알 수 있다. 신호와 걷는 사람은 F.R을 쓰니 여기는 따로 뽑는다
  D.RUDE = { odds: 0.5, far: 95, near: 26, lead: [0.7, 2.8], pull: 3, top: 13 };
  const mine = (F) => F.R3 || (F.R3 = D.rng(((F.clock * 977) | 0) + 31));
  function pushy(F, G, t, dist) {
    const Q = D.RUDE, lanes = G.city.lanes, line = (c) => c.lane.stop - c.s - c.len / 2; if (dist > Q.far || F.rude) return; if (dist < Q.near) { F.rude = 'no'; return; }
    if (F.rudeOn === undefined) { const R = mine(F); F.rudeOn = R() < Q.odds; if (F.rudeOn && !F.cars.some((c) => c.lane.axis === 'cross' && !c.lane.turn && line(c) > 3 && line(c) < 45)) for (let i = 0, k = (R() * 4) | 0, id; i < 4; i++) if (id = ['S1', 'N2', 'S2', 'N1'][(k + i) % 4], car(F, G.city, id, lanes[id].stop - 40, 8)) break; }
    if (!F.rudeOn) { F.rude = 'no'; return; } 
    const nose = t.x + T.base + T.front;
    for (const c of F.cars) { const d = line(c); if (c.lane.axis !== 'cross' || c.lane.turn || c.crash > 0 || d < 0.3 || d > 45 || F.cars.some((o) => o !== c && o.lane.axis === 'cross' && o.lane.id[0] === c.lane.id[0] && !!o.lane.inner === !!c.lane.inner && o.s > c.s && o.s < c.lane.stop + 45)) continue; /* ta: 소방차 코가 그 차로에 닿을 때까지, tc: 그 차가 소방차 앞을 꽁무니까지 다 지나갈 때까지(초) */ const ta = (c.x - c.w / 2 - nose) / Math.max(4, t.v), far = Math.abs(c.y - t.y) + c.len / 2 + T.width / 2 + 0.5, v0 = Math.min(c.v, Q.top), run = (Q.top * Q.top - v0 * v0) / 2 / Q.pull, tc = far < run ? (Math.sqrt(v0 * v0 + 2 * Q.pull * far) - v0) / Q.pull : (Q.top - v0) / Q.pull + (far - run) / Q.top; if (F.peds.some((p) => { const u = (c.x - p.x) * -p.g; return p.state === 'cross' && p.over === 'cross' && u > -1.8 && u < ((p.y - t.y) * (c.y - t.y) < 0 ? 13 : 6); })) continue; /* 그 차 앞을 건너는 사람이 있으면 안 나선다. 건너편 건널목은 닿을 때까지 더 걸리니 더 멀리서 오는 사람까지 본다. 안 그러면 소방차 앞에 서 버린다 (2026-12-30) */ if (ta < tc + Q.lead[0] || ta > tc + Q.lead[1]) continue;
      if (F.cars.some((o) => o.lane.axis === 'main' && !(o.crash > 0) && (o.box || o.v > 1 && (X - o.x) * Math.cos(o.a) > 0 && (X - o.x) * Math.cos(o.a) < 12 + o.v * (tc + 0.6)))) continue; // 큰길에서 사거리로 달려오는 다른 차가 있으면 못 나선다
      c.rude = true; F.rude = c; if (G.ev) G.ev.push({ n: 'honk' }, { n: 'say', who: '조수석', text: `${c.lane.id[0] === 'S' ? '왼쪽' : '오른쪽'} 차 안 멈춘다! 조심해!`, voice: 'mate', quiet: true, ok: () => c.s < c.lane.stop + 14 }); return; }
  }

  // ---- 건널목. 기다리는 사람을 늘리고, 사이렌이 들려도 소방차가 웬만큼 다가오기 전에는 신호대로 건넌다. 원래 규칙(traffic.js)은 65m 밖에서부터 모두 멈춰서 건너는 사람이 안 보였다 (2026-12-28, 사용자가 정함)
  const WAITING = 10, HEED = D.HEED = 45, crossers0 = D.crossers; D.crossers = (F) => { if (!F.busy) return void crossers0(F); { const more = F.peds.filter((p) => p.more); F.peds = F.peds.filter((p) => !p.more); crossers0(F); F.peds.push(...more); } /* 늘린 사람은 따로 세어, 원래 뽑던 차와 사람은 그대로 나온다 */ const n = WAITING - F.peds.filter((p) => p.state === 'wait').length; if (n <= 0) return; const q = { R: mine(F), id: F.id, peds: [] }; crossers0(q); F.id = q.id; F.peds.push(...q.peds.slice(0, n).map((p) => Object.assign(p, { more: true }))); };
  function heed(F, t, was, dt) { // step0가 물러서거나 뛰게 한 사람을, 소방차가 아직 멀면 신호대로 걷게 되돌린다
    const [tx, ty] = D.truckMid(t); if (!t.siren || t.spin > 0.55 || Math.abs(ty) > 12) return;
    for (const [p, x, y, state, delay, step] of was) { if (state !== 'wait' && state !== 'cross') continue; const d = Math.hypot(x - tx, y - ty); if (d < HEED || d >= 65 || p.state !== state && p.state !== 'wait') continue; const left = D.walkLeft(F.clock, p.over); Object.assign(p, { x, y, state, delay, step, run: false, moving: false });
      if (state === 'wait') { if (left > 11 && (p.delay -= dt) <= 0) p.state = 'cross'; } else { const v = left < 3 ? 2.3 : p.v; p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt; p.step += v * dt; p.moving = true; p.run = v > 2; } }
  }

  // 앞차와 두는 거리는 운전자마다 다르다. 모두 같은 거리를 지키면 차 한 대 들어갈 틈으로 줄지어 달려 어색하다 (2026-12-30, 사용자가 찾음)
  // head: 앞차를 몇 초 뒤에서 따르는지, room: 섰을 때 앞차와의 틈(m). 바짝 붙는 차 셋에 하나, 보통, 멀찍이 떨어지는 차 넷에 하나. F.R을 더 뽑으면 나오는 차가 달라지니 따로 뽑는다: node tests/gaps.js
  function temper(c) { const R = D.rng(((c.top * 1000) | 0) * 31 + c.id * 7919 + 5), u = R(); c.head = u < 0.33 ? R.range(0.45, 0.75) : u < 0.75 ? R.range(0.85, 1.5) : R.range(1.9, 2.9); c.room = R.range(1.4, 3.6); }

  // 골목 입구(소방차 통행로)는 늘 비워 둔다. 지나가서 설 자리가 없으면 입구 앞에서 기다린다. 사거리 빨간불에 선 줄이 입구까지 덮어 소방차가 꺾지 못하고 갇혔다 (2026-12-31, 사용자가 찾음). 시험은 tests/jam.js
  // keep: 서야 할 선까지 남은 거리. 이미 못 설 만큼 가까운 차는 그냥 지나간다
  function keepOpen(F, L) {
    const up = L.id === 'N', p = (c) => (up ? c.y : c.x), l = F.cars.filter((c) => c.lane.id[0] === L.id && !(c.crash > 0)); for (const c of l) {
      const d = p(c) - c.len / 2 - L.stop; if (d < -0.8 || d > 60 || !(c.keep > 0) && c.v * c.v / 9 > d + 0.5) { c.keep = 0; continue; }
      let tail = -1e9, line = 0; for (const o of l) if (o !== c && p(o) < p(c) && (!!o.lane.inner === !!c.lane.inner || Math.abs(o.off) > 0.9)) { tail = Math.max(tail, p(o) + o.len / 2 - Math.max(0, o.v - 3) * 2.5); /* 달리고 있는 앞차는 곧 비켜 난다 */ if (o.s + o.len / 2 < o.lane.stop + 1) line += o.len + 3; }
      const fits = c.lane.stop - c.s - (p(c) - L.end); // 입구 끝에서 정지선까지. 앞차들이 모두 서도 내 자리가 남아야 들어간다
      c.keep = tail > L.end - c.len - 2.5 || line + c.len + 1 > fits ? Math.max(0.01, d) : 0;
    }
  }

  // 소방차와 코를 맞대고 서로 못 가면 그 차가 뒤로 물러나 자리를 내준다 (2026-12-31, 사용자가 찾음). 물러난 뒤에는 소방차가 지나갈 때까지 기다린다
  const BACK = { after: 2, room: 5.5, v: 1.6, wait: 9 };
  function backOff(F, c, t, ahead, loud, dt, L) {
    const nose = loud && c.oncoming && Math.abs(t.v) < 0.4 && ahead < 2 && c.v < 0.3 && !c.box; c.jam = nose || c.rev && ahead < BACK.room ? (c.jam || 0) + dt : 0; if (c.jam > BACK.after) c.rev = true; if (!c.rev) return 0;
    const ca = Math.cos(c.a), sa = Math.sin(c.a); if (c.shy === undefined) c.shy = 0; c.shy += dt;
    let behind = 60; for (const o of F.cars) { if (o === c) continue; const ex = o.x - c.x, ey = o.y - c.y, u = -(ex * ca + ey * sa); if (u > 0 && Math.abs(-ex * sa + ey * ca) < (o.w + c.w) / 2 + 0.2) behind = Math.min(behind, u - (o.len + c.len) / 2); }
    if (c.shy > BACK.wait || !loud || ahead > 14) { c.rev = false; c.shy = c.jam = 0; return 0; } const p = L && L.end && c.lane.id[0] === L.id ? (L.id === 'N' ? c.y : c.x) - c.len / 2 : 1e9, shut = p < 1e9 && p > L.end - 1 && p < L.stop - 3; /* 골목 입구에 있으면 입구 밖까지 물러난다 */ return (ahead < BACK.room || shut) && behind > 0.8 ? -BACK.v : 1e-6;
  }

  D.stepTraffic = function (F, G, dt) {
    if (!G.place) { step0(F, G, dt); return; }
    // 시계와 걷는 사람은 원래 규칙으로 돌린다. 차는 아래에서 따로 움직인다
    const cars0 = F.cars, next = F.next, at = F.peds.map((p) => [p, p.x, p.y, p.state, p.delay, p.step]); F.busy = true; for (const p of F.peds) if (p.state === 'stroll' && p.x > K.x1 - 50 && p.dir > 0) { p.dir = -1; p.a = Math.PI; } F.cars = []; F.next = {}; step0(F, G, dt); F.cars = cars0; F.next = next; if (G.truck && !G.S) heed(F, G.truck, at, dt);
    // 걷던 사람이 소방차 옆구리로 걸어 들어오지 않는다. 앞에서 멈춰 선다
    if (G.truck && !G.S) { const k = G.truck, near = D.truckBox(k, 0.8), lat = (x, y) => Math.abs(-(x - k.x) * Math.sin(k.a) + (y - k.y) * Math.cos(k.a)); for (const [p, x, y] of at) if (Math.abs(p.x - k.x) + Math.abs(p.y - k.y) < 16 && lat(p.x, p.y) < lat(x, y) && D.overlap(near, D.box(p.x, p.y, 0, 0.2, 0.2, 0.2))) { p.x = x; p.y = y; } }
    // 사이렌을 울리는 소방차 바로 앞에 선 사람은 옆으로 비켜난다. 소방차가 서 있어도 비켜나야 길이 풀린다
    if (G.truck && !G.S && G.truck.siren) { const k = G.truck, c = Math.cos(k.a), s = Math.sin(k.a), nose = T.base + T.front; for (const [p, x, y] of at) { const u = (p.x - k.x) * c + (p.y - k.y) * s - nose, w = -(p.x - k.x) * s + (p.y - k.y) * c; if (u > -0.5 && u < 5 + Math.max(0, k.v) * 0.5 && Math.abs(w) < 1.9) { const q = (w >= 0 ? 1 : -1) * 2.2 * dt; p.x = x - s * q; p.y = y + c * q; p.moving = true; p.step += 2.2 * dt; } } }
    const city = G.city, t = G.truck, lanes = city.lanes, R = F.R, sig0 = (a) => D.signal(F.clock, a);
    for (const id in F.next) { F.next[id] -= dt; if (F.next[id] <= 0) F.next[id] = car(F, city, id) ? id[0] === 'E' ? R.range(2.8, 7) : R.range(3.2, id[0] === 'W' ? 11 : 13) : 1; }
    const tc = t ? Math.cos(t.a) : 1, ts = t ? Math.sin(t.a) : 0, [tx, ty] = t ? D.truckMid(t) : [0, 0], blast = !!t && t.spin > 0.45, loud = !!t && !G.S && (t.siren || blast);
    if (t && !G.S && !F.filled && G.time > 0.05) { F.filled = true; if (ty > 18 && Math.abs(tx) < 14) fill(F, city); }
    let pts = null; if (t) { pts = []; const w = T.width / 2; for (let u = -T.rear; u <= T.base + T.front + 0.01; u += 1.3) for (const v of [-w, 0, w]) pts.push([t.x + u * tc - v * ts, t.y + u * ts + v * tc]); if (t.v > 2) for (const v of [-w, 0, w]) { const u = T.base + T.front + t.v * 0.7; pts.push([t.x + u * tc - v * ts, t.y + u * ts + v * tc]); } }
    // 소방차가 달리는 길과 차지한 차로
    const road = !t ? '' : Math.abs(ty) < 8 ? 'main' : Math.abs(tx - X) < 8 ? 'cross' : '', q0 = road === 'main' ? ty : tx - X; F.q = F.road === road ? D.lerp(F.q, q0, Math.min(1, dt * 4)) : q0; F.road = road;
    const wrong = road === 'main' && Math.abs(tc) > 0.7 && F.q * tc < 0.75, before = wrong && (X - tx) * Math.sign(tc) > -6 && (X - tx) * Math.sign(tc) < 120; // 역주행으로 사거리에 다가가는 중
    // 차고 앞: 소방차가 정말 나오는 동안만 큰길 차를 세운다. 그 전에는 평소처럼 다닌다
    F.outSignal = !!(loud && G.time < 30 && ty > 5 && Math.abs(tx) < 14 && (Math.abs(t.v) > 0.3 || ty < 24));
    const exits = {}; for (const c of F.cars) { const to = TO[c.lane.id]; if (to && c.s > c.lane.at[7] + 3 && !(c.crash > 0)) { c.lane = lanes[to[0]]; c.home = to[0]; c.s = to[1](c); } const d = c.s - c.len / 2 - c.lane.stop; c.box = c.s + c.len / 2 > c.lane.stop + 0.4 && d < K.stop * 2 + OUT && !c.line; /* line: 빨간불에 비켜서느라 정지선을 조금 넘은 차. 사거리에 들어선 것이 아니다 */ c.core = c.box && d < K.stop * 2 - 6; if (c.box) exits[c.lane.id[0]] = Math.min(exits[c.lane.id[0]] || 1e9, c.s); }

    if (loud && road === 'main' && tc > 0.7) pushy(F, G, t, X - tx);
    if (city.left && city.left.end) keepOpen(F, city.left);
    let pace = 0;
    for (const c of F.cars) {
      if (c.crash > 0) { c.crash -= dt; c.v = 0; if (c.crash <= 0) { c.nudge = 3; c.yield = true; c.froze = 0; } continue; } // 받힌 차는 잠깐 섰다가 옆으로 빠진다
      const L = c.lane, ca = Math.cos(c.a), sa = Math.sin(c.a), half = c.len / 2; if (c.head === undefined) temper(c); let gap = 200, lead = 0, s0 = c.rude ? 2.1 : c.room; const see = (g, v) => { if (g < gap) { gap = g; lead = v; } };
      for (const o of F.cars) {
        if (o === c) continue; const ex = o.x - c.x, ey = o.y - c.y; if (Math.abs(ex) + Math.abs(ey) > 55) continue; const dx = ex * ca + ey * sa; if (dx <= 0) continue; const dy = -ex * sa + ey * ca, k = Math.abs(Math.cos(o.a - c.a)), hl = (o.len * k + o.w * (1 - k)) / 2, hw = (o.w * k + o.len * (1 - k)) / 2;
        if (Math.abs(dy) < hw + c.w / 2 + (k < 0.985 ? 0.55 : 0.12) && !(dx - half - hl < -0.8 && Math.abs(dy) > hw + c.w / 2 - 0.05) /* 이미 옆에 나란한 차는 앞차가 아니다. 서로 앞차로 여기면 둘 다 못 간다. 닿는 것은 move가 막는다 */ && !(!c.oncoming && dx - half - hl < 1.5 && Math.abs(dy) > hw + c.w / 2 + 0.04) /* 코가 막 나란해진 옆 차도 앞차가 아니다. 이걸 앞차로 알고 초록불에 뚝 섰다 (2026-12-28, 사용자가 찾음) */) see(dx - half - hl, o.v * Math.cos(o.a - c.a));
      }
      const near0 = gap; if (t) for (const [px, py] of pts) { const ex = px - c.x, ey = py - c.y, dx = ex * ca + ey * sa; if (dx < half - 0.15 || dx > 50) continue; if (Math.abs(-ex * sa + ey * ca) < c.w / 2 + (dx - half < 1.5 && tc * ca + ts * sa > 0.95 ? 0.08 /* 옆 차로로 나란히 지나가는 소방차는 앞을 막은 것이 아니다 */ : c.yield ? 0.12 : 0.4)) see(dx - half, t.v * Math.cos(t.a - c.a)); }
      for (const p of F.peds) { if (p.state === 'wait') continue; const ex = p.x - c.x, ey = p.y - c.y; if (Math.abs(ex) + Math.abs(ey) > 40) continue; const dx = ex * ca + ey * sa; if (dx > 0 && Math.abs(-ex * sa + ey * ca) < c.w / 2 + 0.6) see(dx - half, 0); }
      const hard = gap < near0; /* 바로 앞이 소방차나 사람 */
      // 정지선
      const toStop = L.stop - (c.s + half), sig = sig0(L.axis), stoppable = c.v * c.v / 2 / 4 < toStop, inBox = c.box; let halt = toStop > -0.6 && (sig === 'r' ? stoppable || toStop < 3 && c.v < 3 : sig === 'y' && c.v * c.v / 2 / 2.8 < toStop);
      // 꼬리물기 금지: 건너편이 막혀 있으면 초록불이어도 들어가지 않는다. 소방차가 교차로 안에 있어도 기다린다
      if (toStop > -0.6 && toStop < 40 && (stoppable || toStop < 3)) {
        for (const o of F.cars) if (o !== c && o.lane.axis === L.axis && o.lane.id[0] === L.id[0] && !!o.lane.inner === !!L.inner && o.v < 2 && !L.turn /* 우회전 차는 곧장 간 차가 막혀 있어도 돌아 나간다. 앞의 우회전 차는 간격으로 따른다 */) { const d = o.s - L.stop; if (d > 0 && d < 34 + c.len) { halt = true; break; } }
        if (t && L.axis === 'cross' && Math.abs(tx - X) < 13 && Math.abs(ty) < 13) halt = true;
      }
      let top = c.top; if (L.turn) { const e = L.at[7], st = L.at[1]; if (c.s > st - 14 && c.s < e + 2) top = Math.min(top, 5); }

      if (F.outSignal && L.id[0] === 'E' && toStop > 0) top = Math.min(top, 5.5); // 소방차가 나오는 동안 앞차가 멀리 가 버리지 않게 한다

      let want = 0, facing = false, mode = '', skirt = false;
      if (t && road) {
        const [ux, uy] = DIR[L.id[0]], m = mid(L), ex = tx - c.x, ey = ty - c.y, dx = ex * ux + ey * uy, dy = -ex * uy + ey * ux, same = tc * ux + ts * uy, on = L.axis === road && !(L.turn && toStop < -0.6); /* 정지선에 선 우회전 차도 사이렌을 듣는다 */
        const behind = on && same > 0.4 && dx < 0 && dx > -80 && Math.abs(dy) < 9, beside = same > 0.4 && dx >= 0 && dx < 9 && Math.abs(dy) < 6;
        // 마주 오는 차: 소방차가 이쪽 차로로 넘어와 있으면 멀리서부터 알아챈다
        const mine = on && takes(F, m), both = on && takes(F, m) && takes(F, Math.sign(m) * (L.inner ? 4.95 : 1.75)), ours = on && (mine || takes(F, Math.sign(m) * (L.inner ? 4.95 : 1.75)));
        c.oncoming = same < 0; facing = on && same < -0.3 && ours && dx > 0 && dx < (blast ? 120 : 80);
        // 소방차가 옆으로 바짝 밀고 들어오면 차로 안에서 비켜 주고 속도를 늦춘다
        const room = Math.abs(dy) - (T.width + c.w) / 2, along = Math.abs(dx) < T.length / 2 + half + 0.5;
        if (same > 0.8 && along && room < 0.55 && room > -0.4 && !(c.nudge > 0.3)) { c.nudge = 0.5; c.away = dy > 0 ? -1 : 1; } if (same > 0.8 && along && room < 0.55 && dx > -4 && !inBox) top = Math.min(top, Math.max(0, t.v * 0.6));
        // 사거리까지는 앞차가 천천히 간다. 달리면 따라잡아 앞질러 가게 된다
        if (on && same > 0.4 && dx < 0 && L.id[0] === 'E' && toStop > 0) top = Math.min(top, c.slow);
        const side = on && same > 0.3 && Math.abs(dy) > 1.6 && Math.abs(dy) < 6; if (side && !c.yield && !inBox && L.axis === 'main') {
          // 모터사이렌을 들은 옆 차는 속도를 줄여 뒤로 빠진다
          if (blast && dx > -7 && dx < 40) { c.duck = (c.duck || 0) + dt; if (c.duck > c.react * 0.6) { top = Math.min(top, Math.max(1.5, t.v * 0.5)); want = dy > 0 ? (L.inner ? -0.9 : -0.4) : c.kind === 'bus' ? 0.85 : L.inner ? 0.5 : 0.95; } } // 소방차 반대쪽으로 붙는다
          else if (dx > -2 && dx < 45 && t.v > 5 && pace < 2 && !(L.turn && toStop < 60)) { pace++; c.duck = 0; top = D.clamp(t.v + (dx > 3 ? 1.6 : -0.6), 6, 18); } else c.duck = 0;
        }
        c.stuck = on && same > 0.4 && dx < 3 && dx > -18 && Math.abs(dy) < 5 && Math.abs(t.v) < 1.2 ? (c.stuck || 0) + dt : Math.max(0, (c.stuck || 0) - dt * 0.5);
        // 전자사이렌만으로는 앞차 셋에 하나쯤만 알아챈다. 모터사이렌은 모두 금방 알아듣는다. 마주 선 차는 둘 다 알아듣는다
        const hears = facing && loud || behind && ours && (blast || t.siren && c.aware && (t.v > 0.8 || dx > -45));
        if (hears) { c.hear += dt * (blast ? 2.6 : facing ? 1.5 : 1); if (c.hear > c.react) { if (!c.yield) c.froze = c.habit === 'freeze' && !facing ? (blast ? 1 : 3) : 0; c.yield = true; c.calm = 0; } }
        else if (c.yield && !(beside && ours) && !(behind && ours && dx > -55 && loud)) { c.calm = (c.calm || 0) + dt; if (c.calm > 0.9) { c.yield = false; c.hear = 0; } }
        // 소방차가 중앙선에 조금 걸쳐 천천히 가거나 서 있으면, 마주 오던 차는 오른쪽으로 붙어 옆을 지나간다. 전에는 앞이 막힌 줄 알고 골목 입구에 선 채 꼼짝도 안 했다 (2026-12-28, 사용자가 찾음)
        skirt = on && loud && same < -0.3 && Math.abs(t.v) < 3.5 && dy < 0 && room - c.off < 0.7 && room - c.off > -0.75 /* 비켜서기 전 자리로 잰다. 지금 자리로 재면 비켰다 돌아왔다 한다 */ && Math.abs(dx) < T.length / 2 + half + 7; if (skirt) { c.skirt = (c.skirt || 0) + dt; skirt = c.skirt > c.react * 0.4; if (skirt) { c.yield = true; c.calm = c.froze = 0; } } else c.skirt = 0;
        if (c.yield) mode = both ? 'gap' : mine ? 'leave' : ours ? 'aside' : 'gap';
        // 교차 도로 차: 소방차가 다가오면 초록불이어도 정지선에서 기다린다. 못 들은 차는 그냥 간다
        if (L.axis === 'cross' && loud && road === 'main' && !(c.deaf && (!blast || c.deep)) && toStop > 0) { const near = X - tx; if ((near > -10 && near < 75 && tc > 0) || (near < 10 && near > -75 && tc < 0)) { c.wary = (c.wary || 0) + dt; if (c.wary > c.react * 0.6 && c.v * c.v / 2 / 4.5 < toStop) halt = true; } else c.wary = 0; }
        // 역주행으로 사거리에 다가오면 그 차로로 들어올 차는 정지선에서 기다린다
        if (before && loud && toStop > 0 && stoppable && (L.axis === 'main' ? same < 0 : L.turn && L.id[0] === (tc > 0 ? 'S' : 'N'))) halt = true;
      }
      // 비켜 주려는 우회전 차는 빨간불이어도 돌아 나간다. 들어갈 길로 오는 차가 없을 때만
      if (c.yield && L.turn && halt && sig === 'r' && toStop < 14 && !(c.froze > 0)) { const id = TO[L.id] && TO[L.id][0]; if (id && !F.cars.some((o) => o !== c && !(o.crash > 0) && (o.core && o.lane.id[0] !== L.id[0] || o.lane.id[0] === id[0] && !o.lane.inner && o.s > o.lane.stop - 4 - o.v * 2.5 && o.v > 0.5 && o.s < o.lane.stop + K.stop * 2 + 2))) halt = false; }
      c.line = halt && toStop > -0.6 && c.v < 3;
      if (F.outSignal && L.axis === 'main') { const line = L.id[0] === 'E' ? -17 - K.x0 : K.x1 - 30, g = line - c.s - half; if (g > 0 && c.v * c.v / 2 / 4.5 < g) see(g + 1.4, 0); }
      if (c.yield) { if (blast) c.wide = true; c.held = t && Math.abs(t.v) < 1.5 ? (c.held || 0) + dt : Math.max(0, (c.held || 0) - dt); } else c.wide = c.held = 0; if (!c.yield) c.ask = false;

      // 사거리에 들어선 차, 초록불에 막 들어서려는 차는 사이렌을 들어도 그대로 지나간다. 뒤에 사거리를 빠져나올 차가 있으면 앞에서 서지 않고 더 가 준다
      const near = toStop > -1 && toStop < 4 + c.v * 2 && sig === 'g' && !halt, room = !inBox && c.s - half > L.stop + K.stop * 2 && exits[L.id[0]] !== undefined && c.s - exits[L.id[0]] > 0 && c.s - exits[L.id[0]] < 60, pass = inBox || near;
      if (c.yield && pass && !facing) { top = L.turn ? top : Math.max(top, 9); want = inBox ? 0 : want; c.froze = 0; }
      else if (c.yield) {
        if (c.froze > 0) { c.froze -= dt; top = room ? 7 : 0; }
        else {
          s0 = facing ? 6 : 0.8; const other = lanes[L.id[0] + (L.inner ? '2' : '1')], hug = L.inner ? (c.oncoming ? -0.5 : blast || c.wide ? -1.2 : -0.85) : c.kind === 'bus' ? 0.85 : 0.95;
          const free = (more) => !c.core && !L.turn && Math.abs(c.off) < 1.3 && !(takes(F, mid(other)) && t && Math.abs((tx - c.x) * DIR[L.id[0]][0] + (ty - c.y) * DIR[L.id[0]][1]) < T.length / 2 + half + 5) && !F.cars.some((o) => o !== c && o.lane.id[0] === L.id[0] && (!!o.lane.inner !== !!L.inner || Math.abs(o.off) > 0.9 /* 차로를 바꾸는 중이라 두 차로에 걸친 차 */) && Math.abs(o.s - c.s) < (o.len + c.len) / 2 + more + Math.max(0, o.s < c.s ? o.v - c.v : c.v - o.v) * 1.1);
          c.ask = mode === 'leave' && c.oncoming && c.held > 0.8; if (mode === 'leave' && free(c.ask ? 0.7 : 1.6)) { c.lane = other; c.home = other.id; c.off += L.inner ? -SIDE : SIDE; want = other.inner ? -0.6 : 0.95; top = c.oncoming ? 8 : D.clamp(t.v * 0.8, 4, 9); } // 소방차가 있는 차로를 비우고 옆 차로로 간다
          else if (mode === 'leave') { want = L.inner ? (c.oncoming ? 0.7 : hug) : c.oncoming ? 0.95 : hug; top = c.oncoming ? (c.core ? 6 : 3) : D.clamp(t.v + 1, 5, 12); if (c.oncoming && c.held > 4 && L.inner) { want = 2.55; s0 = 1.2; } } // 옆이 막혔으면 앞차는 빨리 가고, 마주 오는 차는 천천히 가면서 자리를 찾는다
          else if (mode === 'aside') { if (c.oncoming) for (const o of F.cars) if (o.ask && o.lane.id[0] === L.id[0] && !!o.lane.inner !== !!L.inner && o.s - c.s > half && o.s - c.s < 14) see(o.s - c.s - half - o.len / 2 - 0.8, o.v); /* 옆 차로로 들어오려는 차에게 앞자리를 내준다 */ want = c.oncoming && !c.lane.inner && c.kind !== 'bus' && t.v < 3 ? 1.2 : hug; top = c.oncoming ? 9 : c.lane.inner ? 5 : 4.5; } // 옆 차로로 지나가게 붙어 준다. 멈추지 않아야 끼어들 자리가 난다
          else { want = hug; top = c.habit === 'late' ? 4 : 2.2; if (Math.abs(c.off - want) < 0.1) top = L.inner ? 1.5 : 0; } // 두 차로 사이로 오면 양쪽으로 벌어진다
          if (c.stuck > (blast ? 0.5 : 1.6) || c.held > 5) top = Math.max(top, 6); if (room) top = Math.max(top, 8);
        }
      }
      if (c.yield && !facing && !c.oncoming && L.axis === 'main' && sig === 'g' && !halt && toStop > 0 && toStop < 70) { c.froze = 0; top = Math.max(top, L.turn && toStop < 14 ? 5 : 7); } // 초록불이면 비켜 붙으면서도 서지 않고 사거리를 빠져나간다. 서 버리면 소방차만 막힌다 (2026-12-28, 사용자가 찾음)
      if (skirt && !inBox) { want = c.kind === 'bus' ? 0.6 : 0.95; top = Math.max(top, 4); s0 = Math.min(s0, 0.8); }
      if (t && c.nudge > 0) { c.nudge -= dt; want = D.clamp(c.off + c.away * 0.6, -1.15, L.inner ? 0.9 : 1.15); if (c.oncoming) want = Math.max(want, 0); top = Math.max(top, inBox || toStop < 0 || toStop > 6 ? 3 : 0.6); }
      if (L.turn && toStop < 12) want = 0; // 꺾는 동안에는 길 가장자리로 붙지 않는다
      if (c.rude && toStop > -0.6) { halt = false; top = 14; } if (halt) see(toStop + 1.4, 0); if (c.wait > 0) see(c.wait + 0.8, 0); if (c.keep > 0) see(c.keep + 0.8, 0); // 앞에서 소방차가 꺾는 동안 기다린다(trip.js의 give)
      if (L.axis === 'main') for (const b of D.BUMPS) { if (!b.main) continue; const d = (b.x - c.x) * ca - half; if (d > -c.len - 1.5 && d < 50 && Math.abs(ca) > 0.8) top = Math.min(top, Math.sqrt(85 + 4 * Math.max(0, d))); }
      const was = c.off, lat0 = c.lat, cross = Math.abs(c.off) > 1.3, rate = c.nudge > 0 ? 0.7 : c.yield || cross ? Math.max(facing ? 0.8 : 0.35, Math.min(blast ? 1.9 : 1.4, c.v * 0.42)) : Math.min(0.8, c.v * 0.2); c.off = D.toward(c.off, want, (c.len > 7 && !c.oncoming ? Math.min(rate, 0.04 + c.v * 0.11) : rate) * dt); /* 버스는 천천히 붙는다. 급히 틀면 꽁무니가 소방차 앞을 막는다 */ c.lat = D.lerp(c.lat, (c.off - was) / dt, Math.min(1, dt * 5));
      // 앞차와의 간격을 지키는 속도 (IDM)
      const v = c.v, pull = c.rude ? D.RUDE.pull + 0.4 : 1.9, need = s0 + Math.max(0, v * (c.rude ? 1.15 /* 밀고 지나가는 차는 지나갈 때를 이 거리로 맞춰 두었다 */ : c.yield ? Math.min(c.head, 1.6) /* 비켜 주는 동안 너무 벌리면 뒤가 막힌다 */ : c.head) + v * (v - lead) / 5.2), free = v > top ? -Math.min(3.2, (v - top) * 1.3) : pull * (1 - Math.pow(v / Math.max(0.5, top), 4));
      let acc = Math.min(free, pull * (1 - Math.pow(need / Math.max(0.15, gap), 2))); if (gap > 199) acc = free; acc = D.clamp(acc, -8, c.rude ? pull : 2);
      if (F.dbg) c.why = [mode, 'gap' + gap.toFixed(1), 'top' + top.toFixed(1), halt ? '정지' : '', c.froze > 0 ? '얼음' : ''].join(','); c.acc = acc; c.v = Math.max(0, v + acc * dt); c.open = gap > 3; if (gap < 0.5) c.v = hard || v < 1 ? 0 : Math.max(0, Math.min(c.v, v - 9 * dt)); /* 앞차에는 세게 브레이크를 밟는다. 겹치는 것은 move가 막는다 */ const rev = t && road ? backOff(F, c, t, hard ? gap : 60, loud, dt, city.left) : 0; if (rev) { c.v = 0; c.off = was; c.lat = lat0 * 0.9; } move(F, c, was, lat0, rev < 0 ? rev * dt : c.v * dt); c.stopT = c.v < 0.2 ? (c.stopT || 0) + dt : 0;
    }
    F.cars = F.cars.filter((c) => c.s < c.lane.len - 3);
  };
})(globalThis.D = globalThis.D || {});
