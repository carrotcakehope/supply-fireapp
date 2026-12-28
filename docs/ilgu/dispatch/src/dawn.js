// 퇴근 장면 (2026-12-28, 사용자가 정함): 세 번 출동을 마치면 김주임이 검은 119 티셔츠 차림으로 대기실에서 나와 차고를 지나 입구까지 천천히 걸어가고, 문에 닿으면 화면이 천천히 어두워졌다가 아침 그림과 GAME CLEAR가 천천히 밝아진다
// play.js의 finale가 부른다. 스페이스, 엔터, 누르기로 넘길 수 있다. 소방서 그림은 depot.js 것을 그대로 쓴다
(function (D) {
  'use strict';
  const W = D.dawn = { v: 2.3, stay: 5 /* 그림이 다 밝아진 뒤 떠 있는 시간(초) */, fade: 1.8 /* 문에 닿고 나서 다 어두워질 때까지(초) */, rise: 2.8 /* 까만 화면에서 그림이 다 밝아질 때까지(초). style.css의 dawnrise와 같다 */, shoe: 1.4 /* 문 앞에서 신발 신는 시간(초) */, path: [[-2.75, 42.6], [-2.75, 37.5], [8.75, 37.5], [8.75, 34.8], [5.6, 31.4], [3.7, 30.2], [2.05, 27.6], [1.6, 22.5], [1.6, 18.4]] }, { clamp, lerp } = D, PI = Math.PI; // 대기실 → 복도 → 차고 → 입구. 문(22.5)에 닿은 뒤에도 어두워지는 동안 계속 걷는다
  const leg = W.path.slice(1).map((q, i) => Math.hypot(q[0] - W.path[i][0], q[1] - W.path[i][1])), LONG = leg.reduce((a, b) => a + b, 0), MAT = (42.6 - 40.15) / W.v; W.time = LONG / W.v + W.shoe; // MAT: 양말로 걸어 신발 앞에 서는 때
  // 걷기 시작해서 t초 뒤의 자리와 보는 쪽. 모퉁이에서는 몸이 서서히 돈다
  // 대기실은 장판이라 양말로 나오다가 문 앞에서 멈춰 신발을 신고 나간다 (2026-12-28, 사용자가 정함)
  W.at = function (t) { const put = clamp((t - MAT) / W.shoe, 0, 1); t = Math.min(t, MAT) + Math.max(0, t - MAT - W.shoe); const on = (d) => { let i = 0; d = clamp(d, 0, LONG); while (i < leg.length - 1 && d > leg[i]) d -= leg[i++]; const k = d / leg[i], a = W.path[i], b = W.path[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }, d = t * W.v, p = on(d), q = on(d - 0.45), r = on(d + 0.45); return { x: (p[0] * 2 + q[0] + r[0]) / 4, y: (p[1] * 2 + q[1] + r[1]) / 4, a: Math.atan2(r[1] - q[1], r[0] - q[0]), put, still: put > 0 && put < 1 }; };
  // 걷는 동안 나오는 글과 그림 위의 한 줄. 못 구한 사람이 있어도 탓하지 않는다 (사용자가 정함)
  // 짧게 다섯 줄. 소방관의 고생과 희생을 말하고, 벨이 몇 번 울렸는지는 적지 않는다 (2026-12-28, 사용자가 정함)
  W.lines = (s) => ['모두가 뛰쳐나오는 불길 속으로', '우리는 걸어 들어갔다.', '숨이 막히고 살이 데어도', s.saved ? '잡은 손은 놓지 않았다.' : '한 사람이라도 더 찾으려 했다.', '누군가의 평범한 아침을 위해서.'];
  W.last = (s) => (s.left ? '끝내 찾지 못한 사람이 있다. 그 무게를 안고 다음 벨을 기다린다.' : s.lost ? '끝내 눈을 뜨지 못한 사람도 있다. 그 얼굴을 잊지 않는다.' : s.saved ? '오늘은 모두 집으로 돌아갔다.' : '오늘 근무를 마친다.');
  if (typeof document === 'undefined') return;
  const G = globalThis.G, A = G.art;
  W.play = function (box, s, over) {
    const pic = new Image(); pic.src = 'assets/clear.jpg'; box.innerHTML = '<div class="dawn"><canvas></canvas><p class="cap"></p><p class="tip"><kbd>스페이스</kbd>넘기기</p><i class="dark"></i></div>';
    const el = box.firstChild, cv = el.querySelector('canvas'), c = cv.getContext('2d'), cap = el.querySelector('.cap'), L = W.lines(s), t0 = performance.now(); const dark = el.querySelector('.dark'); let was = t0, t = 0, skip = 0, step = 0, foot = 0, shown = -1, done = false;
    const key = (e) => { if (!el.isConnected) { off(); return; } if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat && t > 0.5) skip = skip || t; } }, off = () => removeEventListener('keydown', key), end = () => { if (done) return; done = true; off(); clear(box, s, over); };
    addEventListener('keydown', key); el.onclick = () => { if (t > 0.5) skip = skip || t; }; // 넘길 때도 0.5초 동안 어두워진다
    (function frame(now) {
      if (done) return; if (!el.isConnected) { off(); return; } requestAnimationFrame(frame); const dt = Math.min(1, Math.max(0, (now || was) - was) / 1000) /* 느린 컴퓨터에서도 같은 시간에 걸어 나간다 */; was = now || was; t += dt; const o = W.at(t); if (!o.still) { step += dt * 2.6; foot += dt; } if (foot > 0.62) { foot = 0; D.sound.foot(false, o.put >= 1); }
      const i = Math.min(L.length - 1, Math.floor(t / ((W.time - W.fade) / L.length))); if (i !== shown) { shown = i; cap.textContent = L[i]; cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on'); } draw(c, cv, o, step, t); const k = clamp(Math.max((t - W.time + W.fade) / W.fade, skip ? (t - skip) / 0.5 : 0), 0, 1); dark.style.opacity = k * k * (3 - 2 * k); if (k >= 1) end();
    })(t0);
  };
  function draw(c, cv, o, step, t) {
    const f = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * f), h = Math.round(innerHeight * f); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const z = Math.max(w / 21, h / 12.5), day = clamp((33 - o.y) / 20, 0, 1);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#08090b'; c.fillRect(0, 0, w, h); c.translate(w / 2, h * 0.56); c.scale(z, z); c.translate(-lerp(o.x, 1.6, 0.35), -o.y); c.imageSmoothingQuality = 'high';
    // 소방서 안: 다녀온 차들이 서 있고 셔터는 열려 있다
    const b = D.depot.box; c.drawImage(D.depot.get(), b[0], b[1], b[2] - b[0], b[3] - b[1]); c.fillStyle = '#8f4a3f'; [[-9.3, -4.3], [-2.6, 2.6]].forEach(([p, q]) => c.fillRect(p, 22, q - p, 0.09)); D.cars.draw(c, 'ambulance', 0, -6.8, 26, -PI / 2); D.cars.draw(c, 'pumper', 0, 0, 27.2, -PI / 2, 1);
    // 안은 아직 어둑하고, 열린 셔터로 아침 해가 비스듬히 든다
    c.fillStyle = `rgba(14,20,34,${lerp(0.5, 0.3, day)})`; c.fillRect(b[0], 22.1, b[2] - b[0], b[3] - 22.1); c.save(); c.globalCompositeOperation = 'lighter'; [[-9.3, -4.3], [-2.6, 2.6]].forEach(([p, q]) => { const g = c.createLinearGradient(0, 22, 0, 33); g.addColorStop(0, `rgba(255,196,120,${0.34 + day * 0.2})`); g.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(p, 22.1); c.lineTo(q, 22.1); c.lineTo(q + 3.6, 33); c.lineTo(p + 3, 33); c.closePath(); c.fill(); });
    c.restore();
    // 문 앞에 벗어 둔 신발. 한 짝씩 신는다
    [-1, 1].forEach((d) => { if (o.put > (d < 0 ? 0.5 : 0.95)) return; const X = W.path[0][0] + d * 0.1, Y = 39.63, e = (x, y, p, q, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, p, q, 0, 0, 7); c.fill(); }; e(X + 0.02, Y + 0.03, 0.075, 0.16, 'rgba(0,0,0,.4)'); e(X, Y, 0.075, 0.16, '#e6e3da'); e(X, Y - 0.01, 0.055, 0.125, '#23262c'); e(X, Y + 0.06, 0.04, 0.055, '#4a4e57'); });
    c.save(); c.beginPath(); c.rect(b[0], 21.9, b[2] - b[0], b[3]); c.clip(); // 문을 나서면 어둠 속으로 들어가 안 보인다
    // 나: 검은 119 티셔츠에 가방 하나. 해가 왼쪽 앞에서 들어 그림자가 오른쪽 뒤로 길다
    { const l = 0.6; c.save(); c.translate(o.x, o.y); c.rotate(0.55); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, `rgba(10,12,18,${0.3})`); g.addColorStop(1, 'rgba(10,12,18,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(l * 0.5, 0, l * 0.55, 0.24, 0, 0, 7); c.fill(); c.restore(); }
    const dip = o.still ? Math.abs(Math.sin(o.put * PI * 2)) : 0; /* 한 짝 신을 때마다 몸을 숙인다 */ o.y -= dip * 0.16; o.a += (o.still ? Math.sin(o.put * PI * 2) : 0) * 0.14; A.duty(c, { x: o.x, y: o.y, a: o.a, step: o.still ? 0 : step, tee: true, bare: o.put < 1 }, !o.still, 0, dip * 0.9);
    c.save(); c.translate(o.x, o.y); c.rotate(o.a + PI / 2 + Math.sin(step * 3.1) * 0.05); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(0.27, -0.13, 0.24, 0.46, 0.08); c.fill(); c.fillStyle = '#3a3f35'; c.beginPath(); c.roundRect(0.24, -0.17, 0.24, 0.46, 0.08); c.fill(); c.strokeStyle = 'rgba(220,214,190,.35)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(0.36, -0.13); c.lineTo(0.36, 0.25); c.stroke(); c.restore(); c.restore();
    // 입구 밖은 검게 두고 아무것도 보여 주지 않는다. 문에 닿으면 천천히 어두워졌다가 그림이 천천히 밝아진다 (2026-12-28, 사용자가 정함)
    c.setTransform(1, 0, 0, 1, 0, 0); if (t < 1) { c.fillStyle = `rgba(8,9,11,${1 - t})`; c.fillRect(0, 0, w, h); }
  }
  function clear(box, s, over) {
    box.innerHTML = `<div class="clear"><div class="in"><h1>GAME CLEAR</h1><p class="last">${W.last(s)}</p><p class="sum">출동 <b>3번</b> 데리고 나온 사람 <b>${s.saved}명</b></p></div></div>`;
    // 단추 없이, 다 밝아지고 5초 뒤에 결과창이 저절로 뜬다. 기다리기 싫으면 스페이스, 엔터, 누르기로 넘긴다 (2026-12-28, 사용자가 정함)
    const el = box.firstChild, t0 = performance.now(), go = () => { clearTimeout(wait); removeEventListener('keydown', key); if (el.isConnected) over(); }, key = (e) => { if (!el.isConnected) { go(); return; } if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault(); if (!e.repeat && performance.now() - t0 > 700) go(); }, wait = setTimeout(go, (W.rise + W.stay) * 1000);
    addEventListener('keydown', key); el.onclick = () => { if (performance.now() - t0 > 700) go(); };
  }
})(globalThis.D = globalThis.D || {});
