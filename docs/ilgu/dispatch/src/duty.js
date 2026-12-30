// 소방서 안 두 가지 (2D판만). 복사해 오는 station.js, art.js는 그대로 두고 여기서 덧댄다
// 1) 지령: 벨, "화재출동, 화재출동", 지령서와 주소, 신고 전화 순서로 나온다. 2) 활동복: 방화복을 입기 전 차림
(function (D) {
  'use strict';
  // 장비실은 실제로 따로 없다: 차고와의 사이 벽을 걷어 한 칸으로 쓴다. 뒤쪽 창고 벽만 남긴다. 출동 스위치는 사무실 벽, 지령서PC 옆에 있다(2026-12-27, 사용자가 정함)
  // 벽 상자는 station.js의 부딪힘 계산과 같은 물건이라, 새로 만들지 않고 그 자리에서 크기만 바꾼다
  { const M = D.STATION, wall = (y0, y1) => M.walls.find(({ b }) => b[0] === 4.4 && b[1] === y0 && b[3] === y1).b, set = (b, y0, y1) => { b[1] = y0; b[3] = y1; }; set(wall(22.5, 29.5), 22.5, 26.1); { const b = wall(32, 36); M.walls = M.walls.filter((w) => w.b !== b); b.fill(-99); } /* 부딪힘 계산은 상자를 따로 쥐고 있어서 멀리 치운다 */ delete M.items.button; D.SWITCH = { x: 5.5, y: 39.12 }; /* 내가 누르지 않는다. 진압 4가 누른다(ready.js) */ M.gaps = M.gaps.filter((b) => b[0] !== 4.4); M.rooms.gear[0] = 4.4; }
  // 벨은 2.6초짜리(hear.js)라 1초 먼저 울리기 시작한다. 시계는 전처럼 0초부터 간다
  // 벨이 멎으면 상황실이 "화재출동, 화재출동"부터 부른다. 그 말이 끝날 때(3.3초쯤) 지령서가 뽑히고, 이어서 주소가 나온다. 신고 전화는 지령이 끝난 다음이다
  // 원래 규칙(station.js)은 신고 전화가 먼저이고 지령이 10.6초라, 그쪽 말은 걸러 내고 여기 시간표로 다시 낸다
  const CALL = D.CALLS = [[1.6, '상황실', '화재출동, 화재출동. 중앙로 12, 한빛빌딩 3층. 송현펌프, 구급차 출동.', 'radio'], [9.8, '신고자', '불났어요! 3층에서 연기가 막 나와요. 안에 사람이 있어요!', 'caller'], [15.5, '상황실', '다시 알립니다. 중앙로 12, 한빛빌딩 3층 화재. 구조대상자 있음.', 'radio']];
  // 지령서가 뜨면 뛰어가는 사람들이 한마디씩 한다. 소리 없이 말풍선으로만 뜨고 차례를 기다리지 않는다. [시간, 몇 번째 사람, 이름, 말(판마다 하나)]
  const CHAT = D.CHAT = [[4.1, 0, '팀장', ['출동이다!']], [5.9, 4, '진압 3', ['불꽃빌딩 3층입니다! 뛰어요!', '화재 출동입니다! 차고로!']], [7.7, 2, '진압 2', ['', '아 내가 왠지 오늘 조용하네 라는 말 하지 말라고 했지?'] /* 빈 말이 걸린 판에는 진압 4가 걸이 앞에서 옷을 입으며 말한다 (ready.js의 DRESS) */], [12.6, 4, '진압 3', ['내가 진짜 출동 걸릴줄 알았냐고!', '얼른 장비 착용하자!']], [16.6, 2, '진압 2', ['안에 사람이 있답니다! 서두르시죠!', '목소리가 엄청 급박해보여 이건 진짜 화재다!']]];
  // 하루에 세 번째 출동이면 다들 어이없어한다 (2026-12-28, 사용자가 정함)
  const THIRD = D.CHAT3 = [[4.1, 0, '팀장', ['오늘 세 번째다! 정신 바짝 차려!', '또 출동이다! 다들 힘내자!']], [5.9, 4, '진압 3', ['하루에 관내 화재가 3건이라니, 말도 안 돼!', '세 번째 출동이라고? 이게 말이 돼?']], [7.7, 2, '진압 2', ['오늘 무슨 날입니까? 벌써 세 번째입니다!', '아까 벗은 방화복이 아직 안 말랐는데!', '근무 서면서 하루 3건은 처음입니다!']], [12.6, 4, '진압 3', ['앉자마자 또 벨이야!', '공기용기 갈아 놓길 잘했네!']], [16.6, 2, '진압 2', ['이번에도 다 같이 무사히 돌아오시죠!', '안에 사람이 있답니다! 서두르시죠!']]];
  const mine = (e) => e.n === 'print' || e.n === 'alarm' || e.n === 'say' && (e.text === '출동 예고. 신고자 통화를 연결합니다.' || e.text === '화재다! 뛰어!' || CALL.some((c) => c[2] === e.text));
  const OUT = D.SHEET = { bell: -1, print: 3.3, ready: 4, x: 4.32, y: 39.62 }, OLD = 11.8, step0 = D.stepStation, it = D.STATION.items.sheet;
  // 할 일. 지령서 없이는 못 타지만(ready.js) 미리 강조하지 않는다. 실제로는 없어도 출동하므로, 타려고 할 때 팀장이 한마디 할 뿐이다(2026-12-27, 사용자가 정함)
  D.stationTodo = (S) => { const h = S.has; return [['해야 할 일', false, '', true], ['지령서 챙기기', !!h.sheet], ['방화복 하의, 방화신발 신기', !!h.pants], ['방화복 상의 입기', !!h.coat], ['헬멧 쓰기', !!h.helmet], ['운전석에 탑승하기', S.state !== 'walk']]; }; D.STATION.items.pants.name = '방화복 하의, 방화신발 신기'; D.STATION.items.door.name = '운전석에 탑승하기';
  D.sheetReady = (S) => S.t > OUT.ready;
  // 물건 곁에 서 있거나 E를 누르면 어디를 보고 있든 챙길 수 있다. station.js는 바라보는 것만 고르므로, 바라보는 것이 없을 때 가장 가까운 것 쪽을 본 셈 친다
  const still = (inp) => !!inp.use || !inp.go && !inp.side;
  function beside(S, inp) {
    if (S.state !== 'walk' || !still(inp) || S.t <= 0) return 0; const p = S.me, h = S.has, M = D.STATION.items, can = { sheet: S.t > OLD, pants: true, coat: h.pants, helmet: h.coat, door: h.helmet }, l = []; let seen = false;
    for (const id in M) { if (h[id] || !can[id]) continue; const dx = M[id].x - p.x, dy = M[id].y - p.y, d = Math.hypot(dx, dy); if (d > (id === 'door' ? 1.5 : 1.35)) continue; if (d < 0.3 || (dx * Math.cos(p.a) + dy * Math.sin(p.a)) / d > 0.62) seen = true; l.push([d - (id === S.target ? 1 : 0), Math.atan2(dy, dx) || 1e-9]); }
    return seen || !l.length ? 0 : l.sort((a, b) => a[0] - b[0])[0][1];
  }
  D.stepStation = function (S, inp, dt) {
    const before = S.t; if (S.pickChat === undefined) S.pickChat = Math.floor(Math.random() * 1000); const aim = beside(S, inp); if (!aim) step0(S, inp, dt); else { const p = S.me, a = p.a; p.a = aim; step0(S, Object.assign({}, inp, { go: 0, side: 0 }), dt); p.a = D.angle(a + D.angle(p.a - aim)); } S.ev = S.ev.filter((e) => !mine(e)); if (before < OUT.bell && S.t >= OUT.bell) S.ev.push({ n: 'alarm' }); (S.calls || CALL).forEach(([t, who, text, voice, more]) => { if (before < t && S.t >= t) S.ev.push(Object.assign({ n: 'say', who, text, voice }, more)); }); /* S.calls: 이 판의 현장에 맞춘 신고 (calls.js) */ (S.nth >= 2 ? THIRD : CHAT).forEach(([t, i, who, l], k) => { const text = l[(S.pickChat + k * 7) % l.length]; if (text && before < t && S.t >= t) S.ev.push({ n: 'chat', who, m: S.crew[i] || S.tank && S.tank[0] /* 4는 탱크차에 타는 진압 3 (ready.js) */, text }); }); if (before < OUT.print && S.t >= OUT.print) S.ev.push({ n: 'print' });
    if (S.state !== 'walk' || S.has.sheet || S.target || !D.sheetReady(S) || S.t > OLD) { S.early = 0; return; }
    const p = S.me, dx = it.x - p.x, dy = it.y - p.y, d = Math.hypot(dx, dy); if (d > 1.35 || (d > 0.3 && !still(inp) && (dx * Math.cos(p.a) + dy * Math.sin(p.a)) / d < 0.62)) { S.early = 0; return; }
    S.target = 'sheet'; if (!inp.use || !S.free) { S.early = 0; return; }
    if (!S.early) S.ev.push({ n: 'take', id: 'sheet' }); S.early = (S.early || 0) + dt; S.hold = S.early; if (S.early < it.hold) return;
    S.has.sheet = true; S.early = S.hold = 0; S.target = null; S.free = false; S.ev.push({ n: 'got', id: 'sheet' });
  };

  const A = globalThis.G && globalThis.G.art; if (!A || typeof document === 'undefined') return;
  // 활동복: 주황 윗옷에 검은 옷깃, 옆판, 소매 끝단, 왼팔 견장. 검은 바지와 구두, 금색 독수리가 붙은 검은 모자
  // 몸, 팔, 다리, 모자를 따로 그려서 뛸 때 팔다리가 엇갈려 움직인다. 1은 1cm이고 위쪽(-y)이 앞이다
  const INK = '#20130c', PI = Math.PI, lerp = D.lerp;
  const grad = (g, x0, y0, x1, y1, l) => { const q = g.createLinearGradient(x0, y0, x1, y1); l.forEach(([k, c]) => q.addColorStop(k, c)); return q; };
  const path = (g, d, fill, line, w) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = w || 1.3; g.stroke(p); } };
  const oval = (g, x, y, rx, ry, a, fill, line, w) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w || 1.3; g.stroke(); } };
  const tube = (g, pts, w, col, ink) => { const go = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(...pts[0]); pts.length > 3 ? g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]) : pts.length > 2 ? g.quadraticCurveTo(...pts[1], ...pts[2]) : g.lineTo(...pts[1]); g.stroke(); }; g.lineCap = 'round'; g.lineJoin = 'round'; go(w + 2.6, ink || INK); go(w, col); };
  let tee = false, wrap = false; // tee: 'jeans' 퇴근 차림, 'shirt' 샤워 뒤 티셔츠까지. wrap: 수건을 두름
  // f: 앞으로 나간 정도(-1~1). 뒤로 뻗은 다리는 몸 뒤로 길게 보이고, 앞으로 나간 다리는 몸에 가린다
  function leg(g, d, f, bunker, bare) { // bare: 신발을 벗은 양말 발
    const x = d * 8.6, y = 21 - f * 17, foot = y + 6; if (f < 0.55) oval(g, x + d * 0.8, foot + 3.5, 5, 8.2, d * 0.1, bare ? '#cfccc0' : bunker ? '#2a2724' : '#15161a', '#08080a', 1.2); if (f < 0.55) oval(g, x + d * 0.2, foot + 5.5, 2, 3.4, d * 0.1, 'rgba(255,255,255,.13)');
    tube(g, [[x * 0.9, 6], [x, y]], bunker ? 14 : 11.5, bunker ? '#8d7a50' : grad(g, x - 6, 0, x + 6, 0, tee === 'jeans' ? [[0, '#1f3350'], [0.45, '#3f618c'], [1, '#1b2d47']] : [[0, '#15161b'], [0.45, '#33353e'], [1, '#131418']]), bunker ? '#2e2614' : '#08080a'); if (bunker) { g.lineCap = 'butt'; g.strokeStyle = '#dcd84e'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 7.4, y + 1); g.lineTo(x + 7.4, y + 1); g.stroke(); g.strokeStyle = '#e3e5e0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 7.4, y + 1); g.lineTo(x + 7.4, y + 1); g.stroke(); }
  }
  // 앉은 다리: 허벅지가 앞으로 나오고 무릎 아래는 짧게 보인다
  function lap(g, d, bare) { oval(g, d * 9.5, -30, 4.8, 7.6, d * 0.12, bare ? '#cfccc0' : '#15161a', '#08080a', 1.2); tube(g, [[d * 8, 4], [d * 9.4, -23]], 12, '#2b2d35', '#08080a'); }
  // 퇴근할 때 입는 검은 119 티셔츠와 청바지 (dawn.js, 2026-12-28, 사용자가 정함)
  // f: 1이면 앞으로, -1이면 뒤로 흔든 팔. reach: 두 손을 앞으로 내민 정도
  function arm(g, d, f, reach) {
    const mix = (a, b, c) => { const v = f > 0 ? [lerp(a[0], b[0], f), lerp(a[1], b[1], f)] : [lerp(a[0], c[0], -f), lerp(a[1], c[1], -f)]; return v; }, E0 = mix([29.5, 7], [28, -7], [30.5, 17]), H0 = mix([26, -10], [16.5, -25], [30, 3]), E = [d * lerp(E0[0], 27, reach), lerp(E0[1], -9, reach)], H = [d * lerp(H0[0], 11, reach), lerp(H0[1], -30, reach)], sh = [d * 20.5, 0];
    const u = Math.atan2(H[1] - E[1], H[0] - E[0]), c = Math.cos(u), s = Math.sin(u);
    // 손: 손등과 엄지
    oval(g, H[0] + c * 3, H[1] + s * 3, 4.9, 3.9, u, '#e0ac88', INK, 1.2); oval(g, H[0] + c * 2.4 - d * -s * 3.4 * -1, H[1] + s * 2.4 - d * c * 3.4, 2.6, 1.6, u - d * 0.6, '#e0ac88', INK, 1); oval(g, H[0] + c * 3.6, H[1] + s * 3.6, 2.6, 1.7, u, '#eec1a0');
    if (tee) { const M = [lerp(sh[0], E[0], 0.75) + d * 2, lerp(sh[1], E[1], 0.4)]; tube(g, [sh, M, [E[0] + d * 0.6, E[1]], H], 8.4, '#e0ac88'); tube(g, [sh, M, [E[0], lerp(sh[1], E[1], wrap ? 0.6 : 0.85)]], wrap ? 13 : 12, wrap ? '#e4e1d6' : '#24262c', wrap ? '#6f6c62' : '#0a0a0c'); return; }
    tube(g, [E, H], 8.6, '#1a1b20'); // 검은 끝단이 소매 밑으로 나온다
    const W = [lerp(E[0], H[0], 0.72), lerp(E[1], H[1], 0.72)], col = grad(g, d * 17, 0, d * 34, 6, [[0, '#ef7a22'], [0.5, '#f58b34'], [1, '#c4530f']]); tube(g, [sh, [lerp(sh[0], E[0], 0.75) + d * 2, lerp(sh[1], E[1], 0.4)], [E[0] + d * 0.6, E[1]], W], 11.4, col);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(120,42,4,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(E[0] - d * 4.6, E[1] - 1.5); g.quadraticCurveTo(E[0] - d * 0.5, E[1] + 0.4, E[0] + d * 3.4, E[1] - 1.8); g.moveTo(E[0] - d * 4, E[1] + 2.6); g.lineTo(E[0] + d * 1.6, E[1] + 2.2); g.stroke();
    if (d < 0) { const X = lerp(sh[0], E[0], 0.62) + d * 1.6, Y = lerp(sh[1], E[1], 0.5) + 0.6; g.save(); g.translate(X, Y); g.fillStyle = '#d9dde0'; g.strokeStyle = '#1c2333'; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 3.1 : 4.1, q = i * PI / 8; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); g.fill(); g.stroke(); oval(g, 0, 0, 2.2, 2.2, 0, '#27365c'); oval(g, 0, 0, 0.9, 0.9, 0, '#d8402a'); g.restore(); }
  }
  function body(g, bunker) {
    if (wrap) { path(g, 'M-10-9C-18-10-26-7-27-1C-28 8-24 16-22.5 25C-21 30-14 32 0 32S21 30 22.5 25C24 16 28 8 27-1C26-7 18-10 10-9Z', grad(g, 0, -10, 0, 32, [[0, '#f7f5ee'], [0.5, '#e6e3d9'], [1, '#c3bfb2']]), '#6f6c62', 1.4); path(g, 'M-20 24C-9 28 9 28 20 24', null, '#5f8fb4', 2.2); path(g, 'M-15-3C-12 6-13 15-11 21M13-2C10 7 12 14 9 21M-2 4C-1 11-3 16-1 21', null, 'rgba(110,105,92,.38)', 1.1); return; }
    if (tee) { path(g, 'M-9-9C-16-9-23-7-25-1C-26 6-20 13-18.5 23C-18 27-14 28.5 0 28.5S18 27 18.5 23C20 13 26 6 25-1C23-7 16-9 9-9Z', grad(g, 0, -10, 0, 29, [[0, '#3a3d45'], [0.4, '#26282e'], [1, '#15161a']]), '#0a0a0c', 1.6); path(g, 'M-15 17C-11 20.6-7 22-2 22.2M15 21C11 23.4 8 24.2 5 24', null, 'rgba(255,255,255,.12)', 1.2); g.save(); g.font = 'italic 900 15px Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff7a1f'; g.fillText('119', -0.5, 15); g.restore(); return; }
    path(g, 'M-9-9C-16-9-23-7-25-1C-26 6-20 13-18.5 23C-18 27-14 28.5 0 28.5S18 27 18.5 23C20 13 26 6 25-1C23-7 16-9 9-9Z', grad(g, 0, -10, 0, 29, [[0, '#f79642'], [0.35, '#ee7a22'], [0.8, '#d4600f'], [1, '#a9470a']]), INK, 1.6);
    [-1, 1].forEach((d) => { g.save(); g.scale(d, 1);
      path(g, 'M24.6 3C19 6 14.5 12 15 19C15.2 23 15.6 26 16 27.4C17.6 26.6 18.3 25.4 18.5 23C20 14 25 9 24.6 3Z', grad(g, 14, 0, 25, 0, [[0, '#2c2e36'], [0.5, '#1b1c21'], [1, '#0f1013']]), '#0b0b0e', 0.8); // 옆판
      path(g, 'M10-9C13-5 18-2 24.6 3', null, 'rgba(20,16,14,.85)', 1.3); // 어깨에서 겨드랑이로 내려가는 검은 줄
      g.restore(); });
    path(g, 'M-17-3C-12-1-8 .4-3 .8M17 1C13 2.6 10 3.2 7 3M-15 17C-11 20.6-7 22-2 22.2M15 21C11 23.4 8 24.2 5 24', null, 'rgba(126,44,4,.42)', 1.2); path(g, 'M-16-1.6C-12 .4-8 1.8-4 2.2M-14.4 18.8C-11 22-8 23.4-4 23.8', null, 'rgba(255,200,140,.38)', 1);
    oval(g, -5, 9, 9, 8, 0, 'rgba(255,190,120,.13)'); path(g, 'M-15 26.4C-6 28 6 28 15 26.4', null, 'rgba(60,20,2,.55)', 0.9);
    if (bunker) { [-1, 1].forEach((d) => tube(g, [[d * 9.5, -7], [d * 7, 10], [d * 10.5, 26]], 3.6, '#7d2219', '#2a0b08')); path(g, 'M-19.5 21C-10 25 10 25 19.5 21L19 29C10 32 -10 32 -19 29Z', '#8d7a50', '#2e2614', 1.4); }
  }
  A.dutyHead = function (g, cap) { // 목, 옷깃, 귀, 뒷머리. cap이면 모자
    oval(g, 0, -5.4, 11.4, 8.6, 0, '#15161a', '#08080a', 1.2); oval(g, 0, -6.6, 8.8, 6.6, 0, '#c98f6c'); path(g, 'M-9.6-1.8C-5 1.6 5 1.6 9.6-1.8', null, 'rgba(255,255,255,.18)', 0.9);
    [-1, 1].forEach((d) => oval(g, d * 11.2, -12, 2.2, 3.5, d * 0.25, '#e0ac88', INK, 1)); if (!cap) oval(g, 0, -17.2, 9.4, 8.4, 0, '#231d1a', '#090706', 1.2); /* 앞머리. 전에는 이마 살색이 튀어나와 앞대머리처럼 보였다 (2026-12-28) */
    oval(g, 0, -11.6, 11, 11.8, 0, grad(g, -8, -22, 6, 0, [[0, '#3b322d'], [0.5, '#1f1a18'], [1, '#100d0c']]), '#090706', 1.2); g.strokeStyle = 'rgba(255,235,215,.13)'; g.lineWidth = 0.8; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 0.7, -13); g.quadraticCurveTo(i * 1.9, -7, i * 2, -1.8); g.stroke(); }
    if (!cap) { g.strokeStyle = 'rgba(255,235,215,.16)'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 0.8, -13.5); g.quadraticCurveTo(i * 2, -19, i * 2.3, -24); g.stroke(); } return; }
    path(g, 'M-10.4-20C-11-28.5-6.5-33.6 0-33.6S11-28.5 10.4-20C6-24 -6-24 -10.4-20Z', grad(g, 0, -34, 0, -20, [[0, '#43454e'], [0.45, '#25262c'], [1, '#0c0d10']]), '#060608', 1.4); path(g, 'M-8.6-23.6C-8.4-28.6-5-31.6 0-31.6S8.4-28.6 8.6-23.6', null, 'rgba(255,255,255,.17)', 0.7); // 챙과 박음질
    const q = g.createRadialGradient(-3.5, -18, 1, 0, -13.5, 13); q.addColorStop(0, '#50525c'); q.addColorStop(0.5, '#2a2b31'); q.addColorStop(1, '#101114'); path(g, 'M-11.6-13C-12-20.6-7-25.6 0-25.6S12-20.6 11.6-13C11.4-7.4 7-3.6 0-3.6S-11.4-7.4-11.6-13Z', q, '#060608', 1.4);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.8; [[0, -25], [9.8, -19.4], [10.4, -9], [0, -4], [-10.4, -9], [-9.8, -19.4]].forEach(([x, y]) => { g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(x * 0.6, -14 + (y + 14) * 0.45, x, y); g.stroke(); }); oval(g, 0, -14, 1.3, 1.3, 0, '#4b4d56', '#08080a', 0.6);
    path(g, 'M0-24.6C1-23.8 1.5-23.2 1.6-22.4C3.4-23.6 5.6-23.8 7.4-23C6-22 4.6-20.6 2.2-20.4L1.2-18.4H-1.2L-2.2-20.4C-4.6-20.6-6-22-7.4-23C-5.6-23.8-3.4-23.6-1.6-22.4C-1.5-23.2-1-23.8 0-24.6Z', grad(g, 0, -25, 0, -18, [[0, '#ffe08a'], [0.55, '#e2ab33'], [1, '#a5761a']]), '#5b3f0a', 0.6); // 금색 표지
  };
  const KG = 0.0118; // 1cm를 화면 자로. 방화복 입은 대원과 덩치가 맞게 조금 키웠다
  // k: 0 활동복, 1 방화복 바지까지 입음. reach: 물건에 손을 뻗은 정도(0~1). white: 모자 대신 흰 헬멧(구급대)
  A.duty = function (g, o, moving, k, reach, white) {
    wrap = o.wear === 'towel' || o.wear === 'pants'; tee = o.tee ? 'jeans' : wrap || o.wear === 'shirt' ? 'shirt' : false; const ph = (o.step || 0) * PI, s = moving ? Math.sin(ph) : 0, w = Math.abs(s), R = reach || 0; g.save(); g.translate(o.x, o.y); g.scale(KG, KG); oval(g, 6, 9, 29, 25, 0, 'rgba(0,0,0,.34)'); g.rotate(o.a + PI / 2); g.translate(0, -4); if (moving) g.translate(0, -w * 1.4);
    if (o.wear !== 'towel') [-1, 1].forEach((d) => o.pose === 'sit' ? lap(g, d, o.bare) : leg(g, d, moving ? s * d : d * 0.12 - 0.1, k === 1, o.bare)); g.rotate(s * 0.09); [-1, 1].forEach((d) => arm(g, d, moving ? -s * d : 0, o.hands ? o.hands[d < 0 ? 0 : 1] : R)); body(g, k === 1); g.rotate(-s * 0.09); A.dutyHead(g, !white && !tee && o.wear !== 'coat'); tee = wrap = false; if (white) A.whiteHat(g, 0, -13, 27, -PI / 2); g.restore();
  };
  A.bareHead = function (g, o) { g.save(); g.translate(o.x, o.y); g.rotate(o.a + PI / 2); g.scale(KG, KG); g.translate(0, 9); A.dutyHead(g, false); g.restore(); };
})(globalThis.D = globalThis.D || {});
