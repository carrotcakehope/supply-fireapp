// 문의하기: 출동지령서처럼 생긴 종이에 써서 보내면 만든 사람의 텔레그램으로 간다. 보내는 곳은 일구 앱의 서버(fireapp/supply-fireapp/worker/src/feedback.js)
// 하던 화면 위에 덮어 띄운다. 닫으면 그 화면이 그대로 있다. 다 못 보낸 글은 창을 닫아도 남는다
(function (D) {
  'use strict';
  const M = D.mail = { url: 'https://fire-building.fire-assistant.workers.dev/feedback', kinds: ['버그', '의견', '후기', '기타'], max: 300 }, SRC = (document.currentScript || {}).src || '', VER = (SRC.match(/[?&]v=(\w+)/) || [])[1] || '만드는 중';
  const HINT = { 버그: '무엇을 하다가 어떻게 됐는지 적어 주세요.', 의견: '바꾸거나 더하면 좋을 것을 적어 주세요.', 후기: '해 본 느낌을 적어 주세요.', 기타: '하고 싶은 말을 적어 주세요.' };
  const draft = { kind: '버그', back: true /* 답장을 받을지 */, text: '', name: '', contact: '' }, errs = [], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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

  M.shut = function () { if (!box) return; box.remove(); box = null; document.getElementById('screen').inert = false; if (was && was.isConnected) was.focus(); };
  M.open = function () {
    if (box) return; was = document.activeElement; const i = M.info(); box = document.createElement('div'); box.id = 'mail'; document.getElementById('screen').inert = true;
    box.innerHTML = `<form class="order" role="dialog" aria-modal="true" aria-labelledby="mailH" novalidate><h2 id="mailH">문의하기</h2><p class="to"><span>받는 곳: 화재출동 만든 사람</span><span>${new Date().toLocaleDateString('ko-KR')}</span></p>
      <table><tr><th>종류</th><td class="kinds">${M.kinds.map((k) => `<label><input type="radio" name="kind" value="${k}"${k === draft.kind ? ' checked' : ''}><i></i>${k}</label>`).join('')}</td></tr>
      <tr class="body"><th><label for="mailT">내용</label></th><td><textarea id="mailT" maxlength="${M.max}" rows="6"></textarea><small id="mailN"></small></td></tr>
      <tr><th>답장</th><td class="kinds">${[['y', '받을게요'], ['n', '괜찮아요']].map(([v, t]) => `<label><input type="radio" name="back" value="${v}"${(v === 'y') === draft.back ? ' checked' : ''}><i></i>${t}</label>`).join('')}</td></tr>
      <tr data-c><th><label for="mailC">연락처</label></th><td><input id="mailC" maxlength="100" autocomplete="off" placeholder="전화번호, 이메일, 카톡 아이디 중 하나"></td></tr><tr><th><label for="mailW">이름</label></th><td><input id="mailW" maxlength="20" autocomplete="off" placeholder="별명도 좋습니다"></td></tr></table>
      <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><details><summary>버그를 찾는 데 필요한 정보가 같이 갑니다</summary><dl>${lines(i).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
      <p class="say" role="status" aria-live="polite"></p><div class="row"><button class="btn red" type="submit">보내기</button><button class="btn" type="button" data-copy hidden>쓴 글 복사</button><button class="btn" type="button" data-shut>닫기</button></div></form>`;
    document.body.append(box); const q = (s) => box.querySelector(s), T = q('#mailT'), W = q('#mailW'), C = q('#mailC'), say = q('.say'), go = q('[type=submit]'), copy = q('[data-copy]'); T.value = draft.text; W.value = draft.name; C.value = draft.contact;
    const keep = () => { draft.kind = q('[name=kind]:checked').value; draft.back = q('[name=back]:checked').value === 'y'; q('[data-c]').hidden = !draft.back; draft.text = T.value; draft.name = W.value; draft.contact = C.value; T.placeholder = HINT[draft.kind]; q('#mailN').textContent = `${T.value.length} / ${M.max}자`; }; keep(); q('form').addEventListener('input', () => { keep(); if (!busy) say.textContent = ''; }); q('[data-shut]').onclick = M.shut;
    copy.onclick = async () => { const s = `[화재출동 ${draft.kind}] ${draft.text}\n${lines(i).map(([k, v]) => `${k}: ${v}`).join('\n')}`; try { await navigator.clipboard.writeText(s); say.textContent = '복사했습니다. 메신저 같은 곳에 붙여 넣어 보내 주세요.'; } catch (e) { T.focus(); T.select(); say.textContent = '복사가 안 됩니다. 글을 골라 두었으니 Ctrl+C를 눌러 주세요.'; } };
    q('form').onsubmit = async (e) => {
      e.preventDefault(); if (busy) return; keep(); if (!draft.text.trim()) { say.textContent = '내용을 적어 주세요.'; T.focus(); return; } if (draft.back && !draft.contact.trim()) { say.textContent = '답장을 드릴 연락처를 적어 주세요. 답장이 필요 없으면 "괜찮아요"를 골라 주세요.'; C.focus(); return; }
      busy = true; go.disabled = true; go.textContent = '보내는 중'; say.textContent = ''; const my = box, bad = await M.send(draft, q('.trap').value); busy = false; if (!bad) draft.text = ''; if (box !== my) return; // 보내는 사이 창을 닫았다
      if (bad) { go.disabled = false; go.textContent = '다시 보내기'; copy.hidden = false; say.textContent = WHY[bad]; return; }
      q('form').classList.add('sent'); q('form').insertAdjacentHTML('beforeend', '<div class="stamp">접수</div>'); q('form').querySelectorAll('input, textarea').forEach((o) => { o.disabled = true; }); go.remove(); copy.remove(); say.textContent = draft.back ? '잘 받았습니다. 적어 주신 연락처로 답장드리겠습니다. 고맙습니다!' : '잘 받았습니다. 고맙습니다!'; q('[data-shut]').focus();
    };
    T.focus();
  };
  // 글을 쓰는 동안 게임 단축키(소리 끄기, 멈춤 풀기, 건너뛰기)가 눌리지 않게 먼저 받는다. Esc는 이 창만 닫는다. 한글을 조합하는 중의 Esc는 글자만 지운다
  addEventListener('keydown', (e) => { if (!box) return; e.stopImmediatePropagation(); if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); M.shut(); return; } if (e.key !== 'Tab') return; const l = [...box.querySelectorAll('input:not(.trap), textarea, button, summary')].filter((o) => !o.disabled && !o.closest('[hidden]') && (o.type !== 'radio' || o.checked)), a = document.activeElement, k = l.indexOf(a); if (e.shiftKey ? k <= 0 : k === l.length - 1 || k < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } }, true);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-mail]')) M.open(); });
})(globalThis.D = globalThis.D || {});
