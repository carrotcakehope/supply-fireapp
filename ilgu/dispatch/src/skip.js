// 숨은 키: M을 빠르게 세 번 누르면 지금 단계의 끝으로 넘어간다. 진행을 빨리 확인하려는 것이라 화면 어디에도 안내하지 않는다 (2026-12-27, 사용자가 정함)
// N을 빠르게 세 번 누르면 어디서든 세 번째 출동을 깬 결과 화면이 나온다. 거기서 귀소하면 퇴근 장면이 이어진다 (2026-12-28, 사용자가 정함)
// 불을 끄는 화면에서 B를 빠르게 세 번 누르면 어둠이 걷혀 지금 층이 다 보이고, 다시 세 번 누르면 꺼진다. 새로 시작하면 꺼진 채다 (2026-12-30, 사용자가 정함)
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
    if (Z.state !== 'enter') return false; Z.t = Z.t || 1; /* 0초면 불을 안 끈 것으로 친다 */ Z.S.floors.forEach((L) => { L.fire.fill(0); L.hot.fill(0); }); D.stillIn(Z).forEach((n) => { n.safe = n.gone = true; n.carried = n.mine = false; n.guide = null; n.state = 'out'; D.tally(Z, n); });
    Z.me.load = Z.me.aid = Z.br = null; Z.fires = Z.left = Z.hotLeft = 0; Z.out = Z.S.out = Z.out || Z.t; Z.done = Z.done || Z.t; Z.took = Z.t; Z.alarm = false; Z.after = 99; Z.state = 'win'; Z.ev = [{ n: 'win' }]; return true;
  };
  // 앞의 두 번을 다녀온 것으로 채운다. 이미 다녀온 기록은 그대로 두고, here(지금 있는 곳)와 겹치지 않는 곳으로 적는다
  K.fill = function (day, here) {
    while (day.n < 2) { const went = day.log.map((q) => q.id), id = D.PLACE_IDS.find((k) => k !== here && !went.includes(k)) || D.PLACE_IDS[0]; day.log.push({ when: D.when(74 + day.n, day.n).say, id, name: `${D.place(id).name} 3층`, win: true, saved: 5, mine: 2, lost: 0, left: 0, came: SPENT, took: 240 }); day.n++; day.saved += 5; }
  };
  const app = D.app, R = D.ride; if (!app) return; const key = app.key; let n = 0, last = -1e9, was = '';
  function clear() {
    const day = app.day; if (day.n > 2) { day.n = day.saved = 0; day.log = []; } /* 퇴근 장면에서 누르면 귀소하기 화면으로 되돌아가 다시 볼 수 있다 */ let Z = app.get(); const base = document.getElementById('base'); K.fill(day, Z ? Z.place : R.G ? R.G.city.place.id : null); app.turns.clear(); D.sound.hushVoice();
    if (Z && Z.state !== 'enter') { if (base) { base.textContent = '귀소하고 근무 마치기'; base.focus(); } return; } /* 귀소하기 화면에 이미 있으면 그대로 멈춘다. 더 눌러도 넘어가지 않는다 (2026-12-28, 사용자가 정함) */ if (!Z) { app.start({ place: app.next(), late: SPENT }); Z = app.get(); Z.t = 240; } app.pause = false; document.getElementById('screen').hidden = true; app.turns.clear(); K.site(Z);
  }
  app.key = function (code) {
    if (code !== 'KeyM' && code !== 'KeyN' && code !== 'KeyB') { n = 0; key(code); return; } const now = performance.now() / 1000; n = code === was && now - last < GAP ? n + 1 : 1; last = now; was = code; if (n < 3) { if (code === 'KeyN') key(code); /* N 한 번은 소리 켜고 끄기. 두 번이면 제자리라 세 번째는 넘기지 않는다 */ return; } n = 0; if (code === 'KeyN') { clear(); return; } if (!app.live() || app.pause) return; if (code === 'KeyB') { if (app.get()) D.view.reveal = !D.view.reveal; return; }
    const G = R.G, Z = app.get(), hush = () => { app.turns.clear(); D.sound.hushVoice(); }; if (G) { if (G.state !== 'drive') return; hush(); if (G.S) K.station(G.S); else if (K.drive(G)) D.town.start(); } else if (Z) { hush(); K.site(Z); }
  };
})(globalThis.D = globalThis.D || {});
