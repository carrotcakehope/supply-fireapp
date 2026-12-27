// 사람을 옮기는 대원: 두 팔을 앞으로 뻗은 그림(crewfree)에서 몸과 팔을 떼어 관절처럼 움직인다
// 앞사람은 팔을 뒤로 돌려 어깨와 겨드랑이를 받치고, 뒷사람은 팔을 모아 두 다리를 든다. 덧그린 팔이 아니라 원래 그림의 팔이라 소매와 장갑이 그대로다
(function (A) {
  'use strict';
  const K = 37 / 151, AX = 75.5, CY = 109, Q = 3, SX = 30, SY = 103, made = {}; // K: 화면 배율, AX, CY: 몸 가운데, SX, SY: 왼쪽 어깨 관절
  const hand = (g) => { g.moveTo(-9, -9); g.lineTo(62, -9); g.lineTo(60, 26); g.lineTo(47, 48); g.lineTo(44, 84); }; // 손끝에서 위팔까지의 안쪽 선
  const cut = (g) => { g.beginPath(); hand(g); g.lineTo(34, 104); g.lineTo(17, 119); g.lineTo(-9, 112); g.closePath(); }, limb = (g) => { g.beginPath(); hand(g); g.arc(SX, SY, 21, -0.6, Math.PI + 0.35); g.lineTo(-9, 84); g.closePath(); };
  function parts(who) {
    const im = A.hat('crewfree', who); if (!im) return null; if (made[who] && made[who].im === im) return made[who]; const w = im.width, h = im.height, sheet = (draw) => { const e = A.canvas(w * Q, h * Q), g = e.getContext('2d'); g.scale(Q, Q); g.imageSmoothingQuality = 'high'; draw(g); return e; }, flip = (g) => { g.translate(AX * 2, 0); g.scale(-1, 1); };
    return (made[who] = { im, w, h, arm: [-1, 1].map((d) => sheet((g) => { g.save(); if (d > 0) flip(g); limb(g); g.restore(); g.clip(); g.drawImage(im, 0, 0); if (d > 0) flip(g); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(38,28,18,.85)'; g.lineWidth = 3.4; g.beginPath(); g.arc(SX, SY, 21, 0.9, Math.PI + 0.35); g.stroke(); })), body: sheet((g) => { g.drawImage(im, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; cut(g); g.fill(); flip(g); cut(g); g.fill(); }) });
  }
  // 원점이 몸 가운데, 위가 앞이다. back: 팔을 뒤로, turn: 든 사람 쪽으로 팔이 돌아간 각, layer: 'body' 또는 'arm'
  A.bearer = function (c, who, back, turn, layer) {
    const p = parts(who); if (!p) return false; const put = (e) => A.blit(c, e, 0, 0, p.w, p.h); c.save(); c.imageSmoothingQuality = 'high'; c.scale(K, K); c.translate(-AX, -CY);
    if (layer === 'body') put(p.body); else p.arm.forEach((e, i) => { const d = i ? 1 : -1, sx = AX + d * (AX - SX); c.save(); c.translate(AX, CY); c.rotate(turn || 0); c.translate(-AX, -CY); c.translate(sx, SY); if (back) { c.rotate(d * 0.05); c.scale(1, -1.3); } else c.rotate(-d * 0.2); c.translate(-sx, -SY); put(e); c.restore(); });
    c.restore(); return true;
  };
  // 도움 부르기: 두 팔을 크게 흔들거나(far가 아니면), 한 손으로 어깨 무전기를 쥔다. t: 시작한 뒤 지난 초, len: 몸짓 길이
  A.waver = function (c, who, t, len, far) {
    const p = parts(who); if (!p) return false; const k = Math.min(1, t / 0.18, (len - t) / 0.25), put = (e) => A.blit(c, e, 0, 0, p.w, p.h); c.save(); c.imageSmoothingQuality = 'high'; c.scale(K, K); c.translate(-AX, -CY); put(p.body);
    p.arm.forEach((e, i) => { const d = i ? 1 : -1, sx = AX + d * (AX - SX); c.save(); c.translate(sx, SY); if (far) { if (i) { c.rotate(-0.75 * k); c.scale(1, 1 - 0.42 * k); } } else { c.rotate(d * (0.3 + 0.5 * Math.sin(t * 13)) * k); c.scale(1, 1 + 0.18 * k); } c.translate(-sx, -SY); put(e); c.restore(); }); c.restore(); return true;
  };
})(globalThis.G.art);
