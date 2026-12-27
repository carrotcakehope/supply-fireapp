// 시작점: 조작, 화면 글자, 소리, 첫 화면과 결과. 건물 규칙은 site.js, 그림은 view.js
(function (D) {
  'use strict';
  const $ = (id) => document.getElementById(id), V = D.view, E = D.ENTER, SCR = $('screen'), app = D.app = { manual: false, pause: false }, keys = {}, mouse = { x: 0, y: 0, used: false, l: false, r: false }, KEYS = ['x', 'y', 'step', 'low', 'ox', 'oy'];
  const R = D.ride; const tap = {}; let Z = null, from = null, place = 'villa', acc = 0, past = [], low = false, pad = false, radio = 0 /* 무전 고르는 창이 닫히기까지 남은 초 */, padT = 0, padF = null, tabs = '', floorOpt = null, way = 'station', page = '', todo = '', late = 110, clock = 0, goalT = 0, intro = false;
  const LATE = [[110, '2분 안'], [150, '2~3분'], [200, '3분 넘김']], WAYS = [['station', '소방서부터'], ['road', '운전부터'], ['floor', '건물부터']], GD = D.guide;
  app.get = () => Z; app.live = () => R.G ? R.live() : !!Z && Z.state !== 'over';
  // 소방서나 운전부터 시작한다. 도착하면 결과에서 건물 안으로 이어진다
  app.ride = function (seed, at, id) { D.sound.release(true); TURN.clear(); Z = app.Z = null; D.sound.floor(null, 0, false); app.pause = false; clean(); mouse.used = false; $('pad').hidden = true; pad = false; SCR.hidden = true; $('hud').hidden = false; goalT = banT = 0; intro = false; cleared.length = 0; $('goalCard').hidden = $('banner').hidden = true; $('radio').textContent = ''; /* 앞 판의 목표 카드, 큰 글자, 무전 기록이 다음 출동에 따라오지 않게 */ app.at = at; R.start(seed, at, id); };

  // ---- 시작과 끝
  app.start = function (opt) {
    D.sound.release(true); R.stop(); D.sound.update({ truck: { v: 0 } }, 0, false); const o = Object.assign({ seed: Date.now() % 100000, late, place }, opt); place = o.place; padF = null; tabs = ''; from = o; $('todo').hidden = false; Z = app.Z = D.newEntry(o.seed, o); Z.me.pitch = 0; V.start(); acc = 0; past = []; low = pad = app.pause = false; todo = ''; clean(); $('says').textContent = ''; $('pad').hidden = true; SCR.hidden = true; $('hud').hidden = false; document.body.className = 'play floor'; GD.start(); GD.clear(); D.sound.hushVoice(); D.sound.init();
    V.draw(Z, 0); hud(0); goalT = 4; intro = true; $('goalCard').innerHTML = GD.goal(`${D.place(Z.place).name} ${Z.name}`); $('goalCard').hidden = false; const s = `불은 ${Z.name}이다. 관창수가 관창 잡고 관창보조는 뒤를 잘 따라가!`, hi = () => TURN.add({ who: '팀장', text: s, voice: 'mate', ok: () => !!Z && !Z.inside }); TURN.clear(); gabs = []; gabT = 0; cleared.length = 0; banT = 0; $('banner').hidden = true; $('radio').textContent = ''; ending = 0; Z.turns = true; if (GD.fresh('floor')) keysFirst('floor', hi); else hi();
  };
  // 한 건이 끝나면 귀소한다: 잠깐 돌아오는 장면을 보여 주고, 소방서에서 대기하다가 방금 간 곳이 아닌 데로 새 지령을 받는다. 오늘 몇 번 나갔고 몇 명을 구했는지 이어서 센다 (2026-12-27, 사용자가 정함)
  // 세 번 출동하면 근무가 끝나고 종합 결과가 나온다. 세 번은 모두 다른 곳이다 (2026-12-27, 사용자가 정함)
  const DAY = app.day = { n: 0, saved: 0, log: [] }, SHIFT = 3; let backT = 0;
  app.next = (was) => { const went = DAY.log.map((q) => q.id), fresh = D.PLACE_IDS.filter((k) => k !== was && !went.includes(k)), l = fresh.length ? fresh : D.PLACE_IDS.filter((k) => k !== was); return l[Math.floor(Math.random() * l.length)]; };
  app.back = function () {
    if (!Z) return; const was = Z.place; DAY.n++; DAY.saved += Z.saved; DAY.log.push({ id: was, name: `${D.place(was).name} ${Z.name}`, win: Z.state2 === 'win', saved: Z.saved, mine: Z.mine, lost: Z.lost, left: D.stillIn(Z).length, came: from.late || 0, took: Z.took || Z.t }); TURN.clear(); D.sound.hushVoice(); Z = app.Z = null; ending = 0; app.pause = false; document.body.className = ''; $('hud').hidden = true; SCR.hidden = false; SCR.className = 'full'; if (DAY.n >= SHIFT) { finale(); return; }
    const go = () => { if (!backT) return; clearTimeout(backT); backT = 0; app.ride(0, 'station', place = app.next(was)); }; SCR.innerHTML = `<div class="gohome"><div><small>귀소</small><h2>하나119안전센터로 돌아간다</h2><p>장비를 정비하고 다음 출동을 기다린다.</p><p class="n">오늘 출동 <b>${SHIFT}번 중 ${DAY.n}번</b> 구한 사람 <b>${DAY.saved}명</b></p><button class="btn" id="skip">바로 대기</button></div></div>`; backT = setTimeout(go, 4500); $('skip').onclick = go; $('skip').focus();
  };
  function finale() {
    const L = DAY.log, sum = (k) => L.reduce((n, q) => n + q[k], 0), out = L.filter((q) => q.win).length, lost = sum('lost'), left = sum('left'); SCR.className = ''; const word = (q) => [`${q.saved}명 구함`, q.lost && `${q.lost}명 숨짐`, q.left && `${q.left}명 못 찾음`].filter(Boolean).join(', ');
    SCR.innerHTML = `<div class="sheet" id="finale"><div class="head"><div><h2>종합 클리어!</h2><p class="sub">세 번의 출동을 모두 마쳤다. 하나119안전센터, 오늘 근무 끝.</p></div><div class="stamp good">근무<br>종료</div></div>
      <div class="facts"><div><small>구한 사람</small><b>${DAY.saved}명</b></div><div><small>숨진 사람</small><b>${lost}명</b></div><div><small>못 찾은 사람</small><b>${left}명</b></div><div><small>상황 종료한 출동</small><b>${SHIFT}번 중 ${out}번</b></div></div>
      <h3>출동 기록</h3><ol class="shift">${L.map((q) => `<li class="${q.win ? 'good' : 'bad'}"><b>${q.name}</b><span>${q.win ? '상황 종료' : '철수'}</span><span>${word(q)}</span><span>도착까지 ${D.clock(q.came)}, 현장 ${D.clock(q.took)}</span></li>`).join('')}</ol><div class="row"><button class="btn red" id="home">처음 화면</button></div></div>`; $('home').onclick = app.title; $('home').focus();
  }
  app.title = function () { clearTimeout(backT); backT = 0; DAY.n = DAY.saved = 0; DAY.log = []; D.sound.release(true); then = null; TURN.clear(); ending = 0; R.stop(); D.sound.update({ truck: { v: 0 } }, 0, false); Z = app.Z = null; D.sound.floor(null, 0, false); D.sound.hushVoice(); $('hud').hidden = true; document.body.className = ''; SCR.hidden = false; SCR.className = 'full'; menu(''); };
  // 첫 화면은 단추 세 개. 고르는 일과 설명은 그 안에 둔다. Esc나 뒤로를 누르면 첫 화면으로 돌아온다
  function menu(at) {
    const was = page; page = at; const back = (h) => `<div class="top"><button class="back" id="back">← 뒤로</button><h2>${h}</h2></div>`, put = (h) => { SCR.innerHTML = `<div class="title"><div class="in${at ? ' sub' : ''}">${h}</div></div>`; if (at) $('back').onclick = () => menu(''); };
    if (!at) {
      put(`<h1>화재출동</h1><p>새벽 2시 14분, 출동 벨이 울린다.</p><nav><button data-m="start">게임 시작</button><button data-m="how">조작법</button><button data-m="set">환경설정</button>${globalThis.GAMES ? `<a href="${globalThis.GAMES}">게임 목록으로</a>` : ''}</nav><p class="hear">${D.sound.on ? '무전과 현장 소리가 많다. 소리를 켜고 하면 더 재미있다.' : '지금은 소리가 꺼져 있다. 환경설정에서 켜고 하면 더 재미있다.'}</p>`); SCR.firstChild.insertAdjacentHTML('beforeend', '<footer class="legal"><p><b>© 2026 화재출동. All rights reserved.</b>사전 허가 없는 상업적 이용, 재판매 및 무단 배포를 금합니다.</p><p><b>본 작품은 픽션입니다.</b>등장하는 인물, 단체, 지명은 실제와 무관합니다.</p></footer>');
      SCR.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => menu(b.dataset.m); }); (SCR.querySelector(`[data-m="${was}"]`) || SCR.querySelector('[data-m]')).focus();
    } else if (at === 'how') { put(back('조작법') + '<div id="g"></div>'); GD.how($('g')); $('back').focus(); } else if (at === 'set') { put(back('환경설정') + '<div id="g"></div>'); GD.settings($('g'), snd); $('back').focus(); } else choose(put, back);
  }
  // 어디로 출동할까: 기본은 랜덤('any'). 고른 것(where)과 이번 판에 실제로 가는 곳(place)은 따로 둔다
  let where = 'any';
  app.spot = (id) => (where === 'any' ? D.PLACE_IDS[Math.floor(Math.random() * D.PLACE_IDS.length)] : id || where); // 랜덤이면 새 판마다 다시 뽑는다
  function choose(put, back) {
    const few = (id, now, list) => `<div class="pick" data-id="${id}">${list.map(([v, t]) => `<button class="fl${v === now ? ' on' : ''}" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</div>`, fl = [null, ...(where === 'any' ? D.place(D.PLACE_IDS[0]).floors.filter((f) => D.PLACE_IDS.every((k) => D.place(k).floors.includes(f))) : D.place(where).floors)]; /* 랜덤이면 세 곳에 다 있는 층만 */ if (!fl.includes(floorOpt)) floorOpt = null;
    put(`${back('게임 시작')}<fieldset><legend>어디로 출동할까</legend><div class="spots">${['any', ...D.PLACE_IDS].map((k) => { const P = k === 'any' ? { name: '랜덤 출동', short: '어디로 갈지는 지령이 떨어져야 안다' } : D.place(k); return `<button class="opt spot${k === where ? ' on' : ''}" data-v="${k}" aria-pressed="${k === where}"><b>${P.name}</b><small>${P.kind ? P.kind + '<br>' : ''}${P.short}</small></button>`; }).join('')}</div></fieldset><fieldset><legend>어디서부터 할까</legend>${few('way', way, WAYS)}</fieldset>${way === 'floor' ? `<fieldset><legend>소방차가 언제 도착했나</legend>${few('late', late, LATE)}</fieldset><fieldset><legend>불난 층</legend>${few('floor', floorOpt, fl.map((f) => [f, f === null ? '모름' : globalThis.G.FLOOR_NAME[f]]))}</fieldset>` : ''}<button class="start wide" id="go">출동</button>`);
    const again = (id, v) => { choose(put, back); SCR.querySelector(`${id === 'spot' ? '.spot' : `[data-id="${id}"] button`}[data-v="${v}"]`).focus(); };
    SCR.querySelectorAll('.spot').forEach((b) => { b.onclick = () => { where = b.dataset.v; again('spot', where); }; });
    SCR.querySelectorAll('.fl').forEach((b) => { b.onclick = () => { const id = b.parentNode.dataset.id, v = b.dataset.v; if (id === 'way') way = v; else if (id === 'late') late = +v; else floorOpt = v === 'null' ? null : +v; again(id, v); }; });
    $('go').onclick = () => { place = app.spot(); if (way === 'floor') app.start({ late, floor: floorOpt, place }); else app.ride(0, way === 'road' ? 'drive' : 'station', place); }; $('go').focus();
  }
  // 운전이나 화재진압을 처음 시작할 때 시간을 멈추고 키보드 그림을 한 번 보여 준다. then은 창을 닫은 뒤에 할 일
  let then = null;
  function keysFirst(at, go) { app.pause = true; clean(); then = go || null; SCR.hidden = false; SCR.className = ''; SCR.innerHTML = `<div class="sheet mid">${GD.first(at)}<div class="row"><button class="btn red" id="on">시작</button></div></div>`; $('on').onclick = () => stop(false); $('on').focus(); }
  // 화점층에 처음 들어선 순간 멈추고 그림 안내를 띄운다
  function tour() { app.pause = true; clean(); D.sound.floor(Z, 0, false); then = null; SCR.hidden = false; SCR.className = ''; SCR.innerHTML = '<div class="sheet tour" id="t"></div>'; GD.tour($('t'), () => stop(false), '진입하기'); }
  function stop(on) {
    if (!app.live()) return; app.pause = on; clean(); if (on) D.sound.hold(); else D.sound.release(); /* 소리는 끊지 않고 세웠다가 잇는다 */ SCR.hidden = !on; if (!on) { const f = then; then = null; if (f) f(); return; } paused();
  }
  function paused() {
    SCR.className = ''; SCR.innerHTML = `<div class="sheet small"><h2>멈춤</h2><p class="sub">${R.G ? '시간도 멈춰 있다.' : '공기도 멈춰 있다.'}</p><div class="row col"><button class="btn red" id="on">이어서</button><button class="btn" id="how">조작법</button><button class="btn" id="set">환경설정</button><button class="btn" id="re">${R.G ? '처음부터 다시' : '같은 불로 다시'}</button><button class="btn" id="home">처음 화면</button></div></div>`;
    const sub = (h, fill) => { SCR.innerHTML = `<div class="sheet mid"><h2>${h}</h2><div id="g"></div><div class="row"><button class="btn red" id="on">이어서</button><button class="btn" id="up">뒤로</button></div></div>`; fill($('g')); $('on').onclick = () => stop(false); $('up').onclick = paused; $('up').focus(); };
    $('how').onclick = () => sub('조작법', (g) => GD.how(g, spot())); $('set').onclick = () => sub('환경설정', (g) => GD.settings(g, snd));
    $('on').onclick = () => stop(false); $('re').onclick = () => (R.G ? app.ride(R.G.seed, R.from, R.id) : app.start(from)); $('home').onclick = app.title; $('on').focus();
  }
  const spot = () => (!R.G ? 'floor' : R.G.S && R.G.S.state === 'walk' ? 'walk' : 'drive');
  function result() {
    const ok = Z.state2 === 'win', p = Z.me, O = from, m2 = (n) => Math.round(n * D.CELL * D.CELL), char = Z.per[Z.ff].char, burnt = char.reduce((n, h) => n + h, 0), air = Math.floor(p.air * E.last / E.air), left = D.stillIn(Z), NAME = globalThis.G.FLOOR_NAME, rooms = Object.keys(Z.searched).length; D.sound.floor(null, 0, false); document.body.className = ''; $('hud').hidden = true; pad = false;
    const notes = []; if (Z.done) notes.push(['good', `들어간 지 ${D.clock(Z.done)} 만에 불을 다 껐다.`]); else notes.push(['bad', '불을 다 끄지 못했다. 남은 불은 다음 조가 이어받는다.']);
    if (Z.why === 'heat') notes.push(['bad', '열을 너무 받았다. 뜨거우면 한 발 물러나 분무로 식힌다.']); if (Z.why === 'spread') notes.push(['bad', '불이 층 전체로 번져 모두 철수했다. 사람부터 찾더라도 팀장이 부르면 관창을 잡아야 한다.']); if (Z.why === 'air') notes.push(['bad', '경보가 울리면 2분 안에 정문 밖까지 나와야 한다.']); if (Z.why === 'smoke') notes.push(['bad', '면체 없이 연기를 마셨다.']);
    if (Z.mine) notes.push(['good', `우리 조가 ${Z.mine}명을 데리고 나왔다.`]); if (Z.saved - Z.mine > 0) notes.push(['good', `흩어진 대원들이 ${Z.saved - Z.mine}명을 데리고 나왔다.`]); if (Z.lost) notes.push(['bad', `${Z.lost}명은 늦었다. ${Z.S.npcs.filter((n) => n.dead && n.key).sort((a, b) => a.deadAt - b.deadAt).slice(0, 4).map((n) => `${NAME[n.downAt ? n.downAt.f : n.f]} ${n.room} ${D.clock(Math.max(0, n.deadAt - Z.nt0))}`).join(', ')}에 숨이 멎었다. 대답 없는 조용한 방이 가장 급하다. 문이 닫혀 있어도 연기는 틈으로 들어온다.`]);
    if (left.length) notes.push(['bad', `못 찾은 사람: ${left.map((n) => NAME[n.f] + ' ' + n.room).filter((q, i, l) => l.indexOf(q) === i).slice(0, 4).join(', ')}`]);
    if (Z.stood) notes.push(['bad', '뜨거운 문을 서서 열었다. 문을 열면 불길이 위쪽으로 먼저 밀려 나온다.']); if (Z.said.sink) notes.push(['bad', '직사를 길게 쏴서 연기가 내려앉았다. 끊어 쏘면 앞이 덜 막힌다.']); if (Z.rekindle) notes.push(['bad', `적시지 않은 불씨가 ${Z.rekindle}번 다시 붙었다.`]);
    SCR.hidden = false; SCR.className = ''; SCR.innerHTML = `<div class="sheet"><div class="head"><div><h2>${ok ? (Z.lost ? '불을 끄고 모두 데리고 나왔다' : '불을 끄고 모두 구했다') : Z.why === 'exit' ? '공기가 떨어지기 전에 밖으로 나왔다' : Z.why === 'spread' ? '불이 층 전체로 번져 철수했다' : Z.why === 'heat' ? '대원들이 끌고 나왔다' : Z.why === 'air' ? '공기가 다 떨어져 대원들이 끌고 나왔다' : '연기에 쓰러져 대원들이 끌고 나왔다'}</h2><p class="sub">불난 곳: ${D.place(Z.place).name} ${Z.name} ${Z.room.name}. ${Z.closedAt ? '문이 닫혀 있어 불이 방 안에 갇혀 있었다.' : '문이 열려 있어 연기가 복도로 퍼졌다.'}</p></div><div class="stamp${ok ? ' good' : ''}">${ok ? '상황<br>종료' : Z.why === 'exit' ? '교대' : '철수'}</div></div>
      <h3 class="did-h">내가 한 일</h3><ul class="did">${D.myWork(Z).map(([t, v, on]) => `<li class="${on ? 'on' : ''}"><b>${t}</b><span>${v}</span></li>`).join('')}</ul>
      <div class="facts"><div><small>구한 사람</small><b>${Z.saved}명</b></div><div><small>숨진 사람</small><b>${Z.lost}명</b></div><div><small>못 찾은 사람</small><b>${left.length}명</b></div><div><small>걸린 시간</small><b>${D.clock(Z.took || Z.t)}</b></div><div><small>불길 잡기까지</small><b>${Z.out ? D.clock(Z.out) : '못 잡음'}</b></div><div><small>탄 넓이</small><b>${m2(Z.start)}㎡에서 ${m2(burnt)}㎡</b></div><div><small>쓴 물</small><b>${Math.round(Z.water)}L</b></div><div><small>공기용기</small><b>${Z.swaps + 1}개, ${D.clock(air)} 남음</b></div></div>
      <div class="look"><div><h3>끝났을 때 ${Z.name}</h3><canvas id="endMap" width="920" height="560"></canvas></div><div><h3>돌아보기</h3><ul>${notes.map(([k, s]) => `<li class="${k}">${s}</li>`).join('')}</ul><p class="sub">찾아본 방 ${rooms}곳</p></div></div><div class="row"><button class="btn red" id="base">${DAY.n + 1 >= SHIFT ? '귀소하고 근무 마치기' : '귀소하기'}</button>${O.came ? '' : '<button class="btn" id="new">건물부터 다른 불로</button>'}<button class="btn" id="re">같은 불로 다시</button><button class="btn" id="home">처음 화면</button></div></div>`;
    const kn = Z.per[Z.ff].known; for (let k = 0; k < char.length; k++) if (char[k]) kn[k] = Z.fireL.fire[k] > 0.02 ? 1 : 0.2; Z.found = Z.found || 1; D.drawPad($('endMap'), Z, Z.ff); $('base').onclick = app.back; if (!O.came) $('new').onclick = () => app.start({ late: O.late, floor: O.floor, place: app.spot(O.place) }); $('re').onclick = () => app.start(O); $('home').onclick = app.title; $('base').focus();
  }

  // ---- 조작: 걷는 쪽은 화면 기준, 몸은 마우스를 보고 돈다. 물을 쏘는 동안은 반동 때문에 천천히 돈다
  function clean() { Object.keys(keys).forEach((k) => { keys[k] = false; }); mouse.l = mouse.r = false; radio = 0; }
  app.key = function (code) {
    if (code === 'KeyN') { D.sound.toggle(); snd(); return; } if (code === 'Escape' && !Z && !R.G && page) { menu(''); return; } if (!app.live()) return; if (code === 'Escape' && radio > 0) { radio = 0; return; } if (code === 'Escape') { stop(!app.pause); return; } if (app.pause) return; if (R.G) { R.key(code); return; }
    if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') low = !low && !Z.me.load && !Z.me.aid; /* 누르고 있으면 손이 힘들어서 한 번 누르면 낮추고 다시 누르면 일어선다 (2026-12-27, 사용자가 정함) */ if (code === 'KeyR') tap.pass = true; // 짧게 눌러도 놓치지 않게 적어 둔다
    // Q 무전하기: 무엇을 무전할지 숫자로 고른다. 시간은 멈추지 않고 그대로 걸을 수 있다. 8초 동안 안 고르면 닫힌다 (2026-12-27, 사용자가 정함)
    if (code === 'KeyQ' && Z.me.mask) { radio = radio > 0 ? 0 : 8; D.sound.click(); } const pick = radio > 0 && /^(Digit|Numpad)([1-9])$/.exec(code), o = pick && D.radioList(Z)[+pick[2] - 1]; if (o && !o.off) { tap[o.id] = true; radio = 0; } if (pick) return;
    if (pad && /^(Digit|Numpad)[0-5]$/.test(code) && Z.levels.includes(+code.slice(-1))) { padF = +code.slice(-1); padT = 0; D.sound.click(); }
  };
  const snd = () => { $('snd').textContent = D.sound.on ? '소리 켜짐' : '소리 꺼짐'; };
  addEventListener('keydown', (e) => { if ((Z || R.G) && ['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && SCR.hidden) e.preventDefault(); if (e.ctrlKey || e.altKey || e.metaKey) return; if (!e.repeat) app.key(e.code); keys[e.code] = true; });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { if (app.live() && !app.pause && !app.manual) stop(true); });
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; }); $('view').addEventListener('mousedown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; if (e.button === 0) mouse.l = keys.Mouse = true; if (e.button === 2) mouse.r = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = keys.Mouse = false; if (e.button === 2) mouse.r = false; }); addEventListener('contextmenu', (e) => { if (Z || R.G) e.preventDefault(); });
  document.querySelector('.menu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { app.key(b.dataset.k); b.blur(); } });
  app.input = function () {
    const p = Z.me, x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); let aim = null;
    if (mouse.used) { const [X, Y] = V.toWorld(mouse.x, mouse.y); if (Math.hypot(X - p.x, Y - p.y) > 0.45) aim = Math.atan2(Y - p.y, X - p.x); } else if (x || y) aim = Math.atan2(y, x);
    if (Z && (Z.me.load || Z.me.aid)) low = false; /* 사람을 옮긴 뒤 저절로 엎드리지 않게 */ return { x, y, aim, low, use: !!keys.KeyE, jet: mouse.l || !!keys.Space, fog: mouse.r || !!keys.KeyF, pass: !!tap.pass, call: !!tap.call, hurry: !!tap.hurry, here: !!tap.here };
  };
  app.turn = function (i, dt) { // 화면 기준 조작을 규칙이 아는 앞뒤, 좌우로 바꾼다
    const p = Z.me; if (i.go !== undefined) return i; if (i.aim !== null && !pad) { /* 도면을 보는 동안은 마우스를 옮겨도 몸이 안 돈다 */ const e = D.angle(i.aim - p.a), v = Z.spray ? 4.2 : 11; p.a = D.angle(p.a + D.clamp(e * 14, -v, v) * dt); } const c = Math.cos(p.a), s = Math.sin(p.a); return { go: i.x * c + i.y * s, side: -i.x * s + i.y * c, turn: 0, low: i.low, use: i.use, jet: i.jet, fog: i.fog, pass: i.pass, call: i.call, hurry: i.hurry, here: i.here };
  };
  const movers = () => [Z.me, ...Z.pals].concat(Z.team, Z.S.npcs.filter((n) => n.f === E.f));
  app.advance = function (sec, inp) { acc += Math.min(sec, 0.1); while (acc >= 1 / 60 && app.live()) { acc -= 1 / 60; past = movers().map((o) => ({ o, v: KEYS.map((k) => o[k]) })); D.stepEntry(Z, app.turn(inp || app.input(), 1 / 60), 1 / 60); tap.pass = tap.call = tap.hurry = false; events(); } };

  // ---- 말과 소리. 곁에 있는 사람 말은 말풍선으로, 무전은 위쪽 글자로. 누가 언제 말하는지는 turns.js가 정한다
  const near = { 팀장: () => Z.chief, '진압 2': () => Z.mate, '진압 3': () => Z.mate2, '진압 4': () => Z.mate3, 나: () => Z.me };
  app.note = (...q) => note(...q);
  const bubble = (o, text, who) => { V.talk(o, text, who, 60); const mine = V.talks[V.talks.length - 1]; return () => { V.talks = V.talks.filter((q) => q !== mine); }; }, me = (who) => (who === '나' ? '나 (주임)' : who);
  const line = (who, text, warn) => { const e = document.createElement('p'), b = document.createElement('b'); if (warn) e.className = 'warn'; b.textContent = who === '조수석' ? '팀장' : who; /* 조수석에 앉은 사람은 팀장이다. 소리와 말 차례는 '조수석'으로 찾으므로 보이는 이름만 바꾼다 */ e.append(b, text); $('says').append(e); return () => { e.classList.add('old'); setTimeout(() => e.remove(), 400); }; };
  const seen = (e) => { const o = near[e.who] && near[e.who](); return o && o.f === Z.me.f && (o === Z.me || !o.stair) && Math.hypot(o.x - Z.me.x, o.y - Z.me.y) < 9 ? o : null; };
  // 구조대상자와 주고받는 말: 곁에 다른 말풍선이 없을 때 한 마디씩 차례로 뜬다(소리가 없어 무전과는 겹쳐도 된다). 10초 넘게 밀리면 짝째 버린다
  let gabs = [], gabT = 0; // 새 판이면 비운다
  const gabbing = (dt) => { gabT -= dt; if (gabs.length && Z.t - gabs[0].t > 10) gabs = []; if (!gabs.length || gabT > 0 || V.talks.some((q) => q.o.f === Z.me.f && Math.hypot(q.o.x - Z.me.x, q.o.y - Z.me.y) < 4)) return; const e = gabs.shift(), sec = 1.4 + e.text.length * 0.09; gabs.forEach((q) => { q.t = Z.t; }); if (e.o.f !== Z.me.f) { gabs = []; return; } V.talk(e.o, e.text, me(e.who), sec); gabT = sec + 0.3; };
  const show = (e0) => { if (e0.show) return e0.show(); const e = Object.assign({}, e0, { text: D.written(e0.text) }); if (!Z || R.G) return line(e.who, e.text); if (e.o) return bubble(e.o, e.text, e.who); const o = seen(e); return o ? bubble(o, e.text, me(e.who)) : line('무전, ' + (e.who === '나' ? '주임' : e.who), e.text, /^(\d+초!|공기 \d분)/.test(e.text)); };
  // 다른 팀 무전: 소리 없이 왼쪽 구석에 세 줄까지
  const quiet = (e) => { const p = document.createElement('p'), b = document.createElement('b'), l = $('radio'); b.textContent = e.who; p.append(b, D.written(e.text)); l.append(p); while (l.children.length > 3) l.firstChild.remove(); setTimeout(() => p.classList.add('old'), 6500); setTimeout(() => p.remove(), 7000); };
  const TURN = app.turns = D.makeTurns({ show, quiet, busy: () => D.sound.on && D.sound.speaking(), hush: () => D.sound.hushVoice(), hold: () => !!Z && !!Z.await, aside: (e) => !!Z && !R.G && !e.show && (e.o ? e.o.f === Z.me.f : !!seen(e)), speak: (e) => { const mine = e.who === '나', clip = !mine || D.clipOf && D.clipOf(e.who, e.text); if (mine && (!clip || /^(여긴 관창수|하나펌프)/.test(e.text))) D.sound.radio(); /* 내가 무전기를 누르는 소리 */ if (clip) D.sound.say(e.text, e.voice, e.vol || 0, e.who, !!e.o && ![0, 2, 4].includes(e.o.look % 8) /* 갇힌 사람은 그림(man1, 3, 5가 여자)에 맞는 목소리로 */); } }); let ending = 0;
  app.say = (e) => TURN.add(e);
  function note(who, text, warn) { const e = document.createElement('p'), b = document.createElement('b'); if (warn) e.className = 'warn'; b.textContent = who === '조수석' ? '팀장' : who; /* 조수석에 앉은 사람은 팀장이다. 소리와 말 차례는 '조수석'으로 찾으므로 보이는 이름만 바꾼다 */ e.append(b, text); $('says').append(e); while ($('says').children.length > 2) $('says').firstChild.remove(); setTimeout(() => e.classList.add('old'), 3200 + text.length * 70); setTimeout(() => e.remove(), 3700 + text.length * 70); }
  // 도면 펴고 접기. 앞마당에서는 불난 층부터 보여 준다. board: 상황판에서 폈으면 그 앞을 떠날 때 저절로 접힌다
  function open(on) { pad = on; padT = 0; padF = null; tabs = ''; $('pad').hidden = !on; D.sound.click(); Z.planOpen = on; if (on) D.sawPlan(Z); } // 진입하기 전에는 상황판에서 몇 번이든 본다. 면체를 쓴 뒤에도 된다 (2026-12-27, 사용자가 정함)
  function events() {
    const ev = Z.ev; Z.ev = []; for (const e of ev) {
      if (e.n === 'say') { if (e.text) TURN.add(e); }
      else if (e.n === 'gab') { if (e.who !== '나') gabs = []; gabs.push({ o: e.o, who: e.who, text: e.text, t: Z.t }); }
      else if (e.n === 'cry') e.o.cryAt = Z.t, TURN.add({ who: '안에 있는 사람', cry: true, text: e.text, voice: 'caller', vol: [0.95, 0.6, 0.35][e.weak || 0], o: e.o, idle: e.again, ok: () => e.o.state === 'sleep' && !e.o.guide, gone: () => e.o.state === 'down' }); /* 같은 사람이 또 부르는 것은 조용할 때만 */ else if (e.n === 'floor') { banner(globalThis.G.FLOOR_NAME[e.f]); D.sound.door(); } else if (e.n === 'grab' || e.n === 'swap') D.sound.cloth('coat'); else if (e.n === 'safe') D.sound.cloth('pants'); else if (e.n === 'searched') { D.sound.click(); if (e.floor) { const l = D.floorSay(Z, D.floorLook(Z).filter((q) => !q.done)), up = l.filter((q) => q.up).map((q) => q.name), low = l.filter((q) => !q.up).map((q) => q.name); cleared.push([`${e.name} 수색 완료`, [low.length + up.length ? `남은 층: ${[...low, ...up].join(', ')}` : '', up.length ? `${Z.below.length ? '내려가서' : '올라가서'} 다른 팀과 같이 찾자` : ''].filter(Boolean).join('. ') || '모든 층을 다 찾아봤다']); } } else if (e.n === 'plan') open(!pad); else if (e.n === 'touch') { D.sound.click(); V.touch(e.d); if (D.feltDoor(Z, e.d, TURN.idle())) TURN.add({ who: '나', text: '문이 만져진다.', mute: true, idle: true }); /* 그 밖에는 문에 손 표시만 */ } else if (e.n === 'sense') TURN.add({ who: '나', text: e.text, mute: true, wait: 2, ok: () => !!Z && !Z.out });
      else if (e.n === 'step') D.sound.crawl(e.low); else if (e.n === 'mask') D.sound.mask(); else if (e.n === 'charge') D.sound.charge(); else if (e.n === 'feel') D.sound.knock(); else if (e.n === 'yell') { if (e.far) D.sound.radio(); } else if (e.n === 'door') { D.sound.door(); if (e.hot) { D.sound.roll(); V.shake = 1; } } else if (e.n === 'crack') { D.sound.hit(2); V.shake = 0.7; TURN.add({ who: '진압 2', text: '문이 타서 떨어졌습니다!', voice: 'mate' }); }
      else if (e.n === 'census') { intro = false; goalT = 6; $('goalCard').innerHTML = GD.goal2(e.k); $('goalCard').hidden = false; } else if (e.n === 'low') D.sound.alarm(); /* 몇 분 남았는지는 팀장이 말한다 */ else if (e.n === 'win') { pad = false; $('pad').hidden = true; } else if (e.n === 'end') { ending = 0.01; return; } /* 하던 말이 끝나면 결과가 나온다 */
    }
  }
  D.clock = D.clock || ((s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);

  let banT = 0; const cleared = []; /* 수색이 끝난 층. 하나씩 크게 보여 준다 */ function banner(t) { if ($('banner').className && banT > 0) return; $('banner').className = ''; $('banner').textContent = t; $('banner').hidden = false; banT = 1.6; }
  function clearBanner() { if (!cleared.length || $('banner').className && banT > 0 || goalT > 0) return; const [a, b] = cleared.shift(); $('banner').className = 'done'; $('banner').innerHTML = `${a}<small>${b}</small>`; $('banner').hidden = false; banT = 3.4; }
  // ---- 화면 글자
  function hud(dt) {
    if (!Z.inside && !Z.me.mask && Z.me.f === 1) { const board = !Z.planSeen; GD.edge(...(board ? V.toScreen(...E.board) : V.toScreen(...E.door)), board ? '건물 도면' : '정문'); } else GD.edge();
    const p = Z.me, l = D.entryTodo(Z), key = JSON.stringify(l); if (key !== todo) { todo = key; const cur = l.findIndex((q) => !q[1] && !q[3]); GD.steps($('todo'), l, cur, D.entryFoot(Z, cur > l.findIndex((q) => q[0] === '사람 구하기'))); }
    /* 시작 카드는 1.5초 뒤부터 아무 키나 누르면 걷힌다. 걷힐 때까지 팀장은 말을 시작하지 않는다 (2026-12-27) */ if (goalT > 0 && ((goalT -= dt) <= 0 || pad || intro && goalT < 2.5 && Object.values(keys).some(Boolean))) { goalT = 0; intro = false; $('goalCard').hidden = true; }
    const water = !!Z.await, link = Z.link > 0 && Z.hands === 'hose' || water, q = water ? { none: false, name: '물 기다리는 중', hold: 1 } : link ? { none: false, name: `호스 연장 중, ${Math.ceil(Z.link)}초`, hold: 1 } : Z.target; $('use').hidden = !q || pad; if (pad) $('padBar').style.width = (q && q.id === 'plan' ? Math.min(100, Z.hold / q.hold * 100) : 0) + '%'; if (link) { $('use').className = 'joint'; $('useText').textContent = q.name; $('useBar').style.width = (water ? Math.min(1, Z.fill / 2.6) : 1 - Z.link / E.link) * 100 + '%'; } else if (q) { $('use').className = q.none ? 'none' : ''; $('useText').textContent = q.name; $('useBar').style.width = Math.min(100, Z.hold / q.hold * 100) + '%'; }
    $('left').textContent = D.clock(Math.ceil(p.air * E.last / E.air)); $('bar').textContent = Math.round(p.air) + '바'; $('huff').hidden = !(p.mask && D.huff(Z) > 1); $('airFill').style.width = p.air / E.air * 100 + '%'; $('air').className = p.air <= E.alarm ? 'gauge bad out' : 'gauge'; $('heatFill').style.width = Math.round(p.heat * 100) + '%'; $('heat').className = p.heat > 0.65 ? 'gauge bad' : p.heat > 0.3 ? 'gauge mid' : 'gauge';
    const g = $('cut').getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); const blind = V.section(g, 230, 104, dt); $('pose').textContent = blind ? p.crouch ? (Z.out ? '낮춰도 눈이 연기 속이다. 창문을 열자' : Z.fogT > 2.5 ? '분무를 오래 쏴서 연기가 내려앉는다. 잠깐 멈추자' : '낮춰도 눈이 연기 속이다. 짧게 분무해 위를 띄우자') : p.load ? '사람을 들고 있어 낮출 수 없다. 벽을 따라가자' : '눈이 연기 속이다. 벽을 짚고 문을 찾자' : p.smoke > 0.25 ? p.crouch ? '낮추면 조금 더 보인다. 대신 느리고 공기가 빨리 닳는다' : '눈높이가 연기 밑이라 앞이 보인다' : '앞쪽 단면: 연기 없음'; $('pose').className = blind ? 'bad' : '';
    $('k-jet').className = !Z.wet ? 'off' : Z.spray === 1 ? 'on' : ''; $('k-fog').className = !Z.wet ? 'off' : Z.spray === 2 ? 'on' : ''; { const t = p.crouch ? '일어서기' : '낮추기'; if ($('lowText').textContent !== t) $('lowText').textContent = t; } $('k-low').className = p.crouch ? 'on' : p.load || p.aid ? 'off' : p.heat > 0.3 ? 'ask' : ''; const mine = Z.hands === 'hose', take = D.canTake(Z), trade = !take && D.canTrade(Z); $('k-jet').hidden = $('k-fog').hidden = !mine; $('k-pass').hidden = !mine && !take && !trade && !p.load; $('passText').textContent = p.load ? '사람 내려놓기' : mine ? '관창 내려놓기' : trade ? '2팀 관창 인계받기' : '관창 다시 잡기'; const h = Z.help, dry = !(h && h.relay) && D.tight(Z); $('k-call').hidden = !p.mask; $('k-call').className = radio > 0 || h && h.who || Z.target && Z.target.none ? 'on' : dry ? 'ask' : ''; $('callText').textContent = radio > 0 ? '무전 닫기' : dry ? '무전하기: 대신 들 대원 부르기' : h ? `무전하기 (${D.helpState(Z)})` : '무전하기'; radioDraw(dt); $('where').textContent = globalThis.G.FLOOR_NAME[p.f]; if (banT > 0 && (banT -= dt) <= 0) $('banner').hidden = true; clearBanner(); GD.floors($('todo'), Z.inside && (Z.done || Z.hands === 'free' || Z.levels.some((f) => Z.clearF[f])) ? D.floorLook(Z) : []);
  }
  // 무전 고르기 창. 글이 바뀔 때만 다시 그린다
  let radioWas = ''; function radioDraw(dt) {
    if (radio > 0) radio -= dt; const on = radio > 0 && Z.me.mask, el = $('talkie'); el.hidden = !on; if (!on) { radioWas = ''; return; }
    const html = '<b>무전하기</b>' + D.radioList(Z).map((o, i) => `<p class="${o.off ? 'off' : ''}"><kbd>${i + 1}</kbd><span>${o.t}<small>${o.s}</small></span></p>`).join(''); if (html !== radioWas) el.innerHTML = radioWas = html;
  }
  function padDraw() {
    const f = padF === null ? 1 : padF /* 계단 자리부터 알게 1층을 먼저 편다 */, up = Z.levels.filter((q) => q > 0).sort((p, q) => p - q), lv = up.concat(Z.levels.filter((q) => q < 1)); /* 1층부터 위로, 지하는 끝 */ if (String(f) !== tabs) { tabs = String(f); $('padTabs').innerHTML = lv.map((q) => `<button data-f="${q}" class="${q === f ? 'on' : ''}${q === Z.ff ? ' fire' : ''}"><b>${globalThis.G.FLOOR_NAME[q]}</b>${q === Z.ff ? '<small>화점층</small>' : ''}</button>`).join(''); }
    D.drawPlan($('padMap'), Z, f);
  }
  $('padTabs').addEventListener('mousedown', (e) => { const b = e.target.closest('button'); if (b && Z) { padF = +b.dataset.f; padT = 0; e.stopPropagation(); } });
  app.draw = function (dt) {
    if (!Z) return; const k = D.clamp(acc * 60, 0, 1), now = past.map(({ o, v }) => { const keep = KEYS.map((q) => o[q]); if (Math.abs(o.x - v[0]) + Math.abs(o.y - v[1]) < 1) KEYS.forEach((q, i) => { if (typeof v[i] === 'number' && typeof o[q] === 'number') o[q] = D.lerp(v[i], o[q], k); }); return { o, keep }; });
    V.draw(Z, dt); hud(dt); now.forEach(({ o, keep }) => KEYS.forEach((q, i) => { if (keep[i] !== undefined) o[q] = keep[i]; })); if (pad && (Z.inside || Math.hypot(Z.me.x - E.board[0], Z.me.y - E.board[1]) > 3)) open(false); if (pad && (padT -= dt) <= 0) { padT = 0.12; padDraw(); }
  };
  const aimAt = () => { const S = R.G.S; if (!S || !mouse.used) return null; const [X, Y] = D.town.toWorld(mouse.x, mouse.y); return Math.hypot(X - S.me.x, Y - S.me.y) > 0.4 ? Math.atan2(Y - S.me.y, X - S.me.x) : null; };
  app.tick = function (dt, inp) { if (R.G) { if (app.pause) return; R.advance(dt, inp || R.input(keys, aimAt())); if (!R.G) return; TURN.step(dt); R.sound(dt, R.live()); R.draw(dt); const s = spot(), S = R.G.S; if (R.live() && !S && GD.fresh('drive')) { R.sound(0, false); keysFirst('drive'); return; } if (R.live() && R.G.state !== 'done' && (!S || s === 'walk')) GD.tick(s, S || R.G, S ? S.me : null, keys, dt); else GD.start(); return; } if (!Z || app.pause) return; if (app.live()) app.advance(dt, inp); if (ending || app.live() && !intro) TURN.step(dt); if (ending) { ending += dt; if (TURN.idle() || ending > 9) { ending = 0; TURN.clear(); result(); } else app.draw(dt); return; } if (!app.live()) return; D.sound.floor(Z, dt, true); gabbing(dt); app.draw(dt); GD.tick('floor', Z, Z.me, keys, dt); if (Z.inside && !Z.out && !Z.br && GD.tourFresh()) tour(); };
  function frame(t) { requestAnimationFrame(frame); /* 먼저 예약해서 한 장면에 오류가 나도 게임이 서지 않는다 */ const dt = Math.min(0.05, (t - clock) / 1000 || 0); clock = t; if (!app.manual) app.tick(dt); }
  addEventListener('resize', () => { if (R.G) R.draw(0); else if (Z) app.draw(0); }); // 멈춘 동안에도 창 크기를 바꾸면 판을 다시 그린다
  snd(); app.title(); requestAnimationFrame(frame);
})(globalThis.D = globalThis.D || {});
