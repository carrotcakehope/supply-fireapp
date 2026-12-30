// 소방차 내구도. 100에서 시작해 부딪히거나 방지턱을 세게 넘을 때마다 깎인다. 다친 자리마다 색이 초록, 노랑, 주황, 빨강으로 바뀐다
// 0이 되면 차가 퍼져서 굴러가다 서고 출동 실패다. 규칙은 trip.js가 부른다
(function (D) {
  'use strict';
  const T = D.TRUCK, NAME = { front: '앞범퍼', fl: '왼쪽 앞', fr: '오른쪽 앞', ml: '왼쪽 옆', mr: '오른쪽 옆', rl: '왼쪽 뒤', rr: '오른쪽 뒤', back: '뒤범퍼', under: '차 바닥' }, COLOR = ['#4fae62', '#e3c43a', '#ea8427', '#d8301f'], WORD = ['', '긁힘', '찌그러짐', '완전히 부서짐'];
  D.newBody = () => ({ hp: 100, z: Object.keys(NAME).reduce((a, k) => { a[k] = 0; return a; }, {}), last: '', at: -9, sub: 0, dead: 0 });
  D.bodyLevel = (v) => (v < 3 ? 0 : v < 14 ? 1 : v < 30 ? 2 : 3);
  // 세기: 부딪힌 빠르기(km/h)에 따라 깎이는 값. 살짝 스치면 2~4, 시속 20이면 15쯤, 시속 50이면 40쯤
  D.bodyCost = (k) => (k < 8 ? 2 + k * 0.25 : k < 24 ? 5 + (k - 8) * 0.8 : 18 + (k - 24) * 0.9);

  // 닿은 물건(poly)이 차의 어느 자리에 있는지
  D.bodyZone = function (t, poly) {
    const c = Math.cos(t.a), s = Math.sin(t.a), half = T.width / 2, nose = T.base + T.front, near = (px, py) => { let best = 1e9, inside = true; for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], ex = bx - ax, ey = by - ay, k = D.clamp(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1); best = Math.min(best, Math.hypot(px - ax - ex * k, py - ay - ey * k)); if (ex * (py - ay) - ey * (px - ax) < 0) inside = false; } return inside ? -best : best; };
    let id = 'front', bd = 1e9; const spot = (u, v, k) => { const d = near(t.x + u * c - v * s, t.y + u * s + v * c); if (d < bd - 0.01) { bd = d; id = k; } }, long = nose + T.rear;
    for (const v of [0, -0.45, 0.45, -0.8, 0.8]) { spot(nose, v * half, 'front'); spot(-T.rear, v * half, 'back'); } for (let i = 0; i <= 18; i++) { const u = nose - long * i / 18, r = i < 6 ? 'f' : i < 13 ? 'm' : 'r'; spot(u, -half, r + 'l'); spot(u, half, r + 'r'); }
    return id;
  };

  // 깎기. what은 화면에 뜰 자리
  D.hurt = function (G, id, n) {
    const B = G.body; if (!B || B.dead || n <= 0) return; B.z[id] += n; B.hp = Math.max(0, B.hp - n); B.sub = (G.time - B.at < 0.9 && B.last === id ? B.sub : 0) + n; B.last = id; B.at = G.time;
    if (B.hp <= 0) { B.dead = 0.001; G.ev.push({ n: 'say', who: '조수석', text: '차가 퍼졌다! 더는 못 가겠다!', voice: 'mate' }); }
    else if (B.hp < 35 && !B.told) { B.told = true; G.ev.push({ n: 'say', who: '조수석', text: '차가 많이 상했다. 더 부딪치면 퍼지겠어!', voice: 'mate' }); }
  };
  // 퍼진 뒤의 흐름(초): 굴러가다 STOP에 서고, SHOW에 안내가 뜨고, END에 끝난다. 전에는 2.6초 만에 실패 창이 떠서 왜 끝났는지 알기 어려웠다 (2026-12-30, 사용자가 정함)
  D.BROKE = { stop: 2.6, show: 1.8, end: 5.6 };
  // 퍼지거나 실패로 끝난 뒤에는 차가 퍼졌다는 말만 한다. 길이 막혔으니 사이렌을 울리라는 말이 실패 창 위로 나왔다 (2026-12-30, 사용자가 찾음)
  D.stillSay = (G, e) => (G.body && G.body.dead ? /차가 퍼졌다/.test(e.text) : G.state !== 'fail');
  // 전조등이 꺼져 가는 정도(1~0). 불빛이 남아 있으면 앞에서 나는 연기가 빛처럼 보인다
  D.lampLeft = (G) => { const d = G && G.body ? G.body.dead : 0; return !d ? 1 : D.clamp(1 - (d - 0.7) / 1.5, 0, 1) * (Math.sin(d * 33) > -0.5 ? 1 : 0.4); };
  // 엔진이 꺼져 가는 정도(1~0). 털털거리다 멎는다
  D.engineLeft = (G) => { const d = G && G.body ? G.body.dead : 0; return !d ? 1 : D.clamp(1 - (d - 0.5) / 2, 0, 1) * (Math.sin(d * 21) > -0.2 ? 1 : 0.25); };
  // 연기: 얼마 안 남으면 앞에서 새고, 퍼지면 뭉게뭉게 난다 (0~1)
  D.bodySmoke = (G) => { const B = G.body; return !B ? 0 : B.dead ? 1 : B.hp < 35 ? 0.25 + (35 - B.hp) / 35 * 0.4 : 0; };
  D.bodyWord = function (B) { let k = '', m = 2.99; for (const id in B.z) if (B.z[id] > m) { m = B.z[id]; k = id; } return k ? `${NAME[k]} ${WORD[D.bodyLevel(m)]}` : '멀쩡함'; };

  // 위에서 내려다본 소방차 선 그림. 게임 속 소방차(car_pumper) 그림과 같은 배치이고 앞이 오른쪽이다. 멀쩡하면 흰 선뿐이고,
  // 다친 자리는 색이 들면서 테두리가 안으로 찌그러지고 금이 간다. 차 바닥(방지턱)은 바퀴와 차축으로 보여 준다
  const flip = (l) => l.map(([x, y]) => [x, 496 - y]).reverse(), TOP = { rl: [[20, 108], [48, 108], [95, 102], [270, 102]], ml: [[270, 102], [478, 102]], fl: [[478, 102], [520, 99], [690, 100], [735, 112]] };
  const EDGE = [['rl', TOP.rl], ['ml', TOP.ml], ['fl', TOP.fl], ['front', [[735, 112], [758, 142], [772, 192], [776, 248], [772, 304], [758, 354], [735, 384]]], ['fr', flip(TOP.fl)], ['mr', flip(TOP.ml)], ['rr', flip(TOP.rl)], ['back', [[20, 388], [20, 108]]]], DENT = [0, 3, 13, 27], rough = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
  // 테두리 한 토막을 잘게 나눠 다친 만큼 안으로 민다. 양 끝은 옆 토막과 이어지게 그대로 둔다
  function edge(l, lv, no) {
    const seg = []; let all = 0; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); seg.push(d); all += d; } if (!lv) return l; const out = []; let past = 0;
    for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], n = Math.max(1, Math.round(seg[i - 1] / 17)), nx = -(by - ay) / seg[i - 1], ny = (bx - ax) / seg[i - 1]; for (let q = 0; q < n; q++) { const u = (past + seg[i - 1] * q / n) / all, k = DENT[lv] * Math.min(1, Math.sin(u * Math.PI) * 1.5) * (0.35 + 0.65 * rough(no * 31 + out.length)); out.push([ax + (bx - ax) * q / n + nx * k, ay + (by - ay) * q / n + ny * k]); } past += seg[i - 1]; } out.push(l[l.length - 1]); return out;
  }
  D.drawBody = function (cv, G) {
    const g = cv.getContext('2d'), B = G.body, age = G.time - B.at, LINE = '#ece7d9', DIM = 'rgba(214,208,192,.5)', level = (id) => D.bodyLevel(B.z[id]), fresh = (id) => id === B.last && age < 1.2 && Math.sin(age * 22) > 0, col = (id) => (fresh(id) ? '#ffffff' : level(id) ? COLOR[level(id)] : LINE);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const k = cv.width / 836; g.setTransform(k, 0, 0, k, -6 * k, cv.height / 2 - 248 * k); g.lineJoin = g.lineCap = 'round';
    const pen = (c, w) => { g.strokeStyle = c; g.lineWidth = w; }, path = (l, first) => l.forEach(([x, y], i) => (first && !i ? g.moveTo(x, y) : g.lineTo(x, y))), line = (...l) => { g.beginPath(); path(l, true); g.stroke(); }, rect = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); }, ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
    // 전조등 불빛. 어느 쪽이 앞인지 한눈에 보인다
    for (const y of [140, 356]) { const q = g.createLinearGradient(770, 0, 842, 0); q.addColorStop(0, B.dead ? 'rgba(255,240,190,0)' : 'rgba(255,240,190,.6)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(764, y - 13); g.lineTo(842, y - 40); g.lineTo(842, y + 40); g.lineTo(764, y + 13); g.fill(); }
    // 바퀴와 차축
    const ul = level('under'), uc = col('under'), tilt = [0, 0, 5, 11][ul]; for (const [x, a] of [[165, 1], [560, -1]]) for (const y of [84, 380]) { g.save(); g.translate(x + 57, y + 16); g.rotate(tilt * a * (y < 200 ? 1 : -1) * Math.PI / 180); pen(ul || fresh('under') ? uc : LINE, 5); rect(-57, -20, 114, 40, 12, '#101214'); g.lineWidth = 3; for (let i = -38; i <= 38; i += 19) line([i, y < 200 ? -18 : 18], [i, y < 200 ? -8 : 8]); g.restore(); }
    // 차체
    const E = EDGE.map(([id, l], i) => [id, edge(l, level(id), i + 1)]); g.beginPath(); E.forEach(([, l], i) => path(l, !i)); g.closePath(); g.fillStyle = '#1b2025'; g.fill(); g.save(); g.clip();
    // 다친 자리의 색: 테두리에서 안쪽으로 옅어진다
    const wash = (id, x, y, w, h, x0, y0, x1, y1) => { if (!level(id) && !fresh(id)) return; const q = g.createLinearGradient(x0, y0, x1, y1), c = col(id), a = fresh(id) ? 0.85 : [0, 0.45, 0.75, 0.95][level(id)]; q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    [['rl', 20, 250], ['ml', 270, 208], ['fl', 478, 265]].forEach(([id, x, w]) => { wash(id, x, 95, w, 150, 0, 100, 0, 240); wash(id[0] + 'r', x, 251, w, 150, 0, 396, 0, 256); }); wash('front', 610, 95, 170, 306, 776, 0, 640, 0); wash('back', 15, 95, 140, 306, 18, 0, 140, 0);
    // 속 그림: 운전실, 경광등, 지붕, 사다리, 감긴 호스, 펌프
    pen(DIM, 3.4); line([48, 100], [48, 396]); line([95, 100], [95, 396]); rect(54, 180, 28, 128, 4); line([478, 100], [478, 396]); rect(512, 122, 206, 252, 20); g.beginPath(); g.moveTo(726, 116); g.quadraticCurveTo(752, 248, 726, 380); g.stroke(); line([536, 100], [546, 116], [606, 116], [616, 100]); line([536, 396], [546, 380], [606, 380], [616, 396]); rect(584, 200, 66, 96, 12); for (const y of [150, 174, 322, 346]) line([534, y], [662, y]);
    for (let i = 0; i < 5; i++) ring(275, 192, 64 - i * 13); line([222, 156], [176, 146]); line([270, 256], [208, 256]); line([322, 150], [352, 138]); rect(404, 196, 54, 62, 6); line([431, 196], [431, 152]); line([396, 152], [466, 152]); line([374, 124], [374, 264]); pen('rgba(226,220,204,.72)', 4); line([120, 298], [506, 298]); line([120, 354], [506, 354]); for (let x = 146; x < 500; x += 39) line([x, 298], [x, 354]);
    const lamp = (y, c) => { g.fillStyle = c; g.fillRect(679, y, 36, 66); }; lamp(150, '#3563c8'); lamp(216, '#d9dcd8'); lamp(282, '#c8372a'); pen(LINE, 4); rect(678, 149, 38, 200, 8);
    // 금: 찌그러지면 두 줄, 부서지면 다섯 줄
    const crack = (id, x, y, dx, dy, span) => { const lv = level(id); if (lv < 2) return; const n = lv === 2 ? 2 : 5; pen('rgba(12,13,15,.9)', 5); for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * span, l = [[x + (dx ? 0 : o), y + (dy ? 0 : o)]]; for (let q = 1; q < 4; q++) { const j = (rough(i * 7 + q + x) - 0.5) * 34; l.push([l[0][0] + dx * q * 24 + (dx ? 0 : j), l[0][1] + dy * q * 24 + (dy ? 0 : j)]); } line(...l); } };
    [['rl', 150], ['ml', 374], ['fl', 605]].forEach(([id, x]) => { crack(id, x, 104, 0, 1, 190); crack(id[0] + 'r', x, 392, 0, -1, 190); }); crack('front', 772, 248, -1, 0, 230); crack('back', 22, 248, 1, 0, 230); g.restore();
    // 차축은 바닥이 다쳤을 때만 차체 위로 비쳐 보인다
    if (ul || fresh('under')) { pen(uc, 7); g.setLineDash([16, 13]); for (const x of [222, 617]) line([x, 112], [x, 384]); line([222, 248], [617, 248]); g.setLineDash([]); }
    // 옆거울과 바깥 테두리
    pen(LINE, 4); for (const m of [1, -1]) { const y = (v) => 248 + (v - 248) * m; line([722, y(110)], [716, y(88)], [700, y(84)]); g.beginPath(); g.roundRect(672, Math.min(y(72), y(94)), 38, 22, 6); g.fillStyle = '#1b2025'; g.fill(); g.stroke(); }
    E.forEach(([id, l]) => { const hurt = level(id) || fresh(id); if (!hurt) { pen(LINE, 6); line(...l); } }); E.forEach(([id, l]) => { if (level(id) || fresh(id)) { pen(col(id), 11); line(...l); } });
  };
  // 화면 글자 갱신
  D.showBody = function (G) {
    const $ = (i) => document.getElementById(i), B = G.body, box = $('hull'); if (!B || !box) return; const age = G.time - B.at, hot = age < 1.2, key = [Math.ceil(B.hp), B.last, hot ? Math.floor(age * 14) : 'x', B.dead ? 1 : 0].join(); if (box.dataset.k === key) return; box.dataset.k = key;
    const hp = Math.ceil(B.hp), lv = hp > 75 ? 0 : hp > 50 ? 1 : hp > 25 ? 2 : 3; $('hullHp').textContent = hp; $('hullHp').style.color = hp > 75 ? '' : COLOR[lv]; $('hullFill').style.width = hp + '%'; $('hullFill').style.background = COLOR[lv];
    $('hullAt').textContent = B.dead ? '퍼짐. 움직일 수 없음' : hot && B.sub >= 0.5 ? `${NAME[B.last]} -${Math.max(1, Math.round(B.sub))}` : D.bodyWord(B); box.className = hot ? 'hot' : ''; D.drawBody($('hullMap'), G);
  };
})(globalThis.D = globalThis.D || {});
