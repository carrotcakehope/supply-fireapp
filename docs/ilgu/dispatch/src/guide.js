// 조작법, 환경설정, 게임 안 조작 안내. 2D 화면(index.html)과 3D 운전(drive3d.html)이 같이 쓴다. 규칙은 건드리지 않고 상태를 읽기만 한다
(function (D) {
  'use strict';
  const U = D.guide = {}, read = (k) => { try { return localStorage.getItem('dispatch.' + k); } catch (e) { return null; } }, save = (k, v) => { try { if (v === null) localStorage.removeItem('dispatch.' + k); else localStorage.setItem('dispatch.' + k, v); } catch (e) { /* 저장 못 해도 그대로 쓴다 */ } };
  U.read = read; U.save = save; const turn = () => { if (D.town) D.town.north = read('turn') === '0'; }; turn();
  const key = (t) => `<b class="g-key">${t}</b>`, wide = (t) => `<b class="g-key wide">${t}</b>`, mouse = (s) => `<i class="g-mouse ${s}"></i>`;
  const WASD = `<span class="g-pad">${['W', 'A', 'S', 'D'].map(key).join('')}</span>`;

  // ---- 조작법: [키, 하는 일, 덧붙이는 말]
  const PAGES = {
    walk: ['소방서', [[WASD, '뛰기', ''], [key('E'), '입기, 챙기기, 타기', '글자가 뜨면 꾹 누른다']]],
    drive: ['운전', [[key('W') + key('S'), '가속, 브레이크', '멈춘 뒤 S는 후진'], [key('A') + key('D'), '핸들', ''], [wide('스페이스바'), '엔진사이렌', '누르는 동안 앞차가 비켜 준다'], [key('C'), '보는 자리 바꾸기', '3D에서만. 운전석, 차 뒤'], [key('F') + key('H'), '전자사이렌, 경적', '']]],
    floor: ['건물 안', [[WASD, '걷기', '보는 쪽은 마우스'], [key('E'), '문, 창문, 사람, 면체', '글자가 뜨면 꾹 누른다'], [mouse('l'), '직사', '멀리 닿는다. 불 밑동에 끊어 쏜다'], [mouse('r'), '분무', '가까이. 열을 식히고 연기를 띄운다'], [key('Shift'), '낮추기', '덜 뜨겁고 더 보인다. C는 눌러 두기'], [key('R'), '관창 내려놓기, 다시 잡기', ''], [key('Q'), '도움 부르기', '관창을 놓았으면 오른쪽 단추도 된다']]],
  };
  const COMMON = `<p class="g-foot">${key('Esc')} 멈춤 ${key('N')} 소리 켜고 끄기</p>`, rows = (p) => `<div class="g-rows">${PAGES[p][1].map(([k, t, s]) => `<div><span>${k}</span><p><b>${t}</b>${s ? `<small>${s}</small>` : ''}</p></div>`).join('')}</div>`;
  U.rows = (p) => rows(p) + COMMON;

  // ---- 키보드 그림: 쓰는 키만 색칠하고 하는 일을 키 위에 적는다. 운전과 화재진압을 처음 시작할 때 시간을 멈추고 한 번 띄운다(조작법에서 다시 볼 수 있다)
  // [글자, 너비]. 오른쪽 끝은 줄마다 가지런히 맞춘다
  const BOARD = [[['Esc', 1.6], ...'123456', ['7', 0.8]], [['Tab', 1.6], ...'QWERTY', ['U', 0.8]], [['Caps', 1.85], ...'ASDFGH', ['', 0.55]], [['Shift', 2.3], ...'ZXCVBN'], [['Ctrl', 1.35], ['', 1.1], ['Alt', 1.2], ['스페이스바', 4.75]]];
  // 키: [하는 일, 갈래(go 움직이기, do 하는 일, etc 나머지)]
  const USED = {
    drive: () => Object.assign({ W: ['가속', 'go'], A: ['왼쪽', 'go'], S: ['브레이크', 'go'], D: ['오른쪽', 'go'], 스페이스바: ['엔진사이렌 (누르고 있기)', 'do'], F: ['사이렌', 'do'], H: ['경적', 'do'], N: ['소리', 'etc'], Esc: ['멈춤', 'etc'] }, D.app3 ? { C: ['시점', 'etc'] } : {}),
    floor: () => ({ W: ['위로', 'go'], A: ['왼쪽', 'go'], S: ['아래로', 'go'], D: ['오른쪽', 'go'], Shift: ['낮추기 (누르는 동안)', 'go'], C: ['낮춰두기', 'go'], E: ['문, 사람', 'do'], R: ['관창', 'do'], Q: ['도움', 'do'], N: ['소리', 'etc'], Esc: ['멈춤', 'etc'] }),
  };
  const TIP = { drive: '엔진사이렌을 누르고 있으면 앞차가 비켜 준다. 멈춘 뒤 S를 누르면 후진한다.', floor: 'E는 화면에 글자가 뜨면 꾹 누른다. 불은 밑동을 겨누고 끊어 쏜다.' };
  const MOUSE = '<div class="g-big"><svg viewBox="0 0 100 150" aria-hidden="true"><path class="l" d="M48 4v58H4V50A46 46 0 0 1 48 4z"/><path class="r" d="M52 4v58h44V50A46 46 0 0 0 52 4z"/><path class="b" d="M4 66h92v34a46 46 0 0 1-92 0z"/></svg><p><b class="l">왼쪽 단추</b>직사, 멀리</p><p><b class="r">오른쪽 단추</b>분무, 가까이</p><p><b>움직이기</b>보는 쪽</p></div>';
  U.board = (p) => { const u = USED[p](); return `<div class="g-board"><div class="g-keys">${BOARD.map((l) => `<div>${l.map((q) => { const [t, n] = Array.isArray(q) ? q : [q, 1], m = u[t]; return `<span style="--w:${n}"${m ? ` class="${m[1]}"` : ''}>${t}${m ? `<small>${m[0]}</small>` : ''}</span>`; }).join('')}</div>`).join('')}</div>${p === 'floor' ? MOUSE : ''}</div><p class="g-tip">${TIP[p]} WASD 대신 화살표 키도 된다.</p>`; };
  const seen = {}; U.fresh = (p) => U.on && !!USED[p] && !seen[p] && read('keys.' + p) !== '1';
  // 처음 한 번 띄우는 창의 속. 띄운 것으로 적어 둔다
  U.first = (p) => { seen[p] = 1; save('keys.' + p, '1'); return `<h2>${p === 'drive' ? '운전 키' : '화재진압 키'}</h2><p class="g-sub">시간은 멈춰 있다. 다 봤으면 시작을 누른다.</p>${U.board(p)}`; };
  U.how = function (box, at) { // 탭 세 개. at은 처음에 펼칠 곳
    let pic = false; const show = (p, focus) => { box.innerHTML = `<div class="g-tabs">${Object.keys(PAGES).map((q) => `<button type="button" data-p="${q}" aria-pressed="${q === p}">${PAGES[q][0]}</button>`).join('')}</div>${USED[p] ? `<button type="button" class="g-swap">${pic ? '설명으로 보기' : '키보드 그림으로 보기'}</button>` : ''}${pic && USED[p] ? U.board(p) : rows(p) + COMMON}`; const sw = box.querySelector('.g-swap'); if (sw) sw.onclick = () => { pic = !pic; show(p); box.querySelector('.g-swap').focus(); }; box.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => show(b.dataset.p, true); if (focus && b.dataset.p === p) b.focus(); }); }; show(at || 'walk');
  };

  // ---- 환경설정
  U.on = read('coach') !== '0';
  U.settings = function (box, changed) {
    const gfx = read('gfx'), g = gfx === 'high' || gfx === 'low' ? gfx : 'auto', pick = (name, id, now, list, more) => `<div class="g-set" role="group" aria-label="${name}"><b>${name}</b><span>${list.map(([v, t]) => `<button type="button" data-s="${id}" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</span><small>${more}</small></div>`;
    box.innerHTML = pick('소리', 'snd', D.sound.on ? '1' : '0', [['1', '켜기'], ['0', '끄기']], '게임 안에서는 N으로도 바꾼다') + pick('조작 안내', 'coach', U.on ? '1' : '0', [['1', '켜기'], ['0', '끄기']], '게임 안에서 필요한 키를 그때그때 알려 준다') + `<div class="g-set"><b></b><span><button type="button" data-s="again">안내 처음부터 다시 보기</button></span></div>` + pick('2D 운전 화면', 'turn', read('turn') === '0' ? '0' : '1', [['1', '차를 따라 돌기'], ['0', '돌지 않기']], '어지러우면 돌지 않기. 늘 북쪽이 위다') + pick('3D 운전 그래픽', 'gfx', g, [['auto', '자동'], ['high', '보통'], ['low', '낮음']], '화면이 끊기면 낮음');
    box.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => {
      const s = b.dataset.s, v = b.dataset.v; if (s === 'snd' && (v === '1') !== D.sound.on) D.sound.toggle(); if (s === 'coach') { U.on = v === '1'; save('coach', v); if (!U.on) hide(); } if (s === 'gfx') save('gfx', v === 'auto' ? null : v); if (s === 'turn') { save('turn', v === '0' ? '0' : null); turn(); } if (s === 'again') { U.reset(); U.on = true; save('coach', '1'); }
      if (changed) changed(); U.settings(box, changed); const q = box.querySelector(`[data-s="${s}"]${v ? `[data-v="${v}"]` : ''}`); if (s === 'again') q.textContent = '다시 보여 준다'; q.focus();
    }; });
  };

  // ---- 게임 안 안내: 필요한 때에 한 가지씩 띄우고, 해 보면 사라진다. 한번 해 본 것은 이 브라우저에 적어 두고 다시 띄우지 않는다
  let known = {}, skip = {}, cur = null, hold = 0, shown = 0, rest = 0, scan = 0, went = 0, last = null, area = '', fire = false, el = null; try { (JSON.parse(read('learn')) || []).forEach((k) => { known[k] = 1; }); } catch (e) { /* 깨진 기록은 버린다 */ }
  U.reset = () => { known = {}; skip = {}; save('learn', null); Object.keys(USED).forEach((p) => { seen[p] = 0; save('keys.' + p, null); }); hide(); }; U.known = () => Object.keys(known); U.now = () => cur && cur.id;
  function hide() { cur = null; hold = shown = 0; if (el) el.hidden = true; }
  U.start = () => { skip = {}; rest = 0.8; went = 0; last = null; hide(); };
  const nearFire = (Z) => { const p = Z.me, W = globalThis.G.W, H = globalThis.G.H, F = Z.fireL.fire, px = Math.floor(p.x), py = Math.floor(p.y); if (p.f !== Z.ff) return false; for (let y = Math.max(0, py - 7); y <= Math.min(H - 1, py + 7); y++) for (let x = Math.max(0, px - 7); x <= Math.min(W - 1, px + 7); x++) { if (F[y * W + x] < 0.2) continue; const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y); if (d > 7) continue; let ok = true; for (let i = 1; i < d * 2 && ok; i++) ok = !!Z.open[Math.floor(p.y + (y + 0.5 - p.y) * i / d / 2) * W + Math.floor(p.x + (x + 0.5 - p.x) * i / d / 2)]; if (ok) return true; } return false; };
  const E = { id: 'hold', k: key('E'), t: '꾹 누르고 있기', s: '아래에 글자가 뜨면 E로 한다' }, tg = (Z) => (Z.target ? Z.target.id : ''), usable = (Z) => !!Z.target && !Z.target.none;
  // when: 띄울 때, did: 하고 있는지(sec초 동안 하면 배운 것으로 친다)
  const STEPS = {
    walk: [Object.assign({ when: (S) => !!S.target, did: (S, k) => !!S.target && !!(k.KeyE || k.Mouse), sec: 0.4 }, E), { id: 'run', k: WASD, t: '뛰기', s: '벨이 울리면 네모 표시로 간다', when: () => true, did: () => went > 3, sec: 0 }],
    drive: [{ id: 'gas', k: key('W'), t: '가속', s: '', when: () => true, did: (G) => G.truck.v > 4, sec: 0 }, { id: 'steer', k: key('A') + key('D'), t: '핸들', s: '', when: () => true, did: (G, k) => !!(k.KeyA || k.KeyD || k.ArrowLeft || k.ArrowRight), sec: 0.35 }, { id: 'brake', k: key('S'), t: '브레이크', s: '멈춘 뒤 다시 누르면 후진', when: (G) => G.truck.v > 8, did: (G, k) => !!(k.KeyS || k.ArrowDown), sec: 0.25 }, { id: 'blast', k: wide('스페이스바'), t: '엔진사이렌', s: '누르고 있으면 앞차가 비켜 준다', when: (G) => G.stuck > 0.6 || G.time > 14, did: (G) => !!G.truck.blast, sec: 0.6 }, { id: 'view', k: key('C'), t: '보는 자리 바꾸기', s: '운전석, 차 뒤', when: (G) => !!D.app3 && G.time > 24, did: (G, k) => !!k.KeyC, sec: 0 }],
    floor: [{ id: 'send', k: key('E'), t: '진압 3, 4에게 맡기기', s: '가까이 가서 꾹 누르면 데리고 나간다', when: (Z) => tg(Z) === 'send', did: (Z, k) => tg(Z) === 'send' && !!k.KeyE, sec: 0.6 }, { id: 'give', k: key('E'), t: '지나가는 대원에게 넘기기', s: '사람을 맡기고 나는 더 찾는다', when: (Z) => tg(Z) === 'give', did: (Z, k) => tg(Z) === 'give' && !!k.KeyE, sec: 0.4 }, { id: 'call', k: key('Q'), t: '다른 대원에게 맡기기', s: '이미 한 명 맡고 있을 때', when: (Z) => tg(Z) === 'full', did: (Z, k) => !!k.KeyQ, sec: 0 }, { id: 'help', k: key('Q') + mouse('r'), t: '도움 부르기', s: '가까운 대원이 이쪽으로 온다', when: (Z) => Z.hands === 'free' && !Z.help && (Z.me.load ? !Z.me.load.aide : !!Z.done), did: (Z, k) => !!k.KeyQ || !!Z.help, sec: 0 }, { id: 'pass', k: key('R'), t: '관창 내려놓기', s: '불을 다 껐으면 놓고 사람을 찾는다', when: (Z) => !!Z.done && Z.hands === 'hose', did: (Z, k) => !!Z.done && Z.hands !== 'hose', sec: 0 },
      Object.assign({ when: usable, did: (Z, k) => usable(Z) && !!k.KeyE, sec: 0.4 }, E), { id: 'move', k: WASD + mouse(''), t: '걷기, 둘러보기', s: '보는 쪽은 마우스', when: () => true, did: () => went > 1.6, sec: 0 },
      { id: 'jet', k: mouse('l'), t: '직사로 불 끄기', s: '불 밑동을 겨누고 끊어 쏜다', when: (Z) => !!Z.wet && Z.hands === 'hose' && fire, did: (Z) => Z.spray === 1, sec: 0.6 }, { id: 'fog', k: mouse('r'), t: '분무로 식히기', s: '가까운 열과 연기를 밀어낸다', when: (Z) => !!known.jet && !!Z.wet && Z.hands === 'hose' && fire, did: (Z) => Z.spray === 2, sec: 0.6 },
      { id: 'low', k: key('Shift'), t: '낮추기', s: '연기 밑은 덜 뜨겁고 더 보인다', when: (Z) => { const p = Z.me; return !p.crouch && !p.load && !p.aid && !p.stair && (p.smoke > 0.25 || p.heat > 0.3); }, did: (Z) => !!Z.me.crouch, sec: 0.7 }],
  };
  function draw() { if (!el) { el = document.createElement('div'); el.id = 'coach'; document.getElementById('hud').append(el); } el.className = ''; el.innerHTML = `<span>${cur.k}</span><p><b>${cur.t}</b>${cur.s ? `<small>${cur.s}</small>` : ''}</p>`; el.hidden = false; }
  // o는 그 자리의 상태(소방서 S, 운전 G, 건물 Z), me는 걷는 사람, k는 눌린 키
  U.tick = function (at, o, me, k, dt) {
    if (at !== area) { area = at; U.start(); } if (!U.on) return; if (me) { if (last) { const d = Math.hypot(me.x - last[0], me.y - last[1]); if (d < 1) went += d; } last = [me.x, me.y]; }
    if (at === 'floor' && (scan -= dt) <= 0) { scan = 0.25; fire = nearFire(o); }
    // 띄우기 전에 스스로 한 것도 배운 것으로 친다
    if (cur && cur.ok) { if ((rest -= dt) <= 0) { hide(); rest = 0.5; } return; }
    if (cur) {
      shown += dt; if (cur.did(o, k)) { hold += dt; if (hold >= cur.sec) { known[cur.id] = 1; save('learn', JSON.stringify(U.known())); cur = Object.assign({}, cur, { ok: 1 }); el.className = 'ok'; rest = 0.8; return; } }
      if (shown > 16) { skip[cur.id] = 1; hide(); rest = 1; } else if (!cur.when(o)) { if ((rest -= dt) < -1.5) { hide(); rest = 0.3; } } else rest = 0;
      const up = cur && STEPS[at].findIndex((q) => q.id === cur.id), q = cur && at === 'floor' && STEPS[at].slice(0, Math.min(up, 3)).find((s) => !known[s.id] && !skip[s.id] && s.when(o)); if (q) { cur = q; hold = shown = rest = 0; draw(); } return;
    }
    if ((rest -= dt) > 0) return; const q = STEPS[at].find((s) => !known[s.id] && !skip[s.id] && s.when(o)); if (q) { cur = q; hold = shown = rest = 0; draw(); }
  };
})(globalThis.D = globalThis.D || {});
