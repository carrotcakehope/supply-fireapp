// 시작 화면 (2026-12-28, 사용자가 정함). 브라우저는 한 번 누르기 전에는 소리를 막는다. 그 한 번을 첫 장면으로 삼는다
// 첫째 장면: 어두운 사진 가운데에 이야기 세 줄이 한 줄씩 나왔다가 같이 사라진다. 둘째 장면: 사진이 밝아지며 제목이 천천히 떠오르고, 부제가 나오고, 밑에 누르라는 말이 나온다. 누르면 노래와 함께 메뉴가 나타난다
// 들어올 때 한 번만 나온다. 소리가 안 막혔거나 꺼 두었으면 누르라고 하지 않고, 이야기가 끝나면 저절로 메뉴가 나온다. 이야기 중에 눌러도 바로 메뉴로 간다
(function (D) {
  'use strict';
  const T = D.gate = { tale: [0.8, 2.6, 4.4], gone: 7.1, title: 8.4, sub: 11.3, told: 12.4, ask: 13, light: 1.2 }; // tale: 이야기 세 줄이 나타나기 시작하는 때(1.5초씩). gone: 이야기가 사라지기 시작하는 때(1.1초). title: 제목(2.8초). sub: 부제(1.1초). told: 다 나온 때. ask: 누르라고 하는 때. light: 메뉴가 나타나는 시간
  // 'tale' 이야기가 나온다, 'ask' 눌러 달라고 한다, 'open' 연다
  T.want = (title, on, playing, t) => (!title ? 'open' : t < T.told ? 'tale' : !on || playing ? 'open' : t < T.ask ? 'tale' : 'ask');
  // 누른 것으로 치지 않는 키: 브라우저가 소리를 안 풀어 주거나(Esc, 보조 키) 브라우저가 쓰는 키
  T.counts = (e) => !(e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(Escape|Tab|CapsLock|NumLock|ScrollLock|Lang\d|F\d+|(Shift|Control|Alt|Meta)(Left|Right)|ContextMenu)$/.test(e.code || '') || !e.code);
  if (typeof document === 'undefined' || !document.body || !document.body.append || !document.documentElement) return; // 시험의 가짜 화면에서는 쉰다
  const el = document.createElement('button'); el.id = 'gate'; el.type = 'button'; el.innerHTML = '<span class="tale"><span>하나119안전센터 12년 차, 소방위 김주임.</span><span>오늘도 야간 근무를 선다.</span><span>아침에 퇴근할 때까지 벨은 몇 번이나 울릴까.</span></span><span class="hint">화면을 누르거나 아무 키나 누르세요</span>'; document.body.append(el); const root = document.documentElement; root.classList.add('gated'); // body의 이름표는 첫 화면을 그릴 때 지워진다
  const STEP = [...T.tale.map((s, i) => ['tale' + i, s]), ['gone', T.gone], ['name', T.title], ['sub', T.sub]]; let t = 0, last = performance.now(), done = false;
  function open() { if (done) return; done = true; clearInterval(clock); removeEventListener('keydown', key, true); el.classList.remove('ask'); el.classList.add('open'); root.classList.remove('gated', ...STEP.map((q) => q[0])); setTimeout(() => { el.style.pointerEvents = 'none'; }, 400); /* 두 번 눌러도 밑의 단추가 안 눌린다 */ setTimeout(() => el.remove(), T.light * 1000 + 200); }
  const press = () => { D.music.wake(); open(); };
  function key(e) { if (!T.counts(e)) return; e.preventDefault(); e.stopImmediatePropagation(); press(); } // 이 한 번으로 밑의 단추까지 눌리지 않게 한다
  addEventListener('keydown', key, true); el.addEventListener('click', press); // 손가락으로 누를 때는 뗄 때 소리가 풀린다
  const clock = setInterval(() => { const n = performance.now(), a = D.music.now(); if (!document.hidden) t += Math.min(0.2, (n - last) / 1000); last = n; if (document.hidden) return; const w = T.want(!!document.querySelector('#screen:not([hidden]) > .title'), D.sound.on, !!a && !a.paused && a.currentTime > 0, t); STEP.forEach(([n, s]) => { if (t >= s) root.classList.add(n); }); if (w === 'open') open(); else el.classList.toggle('ask', w === 'ask'); }, 50);
})(globalThis.D = globalThis.D || {});
