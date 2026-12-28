// 숨은 키: M을 빠르게 세 번 누르면 지금 단계의 끝으로 넘어간다. 진행을 빨리 확인하려는 것이라 화면 어디에도 안내하지 않는다 (2026-12-27, 사용자가 정함)
// 소방서 → 모두 차에 탄 데까지, 운전 → 현장 도착, 건물 → 불 끄고 전원 구조한 결과까지. 시험은 tests/skip.js
(function (D) {
  'use strict';
  const K = D.skip = {}, GAP = 0.6 /* 누르는 사이가 이보다 길면 다시 센다(초) */, SPENT = 150; /* 실제 초. 시계로는 3분 45초. */ /* 운전을 건너뛰면 적어도 이만큼(2분 30초) 걸린 것으로 친다 (2026-12-27, 사용자가 정함) */
  // 벨을 울리고 모두 탈 때까지 시간을 감는다. 나는 옷과 지령서를 다 챙기고 운전석에 앉는다
  K.station = function (S) {
    if (S.state !== 'walk' && S.state !== 'seat') return false; const no = { go: 0, side: 0, turn: 0, use: false }, d = D.STATION.door || D.STATION.items.door; S.state = 'walk'; S.forgot = true; if (S.t < 0) D.ringNow(S);
    for (let i = 0; i < 60 * 90 && !(S.t > 0 && S.crew.every((m) => m.stage === 'in') && S.aid.every((m) => m.stage === 'in') && S.pressed && S.shutter > 0.97); i++) D.stepStation(S, no, 1 / 60);
    ['pants', 'coat', 'helmet', 'sheet'].forEach((k) => { S.has[k] = true; }); S.me.x = d.x; S.me.y = d.y; S.me.bare = false; S.target = S.asked = null; S.hold = S.delay = S.seat = 0; S.told = false; S.ev = []; S.state = 'seat'; S.boarded = S.t; return true;
  };
  // 펌프차를 주차 칸 한가운데에 세우고 도착으로 친다. 칸에 걸친 다른 차는 치운다
  K.drive = function (G) {
    if (G.state !== 'drive') return false; const t = G.truck, P = D.PARK, r = G.city.route, e = r.pose(r.len), b0 = r.pose(r.len - 1); t.a = Math.atan2(e.y - b0.y, e.x - b0.x); const b = D.bounds(D.truckBox(t)), cx = (P[0] + P[2]) / 2, cy = (P[1] + P[3]) / 2; t.x += cx - (b[0] + b[2]) / 2; t.y += cy - (b[1] + b[3]) / 2; t.v = 0; t.steer = 0;
    G.F.cars = G.F.cars.filter((c) => Math.hypot(c.x - cx, c.y - cy) > 13); G.time += Math.max(0, SPENT - D.spent(G)); G.left = 0; G.ev = []; G.state = 'done'; G.ev.push({ n: 'end' }); return true;
  };
  // 불을 다 끄고 살아 있는 사람을 모두 구한 것으로 친다. 이미 숨진 사람은 그대로 숨진 것으로 센다
  K.site = function (Z) {
    if (Z.state !== 'enter') return false; Z.S.floors.forEach((L) => { L.fire.fill(0); L.hot.fill(0); }); D.stillIn(Z).forEach((n) => { n.safe = n.gone = true; n.carried = n.mine = false; n.guide = null; n.state = 'out'; D.tally(Z, n); });
    Z.me.load = Z.me.aid = Z.br = null; Z.fires = Z.left = Z.hotLeft = 0; Z.out = Z.S.out = Z.out || Z.t; Z.done = Z.done || Z.t; Z.took = Z.t; Z.alarm = false; Z.after = 99; Z.state = 'win'; Z.ev = [{ n: 'win' }]; return true;
  };
  const app = D.app, R = D.ride; if (!app) return; const key = app.key; let n = 0, last = -1e9;
  app.key = function (code) {
    if (code !== 'KeyM') { n = 0; key(code); return; } const now = performance.now() / 1000; n = now - last < GAP ? n + 1 : 1; last = now; if (n < 3) return; n = 0; if (!app.live() || app.pause) return;
    const G = R.G, Z = app.get(), hush = () => { app.turns.clear(); D.sound.hushVoice(); }; if (G) { if (G.state !== 'drive') return; hush(); if (G.S) K.station(G.S); else if (K.drive(G)) D.town.start(); } else if (Z) { hush(); K.site(Z); }
  };
})(globalThis.D = globalThis.D || {});
