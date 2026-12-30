// 출동하러 갈 때의 장면 바꿈: 화면이 어두워지고, 때와 장소 두 줄이 떴다가, 소방서가 천천히 밝아진다. 누르자마자 화면이 확 바뀌는 것이 별로라고 해서 넣었다 (2026-12-30, 사용자가 정함)
// 글이 떠 있는 동안 게임 시간은 멈춰 있다(held). 아무 키나 누르거나 화면을 누르면 글을 건너뛴다
(function (D) {
  'use strict';
  const T = { down: 1.4, dark: 0.5, say: 4, gone: 0.9, up: 1.6 /* 어두워지기, 캄캄한 채로 잠깐, 글, 글이 사라지기, 밝아지기(초). 급한 느낌이 든다고 해서 늦췄다 (2026-12-30, 사용자가 정함) */, early: 0.35 /* 이 안에 또 누른 것은 두 번 누른 것으로 보고 넘기지 않는다 */ }, V = D.veil = { T, on: '' }; // on: '' 없음, 'down' 어두워지는 중, 'say' 글, 'up' 밝아지는 중
  V.held = () => V.on === 'say'; V.lines = (n) => ['하나119안전센터', `야간 근무, ${D.when(0, n).say.replace(/\s*\d+분$/, '')} 무렵`];
  if (typeof document === 'undefined' || !document.body || !document.body.append) { V.run = (l, mid) => mid(); V.drop = () => {}; return; }
  const el = document.createElement('div'); el.id = 'veil'; el.hidden = true; document.body.append(el); let timer = 0, mid = null, lines = null, skip = false, t0 = 0;
  const after = (s, fn) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000); };
  V.drop = () => { clearTimeout(timer); mid = null; V.on = ''; el.hidden = true; el.className = ''; };
  V.run = (l, fn) => { V.drop(); lines = l; mid = fn; skip = false; t0 = performance.now(); V.on = 'down'; if (document.activeElement) document.activeElement.blur(); el.innerHTML = l ? l.map((s) => `<p>${s}</p>`).join('') : ''; el.hidden = false; void el.offsetWidth; el.className = 'dark'; after(T.down, change); };
  function change() { const fn = mid; mid = null; V.on = 'say'; fn(); if (!lines || skip) { after(0.12, rise); return; } after(T.dark, () => { el.className = 'dark say'; after(T.say, () => { el.className = 'dark'; after(T.gone, rise); }); }); } // 새 화면을 한 번 그릴 틈을 두고 밝힌다
  function rise() { V.on = 'up'; el.className = 'up'; after(T.up, V.drop); }
  const press = () => { if (performance.now() - t0 < T.early * 1000) return; if (V.on === 'down') skip = true; else if (V.on === 'say') rise(); };
  addEventListener('keydown', (e) => { if (V.on !== 'down' && V.on !== 'say' || e.ctrlKey || e.altKey || e.metaKey || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(); }, true); el.addEventListener('click', press);
})(globalThis.D = globalThis.D || {});
