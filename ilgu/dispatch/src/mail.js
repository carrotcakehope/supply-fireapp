// 문의하기: 소방서 클립보드에 끼운 문의서에 써서 보내면 만든 사람의 텔레그램으로 간다. 보내는 곳은 일구 앱의 서버(fireapp/supply-fireapp/worker/src/feedback.js)
// 하던 화면 위에 덮어 띄운다. 닫으면 그 화면이 그대로 있다. 다 못 보낸 글은 창을 닫아도 남는다
(function (D) {
  'use strict';
  const M = D.mail = { url: 'https://fire-building.fire-assistant.workers.dev/feedback', kinds: ['버그', '의견', '후기', '기타'], max: 300 }, SRC = (document.currentScript || {}).src || '', VER = (SRC.match(/[?&]v=(\w+)/) || [])[1] || '만드는 중';
  const HINT = { 버그: '무엇을 하다가 어떻게 됐는지 적어 주세요.', 의견: '바꾸거나 더하면 좋을 것을 적어 주세요.', 후기: '해 본 느낌을 적어 주세요.', 기타: '하고 싶은 말을 적어 주세요.' };
  const blank = () => ({ kind: '버그', back: true /* 답장을 받을지 */, text: '', name: '', contact: '', how: 'phone', tel: ['010', '', ''], mail: '', kakao: '' }), draft = blank(), errs = [], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let box = null, was = null, busy = false, last = '', fps = 0, n = 0, t0 = 0;

  // ---- 버그를 찾을 때 볼 것: 어디까지 했는지, 1초에 몇 장 그렸는지, 최근 오류
  const note = (m) => { const s = String(m || '').slice(0, 160); if (s && errs[errs.length - 1] !== s) { errs.push(s); if (errs.length > 3) errs.shift(); } };
  addEventListener('error', (e) => { if (e.message) note(`${e.message} (${String(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno})`); }); addEventListener('unhandledrejection', (e) => note(e.reason && e.reason.message || e.reason)); M.note = note;
  M.stage = function () {
    const R = D.ride, Z = D.app.get(), G = R && R.G, c = (s) => D.clock(s); if (G) { const P = D.place(R.id).name; return G.S ? `소방서 (${P} 출동), ${c(G.S.t)}, 상태 ${G.S.state}` : `운전 (${P}), ${c(G.time)}, 위치 ${Math.round(G.truck.x)},${Math.round(G.truck.y)}, 상태 ${G.state}`; }
    return Z ? `건물 (${D.place(Z.place).name} ${Z.name} 불), 지금 ${Z.me.f}층, ${c(Z.t)}, 상태 ${Z.state2 || Z.state}` : '';
  };
  const look = () => { try { const s = M.stage(); if (s) last = s; return s; } catch (e) { return ''; } };
  (function tick(t) { requestAnimationFrame(tick); if (!D.app || !D.app.live() || D.app.pause) { t0 = n = 0; return; } if (!t0) { t0 = t; n = 0; return; } n++; if (t - t0 >= 2000) { fps = Math.round(n * 1000 / (t - t0)); t0 = t; n = 0; look(); } })(0);
  M.info = function () {
    const now = look(), U = navigator.userAgent, os = /Windows/.test(U) ? '윈도우' : /Android/.test(U) ? '안드로이드' : /iPhone|iPad/.test(U) ? '아이폰/아이패드' : /Mac/.test(U) ? '맥' : /Linux|CrOS/.test(U) ? '리눅스' : '모름', b = U.match(/(Edg|Whale|OPR|SamsungBrowser|Firefox|Chrome|Version)\/(\d+)/g) || [], own = b.find((s) => !/^(Chrome|Version)/.test(s)) || b[0] || '모름';
    return { os, browser: own.replace('Edg/', '엣지 ').replace('Whale/', '웨일 ').replace('Chrome/', '크롬 ').replace('Firefox/', '파이어폭스 ').replace('Version/', '사파리 ').replace('/', ' '), viewport: `${innerWidth}×${innerHeight}`, stage: now || (last ? `첫 화면 (바로 전: ${last})` : '첫 화면'), fps: fps ? `1초에 ${fps}장` : '아직 안 잼', look: D.quality && !D.quality.low ? '높음' : '저사양', errs: errs.slice(), version: VER };
  };
  const lines = (i) => [['하던 곳', i.stage], ['화면 속도', `${i.fps}, 화면 품질 ${i.look}`], ['컴퓨터', `${i.os}, ${i.browser}, ${i.viewport}`], ['게임 판', i.version], ['최근 오류', i.errs.join(' / ') || '없음'], ['번호', '하루에 보낸 횟수를 세려고 이 브라우저와 인터넷 주소에 붙인 번호']];
  // 이 브라우저의 번호: 하루에 보낸 횟수를 세는 데만 쓴다. 앱의 번호와 따로다
  function device() { try { let d = localStorage.getItem('dispatch.mail'); if (!d) { d = 'g' + Array.from(crypto.getRandomValues(new Uint8Array(7)), (v) => v.toString(16).padStart(2, '0')).join(''); localStorage.setItem('dispatch.mail', d); } return d; } catch (e) { return 'unknown'; } }

  M.send = async function (d, trap) {
    const i = M.info(), f = new FormData(), stop = new AbortController(), T = setTimeout(() => stop.abort(), 15000);
    Object.entries({ app: 'dispatch', category: d.kind, message: d.text.trim(), name: d.name.trim(), contact: d.back ? d.contact.trim() : '답장은 괜찮다고 함', deviceId: device(), website: trap || '', context: lines(i).filter(([k]) => /하던|속도|오류/.test(k)).map(([k, v]) => `${k}: ${v}`).join('\n'), device: JSON.stringify({ os: i.os, app: '웹', browser: i.browser, viewport: i.viewport, screen: i.stage.split(',')[0], version: i.version }) }).forEach(([k, v]) => f.append(k, v));
    try { const r = await fetch(M.url, { method: 'POST', body: f, signal: stop.signal }), j = await r.json().catch(() => ({})); return r.ok && j.ok ? '' : r.status === 429 || j.error === 'limit' ? 'limit' : 'server'; } catch (e) { return 'net'; } finally { clearTimeout(T); }
  };
  const WHY = { limit: '오늘 보낼 수 있는 횟수를 다 썼습니다. 내일 다시 보내 주세요.', net: '보내지 못했습니다. 인터넷이 끊겼거나 전산망에서 막혔을 수 있습니다.', server: '보내지 못했습니다. 잠시 뒤에 다시 눌러 주세요.' };

  // 연락처: 고른 종류의 칸만 본다. 다 맞게 썼으면 [보낼 글], 아니면 ['', 까닭]
  const HOW = [['phone', '전화'], ['mail', '이메일'], ['kakao', '카톡'], ['none', '답장은 괜찮아요']];
  M.reach = function (d) {
    if (d.how === 'phone') { const t = d.tel, n = t.join(''); return /^0\d{1,2}$/.test(t[0]) && /^\d{3,4}$/.test(t[1]) && /^\d{4}$/.test(t[2]) ? ['전화 ' + t.join('-')] : ['', n === '010' || !n ? '답장을 드릴 전화번호를 적어 주세요.' : '전화번호 숫자가 모자랍니다. 다시 봐 주세요.']; }
    if (d.how === 'mail') { const s = d.mail.trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? ['이메일 ' + s] : ['', s ? '이메일 주소가 맞는지 다시 봐 주세요. 예: name@example.com' : '답장을 드릴 이메일 주소를 적어 주세요.']; }
    const s = d.kakao.trim(); return s ? ['카톡 ' + s] : ['', '답장을 드릴 카톡 아이디를 적어 주세요.'];
  };

  // 고른 말에 빨간 펜으로 동그라미를 친다. 손으로 그린 것처럼 끝이 조금 겹친다
  const RING = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M62 4C36 0 6 5 4 20c-2 14 24 18 48 17 26-1 45-7 44-19C95 6 66 2 38 6"/></svg>', pick = (name, l, now) => l.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === now ? ' checked' : ''}><span>${t}${RING}</span></label>`).join('');
  const CLIP = '<svg class="clip" viewBox="0 0 220 74" aria-hidden="true"><defs><linearGradient id="mcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e6e8"/><stop offset=".35" stop-color="#a9afb4"/><stop offset=".6" stop-color="#7d848a"/><stop offset="1" stop-color="#b9bfc3"/></linearGradient><linearGradient id="mcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b9298"/><stop offset="1" stop-color="#4d5358"/></linearGradient></defs><path d="M78 34V20a32 18 0 0 1 64 0v14h-12V22a20 10 0 0 0-40 0v12z" fill="url(#mcB)"/><path d="M22 32h176q8 0 10 8l6 24q1 6-6 6H12q-7 0-6-6l6-24q2-8 10-8z" fill="url(#mcA)" stroke="#565d63"/><path d="M16 60h188" stroke="#5f666c" stroke-width="1.5"/><path d="M20 36h180" stroke="#fff" stroke-opacity=".7"/><circle cx="46" cy="47" r="5" fill="#6b7278" stroke="#4a5055"/><path d="M43 47h6" stroke="#33383c" stroke-width="1.4"/><circle cx="174" cy="47" r="5" fill="#6b7278" stroke="#4a5055"/><path d="M174 44v6" stroke="#33383c" stroke-width="1.4"/></svg>';

  M.shut = function () { if (!box) return; box.remove(); box = null; document.getElementById('screen').inert = false; if (was && was.isConnected) was.focus(); };
  M.open = function () {
    if (box) return; was = document.activeElement; const i = M.info(); box = document.createElement('div'); box.id = 'mail'; document.getElementById('screen').inert = true;
    const day = new Date(), two = (n) => String(n).padStart(2, '0'); box.style.setProperty('--z', Math.max(0.82, Math.min(1.4, innerHeight / 780, Math.max(1, innerWidth / 720))).toFixed(3)); /* 화면 높이에 맞춰 종이를 키우고 줄인다 */
    box.innerHTML = `<div class="board">${CLIP}<form class="order" role="dialog" aria-modal="true" aria-labelledby="mailH" novalidate>
      <header><div><h2 id="mailH">문의서</h2><p>화재출동 만든 사람 앞</p><p>${day.getFullYear()}년 ${day.getMonth() + 1}월 ${day.getDate()}일 ${two(day.getHours())}:${two(day.getMinutes())}</p></div><ol aria-hidden="true"><li>접수</li><li>확인</li><li>조치</li></ol></header>
      <fieldset class="m-ln"><legend>종류</legend><div class="picks">${pick('kind', M.kinds.map((k) => [k, k]), draft.kind)}</div></fieldset>
      <div class="m-ln text"><label for="mailT">내용</label><div><textarea id="mailT" maxlength="${M.max}" rows="5"></textarea><small id="mailN"></small></div></div>
      <div class="m-ln"><label for="mailW">이름</label><div class="way"><input id="mailW" type="text" maxlength="20" autocomplete="off" placeholder="별명도 좋습니다"></div></div>
      <fieldset class="m-ln"><legend>연락처</legend><div><div class="picks">${pick('how', HOW, draft.back ? draft.how : 'none')}</div>
        <div class="way tel" data-w="phone"><input type="tel" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="전화번호 앞자리"><b>-</b><input type="tel" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="전화번호 가운데 자리"><b>-</b><input type="tel" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="전화번호 끝 네 자리"></div>
        <div class="way" data-w="mail"><input type="text" inputmode="email" maxlength="80" autocomplete="off" spellcheck="false" aria-label="이메일 주소" placeholder="name@example.com"></div><div class="way" data-w="kakao"><input type="text" maxlength="40" autocomplete="off" spellcheck="false" aria-label="카톡 아이디" placeholder="카톡 아이디"></div><p class="way" data-w="none">답장 없이 잘 읽어 보겠습니다.</p></div></fieldset>
      <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><details><summary>버그를 찾는 데 필요한 기록이 같이 전송됩니다</summary><dl>${lines(i).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
      <footer><button class="go" type="submit">보내기</button><button type="button" data-copy hidden>쓴 글 복사</button><button type="button" data-shut>닫기</button><p class="say" role="status" aria-live="polite"></p></footer></form></div>`;
    box.addEventListener('keydown', (e) => e.stopPropagation()); document.body.append(box); const q = (s) => box.querySelector(s), T = q('#mailT'), W = q('#mailW'), tel = [...box.querySelectorAll('.tel input')], em = q('[data-w=mail] input'), ka = q('[data-w=kakao] input'), say = q('.say'), go = q('[type=submit]'), copy = q('[data-copy]'); T.value = draft.text; W.value = draft.name; tel.forEach((o, k) => { o.value = draft.tel[k]; }); em.value = draft.mail; ka.value = draft.kakao;
    const keep = () => { draft.kind = q('[name=kind]:checked').value;  draft.text = T.value; draft.name = W.value; draft.how = q('[name=how]:checked').value; draft.back = draft.how !== 'none'; draft.tel = tel.map((o) => o.value); draft.mail = em.value; draft.kakao = ka.value; draft.contact = draft.back ? M.reach(draft)[0] : ''; box.querySelectorAll('[data-w]').forEach((o) => { o.hidden = o.dataset.w !== draft.how; }); T.placeholder = HINT[draft.kind]; q('#mailN').textContent = `${T.value.length} / ${M.max}자`; };
    // 전화번호: 숫자만 남기고, 한 칸이 차면 다음 칸으로 간다. 빈 칸에서 지우면 앞 칸으로 돌아간다. 번호를 통째로 붙여 넣으면 나눠 넣는다
    const field = () => (draft.how === 'phone' ? tel.find((o, k) => o.value.length < [2, 3, 4][k]) || tel[1] : draft.how === 'mail' ? em : draft.how === 'kakao' ? ka : W);
    tel.forEach((o, k) => { o.addEventListener('input', () => { o.value = o.value.replace(/\D/g, ''); if (o.value.length === o.maxLength && tel[k + 1] && document.activeElement === o) { tel[k + 1].focus(); tel[k + 1].select(); } }); o.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !o.value && k) { e.preventDefault(); tel[k - 1].focus(); } }); o.addEventListener('paste', (e) => { const n = e.clipboardData.getData('text').replace(/^\s*\+82[\s-]*0?/, '0').replace(/\D/g, ''); if (n.length < 9) return; e.preventDefault(); const a = n.startsWith('02') ? 2 : 3; [n.slice(0, a), n.slice(a, -4), n.slice(-4)].forEach((v, j) => { tel[j].value = v.slice(0, tel[j].maxLength); }); tel[2].focus(); keep(); }); });
    box.querySelectorAll('[name=how]').forEach((o) => { o.addEventListener('click', (e) => { if (!e.detail) return; /* 화살표로 고르는 중이면 옮기지 않는다 */ keep(); if (draft.back) field().focus(); }); });
    keep(); q('form').addEventListener('input', () => { keep(); if (!busy) say.textContent = ''; }); q('[data-shut]').onclick = M.shut;
    copy.onclick = async () => { const s = `[화재출동 ${draft.kind}] ${draft.text}\n${lines(i).map(([k, v]) => `${k}: ${v}`).join('\n')}`; try { await navigator.clipboard.writeText(s); say.textContent = '복사했습니다. 메신저 같은 곳에 붙여 넣어 보내 주세요.'; } catch (e) { T.focus(); T.select(); say.textContent = '복사가 안 됩니다. 글을 골라 두었으니 Ctrl+C를 눌러 주세요.'; } };
    q('form').onsubmit = async (e) => {
      e.preventDefault(); if (busy) return; keep(); if (!draft.text.trim()) { say.textContent = '내용을 적어 주세요.'; T.focus(); return; } if (draft.back && !draft.contact) { say.textContent = M.reach(draft)[1]; field().focus(); return; }
      busy = true; go.disabled = true; go.textContent = '보내는 중'; say.textContent = ''; const my = box, bad = await M.send(draft, q('.trap').value); busy = false; const back = draft.back; if (!bad) Object.assign(draft, blank()); /* 보냈으면 다음에는 빈 종이로 연다 (2026-12-28, 사용자가 정함) */ if (box !== my) { if (box && !bad) { M.shut(); M.open(); } return; } // 보내는 사이 창을 닫았다
      if (bad) { go.disabled = false; go.textContent = '다시 보내기'; copy.hidden = false; say.textContent = WHY[bad]; return; }
      q('form').classList.add('sent'); q('header li').innerHTML = `접수<svg class="seal" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="41" class="thin"/><path d="M11 37h78M11 63h78"/><text x="50" y="29">화재출동</text><text x="50" y="57" class="d">${two(new Date().getMonth() + 1)}.${two(new Date().getDate())}</text><text x="50" y="81">접수</text></svg>`; q('form').querySelectorAll('input, textarea').forEach((o) => { o.disabled = true; }); go.remove(); copy.remove(); say.textContent = back ? '잘 받았습니다. 적어 주신 연락처로 답장드리겠습니다. 고맙습니다!' : '잘 받았습니다. 고맙습니다!'; q('[data-shut]').focus();
    };
    T.focus();
  };
  // 글을 쓰는 동안 게임 단축키(소리 끄기, 멈춤 풀기, 건너뛰기)가 눌리지 않게 먼저 받는다. Esc는 이 창만 닫는다. 한글을 조합하는 중의 Esc는 글자만 지운다
  addEventListener('keydown', (e) => { if (!box) return; if (!box.contains(e.target)) e.stopImmediatePropagation(); if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); M.shut(); return; } if (e.key !== 'Tab') return; const l = [...box.querySelectorAll('input:not(.trap), textarea, button, summary')].filter((o) => !o.disabled && !o.closest('[hidden]') && (o.type !== 'radio' || o.checked)), a = document.activeElement, k = l.indexOf(a); if (e.shiftKey ? k <= 0 : k === l.length - 1 || k < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } }, true);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-mail]')) M.open(); });
})(globalThis.D = globalThis.D || {});
