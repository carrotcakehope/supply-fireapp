// 임무별 헬멧 색 (2D판만): 팀장 하늘색, 운전원(운전할 때의 나) 형광 오렌지, 관창수(진입한 나. 운전원과 다른 사람) 팀장과 같은 하늘색, 진압대원 검은색, 구조대 빨간색
// 원래 그림의 헬멧은 노란색 하나다. 헬멧만 골라낸 회색 그림(tools/hats.js)에 색을 곱해 그 위에 얹는다. 점을 읽지 않아서 파일로 바로 열어도 돈다
(function (A) {
  'use strict';
  const COL = A.HAT = { boss: '#5ab9f6', nozzle: '#5ab9f6', driver: '#ff6a1c', crew: '#33373e', rescue: '#d8262b' }, made = {}; ['crew0', 'crew1', 'crewfree', 'suit', 'commander'].forEach((n) => { const i = new Image(); i.onload = () => { A.img['hat_' + n] = i; if (A.onload) A.onload('hat_' + n); }; i.src = `assets/new/hat_${n}.webp`; });
  A.hatOf = (job) => (job === '팀장' ? 'boss' : job === '구조대' ? 'rescue' : 'crew');
  // 그림 n에 who의 헬멧 색을 입힌 것. 크기는 원래 그림과 같다
  A.hat = function (n, who) {
    const im = A.img[n], m = A.img['hat_' + n]; if (!im || !m || !COL[who]) return im; const key = n + who; if (made[key]) return made[key];
    const w = im.width, h = im.height, e = A.canvas(w, h), g = e.getContext('2d'); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = COL[who]; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
    if (who === 'crew') { g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0.2, 'rgba(255,255,255,.2)'); q.addColorStop(0.6, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } // 검은색은 위쪽에 빛을 조금 준다
    const out = made[key] = A.canvas(w, h), o = out.getContext('2d'); o.drawImage(im, 0, 0); o.drawImage(e, 0, 0); return out;
  };
})(globalThis.G.art);
