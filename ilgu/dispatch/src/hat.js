// 임무별 헬멧 색 (2D판만): 팀장 하늘색, 운전원(운전할 때의 나) 형광 오렌지, 관창수(진입한 나. 운전원과 다른 사람) 팀장과 같은 하늘색, 진압대원 검은색, 구조대 빨간색
// 원래 그림의 헬멧은 노란색 하나다. 헬멧만 골라낸 회색 그림(tools/hats.js)에 색을 곱해 그 위에 얹는다. 점을 읽지 않아서 파일로 바로 열어도 돈다
(function (A) {
  'use strict';
  const COL = A.HAT = { boss: '#5ab9f6', nozzle: '#5ab9f6', driver: '#ff6a1c', crew: '#33373e', rescue: '#d8262b' }, made = {}; ['one', 'rack', 'crew0', 'crew1', 'crewfree'].forEach((n) => { const i = new Image(); i.onload = () => { A.img['scba_' + n] = i; if (A.onload) A.onload('scba_' + n); }; i.src = `assets/new/scba_${n}.webp`; }); /* 공기용기: 회색 탄소섬유 (tools/tanks.js) */ ['crew0', 'crew1', 'crewfree', 'suit', 'commander'].forEach((n) => { const i = new Image(); i.onload = () => { A.img['hat_' + n] = i; if (A.onload) A.onload('hat_' + n); }; i.src = `assets/new/hat_${n}.webp`; });
  A.hatOf = (job) => (job === '팀장' ? 'boss' : job === '진압 1' /* 차고의 관창수 */ ? 'nozzle' : job === '탱크 운전원' ? 'driver' : job === '구조대' ? 'rescue' : 'crew');
  // 구급대: 소방서에서는 일반 직원과 같은 활동복(duty.js), 앞마당에서는 구급대원 그림. 헬멧은 어디서나 흰색(2026-12-27, 사용자가 정함). 흰 헬멧은 지휘관 그림에서 오려 쓴다
  const white = () => { const im = A.img.commander; if (!im) return null; if (made.white) return made.white; const e = made.white = A.canvas(78, 104), g = e.getContext('2d'); g.beginPath(); g.ellipse(39, 52, 36.5, 50.5, 0, 0, 7); g.clip(); g.drawImage(im, 39 - 95, 52 - 102); return e; };
  A.whiteHat = function (c, x, y, w, a) { const e = white(); c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(w * 0.08, w * 0.1, w * 0.48, w * 0.64, 0, 0, 7); c.fill(); if (e) A.blit(c, e, -w / 2, -w * 2 / 3, w, w * 4 / 3); else { c.fillStyle = '#f2f1ea'; c.beginPath(); c.ellipse(0, 0, w * 0.46, w * 0.62, 0, 0, 7); c.fill(); } c.restore(); };
  A.medicArt = function (hat) { const im = A.img.medic; if (!im || !hat || !white()) return im; if (made.medic) return made.medic; const e = made.medic = A.canvas(im.width, im.height), g = e.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0); g.drawImage(white(), 102 - 36, 66 - 47, 72, 94); return e; };
  // 그림 n에 who의 헬멧 색을 입힌 것. 크기는 원래 그림과 같다
  A.hat = function (n, who) {
    const im = A.img[n], m = A.img['hat_' + n]; const air = A.img['scba_' + n]; if (!im || !m || !COL[who] || !air && /^crew/.test(n)) return im; const key = n + who; if (made[key]) return made[key];
    const w = im.width, h = im.height, e = A.canvas(w, h), g = e.getContext('2d'); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = COL[who]; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
    if (who === 'crew') { g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0.2, 'rgba(255,255,255,.2)'); q.addColorStop(0.6, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } // 검은색은 위쪽에 빛을 조금 준다
    const out = made[key] = A.canvas(w, h), o = out.getContext('2d'); o.drawImage(im, 0, 0); if (air) o.drawImage(air, 0, 0); o.drawImage(e, 0, 0); return out;
  };
})(globalThis.G.art);
