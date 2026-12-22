// 교육 일정 자료(예시). 첫 화면 달력과 schedule.html이 같이 쓴다
const eduPlan = (() => {
const pad = (n) => String(n).padStart(2, '0');
const YEAR = 2027, DOW = '일월화수목금토';
// docs/holidays.json 의 2027년 자료
const HOL = {
'01-01': '신정', '02-06': '설 연휴', '02-07': '설날', '02-08': '설 연휴', '02-09': '대체공휴일', '03-01': '삼일절',
'05-01': '노동절', '05-03': '대체공휴일', '05-05': '어린이날', '05-13': '부처님 오신 날', '06-06': '현충일',
'07-17': '제헌절', '07-19': '대체공휴일', '08-15': '광복절', '08-16': '대체공휴일', '09-14': '추석 연휴', '09-15': '추석',
'09-16': '추석 연휴', '10-03': '개천절', '10-04': '대체공휴일', '10-09': '한글날', '10-11': '대체공휴일', '12-25': '성탄절', '12-27': '대체공휴일'
};
const KEY = 'edu-calendar-mock-v1';
const LABEL = { free: '여유', busy: '복잡', full: '마감' };
const ex = (org, who, place, n) => ({ org, who, place, n });
const seed = () => ({
rule: { am: { busy: 1, full: 1 }, pm: { busy: 1, full: 2 } },
shut: { '2027-01-15-am': 1, '2027-01-15-pm': 1, '2027-03-19-pm': 1 },
book: {
'2027-01-06-am': [ex('예시 어린이집', '유아', '어린이집 강당', 25)],
'2027-01-07-pm': [ex('예시 요양원', '직원', '요양원 회의실', 18)],
'2027-01-12-pm': [ex('예시 경로당', '어르신', '경로당', 20), ex('예시 상가', '업주', '상가 사무실', 12)],
'2027-01-20-am': [ex('예시 유치원', '유아', '유치원 놀이실', 30)],
'2027-01-21-pm': [ex('예시 공장', '직원', '공장 식당', 40)],
'2027-01-27-pm': [ex('예시 아파트', '주민', '관리사무소', 15)],
'2027-03-10-am': [ex('예시 초등학교', '초등학생', '학교 강당', 90)],
'2027-03-10-pm': [ex('예시 중학교', '중고등학생', '학교 체육관', 120), ex('예시 복지관', '어르신', '복지관 강당', 35)],
'2027-03-16-pm': [ex('예시 초등학교', '초등학생', '소방서 교육장', 28)]
}
});
const load = () => {
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
return db && db.rule && db.book && db.shut ? db : seed();
};
const state = (db, k) => {
const r = db.rule[k.slice(-2)], n = (db.book[k] || []).length;
return db.shut[k] || n >= r.full ? 'full' : n >= r.busy ? 'busy' : 'free';
};
const now = new Date();
const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
// 처음 보여 줄 달. 25일부터는 다음 달
const firstMonth = () => now.getFullYear() === YEAR ? Math.min(11, now.getMonth() + (now.getDate() >= 25 ? 1 : 0)) : 0;
return { pad, YEAR, DOW, HOL, KEY, LABEL, seed, load, state, today, firstMonth };
})();
