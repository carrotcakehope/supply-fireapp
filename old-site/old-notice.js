/* 옛 주소(fireapp 저장소) 전용. 새 사이트에는 넣지 않는다.
   - 업데이트 소식 창의 내용을 사이트 이전 안내로 바꾸고, 열 때마다 띄운다 ("오늘 하루 보지 않기" 없음)
   - 홈 맨 위에 "옛 사이트" 띠를 늘 보여 준다
   app.js 다음에 불러온다: 업데이트 소식 창(_pnClose), 의견보내기(openFeedback), 뒤로가기 연료(_appAddFuel) 사용. */
(function () {
  var ADDR = 'https://fire-assistant.github.io/app';
  var go = ADDR + '/' + location.search;   // ?citizen 으로 온 사람은 새 주소의 같은 화면으로

  var css = document.createElement('style');
  css.textContent =
    '.old-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;padding:10px 16px;background:var(--surface2);border-bottom:1px solid var(--border);font-size:13px;line-height:1.5;color:var(--text);word-break:keep-all;text-align:center}' +
    '.old-strip a{color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;padding:4px 0}' +
    '.old-addr{margin:14px 0 0;padding:11px 14px;border:1px solid var(--border);border-radius:10px;font-size:14px;font-weight:700;color:var(--text);overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}' +
    '.old-actions{display:grid;gap:8px;margin-top:10px}' +
    '.old-actions .btn{display:block;box-sizing:border-box;width:100%;text-align:center;text-decoration:none;font-family:inherit}';
  document.head.appendChild(css);

  function track() { if (typeof gtag === 'function') gtag('event', 'old_site_go_new'); }

  // 홈 맨 위 띠
  var strip = document.createElement('div');
  strip.className = 'old-strip';
  strip.innerHTML = '<span>옛 사이트 · 2026년 12월 22일 기준, 이후 업데이트 없음</span><a href="' + ADDR + '/">새 주소로 이동</a>';
  strip.querySelector('a').href = go;
  strip.querySelector('a').addEventListener('click', track);
  var home = document.getElementById('screen-home');
  home.insertBefore(strip, home.firstChild);

  // 이전 안내 창
  var modal = document.getElementById('patch-notes-modal');
  modal.querySelector('.pn-meta').textContent = '사이트 이전 안내';
  modal.querySelector('.pn-label').textContent = '새 주소로 옮겼습니다';
  document.getElementById('pn-body').innerHTML =
    '<p class="pn-notice">이 사이트는 더 이상 업데이트하지 않습니다. 앞으로 <strong>법령 반영과 새 기능은 모두 새 주소</strong>에서 제공합니다. 아래 버튼을 눌러 새 주소로 들어와 주세요.</p>' +
    '<div class="old-addr">' + ADDR + '</div>' +
    '<div class="old-actions">' +
    '<a class="btn btn-primary" id="old-go">새 주소로 이동</a>' +
    '<button class="btn btn-ghost" id="old-copy" type="button">주소 복사</button>' +
    '<button class="btn btn-ghost" id="old-ask" type="button">방법을 모르겠어요 · 문의하기</button>' +
    '</div>' +
    '<p class="pn-notice">여기서 등록한 제출기한 알림은 자동으로 옮겨지지 않으니, 새 주소에서 다시 등록해 주세요.</p>';
  document.getElementById('pn-hide-today-btn').remove();
  var close = document.getElementById('pn-close-btn');
  close.className = 'pn-hide-link';
  close.textContent = '닫고 계속 사용하기';

  var goBtn = document.getElementById('old-go');
  goBtn.href = go;
  goBtn.addEventListener('click', track);

  document.getElementById('old-copy').addEventListener('click', function () {
    var btn = this, addr = modal.querySelector('.old-addr');
    function done() { btn.textContent = '복사했습니다'; setTimeout(function () { btn.textContent = '주소 복사'; }, 2000); }
    function manual() {   // 복사 권한이 없는 옛 앱: 주소를 선택해 준다
      var r = document.createRange(); r.selectNodeContents(addr);
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      if (document.execCommand('copy')) done(); else btn.textContent = '위 주소를 길게 눌러 복사하세요';
    }
    if (navigator.clipboard) navigator.clipboard.writeText(ADDR).then(done, manual); else manual();
  });

  document.getElementById('old-ask').addEventListener('click', function () {
    window._pnClose();
    if (window._appAddFuel) window._appAddFuel();   // 창 안 클릭은 뒤로가기 연료를 안 쌓으므로 1칸 직접 쌓는다
    window.openFeedback({ category: '기타', context: '[옛 사이트] 새 주소로 옮기는 방법 문의', contextLabel: '새 주소로 옮기는 방법을 문의합니다. 답변받을 연락처를 남겨 주시면 알려 드릴게요.' });
  });

  modal.classList.remove('hidden');
})();
