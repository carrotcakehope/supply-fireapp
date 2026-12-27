// 라이트라인 통: 받침으로 바닥에 세워 둔 것을 위에서 본 모습 (2026-12-27, 사용자가 실제 제품 사진을 보여 줌). 처음에는 앞면이 하늘을 보게 눕혀 그려서 이상하다고 함. 색 있는 둥근 판 두 장, 그 사이에 감긴 줄, 검은 받침과 위쪽 손잡이. 상표 이름은 넣지 않는다
(function (A) {
  'use strict';
  const made = {}, S = 6, R = 50; // S: 크게 그려 두는 배율, R: 그림 반폭
  A.LINES = [{ rgb: '255,226,64', disc: ['#ffe94f', '#f3cf12', '#b48f00'], panel: ['#2f57b4', '#1c3a86'] }, { rgb: '255,146,44', disc: ['#ff9a45', '#f26c12', '#a94304'], panel: ['#34373b', '#17191b'] }, { rgb: '176,244,84', disc: ['#c8f56a', '#93d42c', '#5b8d10'], panel: ['#34373b', '#17191b'] }]; // 처음 것은 노랑, 새 통은 주황, 그다음은 실제 줄 색인 연두
  // 굴대가 가로(x), 둥근 판은 세로로 서 있다. 위에서 보면 판 두 장은 옆날만 보이고, 앞판은 조금 비스듬해 조작판이 살짝 보인다
  function build(i) {
    const q = A.LINES[i], e = A.canvas(R * S, R * S), c = e.getContext('2d'); c.scale(S / 2, S / 2); c.translate(R, R); c.lineCap = c.lineJoin = 'round'; const tone = (k) => `rgb(${q.rgb.split(',').map((v) => Math.min(255, Math.round(v * k))).join()})`;
    const bar = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }, oval = (x, y, a, b, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); }, down = (y0, y1, l) => { const g = c.createLinearGradient(0, y0, 0, y1); l.forEach(([k, v]) => g.addColorStop(k, v)); return g; };
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.roundRect(-25, -30, 56, 70, 12); c.fill(); // 바닥 그림자
    [-1, 1].forEach((d) => { bar(-27, d * 27, 27, d * 27, 8, '#0e1012'); bar(-27, d * 27 - 0.8, 27, d * 27 - 0.8, 4.6, '#2d3135'); }); [-1, 1].forEach((d) => { bar(d * 25, -27, d * 25, 27, 7, '#0e1012'); bar(d * 25 - 0.6, -26, d * 25 - 0.6, 26, 3.6, '#30353a'); }); // 받침: 앞뒤 발과 양옆 기둥
    c.fillStyle = down(-25, 25, [[0, tone(0.35)], [0.22, tone(0.72)], [0.5, tone(1.05)], [0.78, tone(0.72)], [1, tone(0.35)]]); c.fillRect(-14, -25, 29, 50); for (let x = -13; x < 15; x += 2.3) { bar(x, -24.5, x + 0.5, 24.5, 0.7, 'rgba(40,30,0,.55)'); bar(x + 1.1, -14, x + 1.4, 14, 0.7, 'rgba(255,255,220,.55)'); } // 감긴 줄. 깔리는 줄과 같은 색
    const rim = down(-31, 31, [[0, q.disc[2]], [0.28, q.disc[1]], [0.5, q.disc[0]], [0.72, q.disc[1]], [1, q.disc[2]]]); oval(16.5, 0, 4.4, 32, '#101214'); oval(16, 0, 3.6, 31, rim); // 뒤판
    oval(-15, 0, 7.4, 32, '#101214'); oval(-13.6, 0, 5.6, 31, q.disc[2]); oval(-15.6, 0, 5.8, 31, rim); oval(-16.4, 0, 3.9, 18, 'rgba(0,0,0,.45)'); oval(-16.6, 0, 3.4, 17, q.panel[0]); [-10, -4].forEach((y) => oval(-17, y, 1.2, 2, '#e3e6e8')); oval(-17, 5, 1.3, 3.6, '#6dff8d'); // 앞판과 조작판
    bar(-21, -17, -27, -17, 3, '#6a7076'); bar(-28, -17, -31, -17, 6.5, '#121416'); // 감는 손잡이
    bar(-25, 2.5, 25, 2.5, 9, 'rgba(0,0,0,.35)'); bar(-25, 0, 25, 0, 8.4, '#0c0e10'); bar(-25, -0.6, 25, -0.6, 5.2, '#30353a'); bar(-11, -0.8, 11, -0.8, 6.4, '#50575d'); bar(-10, -2.6, 10, -2.6, 1.3, 'rgba(255,255,255,.35)'); // 맨 위의 드는 손잡이
    return e;
  }
  // w: 화면에서 그림 전체의 폭
  A.reel = function (c, i, x, y, a, w) { const e = made[i] || (made[i] = build(i)); c.save(); c.translate(x, y); c.rotate(a || 0); c.imageSmoothingQuality = 'high'; c.drawImage(e, -w / 2, -w / 2, w, w); c.restore(); };
})(globalThis.G.art);
