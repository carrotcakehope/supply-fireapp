// 복사본: fire-dispatch/src/truck.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 소방차의 움직임. 뒷바퀴 축 가운데를 기준으로 앞바퀴를 꺾어 도는 실제 자동차의 길을 따른다
(function (D) {
  'use strict';
  // 5톤급 트럭 차대 제원(현대 파비스 카고: 축간거리 4.3m, 길이 7.8m, 폭 2.4~2.5m)을 바탕으로 했다
  const T = D.TRUCK = { base: 4.3, front: 1.4, rear: 2.1, length: 7.8, width: 2.5, high: 3.1, steer: 0.7, top: 22, back: 2.6, accel: 2.3, brake: 6.4 };

  D.makeTruck = (p) => ({ x: p.x + Math.cos(p.a) * -1.8, y: p.y + Math.sin(p.a) * -1.8, a: p.a, v: 0, wheel: 0, gas: 0, brake: 0, rev: false, hold: 0, stun: 0, acc: 0, siren: true, spin: 0, dist: 0 });
  D.truckBox = (t, pad) => D.box(t.x, t.y, t.a, T.rear + (pad || 0), T.base + T.front + (pad || 0), T.width / 2 + (pad || 0));
  D.truckMid = (t) => { const m = (T.base + T.front - T.rear) / 2; return [t.x + Math.cos(t.a) * m, t.y + Math.sin(t.a) * m]; };

  // inp: gas, brake는 0~1, steer는 -1(왼쪽)~1(오른쪽)
  D.driveTruck = function (t, inp, dt) {
    // 엔진사이렌: 누르는 동안 회전이 오르고, 떼면 서서히 잦아들다가 8초 남짓에 끊긴다
    t.blast = !!inp.blast; t.spin = inp.blast ? t.spin + (1 - t.spin) * (1 - Math.exp(-dt / 0.8)) : Math.max(0, t.spin - (t.spin / 4.1 + 0.025) * dt); // 뒤의 0.025가 꼬리를 자른다
    if (t.spin < 0.02) t.spin = 0;
    const v0 = t.v, sp = Math.abs(t.v); let gas = inp.gas, brake = inp.brake;
    if (t.stun > 0) { t.stun -= dt; gas = 0; brake = 1; }
    // 멈춘 채로 S를 잠깐 누르고 있으면 후진, W를 누르면 다시 전진
    if (t.rev) { if (gas > 0 && t.v > -0.15) { t.rev = false; t.hold = 0; } } else if (brake > 0 && sp < 0.05 && !(t.stun > 0)) { t.hold += dt; if (t.hold > 0.35) t.rev = true; } else t.hold = 0;
    const go = t.rev ? brake : gas, st = t.rev ? gas : brake;
    t.gas = D.toward(t.gas, go, dt * 3.2); t.brake = D.toward(t.brake, st, dt * 6);
    if (t.rev) { t.v -= t.gas * 1.1 * (1 + t.v / T.back) * dt; } else t.v += t.gas * T.accel * (1 - Math.pow(Math.max(0, t.v) / T.top, 1.6)) * dt;
    const drag = (0.32 + 0.0016 * t.v * t.v + (1 - t.gas) * (sp > 0.4 ? 0.42 : 0.2)) + t.brake * T.brake; t.v = D.toward(t.v, 0, drag * dt * (t.gas > 0.05 && t.brake < 0.05 ? 0.35 : 1));
    // 빠를수록 조금만 꺾인다. 손을 떼면 달리는 만큼 바로 돌아온다
    const lim = Math.min(T.steer, Math.atan(T.base * 3.4 / Math.max(1, t.v * t.v))), want = inp.steer * lim, back = Math.abs(want) < Math.abs(t.wheel) && want * t.wheel >= 0;
    const rate = inp.steer ? (back ? 1.5 : 0.95) : 0.25 + Math.min(1.1, sp * 0.16); t.wheel = D.toward(t.wheel, want, rate * dt);
    const turn = t.v / T.base * Math.tan(t.wheel); t.a = D.angle(t.a + turn * dt); t.turn = turn;
    t.x += Math.cos(t.a) * t.v * dt; t.y += Math.sin(t.a) * t.v * dt; t.dist += Math.abs(t.v) * dt; t.acc = (t.v - v0) / dt;
  };

  // 앞축과 뒤축이 저마다 스프링으로 떠 있다. 방지턱을 천천히 넘으면 땅을 따라 오르내리고, 빠르면 스프링이 끝까지 눌려 차가 튀어 오른다
  const HARD = 36, SOFT = 3, BACK = 7, STOP = 0.06, N = 6; // 눌릴 때는 부드럽게, 되튈 때는 뻑뻑하게. 6cm 넘게 눌리면 고무에 쿵 닿는다 (어림값)
  D.rideTruck = function (t, dt) {
    const c = Math.cos(t.a), s = Math.sin(t.a), out = [];
    for (const [k, u] of [['f', T.base], ['r', 0]]) {
      const g1 = D.ground(t.x + c * u, t.y + s * u), g0 = t['g' + k] || 0, h = dt / N, gv = (g1 - g0) / dt; let z = t['z' + k] || 0, v = t['s' + k] || 0;
      for (let i = 1; i <= N; i++) { const g = g0 + (g1 - g0) * i / N, q = g - z; let a = HARD * q + (gv > v ? SOFT : BACK) * (gv - v); if (q > STOP) a += 3000 * (q - STOP); a = Math.max(-9.8, a); v += a * h; z += v * h; }
      if (g1 === 0 && Math.abs(z) < 1e-4 && Math.abs(v) < 1e-3) z = v = 0; if (g1 > 0 && !(g0 > 0)) out.push(k); t['g' + k] = g1; t['z' + k] = z; t['s' + k] = v;
    }
    return out; // 이번에 턱에 올라탄 축
  };

  // 부딪힌 것에서 밀어내고 얼마나 세게 닿았는지 돌려준다. vx, vy는 상대의 속도
  D.pushTruck = function (t, poly, vx, vy) {
    const o = D.overlap(D.truckBox(t), poly); if (!o) return null;
    const fx = Math.cos(t.a), fy = Math.sin(t.a); let hit = Math.max(0, -((t.v * fx - (vx || 0)) * o.nx + (t.v * fy - (vy || 0))* o.ny)), f = fx * o.nx + fy * o.ny;
    // 앞 모서리만 살짝 걸린 것(35cm 안쪽)은 옆으로 튕겨 나온다. 큰 사고로 치지 않는다
    if (Math.abs(f) > 0.7 && hit > 2) {
      let a = Infinity, b = -Infinity; for (const [x, y] of poly) { const d = -(x - t.x) * fy + (y - t.y) * fx; a = Math.min(a, d); b = Math.max(b, d); }
      const l = T.width / 2 - a, r = b + T.width / 2, d = Math.min(l, r); if (d > 0 && d < 0.35) { const k = l < r ? -1 : 1; o.nx = -fy * k; o.ny = fx * k; o.depth = d; hit = Math.min(hit, 5.5); f = 0; }
    }
    t.x += o.nx * (o.depth + 0.002); t.y += o.ny * (o.depth + 0.002);
    if (t.v * f < 0) t.v *= 1 - f * f;
    const [mx, my] = D.truckMid(t); return { hit, side: (-o.nx * -fy + -o.ny * fx) > 0 ? 1 : -1, head: Math.abs(f) > 0.7, nx: o.nx, ny: o.ny, x: mx, y: my };
  };

  // 옆 틈: side는 -1 왼쪽, 1 오른쪽. 차 옆면 여러 자리에서 재서 가장 좁은 곳
  D.sideGap = function (t, side, polys, max) {
    const c = Math.cos(t.a), s = Math.sin(t.a), dx = -s * side, dy = c * side; let best = max;
    for (let u = -T.rear; u <= T.base + T.front + 0.01; u += 0.65) { const x = t.x + u * c + dx * T.width / 2, y = t.y + u * s + dy * T.width / 2; for (const P of polys) best = D.ray(x, y, dx, dy, P, best); }
    return best;
  };
})(globalThis.D = globalThis.D || {});
