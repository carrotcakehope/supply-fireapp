/* 관계인용 화면(일반 사용자에게는 아직 안 보임)과 참고 사이트(8번 메뉴, 모두에게 공개).
   - 관계인용 전환 버튼: 개발자 모드에서만 보임. 앱은 늘 소방관용으로 시작한다.
   - 관계인 전용 주소: ?citizen (소방관용으로 넘어가는 버튼 없음). ?citizen=alarm, ?citizen=report, ?citizen=due 는 그 안내를 바로 연다.
     잠금은 주소로만 하고 저장하지 않는다 (소방관이 QR을 찍어 봐도 자기 앱은 그대로).
   app.js 다음에 불러온다: showScreen, setPinchZoom, showToast, trackMenuClick과 법정기한 계산기의 날짜 함수 사용. */
(function () {
const $ = (i) => document.getElementById(i);
const root = document.documentElement;
const LINK = window.__citizenLink === true;

/* 이름(''이면 준비 중), 아이콘, 색, 제목, 설명, 찾기용 다른 말 */
const MENU = [
['alarm', 'i-bell', 'fire', '화재경보기가 잘못 울려요', '자동화재탐지설비 오작동 시 조치방법', '확인 비화재보 자동화재탐지설비 수신기 감지기 발신기 경종 벨 사이렌 소리 경보 복구'],
['report', 'i-clip', 'amber', '자체점검 실시결과 보고서 쓰는 법', '작성 예시를 보면서 한 칸씩 따라 써요', '작성 서류 점검표 서명'],
['due', 'i-alarm', 'blue', '언제까지 내야 하나요?', '자체점검 보고서, 불량시설 조치, 소방안전관리자 선임 기한', '날짜 고장 수리 제출 신고 불량 부적합'],
['', 'i-exit', 'green', '우리 가게도 다중이용업소인가요?', '다중이용업소 해당 여부 확인', '노래방 식당 카페 학원 고시원'],
['', 'i-people', 'amber', '안전관리보조자, 몇 명 필요한가요?', '소방안전관리보조자 선임 인원 계산', '세대수 면적 보조자 인원 아파트'],
['', 'i-ext', 'fire', '이 소방시설은 뭔가요?', '소화기, 자동화재탐지설비, 유도등 같은 소방시설 설명', '감지기 설비 스프링클러 소화전 완강기'],
['', 'i-plan', 'blue', '우리 건물 건축물대장 보기', '주소로 연면적, 층수, 사용승인일 확인', '정보 넓이']
];

/* 보고서: [위치, 제목, 그림, 할 일, 도움말] */
const IMG = './image/inspection/';
const STEP = [
['쓰기 전에', '내가 직접 써도 되나요?', '', ['자동화재탐지설비나 간이스프링클러만 있는 <b>3급 건물</b>은 건물주나 관리자가 직접 점검하고 쓸 수 있어요.', '그 밖의 건물은 소방시설관리업체처럼 자격이 있는 사람이 점검하고 써요. 이때도 <b>관계인 서명</b>은 꼭 필요해요.', '건축물대장, 소방안전관리자 수첩, 화재보험 증권을 옆에 두면 편해요.'], '몇 급인지 모르면 관할 소방서에 물어보세요.'],
['1쪽 ①', '점검 종류', 'page 1/page1-점검종류.png', ['직접 점검했다면 대부분 <b>작동점검</b>에 표시해요.', '최초점검은 소방시설을 새로 설치했을 때만 표시해요.']],
['1쪽 ②', '건물 이름과 주소', 'page 1/page1-대상물설명.png', ['<b>명칭</b>: 건물 이름이나 상호를 써요.', '<b>대상물 구분</b>: 근린생활시설, 업무시설 같은 건물 용도를 써요.', '<b>소재지</b>: 건물 주소를 써요.'], '용도가 헷갈리면 작년 보고서를 보거나 소방서에 물어보세요. 건축물대장과 다를 수 있어요.'],
['1쪽 ③', '점검한 날짜', 'page 1/page1-점검기간.png', ['점검을 시작한 날과 끝낸 날을 써요.', '<b>총 점검일수</b>는 실제로 점검한 날만 세요. 하루에 끝냈으면 1일이에요.']],
['1쪽 ④', '점검한 사람', 'page 1/page1-점검자.png', ['건물주나 관리자가 직접 했다면 <b>관계인</b>에 표시하고 이름과 전화번호를 써요.', '전자우편 송달에 동의하면 소방서 안내문을 우편 대신 이메일로 받아요.']],
['1쪽 ⑤', '함께 점검한 사람', 'page 1/page1-점검인력.png', ['점검에 참여한 사람을 모두 써요.', '직접 점검할 때는 <b>주된 점검인력 1명과 보조 점검인력 2명</b>이 기본이에요.', '자격증이 있으면 자격번호도 써요.']],
['1쪽 ⑥', '제출 날짜와 서명', 'page 1/page1-날짜서명.png', ['소방서에 내는 날짜를 쓰고 <b>관계인이 서명</b>해요.', '소방안전관리자 서명으로는 대신할 수 없어요.'], '가장 많이 빠뜨리기 쉬운 칸이에요. 내기 전에 한 번 더 보세요.'],
['2쪽 ①', '대표자와 소방안전관리자', 'page 2/page2-관계인정보.png', ['<b>대표자</b>: 소유자(건물주), 관리자(관리소장), 점유자(세입자) 중에 골라요.', '<b>소방안전관리등급</b>: 건물의 급수예요. 직접 점검하는 건물은 보통 3급이에요.', '<b>최근 교육이수일</b>: 안전관리자가 마지막으로 실무교육을 받은 날이에요.']],
['2쪽 ②', '소방계획서, 교육, 화재보험', 'page 2/page2-대상물정보.png', ['소방계획서를 썼는지, 작년에 점검과 교육, 훈련을 했는지 표시해요.', '화재보험에 가입했으면 증권을 보고 보험사, 기간, 금액을 써요.'], '안 했는데 했다고 쓰면 안 돼요. 한 그대로 쓰세요.'],
['2쪽 ③', '건물 안 다중이용업소', 'page 2/page2-다중이용업소.png', ['노래방, 고시원처럼 다중이용업소가 있으면 표시하고 몇 곳인지 써요.', '한 곳도 없으면 <b>해당없음</b>에 표시해요.'], '식당이나 카페는 면적과 층에 따라 달라요. 헷갈리면 관할 소방서에 물어보세요.'],
['2쪽 ④', '건물 크기와 구조', 'page 2/page2-건축물정보01.png', ['건축물대장을 보고 그대로 옮겨 써요.', '아파트가 아니면 세대수는 비워 둬요.'], '건축물대장은 정부24나 세움터에서 뗄 수 있어요.'],
['2쪽 ⑤', '지붕, 계단, 승강기, 주차장', 'page 2/page2-건축물정보02.png', ['지붕이 평평한 콘크리트면 <b>슬래브</b>예요.', '계단과 승강기는 종류를 고르고 개수를 써요. 보통 타는 엘리베이터는 <b>승용</b>이에요.', '주차장은 있는 곳에만 표시해요.']],
['3쪽', '소방시설과 점검 결과', 'page 3/page3-full.png', ['우리 건물에 <b>있는 시설에만</b> 표시해요.', '점검 결과는 정상이면 <b>○</b>, 고장이면 <b>×</b>, 해당 없으면 <b>/</b>로 써요.', '아래쪽 표는 다중이용업소가 있을 때 써요.'], '어떤 시설이 있는지 모르면 작년 보고서를 보거나 점검 업체에 물어보세요.'],
['4~8쪽', '시설별 자세한 내용', '소화기구.png', ['3쪽에서 표시한 시설만 찾아서 써요.', '어디에 있는지, 몇 개인지, 어떤 종류인지 쓰면 돼요. 그림은 소화기 칸이에요.'], '층마다 센 개수를 더해서 합계와 맞는지 확인하세요.'],
['내기 전에', '마지막으로 확인해요', '', ['관계인 서명을 했나요?', '× 표시가 있으면 <b>이행계획서</b>도 같이 내요. 언제까지 고칠지 쓰는 서류예요.', '업체가 점검했다면 <b>점검인력 배치확인서</b>를 붙여요. 업체가 대신 내면 위임장도 필요해요.', '점검이 끝난 날부터 <b>15일 안에</b> 내요. 주말과 공휴일은 빼고 세요.']]
];
/* 화재경보기: [순서, 제목, 사진 자리 설명, 할 일, 도움말, 꼭 지킬 것]. 사진이 오면 세 번째 칸 자리에 넣기 */
const ALARM = [
['1단계', '먼저 진짜 불인지 확인해요', '수신기 앞면 전체 (불이 들어온 구역이 보이게)', ['확인하기 전까지는 <b>진짜 불이라고 생각</b>하세요.', '수신기(벽에 붙은 화재경보 기계)에서 <b>빨간불이 들어온 구역</b>을 보세요.', '그 구역에 직접 가서 연기, 불꽃, 타는 냄새가 있는지 확인하세요.'], '', '연기나 불이 보이면 바로 사람들과 대피하고 <b>119에 신고</b>하세요. 확인하러 가기 위험해도 마찬가지예요.'],
['2단계', '불이 아니면 소리를 멈춰요', '경종 정지 버튼을 가까이에서', ['<b>불이 아닌 것을 확인한 다음에만</b> 누르세요.', '수신기에서 <b>경종 정지</b> 버튼을 찾아 누르세요. 회사에 따라 <b>주경종</b>, <b>지구경종</b>으로 나뉘어 있어요.', '건물 안 사람들에게 불이 아니라고 알려 주세요.'], '119에 자동으로 신고되는 건물(자동화재속보설비)은 이미 신고가 갔을 수 있어요. <b>119에 전화해 오작동이라고 알려 주세요.</b>'],
['3단계', '왜 울렸는지 찾아요', '불이 들어온 감지기와 눌린 발신기', ['<b>감지기 주변</b>: 요리 연기, 수증기, 먼지, 담배 연기가 있었는지 보세요. 울린 감지기에는 보통 작은 불이 켜져 있어요.', '<b>천장</b>: 물이 새거나 습기가 찼는지 보세요.', '<b>발신기</b>(벽에 있는 빨간 비상 버튼): 누가 눌렀는지 보세요.'], '원인을 찾았으면 환기하거나 치워 주세요. 물이 새면 감지기를 만지지 말고 업체를 부르세요.'],
['4단계', '복구 버튼을 눌러요', '복구 버튼을 가까이에서', ['발신기가 눌려 있으면 <b>그것부터 원래대로</b> 돌려놓으세요.', '수신기에서 <b>복구</b> 버튼을 누르세요.', '빨간불이 꺼지고 다시 울리지 않으면 복구된 거예요.'], '원인이 남아 있으면 복구해도 다시 울려요.'],
['5단계', '또 울리면 업체를 불러요', '', ['원인이 안 보이거나 자꾸 울리면 <b>감지기나 전선 고장</b>일 수 있어요.', '소방시설 점검 업체에 연락해 고치세요.', '언제, 몇 번 구역이 울렸는지 적어 두면 빨리 고칠 수 있어요.'], '다시 울렸을 때도 1단계부터 확인하세요. 이번에는 진짜 불일 수 있어요.'],
['6단계', '버튼을 모두 원래대로 돌려놔요', '스위치 주의등을 가까이에서', ['멈춰 둔 <b>경종 정지 버튼을 다시</b> 눌러 원래대로 돌려놓으세요.', '<b>스위치 주의</b> 불이 꺼졌는지 확인하세요. 깜빡이면 아직 꺼 둔 버튼이 있다는 뜻이에요.'], '', '시끄럽다고 경보를 꺼 두면 안 돼요. 진짜 불이 났을 때 아무도 모르고, <b>처벌받을 수도 있어요.</b>']
];
const GUIDE = { alarm: ['잘못 울릴 때', ALARM, '다음 단계'], report: ['보고서 쓰는 법', STEP, '다음 칸'], due: ['언제까지 내야 하나요?', []] };

/* 언제까지 내야 하나요: 일수와 세는 방법은 app.js 법정기한 계산기 것을 그대로 쓴다.
   소방관용은 "마지막 날에 선임했다"고 치고 신고기한까지 이어서 보여 주지만, 여기서는 실제로 한 날짜를 받아 기한을 하나만 보여 준다.
   [상황, 나오는 날짜, 넣을 날짜, 계산(날짜, 공휴일, 일수), 세는 방법, 낼 때 필요한 것, 알아둘 것] */
const CHECK = CALC_MODES.inspect_report, FIX = CALC_MODES.noncompliance_action, HIRE = CALC_MODES.fire_safety_manager;
const end = (list) => list[list.length - 1];
const DUE = [
['자체점검을 마쳤어요', '점검 결과 보고서를 내는 마지막 날', '점검이 끝난 날', (d, h) => end(addInspectReportDays(d, CHECK.days, h)), () => '점검이 끝난 다음 날부터 ' + CHECK.days + '일이에요. 주말과 공휴일은 빼고 세요.', ['<b>자체점검 실시결과 보고서</b> (관계인 서명이 꼭 있어야 해요)', '불량이 있으면 <b>이행계획서</b>', '업체가 점검했으면 <b>점검인력 배치확인서</b>. 업체가 대신 내면 위임장도 필요해요.'], ''],
['불량시설을 고쳐야 해요', '수리나 교체를 끝내야 하는 날', '점검 결과 보고서를 낸 날', (d, h, n) => end(getInclusiveDates(d, n)), (n) => '보고서를 낸 날을 첫날로 쳐서 ' + n + '일이에요. 주말과 공휴일도 같이 세요.', '', '수리인지 교체인지 헷갈리거나 기간이 모자라면 <b>날짜가 지나기 전에</b> 소방서에 물어보세요. 소방서에서 정해 준 날짜가 있으면 그 날짜를 따르세요.'],
['불량시설을 다 고쳤어요', '이행완료 보고서를 내는 마지막 날', '다 고친 날', (d, h) => end(addInspectReportDays(d, FIX.reportDays, h)), () => '다 고친 다음 날부터 ' + FIX.reportDays + '일이에요. 주말과 공휴일은 빼고 세요.', ['<b>이행완료 보고서</b>', '고치기 전과 후를 찍은 사진', '공사를 맡겼으면 계약서'], ''],
['소방안전관리자가 그만뒀어요', '새 소방안전관리자를 선임해야 하는 날', '그만둔 날', (d) => end(getSequentialDates(d, HIRE.appointDays)), () => '그만둔 다음 날부터 ' + HIRE.appointDays + '일이에요. 주말과 공휴일도 같이 세요.', '', '소방안전관리보조자가 그만뒀을 때도 똑같아요. 새로 선임한 다음에는 <b>선임신고</b>도 해야 해요.'],
['소방안전관리자를 새로 선임했어요', '소방서에 선임신고하는 마지막 날', '선임한 날', (d, h) => moveToNextBusinessDay(end(getSequentialDates(d, HIRE.reportDays)), h), () => '선임한 다음 날부터 ' + HIRE.reportDays + '일이에요. 마지막 날이 주말이나 공휴일이면 다음 평일까지예요.', ['<b>선임신고서</b> (관계인 서명이 필요해요)', '소방안전관리자 자격증 사본', '업체에 맡겼으면 대행 계약서 사본과 업무 감독 증명서류'], '소방안전관리보조자를 선임했을 때도 기한은 똑같아요. 신고서와 자격 서류는 보조자용으로 내세요.']
];
let due = 0, dueDate = '', dueFix = 'repair', holidays = null;

const setMode = (m) => {
root.dataset.mode = m;
$('mode-switch').textContent = m === 'citizen' ? '관계인용' : '소방관용';
$('mode-switch').setAttribute('aria-checked', m !== 'citizen');
};
const drawMenu = () => {
const w = $('citizen-find').value.trim().split(/\s+/).filter(Boolean);
$('citizen-menu').innerHTML = MENU.map((m, i) => w.every((x) => m.slice(3).join(' ').includes(x)) ? '<button class="menu-card' + (m[0] ? '' : ' is-soon') + '" type="button" data-guide="' + m[0] + '"><div class="menu-icon ic-art"><svg class="ic a-' + m[2] + '" aria-hidden="true"><use href="#' + m[1] + '"/></svg></div><div class="menu-text"><div class="mt-num">0' + (i + 1) + (m[0] ? '' : ' 준비 중') + '</div><div class="mt-title">' + m[3] + '</div><div class="mt-desc">' + m[4] + '</div></div></button>' : '').join('') || '<p class="cz-none">찾는 메뉴가 없어요. 다른 말로 찾아보세요.</p>';
};

/* 뒤로가기는 지나온 칸을 하나씩 되짚는다. 칸 이동은 늘 클릭이라 app.js가 쌓는 뒤로가기 "연료"보다 많아지지 않는다 */
let guide = '', step = 0, trail = [];
const sec = (t) => '<div class="nf-sec-title">' + t + '</div>';
const dueResult = () => {
if (!dueDate) return '<p class="cz-tip">날짜를 넣으면 바로 알려 드려요.</p>';
if (!holidays) return '<p class="cz-tip">공휴일을 확인하고 있어요.</p>';
const [, label, , calc, how, papers, tip] = DUE[due], n = FIX.actionTypes[dueFix].completionDays;
const from = parseDate(dueDate), d = calc(from, new Set(Object.values(holidays).flat()), n);
const left = Math.round((d - parseDate(todayString())) / 864e5);
const unknown = !holidays[from.getFullYear()] || !holidays[d.getFullYear()];
return sec(label) + '<p class="cz-date">' + formatDate(d) + ' (' + '일월화수목금토'[d.getDay()] + ')</p><p class="cz-left">'
+ (left > 0 ? left + '일 남았어요' : left ? '<b>' + -left + '일 지났어요.</b> 아직 안 했으면 바로 소방서에 연락하세요.' : '<b>오늘까지예요</b>') + '</p><p class="cz-tip">' + how(n) + '</p>'
+ (unknown ? '<p class="cz-tip"><b>공휴일을 확인하지 못했어요.</b> 날짜가 다를 수 있으니 소방서에 물어보세요.</p>' : '')
+ (papers ? sec('낼 때 필요한 것') + '<ul>' + papers.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '')
+ (tip ? sec('알아두세요') + '<p class="cz-tip">' + tip + '</p>' : '');
};
const showDue = () => { if ($('cz-due')) $('cz-due').innerHTML = dueResult(); };
const drawDue = () => {
const s = DUE[due];
const fix = [['repair', '수리하거나 작은 것만 바꿔요', '감지기나 유도등 불량, 호스 교체, 소화기 부족'], ['replacement', '큰 장비를 새것으로 바꿔요', '수신기나 소화펌프 교체']];
$('citizen-view').innerHTML = '<div class="cz-body"><section class="cz-card"><header><h2 class="cz-lead">' + (step ? s[0] : '어떤 일인가요?') + '</h2></header>'
+ (step ? '<div class="cz-in">' + (s === DUE[1] ? sec('어떻게 고치나요?') + '<div class="cz-fix">' + fix.map((x) => '<label><input type="radio" name="cz-fix" value="' + x[0] + '"' + (dueFix === x[0] ? ' checked' : '') + '><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></label>').join('') + '</div>' : '')
+ '<label class="nf-sec-title" for="cz-day">' + s[2] + '</label><input id="cz-day" class="cz-day" type="date" min="2020-01-01" max="2099-12-31" value="' + dueDate + '"><div id="cz-due" aria-live="polite">' + dueResult() + '</div></div>'
: '<div class="cz-picks">' + DUE.map((x, i) => '<button type="button" data-due="' + i + '"><b>' + x[0] + '</b><small>' + x[1] + '</small></button>').join('') + '</div>') + '</section></div>';
$('citizen-view').scrollTop = 0;
};
$('citizen-view').onclick = (e) => {
const b = e.target.closest('[data-due]');
if (!b) return;
due = Number(b.dataset.due); dueDate = '';
goStep(1);
};
$('citizen-view').oninput = (e) => {
if (e.target.name === 'cz-fix') dueFix = e.target.value;
else if (e.target.id === 'cz-day') dueDate = e.target.validity.valid ? e.target.value : '';
showDue();
};
const drawStep = () => {
if (guide === 'due') { drawDue(); return; }
const LIST = GUIDE[guide][1], last = step === LIST.length - 1;
const [w, t, pic, a, tip, warn] = LIST[step];
$('citizen-view').innerHTML = '<div class="cz-body"><div class="cz-bar"><i style="width:' + (step + 1) / LIST.length * 100 + '%"></i></div><section class="cz-card"><header><p class="cz-where">' + w + '</p><h2 class="cz-lead">' + t + '</h2></header><div class="cz-in">'
+ (warn ? '<div class="cz-tip cz-warn">' + warn + '</div>' : '')
+ (!pic ? '' : guide === 'alarm' ? '<div class="cz-photo"><svg aria-hidden="true"><use href="#i-image-sm"/></svg><b>사진 넣을 자리</b><span>' + pic + '</span></div>'
: '<div class="cz-sheet" tabindex="0"><img src="' + encodeURI(IMG + pic) + '" alt="' + t + ' 작성 예시"></div><p class="cz-swipe">그림은 옆으로 밀거나 두 손가락으로 키워 볼 수 있어요</p>')
+ sec(guide === 'alarm' ? '이렇게 하세요' : pic ? '쓰는 법' : '확인할 것') + '<ul>' + a.map((x) => '<li>' + x + '</li>').join('') + '</ul>' + (tip ? sec('알아두세요') + '<div class="cz-tip">' + tip + '</div>' : '') + '</div></section></div>';
$('citizen-view').scrollTop = 0;
$('citizen-jump').value = step;
$('citizen-prev').disabled = !step;
$('citizen-next').textContent = last ? '다 봤어요' : GUIDE[guide][2];
};
const goStep = (n) => {
if (n === step) return;
if (trail[trail.length - 1] === n) trail.pop(); else trail.push(step);
step = n;
drawStep();
};
const openGuide = (id) => {
guide = id; step = 0; trail = [];
$('citizen-title').textContent = GUIDE[id][0];
$('citizen-jump').innerHTML = GUIDE[id][1].map((s, i) => '<option value="' + i + '">' + s[0] + ' ' + s[1] + '</option>').join('');
$('screen-citizen').classList.toggle('cz-tool', id === 'due');
/* 못 받아 왔으면 다음에 열 때 다시 받는다 */
if (id === 'due' && !Object.keys(holidays || {}).length) loadHolidaysJson().then((all) => { holidays = all; showDue(); });
showScreen('citizen');
setPinchZoom(true);
drawStep();
};

/* app.js 뒤로가기에서 부른다. true = 이 화면 안에서 한 칸 되돌림 */
window.citizenBack = () => {
if (!trail.length) return false;
step = trail.pop();
drawStep();
return true;
};
/* app.js applyDevMode에서 부른다: 개발자 모드를 끄면 소방관용으로 */
window.syncCitizenMode = (dev) => { if (!dev && !LINK) setMode('officer'); };

$('mode-switch').onclick = () => setMode(root.dataset.mode === 'citizen' ? 'officer' : 'citizen');
$('citizen-find').oninput = drawMenu;
$('citizen-menu').onclick = (e) => {
const b = e.target.closest('[data-guide]');
if (!b) return;
if (!b.dataset.guide) { showToast('아직 준비 중이에요.'); return; }
trackMenuClick('관계인용 ' + b.querySelector('.mt-title').textContent);
openGuide(b.dataset.guide);
};
$('citizen-jump').onchange = (e) => goStep(Number(e.target.value));
$('citizen-prev').onclick = () => { if (step) goStep(step - 1); };
$('citizen-next').onclick = () => { if (step < GUIDE[guide][1].length - 1) goStep(step + 1); else showScreen('home'); };
$('open-sites').onclick = () => { trackMenuClick('참고 사이트'); showScreen('sites'); };
$('open-dispatch').addEventListener('click', () => trackMenuClick('화재출동 게임'));

drawMenu();
setMode(LINK ? 'citizen' : 'officer');
const want = LINK ? new URLSearchParams(location.search).get('citizen') : '';
if (Object.keys(GUIDE).includes(want)) {
/* 바로 열린 화면에서도 ← 버튼이 관계인용 첫 화면으로 가게 한 칸 쌓아 둔다 */
history.pushState({ screen: 'citizen' }, '');
openGuide(want);
}
})();
