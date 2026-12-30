// 장비 그림: 관창보조가 든 소방도끼, 송풍기, 펌프차 방수구. 대충 그린 것 같다고 해서 다시 그렸다 (2026-12-30, 사용자가 찾음)
// 게임에서 1.5배쯤 키워 보이므로, 네 배로 한 번 그려 두고 줄여 찍는다
(function (D) {
  'use strict';
  const A = globalThis.G.art, X = 4, made = {};
  const sheet = (n, w, h, fn) => { if (!made[n]) { const k = made[n] = A.canvas(w * X, h * X), c = k.getContext('2d'); c.scale(X, X); c.translate(w / 2, h / 2); c.lineCap = c.lineJoin = 'round'; fn(c); } return made[n]; };
  const put = (c, k, w, h) => { c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(k, -w / 2, -h / 2, w, h); c.restore(); };
  const shade = (c, x0, y0, x1, y1, l) => { const g = c.createLinearGradient(x0, y0, x1, y1); l.forEach(([t, v]) => g.addColorStop(t, v)); return g; };

  // 소방도끼: 끝이 살짝 굽은 물푸레나무 자루, 검은 고무 손잡이, 붉은 칠을 한 머리에 갈아 낸 날과 뒤쪽 송곳날. 자루는 x축, 날은 +y
  function axe(c) {
    const haft = () => { c.beginPath(); c.moveTo(-21, -1.2); c.quadraticCurveTo(-22.6, 0.6, -21.2, 2.6); c.lineTo(-18.6, 2.4); c.quadraticCurveTo(-8, 0.6, 2, 1.5); c.quadraticCurveTo(10, 2, 19.6, 1.6); c.lineTo(19.6, -1.5); c.quadraticCurveTo(9, -1.4, 1, -1.7); c.quadraticCurveTo(-9, -2.3, -21, -1.2); c.closePath(); };
    haft(); c.fillStyle = shade(c, 0, -2, 0, 2.6, [[0, '#d9ad6c'], [0.4, '#b98445'], [1, '#6f4520']]); c.fill(); c.strokeStyle = '#3f2811'; c.lineWidth = 0.55; c.stroke();
    c.save(); haft(); c.clip(); c.strokeStyle = 'rgba(84,50,20,.55)'; c.lineWidth = 0.35; [-0.7, 0.3, 1.1].forEach((y, i) => { c.beginPath(); c.moveTo(-10 + i * 2, y - 0.2); c.quadraticCurveTo(0, y + 0.3, 14, y); c.stroke(); });
    c.fillStyle = '#1e2022'; c.fillRect(-23, -4, 11.5, 8); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-23, -1.6, 11.5, 0.7); c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 0.5; for (let x = -20.5; x < -12; x += 1.7) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x + 0.6, 4); c.stroke(); } c.restore();
    // 머리: 송곳날(-y)에서 도끼날(+y)까지 한 덩어리
    const head = () => { c.beginPath(); c.moveTo(16.4, -10.6); c.quadraticCurveTo(14.6, -6, 14, -2.6); c.lineTo(13.8, 2.4); c.quadraticCurveTo(13.2, 6, 10.2, 9.4); c.quadraticCurveTo(16.4, 13, 22.8, 9.6); c.quadraticCurveTo(20.4, 6, 20.2, 2.4); c.lineTo(20.2, -2.6); c.quadraticCurveTo(18.8, -6.6, 16.4, -10.6); c.closePath(); };
    head(); c.fillStyle = shade(c, 11, 0, 22, 0, [[0, '#e2513a'], [0.35, '#c02a1b'], [0.75, '#971c11'], [1, '#6a110a']]); c.fill();
    c.save(); head(); c.clip(); c.fillStyle = shade(c, 11, 0, 23, 0, [[0, '#ffffff'], [0.45, '#cfd6d8'], [1, '#7f898d']]); c.beginPath(); c.moveTo(9, 7.6); c.quadraticCurveTo(16.4, 10.4, 24, 7.8); c.lineTo(24, 14); c.lineTo(9, 14); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,20,14,.55)'; c.lineWidth = 0.4; c.stroke();
    c.fillStyle = shade(c, 14, 0, 19, 0, [[0, '#f2f5f5'], [1, '#868f93']]); c.beginPath(); c.moveTo(13, -7.6); c.lineTo(20, -7.6); c.lineTo(17, -12); c.lineTo(15, -12); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,214,200,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(14.9, -5.5); c.lineTo(14.6, 2.6); c.quadraticCurveTo(14, 5.6, 12.4, 7.4); c.stroke(); c.restore();
    head(); c.strokeStyle = '#2b0d09'; c.lineWidth = 0.6; c.stroke(); c.fillStyle = '#7a4d24'; c.fillRect(20, -1.3, 1.5, 2.7); c.fillStyle = '#c9d0d2'; c.fillRect(20.2, -0.25, 1.3, 0.6); // 자루 끝과 박아 넣은 쐐기
  }
  A.axe = (c) => { const k = sheet('axe', 52, 32, axe); c.save(); c.translate(9, 15); c.rotate(-0.12); c.save(); c.globalAlpha *= 0.3; c.translate(1.5, 2.2); c.fillStyle = '#000'; c.fillRect(-20, -1.5, 36, 3); c.beginPath(); c.moveTo(16, -10); c.lineTo(22, 9); c.lineTo(11, 9); c.closePath(); c.fill(); c.restore(); put(c, k, 52, 32); c.restore(); };

  // 송풍기 옆모습(2026-12-30, 사용자가 정함): 바퀴 달린 틀 위에 선 둥근 몸통. 바람이 나가는 앞쪽(+x)이 살짝 돌아 보여 날개가 보이고, 뒤에는 엔진과 끄는 손잡이가 있다
  function fanBody(c) {
    const pipe = (w, pts) => { [['#15171a', w + 1.1], ['#7f888c', w], ['#d5dbdd', w * 0.35]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }); };
    pipe(2.2, [[-6, 15], [-17, 4], [-20, -15], [-15.5, -17.5]]); pipe(2.2, [[-13, 19], [13, 19]]); pipe(2, [[-7, 19], [-4, 11]]); pipe(2, [[9, 19], [6, 11]]);
    c.fillStyle = '#17191b'; c.beginPath(); c.roundRect(-20.2, -17.6, 2.8, 9, 1.4); c.fill(); // 손잡이 고무
    c.fillStyle = shade(c, 0, -7, 0, 9, [[0, '#565d61'], [0.35, '#33383b'], [1, '#141618']]); c.strokeStyle = '#0c0d0e'; c.lineWidth = 0.7; c.beginPath(); c.roundRect(-15.5, -7, 11.5, 16, 2); c.fill(); c.stroke(); c.strokeStyle = 'rgba(205,214,217,.5)'; c.lineWidth = 0.6; for (let y = -4; y < 7; y += 2.2) { c.beginPath(); c.moveTo(-14, y); c.lineTo(-8, y); c.stroke(); } c.fillStyle = '#c9301c'; c.beginPath(); c.arc(-6.4, -4.4, 1.2, 0, 7); c.fill();
    const drum = () => { c.beginPath(); c.moveTo(-5, -15.5); c.quadraticCurveTo(-7.6, 0, -5, 15.5); c.lineTo(8, 17.5); c.lineTo(8, -17.5); c.closePath(); }; drum(); c.fillStyle = shade(c, 0, -17.5, 0, 17.5, [[0, '#ffb066'], [0.2, '#ee6c22'], [0.6, '#c94a12'], [1, '#6d2407']]); c.fill(); c.strokeStyle = '#3a1404'; c.lineWidth = 0.8; c.stroke();
    c.strokeStyle = 'rgba(58,20,4,.55)'; c.lineWidth = 0.7; [-1.6, 3.4].forEach((x) => { c.beginPath(); c.moveTo(x, -16.2); c.quadraticCurveTo(x - 2, 0, x, 16.2); c.stroke(); }); c.fillStyle = 'rgba(244,238,214,.9)'; c.beginPath(); c.moveTo(-0.9, -4); c.lineTo(3, -4.3); c.lineTo(2.6, 4.3); c.lineTo(-1.3, 4); c.closePath(); c.fill();
    [-11, 10].forEach((x) => { c.fillStyle = '#121416'; c.beginPath(); c.arc(x, 20.2, 4.2, 0, 7); c.fill(); c.fillStyle = '#8f989c'; c.beginPath(); c.arc(x, 20.2, 1.9, 0, 7); c.fill(); c.fillStyle = '#2a2e31'; c.beginPath(); c.arc(x, 20.2, 0.7, 0, 7); c.fill(); });
    c.fillStyle = '#e8641d'; c.strokeStyle = '#3a1404'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(8, 0, 7, 17.6, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = shade(c, 2, 0, 14, 0, [[0, '#07080a'], [1, '#2a2f33']]); c.beginPath(); c.ellipse(8.3, 0, 5.6, 15.4, 0, 0, 7); c.fill();
  }
  // a: 날개 각도, on: 돌고 있는지, held: 들고 있을 때(바닥 그림자 없음)
  A.blower = (c, a, on, held) => {
    if (!held) { c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(1, 23, 20, 5, 0, 0, 7); c.fill(); } put(c, sheet('fan', 56, 56, fanBody), 56, 56); c.save(); c.translate(8.3, 0); c.scale(5.4 / 15, 1); c.beginPath(); c.arc(0, 0, 15, 0, 7); c.clip();
    if (on) { c.fillStyle = 'rgba(190,200,204,.3)'; c.beginPath(); c.arc(0, 0, 14.6, 0, 7); c.fill(); } for (let i = 0; i < 5; i++) { const q = a + i * Math.PI * 0.4; c.fillStyle = on ? 'rgba(200,209,212,.45)' : '#a4adb1'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 14, q, q + 0.62); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(16,18,20,.85)'; c.lineWidth = 0.8; [4.5, 8, 11.5].forEach((r) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }); c.fillStyle = '#d5dbdd'; c.beginPath(); c.arc(0, 0, 2.6, 0, 7); c.fill(); c.restore();
    if (on) { c.save(); c.strokeStyle = 'rgba(225,232,234,.5)'; c.lineWidth = 1.4; c.lineCap = 'round'; [-9, 0, 9].forEach((y, i) => { const u = (a / 26 * 1.9 + i * 0.37) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.8; c.beginPath(); c.moveTo(18 + u * 20, y); c.lineTo(27 + u * 20, y * 1.1); c.stroke(); }); c.restore(); } // 문 안으로 불어 넣는 바람
  };

  // 펌프차 방수구: 차 옆에 볼트로 박은 은색 판, 거기서 나온 관, 여닫는 붉은 손잡이, 귀가 달린 놋쇠 결합구, 호스를 문 조임 고리. 물이 나가는 쪽이 +x
  function outlet(c) {
    const tube = (x, w, h, l) => { c.fillStyle = shade(c, 0, -h, 0, h, l); c.beginPath(); c.roundRect(x, -h, w, h * 2, 0.9); c.fill(); c.strokeStyle = 'rgba(18,16,12,.8)'; c.lineWidth = 0.5; c.stroke(); };
    const STEEL = [[0, '#6e777c'], [0.25, '#eef2f3'], [0.55, '#a9b1b5'], [1, '#454c50']], BRASS = [[0, '#7d5a1b'], [0.25, '#f6dd92'], [0.55, '#c79a3d'], [1, '#5f4210']], RUB = [[0, '#17191b'], [0.3, '#4a4f53'], [1, '#0c0d0e']];
    tube(-13, 3.4, 9.6, STEEL); [-7.4, 7.4].forEach((y) => { c.fillStyle = '#50585c'; c.beginPath(); c.arc(-11.3, y, 1.15, 0, 7); c.fill(); c.fillStyle = '#e6ebec'; c.beginPath(); c.arc(-11.6, y - 0.3, 0.45, 0, 7); c.fill(); });
    tube(-9.6, 8, 5.2, STEEL);
    [-7.4, 7.4].forEach((y) => { c.fillStyle = shade(c, 0, y - 2, 0, y + 2, BRASS); c.beginPath(); c.roundRect(-0.6, y - 1.6, 4.4, 3.2, 1.2); c.fill(); c.strokeStyle = 'rgba(40,26,6,.85)'; c.lineWidth = 0.5; c.stroke(); }); tube(-1.8, 3.1, 7, BRASS); tube(1.7, 3.6, 7, BRASS); c.strokeStyle = 'rgba(60,40,8,.5)'; c.lineWidth = 0.35; for (let y = -5; y <= 5; y += 1.7) { c.beginPath(); c.moveTo(2.4, y); c.lineTo(4.7, y); c.stroke(); }
    tube(5.3, 6.6, 5, RUB); [6.8, 9.6].forEach((x) => tube(x, 1.1, 5.4, STEEL));
    c.strokeStyle = '#2a0c08'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-5.6, 0); c.lineTo(-6.6, -10.2); c.stroke(); c.strokeStyle = '#c5301f'; c.lineWidth = 2.3; c.stroke(); c.strokeStyle = 'rgba(255,190,175,.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-6.2, -1.5); c.lineTo(-7.1, -9.8); c.stroke(); c.fillStyle = '#d9dfe1'; c.beginPath(); c.arc(-5.6, 0, 1.9, 0, 7); c.fill(); c.strokeStyle = '#3b4246'; c.lineWidth = 0.5; c.stroke();
  }
  A.outlet = (c, x, y, a) => { const k = sheet('outlet', 32, 28, outlet); c.save(); c.translate(x + 3, y + 3.5); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(-12, -8, 24, 16, 3); c.fill(); c.restore(); c.save(); c.translate(x, y); c.rotate(a); put(c, k, 32, 28); c.restore(); };
})(globalThis.D = globalThis.D || {});
