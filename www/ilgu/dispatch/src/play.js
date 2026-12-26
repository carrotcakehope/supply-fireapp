// 시작점: 조작, 화면 글자, 소리, 첫 화면과 결과. 건물 규칙은 site.js, 그림은 view.js
(function (D) {
  'use strict';
  const $ = (id) => document.getElementById(id), V = D.view, E = D.ENTER, SCR = $('screen'), app = D.app = { manual: false, pause: false }, keys = {}, mouse = { x: 0, y: 0, used: false, l: false, r: false }, KEYS = ['x', 'y', 'step', 'low'];
  const R = D.ride; const tap = {}; let Z = null, from = null, place = 'villa', acc = 0, past = [], low = false, pad = false, padT = 0, padF = null, tabs = '', floorOpt = null, todo = '', late = 110, clock = 0;
  const LATE = [[70, '일찍 도착', '불이 아직 방 한쪽에 머문다'], [110, '제때 도착', '방 하나가 타고 있다'], [200, '늦게 도착', '방 전체가 타고 복도까지 연기가 찼다']];
  app.get = () => Z; app.live = () => R.G ? R.live() : !!Z && Z.state !== 'over';
  // 소방서나 운전부터 시작한다. 도착하면 결과에서 건물 안으로 이어진다
  app.ride = function (seed, at, id, old) { Z = app.Z = null; D.sound.floor(null, 0, false); app.pause = false; clean(); mouse.used = false; $('pad').hidden = true; pad = false; SCR.hidden = true; $('hud').hidden = false; app.at = at; R.start(seed, at, id, old); };

  // ---- 시작과 끝
  app.start = function (opt) {
    R.stop(); D.sound.update({ truck: { v: 0 } }, 0, false); const o = Object.assign({ seed: Date.now() % 100000, late, place }, opt); place = o.place; padF = null; tabs = ''; from = o; $('todo').hidden = false; Z = app.Z = D.newEntry(o.seed, o); Z.me.pitch = 0; V.start(); acc = 0; past = []; low = pad = app.pause = false; todo = ''; clean(); $('says').textContent = ''; $('pad').hidden = true; SCR.hidden = true; $('hud').hidden = false; document.body.className = 'play floor'; D.sound.hushVoice(); D.sound.init();
    V.draw(Z, 0); hud(0); const s = `불은 ${Z.name}이다. 관창은 네가 잡아.`; V.talk(Z.chief, s, '팀장'); D.sound.say(s, 'mate');
  };
  app.title = function () {
    R.stop(); D.sound.update({ truck: { v: 0 } }, 0, false); Z = app.Z = null; D.sound.floor(null, 0, false); D.sound.hushVoice(); $('hud').hidden = true; document.body.className = ''; SCR.hidden = false; SCR.className = 'full';
    SCR.innerHTML = `<div class="title"><div class="in"><h1>화재출동</h1><p>새벽 2시 14분, 송현안전센터.<br>벨이 울리면 방화복을 입고 소방차를 몰아 현장으로 간다.<br>도착하면 관창을 잡고 들어가 불을 끄고, 못 나온 사람을 찾아 데리고 나온다.</p><fieldset><legend>어디로 출동할까</legend><div class="spots">${D.PLACE_IDS.map((k) => { const P = D.place(k); return `<button class="opt spot${k === place ? ' on' : ''}" data-k="${k}" aria-pressed="${k === place}"><b>${P.kind}</b> <span>${P.addr} ${P.name}</span><small>${P.short}</small></button>`; }).join('')}</div></fieldset><div class="ways"><button class="start" id="all">출동 대기</button><button class="way" id="road">운전부터</button><button class="way" id="third" aria-expanded="false">건물부터</button></div><div id="only" hidden><fieldset><legend>소방차가 언제 도착했나</legend>${LATE.map(([v, a, b]) => `<button class="opt${v === late ? ' on' : ''}" data-v="${v}" aria-pressed="${v === late}"><b>${a}</b><small>${b}</small></button>`).join('')}</fieldset><fieldset><legend>불난 층</legend><div class="pick" id="pickF"></div></fieldset><button class="start wide" id="go">건물 진입</button></div><div class="how"><h3>소방서</h3><span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span><span>뛰기</span><kbd>E</kbd><span>입기, 챙기기, 타기 (누르고 있기)</span><h3>운전</h3><span><kbd>W</kbd> <kbd>S</kbd> <kbd>A</kbd> <kbd>D</kbd></span><span>가속, 브레이크(멈춘 뒤 후진), 핸들</span><kbd>스페이스바</kbd><span>누르는 동안 엔진사이렌. 앞차가 비켜 준다</span><kbd>C</kbd><span>운전석에서 보기, 차 뒤에서 보기. <button class="link" id="old">예전 2D 운전(빌라만)</button></span><h3>건물 안</h3><span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span><span>걷기. 보는 쪽은 마우스</span><kbd>E</kbd><span>면체(1층 입구에서 쓴다), 문 만져 보기, 문과 창문 열기, 사람 데려가기 (누르고 있기)</span><kbd>왼쪽 단추</kbd><span>직사. 멀리 닿지만 오래 쏘면 연기가 내려앉는다</span><kbd>오른쪽 단추</kbd><span>분무. 짧지만 열을 식히고 연기를 띄운다</span><kbd>Shift</kbd><span>누르는 동안 낮추기 (C는 눌러 두기). 열을 피하고 조금 더 보이지만 느리고 공기가 빨리 닳는다</span><kbd>R</kbd><span>관창 내려놓기(우리 조가 흩어져 찾는다), 다시 잡기(돌아온다)</span><kbd>Q</kbd><span>눈앞의 사람을 다른 대원에게 맡기기. 기절한 사람은 둘이 들어야 빠르다</span><kbd>Tab</kbd><span>도면 단말기. 숫자 1~5와 0(지하)으로 층 바꾸기</span></div></div></div>`;
    const pickF = () => { const l = [null, ...D.place(place).floors]; if (!l.includes(floorOpt)) floorOpt = null; $('pickF').innerHTML = l.map((f) => `<button class="fl${f === floorOpt ? ' on' : ''}" data-f="${f}" aria-pressed="${f === floorOpt}">${f === null ? '모름' : globalThis.G.FLOOR_NAME[f]}</button>`).join(''); SCR.querySelectorAll('.fl').forEach((b) => { b.onclick = () => { floorOpt = b.dataset.f === 'null' ? null : +b.dataset.f; pickF(); }; }); }; pickF();
    SCR.querySelectorAll('.spot').forEach((b) => { b.onclick = () => { place = b.dataset.k; SCR.querySelectorAll('.spot').forEach((q) => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); pickF(); }; });
    SCR.querySelectorAll('.opt:not(.spot)').forEach((b) => { b.onclick = () => { late = +b.dataset.v; SCR.querySelectorAll('.opt:not(.spot)').forEach((q) => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); }; }); $('go').onclick = () => app.start({ late, floor: floorOpt, place }); $('all').onclick = () => app.ride(0, 'station', place); $('road').onclick = () => { location.href = `drive3d.html#to=${place}`; }; $('old').onclick = () => app.ride(0, 'drive', 'villa', true); $('third').onclick = () => { const b = $('only'); b.hidden = !b.hidden; $('third').setAttribute('aria-expanded', !b.hidden); }; $('all').focus();
  };
  function stop(on) {
    if (!app.live()) return; app.pause = on; clean(); if (R.G) R.sound(0, false); else D.sound.floor(Z, 0, false); SCR.hidden = !on; if (!on) return; D.sound.hushVoice(); SCR.className = ''; SCR.innerHTML = `<div class="sheet small"><h2>멈춤</h2><p class="sub">${R.G ? '시간도 멈춰 있다.' : '공기도 멈춰 있다.'}</p><div class="row"><button class="btn red" id="on">이어서</button><button class="btn" id="re">${R.G ? '처음부터 다시' : '같은 불로 다시'}</button><button class="btn" id="home">처음 화면</button></div></div>`;
    $('on').onclick = () => stop(false); $('re').onclick = () => (R.G ? app.ride(R.G.seed, R.from, R.id, R.old) : app.start(from)); $('home').onclick = app.title; $('on').focus();
  }
  function result() {
    const ok = Z.state2 === 'win', p = Z.me, O = from, m2 = (n) => Math.round(n * D.CELL * D.CELL), char = Z.per[Z.ff].char, burnt = char.reduce((n, h) => n + h, 0), air = Math.floor(p.air * E.last / E.air), left = D.stillIn(Z), NAME = globalThis.G.FLOOR_NAME, rooms = Object.keys(Z.searched).length; D.sound.floor(null, 0, false); document.body.className = ''; $('hud').hidden = true; pad = false;
    const notes = []; if (Z.done) notes.push(['good', `들어간 지 ${D.clock(Z.done)} 만에 불을 다 껐다.`]); else notes.push(['bad', '불을 다 끄지 못했다. 남은 불은 다음 조가 이어받는다.']);
    if (Z.why === 'heat') notes.push(['bad', '열을 너무 받았다. 뜨거우면 한 발 물러나 분무로 식힌다.']); if (Z.why === 'spread') notes.push(['bad', '불이 층 전체로 번져 모두 철수했다. 사람부터 찾더라도 팀장이 부르면 관창을 잡아야 한다.']); if (Z.why === 'air') notes.push(['bad', '경보가 울리면 1분 안에 1층 입구까지 내려와야 한다.']); if (Z.why === 'smoke') notes.push(['bad', '면체 없이 연기를 마셨다.']);
    if (Z.mine) notes.push(['good', `우리 조가 ${Z.mine}명을 데리고 나왔다.`]); if (Z.saved - Z.mine > 0) notes.push(['good', `흩어진 대원들이 ${Z.saved - Z.mine}명을 데리고 나왔다.`]); if (Z.lost) notes.push(['bad', `${Z.lost}명은 늦었다. ${Z.S.npcs.filter((n) => n.dead && n.key).sort((a, b) => a.deadAt - b.deadAt).slice(0, 4).map((n) => `${NAME[n.downAt ? n.downAt.f : n.f]} ${n.room} ${D.clock(Math.max(0, n.deadAt - Z.nt0))}`).join(', ')}에 숨이 멎었다. 문이 열린 조용한 방이 가장 급하다.`]);
    if (left.length) notes.push(['bad', `못 찾은 사람: ${left.map((n) => NAME[n.f] + ' ' + n.room).filter((q, i, l) => l.indexOf(q) === i).slice(0, 4).join(', ')}`]);
    if (Z.stood) notes.push(['bad', '뜨거운 문을 서서 열었다. 문을 열면 불길이 위쪽으로 먼저 밀려 나온다.']); if (Z.said.sink) notes.push(['bad', '직사를 길게 쏴서 연기가 내려앉았다. 끊어 쏘면 앞이 덜 막힌다.']); if (Z.rekindle) notes.push(['bad', `적시지 않은 불씨가 ${Z.rekindle}번 다시 붙었다.`]);
    SCR.hidden = false; SCR.className = ''; SCR.innerHTML = `<div class="sheet"><div class="head"><div><h2>${ok ? (Z.lost ? '불을 끄고 모두 데리고 나왔다' : '불을 끄고 모두 구했다') : Z.why === 'exit' ? '공기가 떨어지기 전에 밖으로 나왔다' : Z.why === 'spread' ? '불이 층 전체로 번져 철수했다' : Z.why === 'heat' ? '대원들이 끌고 나왔다' : Z.why === 'air' ? '공기가 다 떨어져 대원들이 끌고 나왔다' : '연기에 쓰러져 대원들이 끌고 나왔다'}</h2><p class="sub">불난 곳: ${D.place(Z.place).name} ${Z.name} ${Z.room.name}. ${Z.closedAt ? '문이 닫혀 있어 불이 방 안에 갇혀 있었다.' : '문이 열려 있어 연기가 복도로 퍼졌다.'}</p></div><div class="stamp${ok ? ' good' : ''}">${ok ? '상황<br>종료' : Z.why === 'exit' ? '교대' : '철수'}</div></div>
      <div class="facts"><div><small>구한 사람</small><b>${Z.saved}명</b></div><div><small>숨진 사람</small><b>${Z.lost}명</b></div><div><small>못 찾은 사람</small><b>${left.length}명</b></div><div><small>걸린 시간</small><b>${D.clock(Z.took || Z.t)}</b></div><div><small>불길 잡기까지</small><b>${Z.out ? D.clock(Z.out) : '못 잡음'}</b></div><div><small>탄 넓이</small><b>${m2(Z.start)}㎡에서 ${m2(burnt)}㎡</b></div><div><small>쓴 물</small><b>${Math.round(Z.water)}L</b></div><div><small>공기통</small><b>${Z.swaps + 1}개, ${D.clock(air)} 남음</b></div></div>
      <div class="look"><div><h3>끝났을 때 ${Z.name}</h3><canvas id="endMap" width="920" height="560"></canvas></div><div><h3>돌아보기</h3><ul>${notes.map(([k, s]) => `<li class="${k}">${s}</li>`).join('')}</ul><p class="sub">찾아본 방 ${rooms}곳</p></div></div><div class="row"><button class="btn red" id="new">다른 불로 다시</button><button class="btn" id="re">같은 불로 다시</button><button class="btn" id="home">처음 화면</button></div></div>`;
    const kn = Z.per[Z.ff].known; for (let k = 0; k < char.length; k++) if (char[k]) kn[k] = Z.fireL.fire[k] > 0.02 ? 1 : 0.2; Z.found = Z.found || 1; D.drawPad($('endMap'), Z, Z.ff); $('new').onclick = () => app.start({ late: O.late, floor: O.came ? null : O.floor, place: O.place }); $('re').onclick = () => app.start(O); $('home').onclick = app.title; $('new').focus();
  }

  // ---- 조작: 걷는 쪽은 화면 기준, 몸은 마우스를 보고 돈다. 물을 쏘는 동안은 반동 때문에 천천히 돈다
  function clean() { Object.keys(keys).forEach((k) => { keys[k] = false; }); mouse.l = mouse.r = false; }
  app.key = function (code) {
    if (code === 'KeyN') { D.sound.toggle(); snd(); return; } if (!app.live()) return; if (code === 'Escape') { stop(!app.pause); return; } if (app.pause) return; if (R.G) { R.key(code); return; }
    if (code === 'KeyC') low = !low; if (code === 'KeyR') tap.pass = true; if (code === 'KeyQ') tap.call = true; // 짧게 눌러도 놓치지 않게 적어 둔다
    if (pad && /^(Digit|Numpad)[0-5]$/.test(code) && Z.levels.includes(+code.slice(-1))) { padF = +code.slice(-1); padT = 0; D.sound.click(); } if (code === 'Tab' || code === 'KeyM') { pad = !pad; padT = 0; padF = null; $('pad').hidden = !pad; D.sound.click(); }
  };
  const snd = () => { $('snd').textContent = D.sound.on ? '소리 켜짐' : '소리 꺼짐'; };
  addEventListener('keydown', (e) => { if ((Z || R.G) && ['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && SCR.hidden) e.preventDefault(); if (e.ctrlKey || e.altKey || e.metaKey) return; if (!e.repeat) app.key(e.code); keys[e.code] = true; });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { if (app.live() && !app.pause && !app.manual) stop(true); });
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; }); $('view').addEventListener('mousedown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; if (e.button === 0) mouse.l = keys.Mouse = true; if (e.button === 2) mouse.r = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = keys.Mouse = false; if (e.button === 2) mouse.r = false; }); addEventListener('contextmenu', (e) => { if (Z || R.G) e.preventDefault(); });
  document.querySelector('.menu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { app.key(b.dataset.k); b.blur(); } });
  app.input = function () {
    const p = Z.me, x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); let aim = null;
    if (mouse.used) { const [X, Y] = V.toWorld(mouse.x, mouse.y); if (Math.hypot(X - p.x, Y - p.y) > 0.45) aim = Math.atan2(Y - p.y, X - p.x); } else if (x || y) aim = Math.atan2(y, x);
    return { x, y, aim, low: low || !!(keys.ShiftLeft || keys.ShiftRight), use: !!keys.KeyE, jet: mouse.l || !!keys.Space, fog: mouse.r || !!keys.KeyF, pass: !!tap.pass, call: !!tap.call };
  };
  app.turn = function (i, dt) { // 화면 기준 조작을 규칙이 아는 앞뒤, 좌우로 바꾼다
    const p = Z.me; if (i.go !== undefined) return i; if (i.aim !== null) { const e = D.angle(i.aim - p.a), v = Z.spray ? 4.2 : 11; p.a = D.angle(p.a + D.clamp(e * 14, -v, v) * dt); } const c = Math.cos(p.a), s = Math.sin(p.a); return { go: i.x * c + i.y * s, side: -i.x * s + i.y * c, turn: 0, low: i.low, use: i.use, jet: i.jet, fog: i.fog, pass: i.pass, call: i.call };
  };
  const movers = () => [Z.me, ...Z.pals].concat(Z.team, Z.S.npcs.filter((n) => n.f === E.f));
  app.advance = function (sec, inp) { acc += Math.min(sec, 0.1); while (acc >= 1 / 60 && app.live()) { acc -= 1 / 60; past = movers().map((o) => ({ o, v: KEYS.map((k) => o[k]) })); D.stepEntry(Z, app.turn(inp || app.input(), 1 / 60), 1 / 60); tap.pass = tap.call = false; events(); } };

  // ---- 말과 소리. 곁에 있는 사람 말은 말풍선으로, 무전은 위쪽 글자로
  const near = { 팀장: () => Z.chief, '진압 2': () => Z.mate, '진압 3': () => Z.mate2, 나: () => Z.me };
  app.note = (...q) => note(...q);
  function note(who, text, warn) { const e = document.createElement('p'), b = document.createElement('b'); if (warn) e.className = 'warn'; b.textContent = who; e.append(b, text); $('says').append(e); while ($('says').children.length > 2) $('says').firstChild.remove(); setTimeout(() => e.classList.add('old'), 3200 + text.length * 70); setTimeout(() => e.remove(), 3700 + text.length * 70); }
  function events() {
    const ev = Z.ev; Z.ev = []; for (const e of ev) {
      if (e.n === 'say') { if (!e.text) continue; const o = near[e.who] && near[e.who](); if (o && o.f === Z.me.f && Math.hypot(o.x - Z.me.x, o.y - Z.me.y) < 9) V.talk(o, e.text, e.who); else note('무전, ' + e.who, e.text); if (e.who !== '나') D.sound.say(e.text, e.voice, 0, e.who); else D.sound.radio(); }
      else if (e.n === 'cry') { V.talk(e.o, e.text, '안에 있는 사람'); D.sound.say(e.text, 'caller', [0.95, 0.6, 0.35][e.weak || 0]); } else if (e.n === 'floor') { banner(globalThis.G.FLOOR_NAME[e.f]); D.sound.door(); } else if (e.n === 'grab' || e.n === 'swap') D.sound.cloth('coat'); else if (e.n === 'safe') D.sound.cloth('pants'); else if (e.n === 'searched') D.sound.click(); else if (e.n === 'touch') { D.sound.click(); V.talk(Z.me, '문이 만져진다.', '나'); }
      else if (e.n === 'step') D.sound.crawl(e.low); else if (e.n === 'mask') D.sound.mask(); else if (e.n === 'charge') D.sound.charge(); else if (e.n === 'feel') D.sound.knock(); else if (e.n === 'door') { D.sound.door(); if (e.hot) { D.sound.roll(); V.shake = 1; } } else if (e.n === 'crack') { D.sound.hit(2); V.shake = 0.7; V.talk(Z.mate, '문이 타서 떨어졌습니다!', '진압 2'); }
      else if (e.n === 'low') { D.sound.alarm(); note('공기호흡기 경보', Z.spare ? '1분 남았다. 1층 정문에서 공기통을 바꾼다' : '1분 남았다. 1층 정문으로 나간다', true); } else if (e.n === 'win') { pad = false; $('pad').hidden = true; } else if (e.n === 'end') { result(); return; }
    }
  }
  D.clock = D.clock || ((s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);

  let banT = 0; function banner(t) { $('banner').textContent = t; $('banner').hidden = false; banT = 1.6; }
  // ---- 화면 글자
  function hud(dt) {
    const p = Z.me, l = D.entryTodo(Z), key = JSON.stringify(l); if (key !== todo) { todo = key; const cur = l.findIndex((q) => !q[1] && !q[3]); $('todo').innerHTML = l.map(([t, ok, more, head], i) => `<li class="${head ? 'head' : ok ? 'ok' : i === cur ? 'cur' : ''}">${more && !ok ? '<small>' + more + '</small>' : ''}${t}</li>`).join(''); }
    const link = Z.link > 0 && Z.hands === 'hose', q = link ? { none: false, name: `호스 연장 중, ${Math.ceil(Z.link)}초`, hold: 1 } : Z.target; $('use').hidden = !q; if (link) { $('use').className = 'joint'; $('useText').textContent = q.name; $('useBar').style.width = (1 - Z.link / E.link) * 100 + '%'; } else if (q) { $('use').className = q.none ? 'none' : ''; $('useText').textContent = q.name; $('useBar').style.width = Math.min(100, Z.hold / q.hold * 100) + '%'; }
    $('left').textContent = D.clock(Math.ceil(p.air * E.last / E.air)); $('bar').textContent = Math.round(p.air) + '바'; $('airFill').style.width = p.air / E.air * 100 + '%'; $('air').className = p.air <= E.alarm ? 'gauge bad out' : 'gauge'; $('heatFill').style.width = Math.round(p.heat * 100) + '%'; $('heat').className = p.heat > 0.65 ? 'gauge bad' : p.heat > 0.3 ? 'gauge mid' : 'gauge';
    const g = $('cut').getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); const blind = V.section(g, 230, 104, dt); $('pose').textContent = blind ? p.crouch ? (Z.out ? '낮춰도 눈이 연기 속이다. 창문을 열자' : '낮춰도 눈이 연기 속이다. 분무로 위를 띄우자') : p.load ? '사람을 들고 있어 낮출 수 없다. 벽을 따라가자' : '눈이 연기 속이다. 벽을 짚고 문을 찾자' : p.smoke > 0.25 ? p.crouch ? '낮추면 조금 더 보인다. 대신 느리고 공기가 빨리 닳는다' : '눈높이가 연기 밑이라 앞이 보인다' : '앞쪽 단면: 연기 없음'; $('pose').className = blind ? 'bad' : '';
    $('k-jet').className = !Z.wet ? 'off' : Z.spray === 1 ? 'on' : ''; $('k-fog').className = !Z.wet ? 'off' : Z.spray === 2 ? 'on' : ''; $('k-low').className = p.crouch ? 'on' : p.load || p.aid ? 'off' : p.heat > 0.3 ? 'ask' : ''; const mine = Z.hands === 'hose', take = D.canTake(Z), trade = !take && D.canTrade(Z); $('k-jet').hidden = $('k-fog').hidden = !mine; $('k-pass').hidden = !mine && !take && !trade && !p.load; $('passText').textContent = p.load ? '사람 내려놓기' : mine ? '관창 내려놓기' : trade ? '2팀 관창 넘겨받기' : '관창 다시 잡기'; $('k-call').hidden = !(Z.target && Z.target.n); $('k-call').className = Z.target && Z.target.none ? 'on' : ''; $('where').textContent = globalThis.G.FLOOR_NAME[p.f]; if (banT > 0 && (banT -= dt) <= 0) $('banner').hidden = true;
  }
  function padDraw() {
    const f = padF === null ? Z.me.f : padF, lv = Z.levels.slice().reverse(), key = f + '|' + lv.map((q) => D.floorDone(Z, q).join('/') + (Z.clearF[q] ? 'O' : '')).join(); if (key !== tabs) { tabs = key; $('padTabs').innerHTML = lv.map((q) => `<button data-f="${q}" class="${q === f ? 'on' : ''}${q === Z.ff ? ' fire' : ''}"><b>${globalThis.G.FLOOR_NAME[q]}</b><small>${Z.clearF[q] ? '○ 다 찾음' : D.floorDone(Z, q).join('/') + ' 찾음'}</small></button>`).join(''); }
    D.drawPad($('padMap'), Z, f);
  }
  $('padTabs').addEventListener('mousedown', (e) => { const b = e.target.closest('button'); if (b && Z) { padF = +b.dataset.f; padT = 0; e.stopPropagation(); } });
  app.draw = function (dt) {
    if (!Z) return; const k = D.clamp(acc * 60, 0, 1), now = past.map(({ o, v }) => { const keep = KEYS.map((q) => o[q]); if (Math.abs(o.x - v[0]) + Math.abs(o.y - v[1]) < 1) KEYS.forEach((q, i) => { if (typeof v[i] === 'number' && typeof o[q] === 'number') o[q] = D.lerp(v[i], o[q], k); }); return { o, keep }; });
    V.draw(Z, dt); hud(dt); now.forEach(({ o, keep }) => KEYS.forEach((q, i) => { if (keep[i] !== undefined) o[q] = keep[i]; })); if (pad && (padT -= dt) <= 0) { padT = 0.12; padDraw(); }
  };
  const aimAt = () => { const S = R.G.S; if (!S || !mouse.used) return null; const [X, Y] = D.town.toWorld(mouse.x, mouse.y); return Math.hypot(X - S.me.x, Y - S.me.y) > 0.4 ? Math.atan2(Y - S.me.y, X - S.me.x) : null; };
  app.tick = function (dt, inp) { if (R.G) { if (app.pause) return; R.advance(dt, inp || R.input(keys, aimAt())); if (!R.G) return; R.sound(dt, R.live()); R.draw(dt); return; } if (!Z || app.pause) return; if (app.live()) app.advance(dt, inp); if (!app.live()) return; D.sound.floor(Z, dt, true); app.draw(dt); };
  function frame(t) { const dt = Math.min(0.05, (t - clock) / 1000 || 0); clock = t; if (!app.manual) app.tick(dt); requestAnimationFrame(frame); }
  addEventListener('resize', () => { if (R.G) R.draw(0); else if (Z) app.draw(0); }); // 멈춘 동안에도 창 크기를 바꾸면 판을 다시 그린다
  // 3D 운전에서 도착해 넘어오면 바로 건물 안에서 시작한다
  const from3 = new URLSearchParams(location.hash.slice(1)); if (D.PLACES[from3.get('in')]) place = from3.get('in');
  snd(); app.title(); if (from3.has('in')) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* 파일로 열면 막힐 수 있다. 그대로 둬도 된다 */ } app.start({ seed: +from3.get('seed') || 1, late: +from3.get('late') || 110, came: true, place }); } requestAnimationFrame(frame);
})(globalThis.D = globalThis.D || {});
