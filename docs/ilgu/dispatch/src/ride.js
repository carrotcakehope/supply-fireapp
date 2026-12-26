// 소방서에서 현장까지: 조작, 소리, 화면 글자, 결과. 규칙은 station.js와 game.js, 그림은 town.js
(function (D) {
  'use strict';
  const $ = (id) => document.getElementById(id), V = D.town, R = D.ride = { G: null, from: 'station', over: false }, KEYS = ['x', 'y', 'step', 'wheel', 'zf', 'zr', 'gf', 'gr']; let acc = 0, past = [], todo = '', tap = {}, pick = 0, navT = 0, endT = 0;
  R.live = () => !!R.G && !R.over;
  // 지령 글은 3층으로 쓰여 있다. 이번 판에 불난 층으로 바꿔 읽는다
  const FL = () => globalThis.G.FLOOR_NAME[D.fireFloor(R.G.seed, R.id)], local = (s) => D.line(s, D.fireFloor(R.G.seed, R.id), R.id);
  const ADDR0 = D.ADDRESS; R.id = 'villa';
  // id는 도착지. 소방서는 어디로 가든 같고, 차고를 나서면 3D 운전 화면으로 넘어간다. old면 예전 2D 운전(빌라만)
  R.start = function (seed, from, id, old) {
    R.id = id || 'villa'; R.old = !!old; const P = D.place(R.id); D.ADDRESS = P.wrong ? [P.addr + ' ' + P.name, ...P.wrong] : ADDR0; $('paperA').textContent = P.addr;
    const G = R.G = D.newGame(seed || (Date.now() % 100000)); R.from = from || 'station'; R.over = false; acc = 0; past = []; todo = ''; tap = {}; pick = 0; endT = 0; $('paperF').textContent = P.name + ' ' + FL(); $('says').textContent = ''; $('ask').hidden = $('wait').hidden = $('paper').hidden = true; V.start(); D.sound.hushVoice(); D.sound.init(); D.sound.shutter(false); D.step(G, { gas: 0, brake: 1, steer: 0 }, 1e-4); G.time = 0;
    if (R.from === 'station') { G.S = D.newStation(G.seed); G.truck.siren = false; } mode(); V.draw(G, 0); hud(0);
  };
  R.stop = () => { R.G = null; R.over = false; D.sound.shutter(false); $('ask').hidden = true; document.body.classList.remove('walk', 'drive'); };
  const mode = () => { const S = R.G.S; document.body.className = 'play ' + (S && S.state === 'walk' ? 'walk' : 'drive') + (S && S.state !== 'walk' ? ' sit' : ''); };

  // ---- 한 순간
  R.input = (k, aim) => { const on = (...l) => l.some((q) => k[q]) ? 1 : 0, S = R.G.S; if (S) return { x: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y: on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'), aim, use: !!(k.KeyE || k.Mouse), pick: on('Digit1', 'Numpad1') ? 1 : on('Digit2', 'Numpad2') ? 2 : on('Digit3', 'Numpad3') ? 3 : 0 }; return { gas: on('KeyW', 'ArrowUp'), brake: on('KeyS', 'ArrowDown'), blast: !!k.Space, steer: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') }; };
  // 걷는 쪽은 화면 기준. 몸은 걷는 쪽으로 돌고, 서 있으면 마우스를 본다. 옷이나 문 앞에서는 저절로 그쪽을 본다
  function walk(S, i, dt) {
    const p = S.me; if (i.go !== undefined) return i; const mv = i.x || i.y; let want = mv ? Math.atan2(i.y, i.x) : i.aim; const M = D.STATION.items; if (i.use || !mv) { let best = null, bd = 1.3; for (const id in M) { if (S.has[id] || id === 'coat' && !S.has.pants || id === 'helmet' && !S.has.coat || id === 'button' && S.pressed || id === 'sheet' && S.t < 11.8 || S.t < 0) continue; const d = Math.hypot(M[id].x - p.x, M[id].y - p.y); if (d < bd) { bd = d; best = M[id]; } } if (best) want = Math.atan2(best.y - p.y, best.x - p.x); }
    if (want !== null && want !== undefined) p.a = D.angle(p.a + D.clamp(D.angle(want - p.a) * 13, -11, 11) * dt); const c = Math.cos(p.a), s = Math.sin(p.a), l = Math.hypot(i.x, i.y) || 1, x = i.x / l, y = i.y / l; let go = x * c + y * s, side = -x * s + y * c; return { go, side: side / 0.8, turn: 0, use: i.use, pick: i.pick };
  }
  function remember() { const G = R.G, S = G.S, all = [G.truck].concat(G.F.cars, G.F.peds, S ? [S.me] : [], S ? S.crew : []); past = all.map((o) => ({ o, a: o.a, v: KEYS.map((k) => o[k]) })); }
  R.advance = function (sec, inp) {
    const G = R.G; acc += Math.min(sec, 0.1); while (acc >= 1 / 60) { acc -= 1 / 60; remember(); if (G.S) { const q = Object.assign({}, inp); if (pick) { q.pick = pick; pick = 0; } inside(G, G.S, q, 1 / 60); } else { if (G.state === 'drive') D.step(G, Object.assign({}, inp, tap), 1 / 60); tap = {}; } } events(G);
    if (endT > 0 && (endT -= sec) <= 0) { endT = 0; result(); }
  };
  function inside(G, S, inp, dt) {
    G.call = S.pressed; D.stepTraffic(G.F, G, dt); D.stepStation(S, S.state === 'walk' ? walk(S, inp, dt) : Object.assign({ go: 0, side: 0, turn: 0, use: false }, { pick: inp.pick }), dt); const ev = S.ev; S.ev = [];
    for (const e of ev) {
      if (e.n === 'say') { e.text = local(e.text); if (!e.text) continue; if (e.who === '팀장') V.talk(() => { const m = S.crew[0]; return m.stage === 'in' || !G.S ? cabSeat(G) : m; }, e.text, '팀장'); else D.app.note(e.who, e.text); D.sound.say(e.text, e.voice, 0, e.who); }
      else if (e.n === 'alarm') { D.sound.bell(); D.app.note('출동벨', '화재출동', true); } else if (e.n === 'foot') D.sound.foot(e.run, S.me.y < 36); else if (e.n === 'print') D.sound.print(); else if (e.n === 'take') { if (e.id === 'sheet') D.sound.paper(); else if (e.id !== 'door' && e.id !== 'button') D.sound.cloth(e.id); } else if (e.n === 'press') D.sound.click(); else if (e.n === 'board') D.sound.door();
      else if (e.n === 'got') { if (e.id === 'door') { D.sound.door(); mode(); } else if (e.id === 'sheet') $('paper').hidden = false; } else if (e.n === 'engine') { D.sound.start(); G.lights = true; G.hush = true; G.truck.siren = true; if (!S.has.sheet) ask(S); } else if (e.n === 'go') { leave(G, S); return; }
    }
    if (S.state === 'seat' && !S.asked) $('ask').hidden = true;
  }
  const cabSeat = (G) => { const t = G.truck; return { x: t.x + Math.cos(t.a) * 4.9, y: t.y + Math.sin(t.a) * 4.9 }; };
  function ask(S) { $('ask').innerHTML = '<b>내비에 넣을 주소</b>' + S.order.map((k, i) => `<button data-k="${i + 1}"><kbd>${i + 1}</kbd>${D.ADDRESS[k]}</button>`).join(''); $('ask').hidden = false; $('ask').querySelectorAll('button').forEach((b) => { b.onclick = () => { pick = +b.dataset.k; }; }); }
  function leave(G, S) { G.turnout = S.t; G.missed = S.missed; G.noSheet = S.has.sheet === 'told'; G.pre = D.clamp(S.t - D.TURNOUT, -20, 60); if (!R.old) { location.href = `drive3d.html#to=${R.id}&seed=${G.seed}&pre=${G.pre.toFixed(1)}&out=${S.t.toFixed(1)}${S.missed ? '&miss=1' : ''}`; R.over = true; return; } G.S = null; G.hush = false; G.time = 0; G.radio = 1; G.moved = false; D.sound.shutter(false); $('ask').hidden = $('wait').hidden = $('paper').hidden = true; mode(); G.ev.push({ n: 'say', who: '상황실', text: '송현펌프, 출동 확인. 2분 안에 도착 바랍니다.', voice: 'radio' }); }
  function events(G) {
    const ev = G.ev; G.ev = []; ev.forEach((e) => {
      if (e.n === 'say') { e.text = local(e.text); if (!e.text) return; D.app.note(e.who, e.text); D.sound.say(e.text, e.voice, 0, e.who); } else if (e.n === 'hit') { D.sound.hit(e.grade); V.shake = Math.max(V.shake, e.grade === 1 ? 0.45 : 1); if (e.grade === 1) D.app.note('조수석', `${e.what}에 긁혔어요!`); } else if (e.n === 'bump') { D.sound.bump(e.hard); if (e.hard > 0.15) V.shake = Math.max(V.shake, 0.35 + e.hard * 0.75); } else if (e.n === 'siren') D.sound.click(); else if (e.n === 'end') { R.over = true; endT = G.state === 'done' ? 1.5 : 0.9; }
    });
  }
  R.key = function (code) { const G = R.G; if (!G || R.over) return; if (code === 'KeyF' && !G.S) tap.siren = true; if (code === 'KeyH' && (!G.S || G.lights)) D.sound.horn(); if (code === 'KeyR') R.start(G.seed, R.from, R.id, R.old); };

  // ---- 화면 글자
  function hud(dt) {
    const G = R.G, S = G.S; if (S) {
      const l = D.stationTodo(S), key = JSON.stringify(l); if (key !== todo) { todo = key; const cur = l.findIndex((q) => !q[1] && !q[2]); $('todo').innerHTML = l.map(([t, ok, more], i) => `<li class="${ok ? 'ok' : i === cur ? 'cur' : ''}">${more && !ok ? '<small>' + more + '</small>' : ''}${t}</li>`).join(''); }
      $('todo').hidden = S.t < 0 || S.state !== 'walk'; const q = S.state === 'walk' && S.target && D.STATION.items[S.target]; $('use').hidden = !q; if (q) { $('useText').textContent = q.name; $('useBar').style.width = Math.min(100, S.hold / q.hold * 100) + '%'; }
      const w = S.state === 'seat' && S.seat > 1.4 && !S.asked; $('wait').hidden = !w; if (w) $('wait').textContent = S.delay ? '상황실에 주소 다시 확인 중' : !S.all ? '동료 탑승을 기다리는 중' : '셔터가 열리는 중';
      const t = Math.max(0, S.t); $('tName').textContent = S.t < 0 ? '새벽 2시 14분, 출동 대기 중' : '지령 뒤 지난 시간'; $('clock').textContent = S.t < 0 ? '' : D.clock(t); $('goal').textContent = `목표 ${D.clock(D.TURNOUT)} 안에 차고 출발`; $('timeFill').style.width = Math.min(100, t / D.TURNOUT * 100) + '%'; $('time').className = t > D.TURNOUT ? 'gauge bad' : t > D.TURNOUT - 15 ? 'gauge mid' : 'gauge';
    } else {
      $('todo').hidden = $('use').hidden = true; const t = G.truck; $('tName').textContent = '운전 시간'; $('clock').textContent = D.clock(G.time); $('goal').textContent = G.time <= D.GOAL ? `목표 ${D.clock(D.GOAL)} 안에 도착` : `목표보다 ${Math.floor(G.time - D.GOAL)}초 늦음`; $('timeFill').style.width = Math.min(100, G.time / D.GOAL * 100) + '%'; $('time').className = G.time > D.GOAL ? 'gauge bad' : G.time > D.GOAL - 20 ? 'gauge mid' : 'gauge';
      $('speed').textContent = Math.round(Math.abs(t.v) * 3.6); $('gear').textContent = t.rev ? 'R' : 'D'; $('gear').className = t.rev ? 'rev' : ''; $('blastFill').style.width = Math.round(t.spin * 100) + '%'; $('k-blast').className = t.blast ? 'on' : G.stuck > 1 ? 'ask' : ''; $('k-siren').className = t.siren ? 'on' : '';
      const q = G.state === 'drive' && G.park; $('park').hidden = !q; if (q) { $('parkText').textContent = q.text; $('park').className = q.ok ? 'ok' : ''; }
    }
    if ((navT -= dt) <= 0 && (!S || S.state !== 'walk')) { navT = 0.05; D.drawNav($('nav'), G); }
  }
  R.draw = function (dt) {
    const G = R.G, k = D.clamp(acc * 60, 0, 1), now = past.map(({ o, a, v }) => { const keep = { o, a: o.a, v: KEYS.map((q) => o[q]) }; if (Math.abs(o.x - v[0]) + Math.abs(o.y - v[1]) < 2) { KEYS.forEach((q, i) => { if (typeof v[i] === 'number' && typeof o[q] === 'number') o[q] = D.lerp(v[i], o[q], k); }); o.a = a + D.angle(o.a - a) * k; } return keep; });
    V.draw(G, dt); now.forEach(({ o, a, v }) => { o.a = a; KEYS.forEach((q, i) => { if (v[i] !== undefined) o[q] = v[i]; }); }); hud(dt);
  };
  R.sound = function (dt, live) { const G = R.G; D.sound.update(G, dt, live && !!G && (!G.S || !!G.lights)); D.sound.shutter(live && !!G && !!G.S && G.S.pressed && G.S.shutter < 1); };

  // ---- 도착
  function result() {
    const G = R.G, ok = G.state === 'done', t = G.time, T = t + (G.pre || 0), hit = (g) => { const m = {}; G.hits.filter((h) => h.grade === g).forEach((h) => { m[h.what] = (m[h.what] || 0) + 1; }); return Object.entries(m).map(([k, v]) => `${k} ${v}번`).join(', ') || '없음'; }, SCR = $('screen');
    const ff = D.fireFloor(G.seed), n = FL(), fire = T <= 60 ? (ff ? `${n} 창 한 곳에서 불길이 나온다.` : `${n}에서 연기가 올라온다.`) : T <= D.GOAL ? `불은 아직 ${n} 안에 머물러 있다. 들어가서 잡을 수 있는 크기다.` : T <= D.LATE ? `${n}이 크게 타고 있다. 계단으로 연기가 퍼지고 있다.` : `${n}이 거의 다 탔다. 위층 사람들이 내려올 길이 연기로 막혔다.`, notes = [];
    if (G.turnout) notes.push(G.turnout <= D.TURNOUT ? ['good', `지령 뒤 ${Math.round(G.turnout)}초 만에 차고를 나섰다.`] : ['bad', `차고 출발이 ${Math.round(G.turnout - D.TURNOUT)}초 늦어 그만큼 불이 먼저 자랐다.`]); if (G.missed) notes.push(['bad', '주소를 잘못 알아 상황실에 다시 물었다. 지령서를 챙기면 바로 안다.']); if (G.thumps) notes.push(['bad', `방지턱을 ${G.thumps}번 너무 빨리 넘었다.`]); if (ok && !G.hits.length) notes.push(['good', '한 번도 긁지 않고 왔다.']); if (!ok) notes.push(['bad', `${G.why}. 현장까지 ${Math.round(G.left || 0)}m가 남아 있었다.`]);
    document.body.className = ''; $('hud').hidden = true; D.sound.hushVoice(); SCR.hidden = false; SCR.className = '';
    SCR.innerHTML = `<div class="sheet"><div class="head"><div><h2>${ok ? '현장에 도착했다' : '출동 실패'}</h2><p class="sub">${ok ? '중앙로 12 한빛빌딩. ' + fire : G.why}</p></div><div class="stamp${ok && t <= D.GOAL ? ' good' : ''}">${!ok ? '도착<br>못 함' : t <= D.GOAL ? '제때<br>도착' : t <= D.LATE ? '늦은<br>도착' : '너무<br>늦음'}</div></div>
      <div class="facts">${G.turnout ? `<div><small>차고 출발 (목표 ${D.clock(D.TURNOUT)})</small><b>${D.clock(G.turnout)}</b></div>` : ''}<div><small>운전 시간 (목표 ${D.clock(D.GOAL)})</small><b>${D.clock(t)}</b></div><div><small>긁힘</small><b>${hit(1)}</b></div><div><small>충돌</small><b>${ok || G.hits.some((h) => h.grade === 2) ? hit(2) : hit(3)}</b></div><div><small>방지턱</small><b>${G.thumps ? `빠르게 ${G.thumps}번` : '줄여서 넘음'}</b></div></div>
      <div class="look one"><ul>${notes.map(([k, s]) => `<li class="${k}">${s}</li>`).join('')}</ul></div><div class="row">${ok ? '<button class="btn red" id="in">건물 진입</button>' : ''}<button class="btn${ok ? '' : ' red'}" id="new">다시 출동</button><button class="btn" id="re">같은 신호와 차량으로</button><button class="btn" id="home">처음 화면</button></div></div>`;
    const from = R.from, seed = G.seed; $('new').onclick = () => D.app.ride(0, from, 'villa', true); $('re').onclick = () => D.app.ride(seed, from, 'villa', true); $('home').onclick = D.app.title; if (ok) { $('in').onclick = () => D.app.start({ seed, late: T, came: true }); $('in').focus(); } else $('new').focus();
  }
  R.result = result;
})(globalThis.D = globalThis.D || {});
