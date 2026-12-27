// 두 층 그림 다듬기. 노래방 그림: 화면과 조명이 달린 노래 기계, 방마다 다른 색 조명 (2026-12-27)
(function (G) {
  const A = G.art, item = A.item, floor = A.floor, NEON = ['#d23c9a', '#3f6fe0', '#8a45d8', '#1fa3a0'];
  A.item = function (c, i) {
    if (i.kind !== 'song') return item(c, i); const TS = G.TS || A.TS, lie = i.w > i.h, w = Math.max(i.w, i.h) * TS, h = Math.min(i.w, i.h) * TS;
    c.save(); c.translate(i.x * TS, i.y * TS); if (!lie) { c.translate(h, 0); c.rotate(Math.PI / 2); }
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 7; c.shadowOffsetX = 4; c.shadowOffsetY = 5; c.fillStyle = '#1b1d22'; c.fillRect(3, 6, w - 6, h - 12); c.shadowColor = 'transparent';
    [4, w - 17].forEach((x) => { c.fillStyle = '#2b2e35'; c.fillRect(x, 8, 13, h - 16); c.fillStyle = '#0d0e11'; c.beginPath(); c.arc(x + 6.5, h / 2, 5, 0, 7); c.fill(); }); // 양옆 스피커
    const g = c.createLinearGradient(20, 0, w - 20, 0); g.addColorStop(0, '#3c7bf0'); g.addColorStop(0.5, '#b24be0'); g.addColorStop(1, '#f0568f'); c.fillStyle = g; c.fillRect(20, 9, w - 40, 11); // 화면
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(27, 13, w - 60, 2); c.fillStyle = '#6d7480'; for (let k = 0; k < 6; k++) c.fillRect(22 + k * 6, h - 14, 3, 3); c.strokeStyle = '#c9ccd2'; c.lineWidth = 3; c.beginPath(); c.moveTo(w - 36, h - 15); c.lineTo(w - 24, h - 11); c.stroke(); c.restore(); // 단추와 마이크
  };
  A.floor = function (F) {
    const im = floor(F), c = im.getContext('2d'), TS = G.TS || A.TS;
    // 오르내리는 디딤판이 없는 계단 쪽은 벽으로 메운 자리다. 가운데 계단에서는 시커먼 구멍처럼 보여 벽 색으로 칠한다
    G.STAIRS.forEach((s) => { for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) { if (F.t[G.at(x, y)] !== G.T.WALL) continue; let near = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (F.t[G.at(x + i, y + j)] !== G.T.WALL) near = true; if (near) continue; c.fillStyle = '#4a4844'; c.fillRect(x * TS, y * TS, TS, TS); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.09)'; c.fillRect(x * TS + (i * 23 % 36), y * TS + (i * 17 % 36), 3, 2); } } });
    F.rooms.filter((r) => r.dress === 'song').forEach((r, n) => { const x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS, col = NEON[n % NEON.length]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = 0.17; c.fillStyle = col; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5; const g = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 0.7); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }); return im;
  };
})(typeof window !== 'undefined' ? window.G : globalThis.G);
