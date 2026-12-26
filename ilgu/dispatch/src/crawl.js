// 기어가는 소방관: 경종 게임 그림에서 헬멧과 등, 두 팔, 바지와 장화를 잘라 네발로 기는 몸을 만든다. 서 있는 그림에 다리만 덧그리면 허리에서 막대가 튀어나와 보인다
// 무릎은 엉덩이 밑에 있고 정강이와 장화가 뒤로 눕는다. 왼손과 오른무릎, 오른손과 왼무릎이 같이 나간다
(function (A) {
  'use strict';
  // k: 화면 배율(px), ax: 몸 가운데, cut: 헬멧과 등을 가르는 줄, hem: 윗옷 끝, wide: 등 너비, head: 헬멧 타원, arm: 팔을 따로 움직일 수 있는 그림인지
  const CFG = { crewfree: { k: 37 / 151, ax: 75.5, cut: 92, hem: 187, wide: 47, head: [76, 74, 30, 41], arm: 46, y0: 110 }, crew1: { k: 45 / 129, ax: 64.5, cut: 82, hem: 139, wide: 36, head: [64, 65, 22, 31], arm: 0, y0: 78 }, crew0: { k: 34 / 90, ax: 45, cut: 84, hem: 139, wide: 36, head: [45, 66, 21, 30], arm: 0, y0: 78 } }, LONG = 1.22, Q = 3, made = {};
  const sheet = (w, h, draw) => { const e = A.canvas(Math.ceil(w), Math.ceil(h)); draw(e.getContext('2d')); return e; };
  // 바지와 장화 한 짝: crewfree 그림의 뒤로 뺀 다리를 길게 편다
  function leg() { return made.leg || (made.leg = sheet(44 * Q, 96 * Q, (g) => { g.scale(Q, Q); g.imageSmoothingQuality = 'high'; g.beginPath(); g.moveTo(4, 0); g.lineTo(40, 0); g.lineTo(40, 96); g.lineTo(4, 96); g.closePath(); g.clip(); g.drawImage(A.img.crewfree, 87, 168, 38, 52, 3, 0, 38, 92); })); }
  function parts(n, who) {
    const key = n + (who || ''); if (made[key]) return made[key]; const im = A.hat(n, who), f = CFG[n], w = im.width, h = im.height, q = 2, L = Math.ceil(f.cut + (h - f.cut) * LONG);
    const back = (g) => { g.beginPath(); g.moveTo(f.ax - f.wide, f.cut - 14); g.lineTo(f.ax + f.wide, f.cut - 14); g.lineTo(f.ax + f.wide, f.hem - 30); g.quadraticCurveTo(f.ax + f.wide * 0.7, f.hem - 20, f.ax + 14, f.hem - 14); g.lineTo(f.ax + 13, f.hem); g.lineTo(f.ax - 13, f.hem); g.lineTo(f.ax - 14, f.hem - 14); g.quadraticCurveTo(f.ax - f.wide * 0.7, f.hem - 20, f.ax - f.wide, f.hem - 30); g.closePath(); };
    const top = (g, d) => { g.beginPath(); if (!d) g.rect(0, 0, w, f.cut + 30); else if (d < 0) { g.moveTo(0, 0); g.lineTo(f.arm + 4, 0); g.lineTo(f.arm, 60); g.lineTo(f.arm + 8, f.cut + 12); g.lineTo(26, f.cut + 34); g.lineTo(0, f.cut + 30); } else { g.moveTo(w, 0); g.lineTo(w - f.arm - 4, 0); g.lineTo(w - f.arm, 60); g.lineTo(w - f.arm - 8, f.cut + 12); g.lineTo(w - 26, f.cut + 34); g.lineTo(w, f.cut + 30); } g.closePath(); g.clip(); g.drawImage(im, 0, 0); };
    const make = (d) => sheet(w * q, L * q, d2 => { d2.scale(q, q); d2.imageSmoothingQuality = 'high'; d(d2); });
    return (made[key] = { f, w, L, arms: f.arm ? [-1, 1].map((d) => make((g) => top(g, d))) : [make((g) => top(g, 0))], body: make((g) => { g.save(); g.translate(0, f.cut); g.scale(1, LONG); g.translate(0, -f.cut); back(g); g.clip(); g.drawImage(im, 0, 0); g.restore(); g.save(); g.beginPath(); g.ellipse(f.head[0], f.head[1], f.head[2], f.head[3], 0, 0, 7); g.clip(); g.drawImage(im, 0, 0); g.restore(); }) });
  }
  // 원점이 몸 가운데, 위가 앞이다. s는 걸음(-1~1)
  A.crawler = function (c, n, s, moving, who) {
    if (!A.img[n] || !A.img.crewfree) return false; const p = parts(n, who), f = p.f, k = f.k, u = CFG.crewfree.k, m = moving ? s : 0.3, hem = (f.cut + (f.hem - 22 - f.cut) * LONG - f.y0) * k; c.save(); c.imageSmoothingQuality = 'high'; c.rotate(moving ? s * 0.05 : 0);
    [-1, 1].forEach((d) => { const g = leg(), fwd = m * d * 4; c.save(); c.translate(d * 6.6, hem - 7 - fwd); c.rotate(-d * (0.1 + (fwd > 0 ? fwd * 0.02 : 0))); c.scale(-d, 1); c.drawImage(g, -22 * u, 0, 44 * u, 96 * u); c.restore(); });
    p.arms.forEach((g, i) => { const d = p.arms.length > 1 ? (i ? 1 : -1) : 0; c.drawImage(g, -f.ax * k, -f.y0 * k + m * d * 3.4, p.w * k, p.L * k); }); c.drawImage(p.body, -f.ax * k, -f.y0 * k, p.w * k, p.L * k); c.restore(); return true;
  };
})(globalThis.G.art);
