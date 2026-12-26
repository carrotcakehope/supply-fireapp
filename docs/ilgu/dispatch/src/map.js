// 도면 단말기: 지하 1층부터 5층까지. 찾아본 방, 본 불, 사람 있다는 말이 들어온 방, 대원 위치가 표시된다
(function (D) {
  'use strict';
  const G = globalThis.G, W = G.W, H = G.H, T = G.T, at = G.at, K = 20, FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif'; let base = [], who = null;
  // 바뀌지 않는 도면
  function plan(F) {
    const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'); g.fillStyle = '#23282d'; g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = at(x, y), t = F.t[k], r = F.rooms[F.room[k]]; if (t === T.WALL) continue; g.fillStyle = t === T.LIFT ? '#3a4147' : t === T.DOOR ? '#a8987c' : t === T.EXIT ? '#7fb79c' : !r ? '#ddd8ca' : r.type === 'hall' ? '#f1ede0' : r.type === 'stair' ? '#a9b8b4' : '#d5cfbf'; g.fillRect(x * K, y * K, K + 0.5, K + 0.5); if (t === T.UP || t === T.DOWN) { g.fillStyle = 'rgba(35,40,45,.35)'; for (let i = 0; i < 3; i++) g.fillRect(x * K, y * K + i * 7, K, 2); } }
    g.fillStyle = 'rgba(60,54,42,.16)'; F.items.forEach((i) => { g.fillRect(i.x * K + 2, i.y * K + 2, i.w * K - 4, i.h * K - 4); });
    F.doors.forEach((d) => { g.fillStyle = d.kind === 'fire' ? '#2f7f62' : '#8a6a42'; const wide = F.t[at(d.x - 1, d.y)] === T.WALL; wide ? g.fillRect(d.x * K, d.y * K + 7, K, 6) : g.fillRect(d.x * K + 7, d.y * K, 6, K); });
    F.hydrants.forEach((h) => { g.fillStyle = '#c23a28'; g.fillRect(h.x * K + 3, h.y * K + 3, 14, 14); });
    g.textAlign = 'center'; g.textBaseline = 'middle'; F.rooms.forEach((r) => { if (!r.w) return; const n = r.type === 'stair' ? r.name.replace(' ', '') : r.name, cx = (r.x + r.w / 2) * K, cy = (r.y + r.h / 2) * K, lines = n.length > 6 && n.includes(' ') ? [n.slice(0, n.lastIndexOf(' ')), n.slice(n.lastIndexOf(' ') + 1)] : [n]; g.fillStyle = '#2a2620'; g.font = `700 17px ${FONT}`; lines.forEach((t, i) => g.fillText(t, cx, cy + (i - (lines.length - 1) / 2) * 19, r.w * K - 4)); });
    return c;
  }
  D.roomDone = (Z, f, r) => !!Z.searched[D.roomKey(f, r.id)] && !(f === Z.ff && r.id === Z.room.id && !Z.done);
  D.drawPad = function (cv, Z, floor) {
    const f = floor === undefined || floor === null ? Z.me.f : floor, S = Z.S, F = S.B.floors[f], on = f === Z.ff; if (who !== S) { base = []; who = S; } if (!base[f]) base[f] = plan(F); const g = cv.getContext('2d'), p = Z.me, t = Z.t; g.drawImage(base[f], 0, 0);
    const box = (r, text, col, dash) => { g.lineWidth = 4; g.strokeStyle = col; g.setLineDash(dash ? [10, 8] : []); g.strokeRect(r.x * K, r.y * K, r.w * K, r.h * K); g.setLineDash([]); g.font = `800 16px ${FONT}`; const w = g.measureText(text).width + 14, ty = r.y ? Math.max(0, r.y * K - 25) : 0; g.fillStyle = col; g.fillRect(r.x * K, ty, w, 23); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, r.x * K + 7, ty + 12); };
    // 찾아본 방
    F.rooms.forEach((r) => { if (!r.w || !D.roomDone(Z, f, r)) return; g.save(); g.beginPath(); g.rect(r.x * K, r.y * K, r.w * K, r.h * K); g.clip(); g.fillStyle = 'rgba(56,140,98,.3)'; g.fillRect(r.x * K, r.y * K, r.w * K, r.h * K); g.strokeStyle = 'rgba(40,110,76,.55)'; g.lineWidth = 2; for (let i = -r.h * K; i < r.w * K; i += 13) { g.beginPath(); g.moveTo(r.x * K + i, (r.y + r.h) * K); g.lineTo(r.x * K + i + r.h * K, r.y * K); g.stroke(); } g.restore(); g.strokeStyle = '#1f9d57'; g.lineWidth = 5; g.beginPath(); g.arc((r.x + r.w) * K - 17, r.y * K + 17, 9, 0, 7); g.stroke(); });
    // 본 불과 탄 자리
    if (on) { const kn = Z.per[f].known; for (let k = 0; k < W * H; k++) { const v = kn[k]; if (!v) continue; const x = k % W, y = k / W | 0; g.fillStyle = v === 1 ? (Math.sin(t * 9 + k) > 0 ? '#e8421c' : '#f2741f') : v > 0.3 ? 'rgba(190,80,30,.75)' : 'rgba(40,34,30,.5)'; g.fillRect(x * K + 1, y * K + 1, K - 2, K - 2); } }
    Z.tips.forEach((q) => { if (q.told && q.f === f && D.needsHelp(q.n)) { const r = F.rooms.find((m) => m.name === q.room); if (r) box(r, '사람 있다는 말', '#a3581b', true); } });
    if (on) box(Z.room, Z.done ? '진압 끝' : Z.out ? '남은 불씨' : Z.found ? '불난 곳' : '신고한 곳', Z.out ? '#2f7f62' : '#d8431f', !Z.found);
    // 호스와 사람
    g.strokeStyle = '#3d6fa8'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); let go = false; Z.trail.forEach(([l, x, y]) => { if (l !== f) { go = false; return; } go ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K); go = true; }); g.stroke();
    const dot = (o, c, name) => { if (o.f !== f || o.stair) return; g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(o.x * K, o.y * K, 8, 0, 7); g.fill(); g.stroke(); if (name) { g.font = `800 15px ${FONT}`; g.textAlign = 'center'; const w2 = g.measureText(name).width + 8; g.fillStyle = 'rgba(20,24,28,.85)'; g.fillRect(o.x * K - w2 / 2, o.y * K + 11, w2, 19); g.fillStyle = '#fff'; g.fillText(name, o.x * K, o.y * K + 21); } };
    if (f === 1) { dot({ f, x: D.ENTER.swap[0] - 1, y: D.ENTER.swap[1] }, '#3d6fa8', '공기통'); dot({ f, x: D.ENTER.medic[0], y: D.ENTER.medic[1] }, '#d9722a', '구급대'); }
    if (Z.nozzle && !Z.done) dot(Z.nozzle, '#b8301e', '관창'); Z.wins[f].forEach((w) => { if (!w.open) return; g.fillStyle = '#2f9fc4'; g.fillRect(w.x * K + 1, w.y * K + 1, K - 2, K - 2); }); Z.team.slice().reverse().forEach((m) => { if (!m.off) dot(m, m.job === '구조대' ? '#2f8f63' : '#8d9aa6', m.i % 2 && !m.solo ? '' : m.job); }); dot(Z.chief, '#e9e6db', '팀장'); [Z.mate, Z.mate2].forEach((m) => dot(m, '#c9a92f', Z.hands === 'hose' ? '' : m.job)); Z.calls.forEach((n) => { if (!n.gone && n.state !== 'out') dot({ f: n.f, x: n.x, y: n.y }, '#c0392b', '구조 요청'); });
    if (p.f === f) { g.save(); g.translate(p.x * K, p.y * K); g.rotate(p.a); g.fillStyle = 'rgba(255,214,60,.28)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 58, -0.5, 0.5); g.fill(); g.fillStyle = '#ffd63c'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, 10); g.lineTo(-5, 0); g.lineTo(-10, -10); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  };
  // 층마다 방 몇 곳을 찾아봤는지
  D.floorDone = (Z, f) => { const l = Z.S.B.floors[f].rooms.filter((r) => r.w && r.type !== 'stair' && r.type !== 'hall'); return [l.filter((r) => Z.searched[D.roomKey(f, r.id)]).length, l.length]; };
})(globalThis.D = globalThis.D || {});
