// 복사본: fire-dispatch/src/traffic.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 신호, 다른 차, 걷는 사람. 저마다 신호와 앞차를 보고 움직이고 사이렌에 제각각 반응한다
(function (D) {
  'use strict';
  const K = D.K, X = K.cross, T = D.TRUCK;
  // 신호 한 바퀴 50초: 큰길 초록 24, 노랑 3, 모두 빨강 2, 교차 도로 초록 16, 노랑 3, 모두 빨강 2
  const CYCLE = 50;
  D.signal = function (t, axis) {
    const q = ((t % CYCLE) + CYCLE) % CYCLE;
    if (axis === 'main') return q < 24 ? 'g' : q < 27 ? 'y' : 'r';
    return q < 29 ? 'r' : q < 45 ? 'g' : q < 48 ? 'y' : 'r';
  };
  // 건널목 초록불이 남은 시간. 큰길을 건너는 건널목은 교차 도로가 초록일 때 켜진다
  D.walkLeft = function (t, over) { const q = ((t % CYCLE) + CYCLE) % CYCLE; return over === 'main' ? (q > 30 && q < 44 ? 44 - q : 0) : (q > 1 && q < 23 ? 23 - q : 0); };

  const KIND = D.KIND = {
    sedan: { len: 4.7, w: 1.84 }, taxi: { len: 4.7, w: 1.84 }, suv: { len: 4.6, w: 1.88 }, small: { len: 3.6, w: 1.6 },
    van: { len: 5.1, w: 1.94 }, truck: { len: 5.1, w: 1.74 }, bus: { len: 10.9, w: 2.48 },
  };

  D.makeTraffic = function (city, seed) {
    const R = D.rng(seed + 77), F = { cars: [], peds: [], R, clock: R.range(0, CYCLE), next: {}, id: 1 };
    ['E1', 'E2', 'W1', 'W2', 'S1', 'S2', 'N1', 'N2'].forEach((l) => { F.next[l] = R.range(0, 6); });
    for (let i = 0; i < 18; i++) F.peds.push(stroller(F, true));
    D.crossers(F); return F;
  };
  function stroller(F) {
    const R = F.R, s = R() < 0.5 ? 1 : -1, d = R() < 0.5 ? 1 : -1; let x = R.range(-150, 900); if (Math.abs(x - X) < 16) x += 40; if (s > 0 && Math.abs(x) < 24) x += 60;
    return { id: F.id++, x, y: s * R.range(8.9, 9.8), a: d > 0 ? 0 : Math.PI, dir: d, state: 'stroll', v: R.range(1, 1.45), step: R() * 9, look: (R() * 1e6) | 0, moving: true };
  }
  // 건널목 앞에 모여 신호를 기다리는 사람들
  D.crossers = function (F) {
    const R = F.R; while (F.peds.filter((p) => p.state === 'wait').length < 5) {
      const over = R() < 0.65 ? 'main' : 'cross', e = R() < 0.5 ? 1 : -1, g = R() < 0.5 ? 1 : -1, band = 10.5 + R.range(-1.4, 1.4);
      const p = { id: F.id++, state: 'wait', over, g, v: R.range(1.15, 1.5), step: R() * 9, look: (R() * 1e6) | 0, delay: R.range(0.2, 2.2), moving: false };
      if (over === 'main') { p.x = X + e * band; p.y = g * R.range(7.6, 8.8); p.a = -g * Math.PI / 2; } else { p.x = X + g * R.range(7.6, 8.8); p.y = e * band; p.a = g > 0 ? Math.PI : 0; }
      F.peds.push(p);
    }
  };

  D.carPose = function (c) { const p = c.lane.pose(c.s, c.off); p.a += Math.atan2(c.lat || 0, Math.max(2.5, c.v)); return p; };
  D.carBox = function (c, pad) { return D.box(c.x, c.y, c.a, c.len / 2 + (pad || 0), c.len / 2 + (pad || 0), c.w / 2 + (pad || 0)); };

  function spawn(F, city, id) {
    const R = F.R, base = city.lanes[id], outer = !base.inner; if (F.cars.some((c) => c.lane.pts[0] === base.pts[0] || (c.home === id && c.s < 26))) { if (F.cars.some((c) => c.home === id && c.s < 26)) return false; }
    const q = R(), kind = outer && base.axis === 'main' && q < 0.09 ? 'bus' : q < 0.42 ? 'sedan' : q < 0.55 ? 'taxi' : q < 0.72 ? 'suv' : q < 0.82 ? 'small' : q < 0.92 ? 'van' : 'truck';
    const lane = outer && kind !== 'bus' && R() < 0.18 ? city.lanes[id + 'R'] : base, y = R();
    const c = Object.assign({ id: F.id++, kind, lane, home: id, s: 2, v: 11, off: 0, lat: 0, top: R.range(11.5, 15.5), color: (R() * 9) | 0, hear: 0, yield: false,
      // 사이렌에 반응하는 버릇: 바로 비킴, 늦게 앎, 당황해서 멈춤
      habit: y < 0.6 ? 'quick' : y < 0.86 ? 'late' : 'freeze', react: y < 0.6 ? R.range(0.5, 1.3) : y < 0.86 ? R.range(2, 3.8) : R.range(0.8, 1.6), deaf: R() < 0.28, deep: R() < 0.3, aware: R() < 0.35 }, KIND[kind]);
    Object.assign(c, D.carPose(c)); F.cars.push(c); return true;
  }

  // G: { truck, city } 소방차가 없으면(미리 흐르게 할 때) truck은 null
  D.stepTraffic = function (F, G, dt) {
    F.clock += dt; const city = G.city, t = G.truck, lanes = city.lanes, R = F.R;
    for (const id in F.next) { F.next[id] -= dt; if (F.next[id] <= 0) F.next[id] = spawn(F, city, id) ? id[0] === 'E' ? R.range(2.8, 7) : R.range(3.2, id[0] === 'W' ? 11 : 13) : 1; }
    let pts = null, tc = 1, ts = 0; if (t) { tc = Math.cos(t.a); ts = Math.sin(t.a); pts = []; const w = T.width / 2; for (let u = -T.rear; u <= T.base + T.front + 0.01; u += 1.3) for (const v of [-w, 0, w]) pts.push([t.x + u * tc - v * ts, t.y + u * ts + v * tc]); if (t.v > 2) for (const v of [-w, 0, w]) { const u = T.base + T.front + t.v * 0.7; pts.push([t.x + u * tc - v * ts, t.y + u * ts + v * tc]); } }
    const blast = !!t && t.spin > 0.55, loud = t && (t.siren || blast), [tx, ty] = t ? D.truckMid(t) : [0, 0], onMain = t && Math.abs(ty) < 9;
    // 소방서 앞 출동 신호: 소방차가 차고에서 나오는 동안 큰길 차를 세운다
    F.outSignal = !!((loud || G.call) && G.time < 22 && tx < 14);

    let pace = 0;
    for (const c of F.cars) {
      if (c.crash > 0) { c.crash -= dt; c.v = 0; if (c.crash <= 0) { c.nudge = 3; c.yield = true; c.froze = 0; } continue; } // 받힌 차는 잠깐 섰다가 옆으로 빠진다
      const L = c.lane, ca = Math.cos(c.a), sa = Math.sin(c.a), half = c.len / 2; let gap = 200, lead = 0, s0 = 2.1;
      const see = (g, v) => { if (g < gap) { gap = g; lead = v; } };
      // 앞에 있는 차
      for (const o of F.cars) {
        if (o === c) continue; const ex = o.x - c.x, ey = o.y - c.y; if (Math.abs(ex) + Math.abs(ey) > 55) continue; const dx = ex * ca + ey * sa; if (dx <= 0) continue; const dy = -ex * sa + ey * ca, k = Math.abs(Math.cos(o.a - c.a)), hl = (o.len * k + o.w * (1 - k)) / 2, hw = (o.w * k + o.len * (1 - k)) / 2;
        if (Math.abs(dy) < hw + c.w / 2 + (k < 0.985 ? 0.55 : 0.12)) see(dx - half - hl, o.v * Math.cos(o.a - c.a));
      }
      if (t) for (const [px, py] of pts) { const ex = px - c.x, ey = py - c.y, dx = ex * ca + ey * sa; if (dx < half - 0.15 || dx > 50) continue; /* 옆에 나란히 있는 것은 앞이 막힌 것이 아니다 */ if (Math.abs(-ex * sa + ey * ca) < c.w / 2 + (c.yield ? 0.12 : 0.4)) see(dx - half, t.v * Math.cos(t.a - c.a)); }
      for (const p of F.peds) { if (p.state === 'wait') continue; const ex = p.x - c.x, ey = p.y - c.y; if (Math.abs(ex) + Math.abs(ey) > 40) continue; const dx = ex * ca + ey * sa; if (dx > 0 && Math.abs(-ex * sa + ey * ca) < c.w / 2 + 0.6) see(dx - half, 0); }
      // 정지선
      const toStop = L.stop - (c.s + half), sig = D.signal(F.clock, L.axis), stoppable = c.v * c.v / 2 / 4 < toStop;
      let halt = toStop > -0.6 && (sig === 'r' ? stoppable || toStop < 3 && c.v < 3 : sig === 'y' && c.v * c.v / 2 / 2.8 < toStop);
      // 꼬리물기 금지: 건너편이 막혀 있으면 초록불이어도 들어가지 않는다. 소방차가 교차로 안에 있어도 기다린다
      if (toStop > -0.6 && toStop < 40 && (stoppable || toStop < 3)) {
        for (const o of F.cars) if (o !== c && o.lane.axis === L.axis && o.lane.id[0] === L.id[0] && !!o.lane.inner === !!L.inner && o.v < 2) { const d = o.s - L.stop; if (d > 0 && d < 34 + c.len) { halt = true; break; } }
        if (t && L.axis === 'cross' && Math.abs(tx - X) < 13 && Math.abs(ty) < 13) halt = true;
      }
      let top = c.top; const inBox = toStop < 0 && toStop > -32;
      if (L.turn) { const e = L.at[8] || 0, st = L.at[1]; if (c.s > st - 14 && c.s < e + 2) top = Math.min(top, 5); }

      let want = 0, facing = false;
      if (t) {
        const ex = tx - c.x, ey = ty - c.y, dx = ex * ca + ey * sa, dy = -ex * sa + ey * ca, same = Math.cos(t.a - c.a);
        const behind = same > 0.4 && dx < 0 && dx > -75 && Math.abs(dy) < 9, beside = same > 0.4 && dx >= 0 && dx < 9 && Math.abs(dy) < 6;
        c.oncoming = same < 0; facing = same < -0.3 && dx > 0 && dx < 65 && Math.abs(dy) < 3.1;
        // 소방차가 옆으로 바짝 밀고 들어오면 차로 안에서 비켜 주고 속도를 늦춘다
        const room = Math.abs(dy) - (T.width + c.w) / 2, along = Math.abs(dx) < T.length / 2 + half + 0.5;
        if (same > 0.8 && along && room < 0.55 && room > -0.4 && !(c.nudge > 0.3)) { c.nudge = 0.5; c.away = dy > 0 ? -1 : 1; } if (same > 0.8 && along && room < 0.55 && dx > -4) top = Math.min(top, Math.max(0, t.v * 0.6));
        const side = same > 0.3 && Math.abs(dy) > 1.6 && Math.abs(dy) < 6;
        if (same > 0.3 && !c.yield && !inBox && L.axis === 'main') {
          // 엔진사이렌을 들은 옆 차는 속도를 줄여 뒤로 빠진다
          if (blast && side && dx > -7 && dx < 40) { c.duck = (c.duck || 0) + dt; if (c.duck > c.react * 0.6) { top = Math.min(top, Math.max(1.5, t.v * 0.5)); want = L.inner ? -1.2 : c.kind === 'bus' ? 0.85 : 0.95; } }
          // 평소에는 옆 차로에서 나란히 달린다. 그래서 차로를 바로 못 바꿀 때가 있다
          else if (side && dx > -5 && dx < 45 && t.v > 5 && pace < 2 && !(L.turn && toStop < 60)) { pace++; c.duck = 0; top = D.clamp(t.v + (dx > 3 ? 2.2 : dx > 0 ? 0.4 : -0.5), 6, 18); }
          else if (dx >= 45 && dx < 220) top = Math.max(top, Math.min(19, t.v + 3)); else c.duck = 0;
        }
        // 비켜섰는데도 소방차가 뒤에서 못 지나가고 있으면 앞으로 더 빼 준다
        c.stuck = same > 0.4 && dx < 3 && dx > -18 && Math.abs(dy) < 5 && Math.abs(t.v) < 1.2 ? (c.stuck || 0) + dt : Math.max(0, (c.stuck || 0) - dt * 0.5);
        if (facing) s0 = 8; // 마주 보게 되면 넉넉히 떨어져 서서 옆으로 빠질 자리를 남긴다
        // 전자사이렌만으로는 셋에 하나쯤만 알아챈다. 엔진사이렌은 앞차 모두가 금방 알아듣는다
        const hears = facing && loud || behind && (blast || t.siren && c.aware && (t.v > 0.8 || dx > -45));
        if (hears) { c.hear += dt * (blast ? 2.2 : 1); if (c.hear > c.react) { if (!c.yield) { c.froze = c.habit === 'freeze' ? (blast ? 2 : 3.5) : blast && dx > -13 && R() < 0.3 ? 1.4 : 0; } c.yield = true; c.calm = 0; } }
        else if (c.yield && !beside && !(behind && dx > -55 && loud)) { c.calm = (c.calm || 0) + dt; if (c.calm > 0.9) { c.yield = false; c.hear = 0; } }
        // 교차 도로 차: 소방차가 다가오면 초록불이어도 정지선에서 기다린다. 못 들은 차는 그냥 간다
        if (L.axis === 'cross' && loud && onMain && !(c.deaf && (!blast || c.deep)) && toStop > 0) { const near = X - tx; if ((near > -10 && near < 75 && tc > 0) || (near < 10 && near > -75 && tc < 0)) { c.wary = (c.wary || 0) + dt; if (c.wary > c.react * 0.6 && c.v * c.v / 2 / 4.5 < toStop) halt = true; } else c.wary = 0; }
        if (F.outSignal && L.axis === 'main') { const line = L.id[0] === 'E' ? -17 - K.x0 : K.x1 - 30, g = line - c.s - half; if (g > 0 && c.v * c.v / 2 / 4.5 < g) see(g + 1.4, 0); }
      }
      // 비켜 준 채 오래 막혀 있으면 앞으로 빠져서 길을 연다
      if (c.yield) { if (blast) c.wide = true; c.held = t && Math.abs(t.v) < 1.5 ? (c.held || 0) + dt : Math.max(0, (c.held || 0) - dt); } else c.wide = c.held = 0;
      if (c.yield) {
        if (c.froze > 0) { c.froze -= dt; top = inBox ? 5 : 0; }
        else {
          if (!facing) s0 = 0.8; top = inBox ? 6 : c.habit === 'late' ? 4 : 2.2;
          if (L.inner) {
            const r = lanes[L.right], free = !inBox && (facing || Math.abs(c.off) < 0.3) && (c.v > 1.2 || facing) && !F.cars.some((o) => o !== c && (o.lane === r || o.lane.id === r.id + 'R') && Math.abs(o.s - c.s) < (o.len + c.len) / 2 + 2.5 + Math.max(0, o.s < c.s ? o.v - c.v : c.v - o.v) * 1.2);
            if (free) { c.lane = r; c.home = r.id; c.off -= 3.2; want = 0.95; } else want = c.oncoming ? 0.7 : blast || c.wide ? -1.2 : -0.85; // 마주 오는 차는 오른쪽으로, 앞서가던 차는 왼쪽으로 벌어진다
          } else want = c.kind === 'bus' ? 0.85 : 0.95;
          if (!inBox && Math.abs(c.off - want) < 0.1) top = c.lane.inner ? 1.5 : 0;
          // 마주 선 채 막히면 옆 차로가 비었을 때 그쪽으로 크게 빠진다
          if (c.oncoming && L.inner && c.held > 4 && !F.cars.some((o) => o !== c && o.lane.id[0] === L.id[0] && !o.lane.inner && Math.abs(o.s - c.s) < (o.len + c.len) / 2 + 3)) { want = 2.6; s0 = 1.2; }
          if (c.stuck > (blast ? 0.5 : 1.6) || c.held > 5) top = 6;
        }
      }
      // 소방차가 꺾어 들어갈 골목 입구는 비워 둔다
      if (c.yield && L.id[0] === 'E' && c.x > 680 && c.x < 716) top = Math.max(top, 6);
      if (t && c.nudge > 0) { c.nudge -= dt; want = D.clamp(c.off + c.away * 0.6, -1.15, L.inner ? 0.9 : 1.15); if (c.oncoming) want = Math.max(want, 0); top = Math.max(top, inBox || toStop < 0 || toStop > 6 ? 3 : 0.6); }
      if (L.turn && toStop < 12) want = 0; // 꺾는 동안에는 길 가장자리로 붙지 않는다
      if (halt) see(toStop + 1.4, 0);
      if (L.axis === 'main') for (const b of D.BUMPS) { if (!b.main) continue; const d = (b.x - c.x) * ca - half; if (d > -c.len - 1.5 && d < 50 && Math.abs(ca) > 0.8) top = Math.min(top, Math.sqrt(85 + 4 * Math.max(0, d))); } // 다른 차도 방지턱 앞에서 시속 33km까지 줄인다
      const before = c.off, rate = c.nudge > 0 ? 0.7 : c.yield ? Math.max(facing ? 0.8 : 0.35, Math.min(1.25, c.v * 0.5)) : Math.min(0.8, c.v * 0.2); c.off = D.toward(c.off, want, rate * dt); c.lat = D.lerp(c.lat, (c.off - before) / dt, Math.min(1, dt * 5));
      // 앞차와의 간격을 지키는 속도 (IDM)
      const v = c.v, need = s0 + Math.max(0, v * 1.15 + v * (v - lead) / 5.2), free = v > top ? -Math.min(3.2, (v - top) * 1.3) : 1.9 * (1 - Math.pow(v / Math.max(0.5, top), 4));
      let acc = Math.min(free, 1.9 * (1 - Math.pow(need / Math.max(0.15, gap), 2))); if (gap > 199) acc = free; acc = D.clamp(acc, -8, 2);
      c.acc = acc; c.v = Math.max(0, v + acc * dt); if (gap < 0.5) c.v = 0; c.s += c.v * dt; c.stopT = c.v < 0.2 ? (c.stopT || 0) + dt : 0;
      Object.assign(c, D.carPose(c));
    }
    F.cars = F.cars.filter((c) => c.s < c.lane.len - 3);
    walk(F, G, dt, loud, tx, ty);
  };

  function walk(F, G, dt, loud, tx, ty) {
    const t = G.truck;
    for (const p of F.peds) {
      const d = t ? Math.hypot(p.x - tx, p.y - ty) : 999, near = loud && d < 65 && Math.abs(ty) < 12; let v = 0;
      if (p.state === 'stroll') { v = p.v; if ((p.x < -200 && p.dir < 0) || (p.x > 960 && p.dir > 0) || (Math.abs(p.x + p.dir * 2 - X) < 13)) { p.dir *= -1; p.a = p.dir > 0 ? 0 : Math.PI; } if (loud && d < 30 && Math.abs(ty) < 12) v = 0; }
      else if (p.state === 'wait') { const left = D.walkLeft(F.clock, p.over); if (left > 11 && !near) { p.delay -= dt; if (p.delay <= 0) p.state = 'cross'; } }
      else if (p.state === 'cross') {
        const at = p.over === 'main' ? p.y * p.g : (p.x - X) * p.g; v = p.v; if (D.walkLeft(F.clock, p.over) < 3) v = 2.3;
        if (near) { if (at > 5.6) { v = -1.2; if (at > 7.8) { v = 0; p.state = 'wait'; p.delay = 1.5; } } else v = 2.8; } // 막 나서던 사람은 인도로 물러서고, 건너던 사람은 뛴다
        if (at < -9.2) { p.state = 'stroll'; p.dir = F.R() < 0.5 ? 1 : -1; if (p.over === 'main') { if (Math.sign(p.x - X) !== p.dir) p.dir *= -1; p.a = p.dir > 0 ? 0 : Math.PI; } else p.state = 'leave'; }
      } else if (p.state === 'leave') { v = p.v; p.gone = (p.gone || 0) + dt; p.a = p.y > 0 ? Math.PI / 2 : -Math.PI / 2; if (p.gone > 25) p.out = true; }
      // 소방차가 코앞이면 옆으로 물러선다
      if (t && d < 7.5 && Math.abs(t.v) > 0.5) { const c = Math.cos(t.a), s = Math.sin(t.a), lat = -(p.x - t.x) * s + (p.y - t.y) * c, k = lat >= 0 ? 1 : -1; if (Math.abs(lat) < 2.6) { p.x += -s * k * 2.4 * dt; p.y += c * k * 2.4 * dt; p.moving = true; p.step += 2.4 * dt; continue; } }
      p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt; p.moving = v !== 0; p.run = v > 2; p.step += Math.abs(v) * dt;
    }
    F.peds = F.peds.filter((p) => !p.out); if (F.peds.length > 34) { const i = F.peds.findIndex((p) => p.state === 'stroll' && Math.hypot(p.x - tx, p.y - ty) > 150); if (i >= 0) F.peds.splice(i, 1); }
    D.crossers(F);
  }
})(globalThis.D = globalThis.D || {});
