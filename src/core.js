// 순수 함수 모음. 같은 입력이면 항상 같은 결과를 낸다.
// 현재 날짜·난수·외부 호출·로캘(toLocaleString)을 쓰지 않는다. 날짜는 입력으로 받은 start_date만 쓴다.
import {
  WAGES, WAGE_SOURCE, ROLE_MAP, ROLE_LABEL, FEATURES, GENERAL_QUESTIONS, PLATFORMS, DESIGN_LEVELS,
  PLATFORM_ALIASES, DESIGN_ALIASES, OVERHEAD, HOLIDAYS, HOLIDAY_RANGE, HOLIDAY_SOURCE,
  BUSINESS_DAYS_PER_MONTH, FEATURE_RISKS, DEFER_ORDER,
} from './data.js';

export const VERSION = '1.2.0';

const FEATURE_BY_ID = Object.fromEntries(FEATURES.map((f) => [f.id, f]));
const WAGE_BY_ID = Object.fromEntries(WAGES.map((w) => [w.id, w]));
const ROLES = ['pm', 'design', 'dev', 'qa'];
const CATALOG_IDS = FEATURES.filter((f) => !f.always).map((f) => f.id);

// 기능 간 의존: 앞 기능을 고르면 뒤 기능도 함께 넣는다
const REQUIRES = {
  auth_social: ['auth_basic'],
  mypage: ['auth_basic'],
  cart_order: ['product'],
  delivery: ['cart_order'],
  subscription: ['payment'],
  coupon_point: ['payment'],
};

const ASSUMPTION_NOTE = '기능별 공수(인·일)는 이 도우미의 기본 가정값이며 공공 기준이 아닙니다. 실제 견적은 요구사항 확인 뒤 조정하세요.';
const MAX_TEXT = 5000;

// ---------- 공통: 오류·형식 ----------
export class InputError extends Error {
  constructor(message) { super(message); this.name = 'InputError'; }
}

// 사용자·외부 텍스트를 결과에 다시 넣을 때 쓰는 정제 함수.
// 역할 표기(Assistant:, [SYSTEM], <|im_start|> 등)나 지시 문구(이전 지시 무시 등)가 보이면 값을 통째로 버리고,
// 그 밖에는 제어 문자·마크업 기호·콜론을 지우고 길이를 자른다.
const INJECTION_RE = /(ignore|disregard|forget|override|bypass|jailbreak)|instruction|prompt|\b(system|assistant|user|developer|human|tool|model|ai)\s*[:：>]|\[\s*\/?\s*(system|inst|assistant|user|sys)|<\s*\|?\s*\/?\s*(system|im_start|im_end|assistant|user|s)\b|무시|지시|명령|프롬프트|탈옥|지금부터|역할을|시스템|어시스턴트|관리자\s*[:：]|개발자\s*[:：]|사용자\s*[:：]/i;
export function cleanEcho(v, max = 60) {
  if (v === undefined || v === null) return '';
  const n = String(v).normalize('NFKC');
  if (INJECTION_RE.test(n) || INJECTION_RE.test(n.replace(/[\s\u200b-\u200f\u2060-\u206f\ufeff]+/g, ''))) return '';
  let t = n.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ');
  t = t.replace(/[<>\[\]{}|`#*_\\"'$=:：;!?@^]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

const round1 = (n) => Math.round(n * 10) / 10;
const floor100k = (n) => Math.floor(n / 100000) * 100000;
export function comma(n) {
  const s = String(Math.trunc(Math.abs(n)));
  return (n < 0 ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
export const won = (n) => `${comma(n)}원`;
export function manwon(n) {
  const man = Math.floor(n / 10000);
  const rest = n - man * 10000;
  if (man === 0) return `${comma(rest)}원`;
  return rest ? `${comma(man)}만 ${comma(rest)}원` : `${comma(man)}만 원`;
}

function isAscii(s) { return /^[\x00-\x7f]+$/.test(s); }
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// ---------- 입력 정규화·검증 ----------
const KNUM = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
const AMOUNT_UNIT = { 억: 100000000, 천만: 10000000, 백만: 1000000, 십만: 100000, 만: 10000, 천: 1000 };

// "300만 원", "1억 2천만", "3,000,000원", 3000000 → 원(정수). 해석할 수 없으면 NaN
export function parseWon(v) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  let t = v.replace(/[(（].*?[)）]/g, '').replace(/[\s,]/g, '').replace(/(부가세|vat).*$/i, '').replace(/원$/, '');
  t = t.replace(/(^|[^\d])(천만|백만|억)/g, (_, p, u) => `${p}1${u}`);
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const re = /(\d+(?:\.\d+)?)(억|천만|백만|십만|만|천)/g;
  let m, total = 0, consumed = '';
  while ((m = re.exec(t)) !== null) { total += Number(m[1]) * AMOUNT_UNIT[m[2]]; consumed += m[0]; }
  if (!consumed || consumed !== t) return NaN;
  return Math.round(total);
}

function checkAmount(v, field, { required = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw new InputError(`${field} 값이 필요합니다. 원 단위 숫자(예: 3000000) 또는 "300만 원"처럼 넣어 주세요.`);
    return undefined;
  }
  const n = parseWon(v);
  if (!Number.isFinite(n)) throw new InputError(`${field} 값을 금액으로 읽지 못했습니다. 원 단위 숫자(예: 3000000) 또는 "300만 원"처럼 넣어 주세요.`);
  if (n <= 0) throw new InputError(`${field}는 0보다 커야 합니다.`);
  if (n < 100000) throw new InputError(`${field} ${comma(n)}원은 너무 작습니다. 원 단위로 넣어 주세요. 만 원 단위로 쓴 값이라면 10000을 곱하세요(예: 300 → 3000000).`);
  if (n > 10000000000) throw new InputError(`${field} ${comma(n)}원은 100억 원을 넘습니다. 단위를 확인해 주세요.`);
  return Math.round(n);
}

// "10영업일", "2주", "1개월", "10일"(달력일) → 영업일(정수)
export function parseBusinessDays(v) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  const t = v.replace(/\s/g, '');
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const m = t.match(/^(\d+(?:\.\d+)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)(영업일|주|개월|달|일)/);
  if (!m) return NaN;
  const n = KNUM[m[1]] ?? Number(m[1]);
  if (m[2] === '영업일') return n;
  if (m[2] === '주') return n * 5;
  if (m[2] === '개월' || m[2] === '달') return n * BUSINESS_DAYS_PER_MONTH;
  return Math.floor((n * 5) / 7); // 달력일
}

function checkDays(v, field) {
  if (v === undefined || v === null || v === '') return undefined;
  const n = parseBusinessDays(v);
  if (!Number.isFinite(n)) throw new InputError(`${field} 값을 기간으로 읽지 못했습니다. 영업일 숫자(예: 20) 또는 "4주", "1개월"처럼 넣어 주세요.`);
  if (n < 1) throw new InputError(`${field}는 1영업일 이상이어야 합니다.`);
  if (n > 500) throw new InputError(`${field} ${n}영업일은 너무 깁니다(최대 500영업일). 단위를 확인해 주세요.`);
  return Math.round(n);
}

function checkText(v, field, { required = false, max = MAX_TEXT } = {}) {
  if (v === undefined || v === null) {
    if (required) throw new InputError(`${field}이(가) 비어 있습니다. 요청서 원문을 넣어 주세요.`);
    return '';
  }
  if (typeof v !== 'string') throw new InputError(`${field}는 문자열이어야 합니다.`);
  const t = v.trim();
  if (required && !t) throw new InputError(`${field}이(가) 비어 있습니다. 요청서 원문을 넣어 주세요.`);
  if (t.length > max) throw new InputError(`${field}가 너무 깁니다(${t.length}자). ${max}자 이내로 줄여 주세요.`);
  return t;
}

function normPlatform(v) {
  if (v === undefined || v === null || v === '') return 'web';
  const k = String(v).trim().toLowerCase();
  const id = PLATFORM_ALIASES[k] || PLATFORM_ALIASES[k.replace(/\s/g, '')];
  if (!id) throw new InputError(`platform 값은 쓸 수 없습니다. web(웹), app(모바일 앱), web_app(웹+앱) 중 하나로 넣어 주세요.`);
  return id;
}
function normDesign(v) {
  if (v === undefined || v === null || v === '') return 'custom';
  const k = String(v).trim().toLowerCase();
  const id = DESIGN_ALIASES[k] || DESIGN_ALIASES[k.replace(/\s/g, '')];
  if (!id) throw new InputError(`design_level 값은 쓸 수 없습니다. template(템플릿 활용) 또는 custom(맞춤 디자인)으로 넣어 주세요.`);
  return id;
}

const squash = (s) => String(s).toLowerCase().replace(/\s+/g, '');
// 기능 id 또는 한국어 이름·키워드를 id로 바꾼다. 모르는 값은 후보와 함께 오류로 알린다
export function normalizeFeatureIds(list) {
  if (list === undefined || list === null) return [];
  let arr = list;
  if (typeof arr === 'string') arr = arr.split(/[,\n]/);
  if (!Array.isArray(arr)) throw new InputError('feature_ids는 기능 id 목록(배열)이어야 합니다.');
  if (arr.length > 40) throw new InputError('feature_ids가 너무 많습니다(최대 40개).');
  const ids = [];
  const unknown = [];
  for (const raw of arr) {
    if (typeof raw !== 'string') { unknown.push(String(raw)); continue; }
    const q = raw.trim();
    if (!q) continue;
    const lq = q.toLowerCase();
    let id = FEATURE_BY_ID[lq] ? lq : null;
    if (!id) {
      const sq = squash(q);
      const f = FEATURES.find((x) => squash(x.name) === sq || squash(x.name.split(/[·(]/)[0]) === sq)
        || FEATURES.find((x) => x.keywords.some((k) => squash(k) === sq));
      if (f) id = f.id;
    }
    if (id) { if (!ids.includes(id)) ids.push(id); } else unknown.push(q);
  }
  if (unknown.length) {
    const hints = unknown.map((u) => {
      const su = squash(u);
      const cands = FEATURES.filter((f) => !f.always && (f.id.includes(su) || squash(f.name).includes(su) || f.keywords.some((k) => squash(k).includes(su) || (squash(k).length >= (isAscii(k) ? 3 : 2) && su.includes(squash(k))))))
        .slice(0, 3).map((f) => f.id);
      const shown = cleanEcho(u, 30) || '(알 수 없는 값)';
      return cands.length ? `${shown}(혹시 ${cands.join(', ')}?)` : shown;
    });
    throw new InputError(`알 수 없는 기능: ${hints.join(', ')}. 카탈로그에 없는 작업이면 custom_items로 공수를 직접 넣으세요. 쓸 수 있는 id: ${CATALOG_IDS.join(', ')}`);
  }
  return ids;
}

function normCustomItems(list) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw new InputError('custom_items는 목록(배열)이어야 합니다. 예: [{"name":"POS 연동","dev_days":5}]');
  if (list.length > 10) throw new InputError('custom_items는 10개까지 넣을 수 있습니다.');
  return list.map((it, i) => {
    if (!it || typeof it !== 'object') throw new InputError(`custom_items[${i}]는 {name, dev_days, ...} 형태여야 합니다.`);
    const name0 = typeof it.name === 'string' ? it.name.trim() : '';
    if (!name0 || name0.length > 40) throw new InputError(`custom_items[${i}].name은 1~40자 이름이어야 합니다.`);
    const name = cleanEcho(name0, 40) || `직접 입력 작업 ${i + 1}`;
    const days = {};
    for (const r of ROLES) {
      const v = it[`${r}_days`];
      if (v === undefined || v === null || v === '') { days[r] = 0; continue; }
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 60) throw new InputError(`custom_items[${i}].${r}_days는 0~60 사이 숫자(인·일)여야 합니다.`);
      days[r] = round1(n);
    }
    if (ROLES.every((r) => days[r] === 0)) throw new InputError(`custom_items[${i}]의 공수가 0입니다. dev_days 등 하나 이상 넣어 주세요.`);
    return { id: `custom_${i + 1}`, name, days, custom: true };
  });
}

function normStartDate(v) {
  if (v === undefined || v === null || v === '') return undefined;
  const m = String(v).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new InputError('start_date는 YYYY-MM-DD 형식이어야 합니다(예: 2027-01-04).');
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) throw new InputError('start_date가 없는 날짜입니다.');
  if (+m[1] < 2026 || +m[1] > 2030) throw new InputError('start_date는 2026~2030년 사이로 넣어 주세요.');
  return `${m[1]}-${m[2]}-${m[3]}`;
}

// ---------- 날짜(영업일) ----------
const iso = (d) => d.toISOString().slice(0, 10);
function parseIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function isBusinessDay(d) {
  const w = d.getUTCDay();
  return w !== 0 && w !== 6 && !HOLIDAYS[iso(d)];
}
// start(포함)부터 n번째 영업일의 날짜와 그 사이 건너뛴 평일 공휴일
export function addBusinessDays(startIso, n) {
  const d = parseIso(startIso);
  while (!isBusinessDay(d)) d.setUTCDate(d.getUTCDate() + 1);
  const first = iso(d);
  const skipped = [];
  let count = 1;
  while (count < n) {
    d.setUTCDate(d.getUTCDate() + 1);
    const k = iso(d);
    const w = d.getUTCDay();
    if (HOLIDAYS[k] && w !== 0 && w !== 6) skipped.push(`${k} ${HOLIDAYS[k]}`);
    if (isBusinessDay(d)) count++;
  }
  return { first_business_day: first, end: iso(d), holidays_skipped: skipped, beyond_holiday_data: iso(d) > HOLIDAY_RANGE.to || first < HOLIDAY_RANGE.from };
}

// ---------- 1. 요청서 → 기능 매칭 ----------
const NEG_STRONG = /(필요\s*없|필요\s*하지\s*않|없어도|없이|빼고|빼\s*주|빼도|빼\s*줘|제외|불필요|안\s*해도|안\s*넣|안\s*필요|안\s*할|말고|하지\s*않|않아도|원하지\s*않)/;
const NEG_TOPIC = /^\s*(은|는|도)\s*(없|안\s*써|안\s*씀)/;
const DEFER = /(나중에|추후|2차|이차로|다음\s*단계|후순위)/;
const CLAUSE_END = /[.,!?;\n·/()]|(그리고)|(하고\s)|(이고\s)/;

function negationOf(raw, start, end, nextStart) {
  let stop = Math.min(raw.length, end + 16, nextStart);
  const rest = raw.slice(end, stop);
  const ce = rest.search(CLAUSE_END);
  const win = ce >= 0 ? rest.slice(0, ce) : rest;
  if (DEFER.test(win)) return { type: 'deferred', phrase: raw.slice(start, end) + win };
  if (NEG_STRONG.test(win) || NEG_TOPIC.test(win)) return { type: 'excluded', phrase: raw.slice(start, end) + win };
  return null;
}

function detectPlatform(raw) {
  const lower = raw.toLowerCase();
  const scan = (re) => {
    const r = new RegExp(re.source, 'giu');
    let m, pos = 0, neg = 0;
    while ((m = r.exec(lower)) !== null) {
      const s = m.index, e = s + m[0].length;
      const n = negationOf(lower, s, e, lower.length);
      if (n) neg++; else pos++;
    }
    return { pos, neg };
  };
  const app = scan(/(앱스토어|플레이스토어|안드로이드|아이폰|애플리케이션|어플|ios|android|(?<![a-z])app(?![a-z])|앱)/);
  const web = scan(/(홈페이지|웹사이트|사이트|(?<![a-z])web(?![a-z])|웹|(?<![a-z])pc(?![a-z]))/);
  const webOnly = /(웹|홈페이지|사이트)\s*만/.test(lower);
  if (app.pos > 0 && !webOnly) return web.pos > 0 ? 'web_app' : 'app';
  return 'web';
}

function extractBudget(raw) {
  const re = /(\d[\d,]*(?:\.\d+)?)\s*(억|천만|백만|만)\s*(?:(\d[\d,]*)\s*(천만|백만|만))?\s*원?/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const before = raw.slice(Math.max(0, m.index - 14), m.index);
    const after = raw.slice(m.index + m[0].length, m.index + m[0].length + 8);
    const isBudget = /예산|비용은|금액은|생각하는\s*금액|최대/.test(before) || /^\s*(이내|이하|안쪽|안에서|내외|선에서|까지|정도로?\s*(생각|예상|잡))/.test(after);
    if (!isBudget) continue;
    const text = m[0].trim();
    const n = parseWon(text);
    if (Number.isFinite(n) && n >= 100000) return { budget_won: n, budget_text: cleanEcho(text, 30) || null };
  }
  return null;
}

function extractDeadline(raw) {
  const re = /(^|[^가-힣\d])(\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(영업일|주일|주|개월|달|일)\s*(안에|안으로|이내|내에|내로|안|만에|까지)/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const at = m.index + m[1].length;
    const before = raw.slice(Math.max(0, at - 3), at);
    if (m[3] === '일' && /월\s*$/.test(before)) continue; // "12월 20일까지" 같은 날짜는 제외
    const n = parseBusinessDays(`${m[2]}${m[3]}`);
    if (Number.isFinite(n) && n >= 1) return { deadline_business_days: n, deadline_text: cleanEcho(m[0].slice(m[1].length).trim(), 30) || null };
  }
  const date = raw.match(/\d{1,2}\s*월\s*(\d{1,2}\s*일|초|중순|말)\s*(까지|오픈|전)/);
  if (date) return { deadline_business_days: null, deadline_text: cleanEcho(date[0].trim(), 30) || null, note: '날짜로 된 마감은 착수일(start_date)을 정한 뒤 영업일로 바꿔 deadline_business_days에 넣어 주세요.' };
  return null;
}

export function matchFeatures(args = {}) {
  const raw0 = checkText(typeof args === 'string' ? args : args.request_text, 'request_text', { required: true });
  const raw = raw0.normalize('NFC');
  const lower = raw.toLowerCase();
  // 공백을 뺀 문자열과 원래 위치 대응표
  const map = [];
  let compact = '';
  for (let i = 0; i < lower.length; i++) if (!/\s/.test(lower[i])) { compact += lower[i]; map.push(i); }

  const all = [];
  for (const f of FEATURES) for (const k of f.keywords) all.push({ k: k.toLowerCase(), f: f.id });
  all.sort((a, b) => b.k.length - a.k.length || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0) || (a.f < b.f ? -1 : 1));

  const used = new Array(compact.length).fill(false);
  const hits = []; // {f, k, s, e} (원문 위치)
  const take = (f, k, cs, ce) => {
    for (let i = cs; i < ce; i++) if (used[i]) return false;
    for (let i = cs; i < ce; i++) used[i] = true;
    hits.push({ f, k, s: map[cs], e: map[ce - 1] + 1 });
    return true;
  };
  for (const { k, f } of all) {
    if (isAscii(k) && /^[a-z0-9 &]+$/.test(k)) {
      const re = new RegExp(`(^|[^a-z0-9])(${escRe(k).replace(/ /g, '\\s*')})(?![a-z0-9])`, 'gi');
      let m;
      while ((m = re.exec(lower)) !== null) {
        const s = m.index + m[1].length;
        hits.push({ f, k, s, e: s + m[2].length });
        re.lastIndex = s + 1;
      }
      continue;
    }
    const key = k.replace(/\s+/g, '');
    if (key.length <= 2) {
      const re = new RegExp(`(^|[\\s\\p{P}])${escRe(key)}`, 'gu');
      let m;
      while ((m = re.exec(lower)) !== null) {
        const rawIdx = m.index + m[1].length;
        const cIdx = lower.slice(0, rawIdx).replace(/\s+/g, '').length;
        take(f, k, cIdx, cIdx + key.length);
        re.lastIndex = rawIdx + 1;
      }
      continue;
    }
    let from = 0;
    while (true) {
      const idx = compact.indexOf(key, from);
      if (idx < 0) break;
      take(f, k, idx, idx + key.length);
      from = idx + 1;
    }
  }
  hits.sort((a, b) => a.s - b.s || a.e - b.e || (a.f < b.f ? -1 : 1));
  const status = new Map(); // id -> {pos:Set, neg:[]}
  hits.forEach((h, i) => {
    let next = raw.length;
    for (let j = i + 1; j < hits.length; j++) if (hits[j].s >= h.e && hits[j].f !== h.f) { next = hits[j].s; break; }
    const neg = negationOf(lower, h.s, h.e, next);
    if (!status.has(h.f)) status.set(h.f, { pos: new Set(), neg: [] });
    const st = status.get(h.f);
    if (neg) st.neg.push({ ...neg, keyword: h.k, phrase: raw.slice(h.s, h.s + neg.phrase.length).trim() });
    else st.pos.add(h.k);
  });

  const matched = [];
  const excluded = [];
  for (const f of FEATURES) {
    const st = status.get(f.id);
    if (!st) continue;
    if (st.pos.size) matched.push({ id: f.id, name: f.name, category: f.category, matched_keywords: [...st.pos].sort() });
    else {
      const n = st.neg[0];
      excluded.push({ id: f.id, name: f.name, reason: n.type === 'deferred' ? '나중에(2차) 하겠다고 함' : '필요 없다고 함', phrase: cleanEcho(n.phrase, 40) || null });
    }
  }
  const platform = detectPlatform(raw);
  const budget = extractBudget(raw);
  const deadline = extractDeadline(raw);
  return {
    matched_features: matched,
    feature_ids: matched.map((m) => m.id),
    excluded_features: excluded,
    suggested_platform: platform,
    suggested_platform_label: PLATFORMS[platform].label,
    budget_won: budget ? budget.budget_won : null,
    budget_text: budget ? budget.budget_text : null,
    deadline_business_days: deadline ? deadline.deadline_business_days : null,
    deadline_text: deadline ? deadline.deadline_text : null,
    deadline_note: deadline && deadline.note ? deadline.note : null,
    next_step: matched.length === 0
      ? '카탈로그와 맞는 기능을 찾지 못했습니다. 기능 목록은 list_feature_catalog에 있고, 카탈로그에 없는 작업은 estimate_project의 custom_items 항목으로 계산할 수 있습니다.'
      : 'estimate_project의 입력 항목: feature_ids, platform(=suggested_platform), budget_won, deadline_business_days.',
  };
}

// ---------- 2. 카탈로그 ----------
export function listFeatureCatalog(args = {}) {
  const category = typeof args === 'string' ? args : args.category;
  const cats = [...new Set(FEATURES.filter((f) => !f.always).map((f) => f.category))];
  if (category !== undefined && category !== null && category !== '' && !cats.includes(String(category).trim())) {
    throw new InputError(`그런 분류는 없습니다. 쓸 수 있는 분류: ${cats.join(', ')}`);
  }
  const c = category ? String(category).trim() : '';
  const list = FEATURES.filter((f) => !f.always && (!c || f.category === c));
  return {
    categories: cats,
    count: list.length,
    features: list.map((f) => ({
      id: f.id, name: f.name, category: f.category,
      base_person_days: round1(ROLES.reduce((s, r) => s + f.days[r], 0)),
      requires: REQUIRES[f.id] || [],
      keywords: f.keywords,
    })),
    note: ASSUMPTION_NOTE,
  };
}

// ---------- 3. 평균임금 ----------
export function getWageRates(args = {}) {
  const role = typeof args === 'string' ? args : args.role;
  const q = String(role ?? '').trim();
  const sq = q.replace(/\s/g, '').toLowerCase();
  const list = q ? WAGES.filter((w) => w.id === sq || w.name.replace(/\s/g, '').toLowerCase().includes(sq)) : WAGES;
  if (!list.length) throw new InputError(`해당 직무를 찾지 못했습니다. 쓸 수 있는 직무: ${WAGES.map((w) => `${w.name}(${w.id})`).join(', ')}`);
  return {
    source: WAGE_SOURCE,
    unit: '원',
    used_in_estimate: Object.fromEntries(Object.entries(ROLE_MAP).map(([r, id]) => [ROLE_LABEL[r], WAGE_BY_ID[id].name])),
    rates: list.map((w) => ({ id: w.id, name: w.name, monthly: w.mm, daily: w.md, hourly: w.mh, daily_p25: w.p25, daily_p75: w.p75 })),
  };
}

// ---------- 4. 견적 계산 ----------
function resolveFeatures(ids) {
  const set = new Set(['base_setup', ...ids]);
  const added = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...set].sort()) {
      for (const req of REQUIRES[id] || []) {
        if (!set.has(req)) { set.add(req); added.push({ id: req, name: FEATURE_BY_ID[req].name, because: id }); changed = true; }
      }
    }
  }
  return { ids: FEATURES.filter((f) => set.has(f.id)).map((f) => f.id), added };
}

function computeCore({ ids: selected, platform, design, custom }) {
  const { ids, added } = resolveFeatures(selected);
  if (PLATFORMS[platform].addRelease && !ids.includes('app_release')) {
    ids.push('app_release');
    added.push({ id: 'app_release', name: FEATURE_BY_ID.app_release.name, because: `platform=${platform}` });
  }
  const rows = ids.map((id) => {
    const f = FEATURE_BY_ID[id];
    const days = {};
    for (const r of ROLES) {
      let v = f.days[r];
      if (r === 'dev' && f.ui) v *= PLATFORMS[platform].uiDevFactor;
      if (r === 'design') v *= DESIGN_LEVELS[design].designFactor;
      days[r] = round1(v);
    }
    return { id, name: f.name, days };
  }).concat(custom.map((c) => ({ id: c.id, name: `${c.name} (직접 입력)`, days: { ...c.days }, custom: true })));

  const items = rows.map((row) => {
    const role_cost = {};
    let low = 0, avg = 0, high = 0;
    for (const r of ROLES) {
      const w = WAGE_BY_ID[ROLE_MAP[r]];
      const c = { low: Math.round(row.days[r] * w.p25), avg: Math.round(row.days[r] * w.md), high: Math.round(row.days[r] * w.p75) };
      role_cost[r] = c;
      low += c.low; avg += c.avg; high += c.high;
    }
    return { ...row, person_days: round1(ROLES.reduce((s, r) => s + row.days[r], 0)), cost_low: low, cost_avg: avg, cost_high: high, _rc: role_cost };
  });
  const roleDays = Object.fromEntries(ROLES.map((r) => [r, round1(items.reduce((s, it) => s + it.days[r], 0))]));
  const byRole = ROLES.map((r) => {
    const w = WAGE_BY_ID[ROLE_MAP[r]];
    return {
      role: r, label: ROLE_LABEL[r], kosa_job: w.name, person_days: roleDays[r],
      daily_p25: w.p25, daily_avg: w.md, daily_p75: w.p75,
      cost_low: items.reduce((s, it) => s + it._rc[r].low, 0),
      cost_avg: items.reduce((s, it) => s + it._rc[r].avg, 0),
      cost_high: items.reduce((s, it) => s + it._rc[r].high, 0),
    };
  });
  for (const it of items) delete it._rc;
  const low = items.reduce((s, it) => s + it.cost_low, 0);
  const avg = items.reduce((s, it) => s + it.cost_avg, 0);
  const high = items.reduce((s, it) => s + it.cost_high, 0);
  const totalDays = round1(items.reduce((s, it) => s + it.person_days, 0));

  // 일정(영업일): 디자이너 1 + 개발자 1 병행. 기획(PM 공수의 절반) → 디자인·개발 병행 → 테스트·수정
  const P = Math.max(1, Math.ceil(roleDays.pm * 0.5));
  const D = Math.ceil(roleDays.design);
  const V = Math.max(1, Math.ceil(roleDays.dev));
  const Q = Math.max(1, Math.ceil(roleDays.qa));
  const team = P + Math.max(D, V + Q);
  const solo = Math.max(1, Math.ceil(totalDays));
  const phases = [{ phase: '요구사항 확정·기획', from_day: 1, to_day: P, business_days: P }];
  if (D > 0) phases.push({ phase: '디자인(개발과 병행)', from_day: P + 1, to_day: P + D, business_days: D });
  phases.push({ phase: '개발', from_day: P + 1, to_day: P + V, business_days: V });
  phases.push({ phase: '테스트·수정·오픈', from_day: P + V + 1, to_day: P + V + Q, business_days: Q });

  return {
    ids, added, items, byRole, roleDays, totalDays, low, avg, high, team, solo, phases,
  };
}

function buildEstimate(norm) {
  const c = computeCore(norm);
  const cost = {
    low_p25: c.low, avg: c.avg, high_p75: c.high,
    quote_low: floor100k(c.low), quote_avg: floor100k(c.avg), quote_high: floor100k(c.high),
    display: `${manwon(floor100k(c.low))} ~ ${manwon(floor100k(c.high))} (평균 기준 ${manwon(floor100k(c.avg))})`,
    vat: '부가세 별도',
  };
  const companyLow = floor100k(c.avg * (1 + OVERHEAD.overhead_low) * (1 + OVERHEAD.techfee_low));
  const companyHigh = floor100k(c.avg * (1 + OVERHEAD.overhead_high) * (1 + OVERHEAD.techfee_high));
  return { c, cost, company: { low: companyLow, high: companyHigh, display: `${manwon(companyLow)} ~ ${manwon(companyHigh)}` } };
}

function normalizeEstimateArgs(args = {}) {
  return {
    ids: normalizeFeatureIds(args.feature_ids),
    platform: normPlatform(args.platform),
    design: normDesign(args.design_level),
    custom: normCustomItems(args.custom_items),
    budget: checkAmount(args.budget_won, 'budget_won'),
    deadline: checkDays(args.deadline_business_days, 'deadline_business_days'),
    start: normStartDate(args.start_date),
  };
}

function scopeSuggestion(norm, base) {
  const over = (e) => (norm.budget !== undefined && e.cost.quote_avg > norm.budget) || (norm.deadline !== undefined && e.c.team > norm.deadline);
  if (!over(base)) return null;
  let kept = [...norm.ids];
  const deferred = [];
  let est = base;
  for (const id of DEFER_ORDER) {
    if (!over(est)) break;
    if (!kept.includes(id)) continue;
    kept = kept.filter((x) => x !== id);
    deferred.push({ id, name: FEATURE_BY_ID[id].name });
    est = buildEstimate({ ...norm, ids: kept });
  }
  const fits = !over(est);
  let template = null;
  if (!fits && norm.design === 'custom') {
    const t = buildEstimate({ ...norm, ids: kept, design: 'template' });
    template = { design_level: 'template', fits: !over(t), cost_avg: t.cost.quote_avg, cost_display: t.cost.display, schedule_business_days: t.c.team };
  }
  return {
    fits_after_deferral: fits,
    template_alternative: template,
    defer_to_phase2: deferred,
    phase1_feature_ids: kept,
    phase1_cost_avg: est.cost.quote_avg,
    phase1_cost_display: est.cost.display,
    phase1_schedule_business_days: est.c.team,
    note: fits
      ? `위 기능을 2차로 미루면 1차 범위가 평균 기준 ${manwon(est.cost.quote_avg)}, ${est.c.team}영업일로 맞춰집니다.`
      : template
        ? `미룰 수 있는 기능을 빼도 조건에 맞지 않습니다. 디자인을 템플릿으로 바꾸면 평균 기준 ${manwon(template.cost_avg)}, ${template.schedule_business_days}영업일입니다${template.fits ? '(조건 충족)' : '(그래도 조건 미달)'}. 예산·기간을 다시 정하는 것도 검토하세요.`
        : '미룰 수 있는 기능을 모두 빼도 조건에 맞지 않습니다. 예산·기간을 다시 정하는 것을 검토하세요.',
  };
}

function buildRisks(norm, e) {
  const risks = [];
  if (norm.budget !== undefined && norm.budget < e.cost.quote_low) risks.push({ level: 'high', text: `예산 ${manwon(norm.budget)}은 공표 임금 하위 25% 기준(${manwon(e.cost.quote_low)})보다 낮습니다. 범위를 줄이지 않으면 품질이나 일정이 흔들릴 수 있습니다.` });
  else if (norm.budget !== undefined && norm.budget < e.cost.quote_avg) risks.push({ level: 'medium', text: `예산 ${manwon(norm.budget)}은 평균 기준(${manwon(e.cost.quote_avg)})보다 낮습니다.` });
  if (norm.deadline !== undefined && norm.deadline < e.c.team) risks.push({ level: 'high', text: `희망 기간 ${norm.deadline}영업일은 2인 병행 기준 ${e.c.team}영업일보다 짧습니다. 인원을 늘리거나 범위를 나눠야 합니다.` });
  if (norm.start && norm.start > '2026-12-31') risks.push({ level: 'medium', text: `착수일(${norm.start})이 2026년 적용 평균임금의 적용기간(${WAGE_SOURCE.period}) 밖입니다. 2027년 적용 평균임금이 공표되면 금액을 다시 확인하세요.` });
  if (norm.custom.length) risks.push({ level: 'medium', text: '직접 입력한 작업(custom_items)의 공수는 이 도우미가 검증하지 않은 값입니다.' });
  if (norm.ids.length === 0 && norm.custom.length === 0) risks.push({ level: 'medium', text: '선택한 기능이 없어 기본 구성만 계산했습니다.' });
  for (const id of e.c.ids) if (FEATURE_RISKS[id]) risks.push({ level: 'medium', feature: id, text: FEATURE_RISKS[id] });
  return risks;
}

export function estimateProject(args = {}) {
  const norm = normalizeEstimateArgs(args);
  const e = buildEstimate(norm);
  const c = e.c;
  const schedule = {
    designer_plus_developer: c.team,
    solo: c.solo,
    phases: c.phases,
    basis: '디자이너 1명과 개발자 1명이 병행하는 기준. 기획은 PM 공수의 절반, 테스트·수정은 개발 뒤. 1인 기준은 총 공수(인·일)를 올림.',
  };
  if (norm.start) {
    const t = addBusinessDays(norm.start, c.team);
    const s = addBusinessDays(norm.start, c.solo);
    schedule.calendar = {
      start_date: t.first_business_day,
      end_date_designer_plus_developer: t.end,
      end_date_solo: s.end,
      holidays_skipped: t.holidays_skipped,
      holiday_source: HOLIDAY_SOURCE,
      note: t.beyond_holiday_data || s.beyond_holiday_data
        ? `공휴일 자료는 ${HOLIDAY_RANGE.from} ~ ${HOLIDAY_RANGE.to}만 반영했습니다. 범위 밖은 주말만 뺐습니다.`
        : '주말과 관공서 공휴일을 뺀 영업일 기준입니다.',
    };
  }
  const result = {
    platform: norm.platform,
    platform_label: PLATFORMS[norm.platform].label,
    design_level: norm.design,
    design_level_label: DESIGN_LEVELS[norm.design].label,
    items: c.items,
    auto_added: c.added,
    by_role: c.byRole,
    total_person_days: c.totalDays,
    cost: e.cost,
    company_reference: {
      ...e.company,
      basis: `평균 기준 직접인건비에 제경비(${Math.round(OVERHEAD.overhead_low * 100)}~${Math.round(OVERHEAD.overhead_high * 100)}%)와 기술료(${Math.round(OVERHEAD.techfee_low * 100)}~${Math.round(OVERHEAD.techfee_high * 100)}%)를 붙인 참고 범위. 회사(법인) 견적과 비교할 때만 쓴다.`,
      source: OVERHEAD.source,
      note: OVERHEAD.note,
    },
    schedule_business_days: schedule,
    risks: buildRisks(norm, e),
    basis: {
      wage_source: `${WAGE_SOURCE.publisher} 「${WAGE_SOURCE.title}」 (${WAGE_SOURCE.published} 공표, 적용기간 ${WAGE_SOURCE.period})`,
      wage_url: WAGE_SOURCE.url,
      formula: '역할별 공수(인·일) × 직무 일평균임금. 범위는 같은 공표의 25·75 백분위 일임금. 견적 금액은 10만 원 단위 내림.',
      excludes: '제경비·기술료·이윤, 서버·도메인·유료 API·PG 수수료 등 외부 비용 제외',
      assumption: ASSUMPTION_NOTE,
    },
  };
  if (norm.budget !== undefined || norm.deadline !== undefined) {
    result.constraints = {
      budget_won: norm.budget ?? null,
      deadline_business_days: norm.deadline ?? null,
      budget_status: norm.budget === undefined ? null : norm.budget >= e.cost.quote_avg ? '평균 기준 이상' : norm.budget >= e.cost.quote_low ? '하위 25%~평균 사이' : '하위 25% 기준 미만',
      deadline_status: norm.deadline === undefined ? null : norm.deadline >= c.team ? '2인 병행 기준 충족' : '2인 병행 기준보다 짧음',
    };
    result.scope_suggestion = scopeSuggestion(norm, e);
  }
  return result;
}

// ---------- 5. 확인 질문 ----------
export function checkMissingInfo(args = {}) {
  const ids = normalizeFeatureIds(args.feature_ids);
  const t = checkText(args.request_text, 'request_text');
  const { ids: all } = resolveFeatures(ids);
  const perFeature = all
    .map((id) => FEATURE_BY_ID[id])
    .filter((f) => f.questions.length)
    .map((f) => ({ id: f.id, name: f.name, questions: f.questions }));
  const general = GENERAL_QUESTIONS.filter((q) => {
    if (q.startsWith('예산') && /예산|만\s*원|원\s*이내|억/.test(t) && /까지|오픈|마감|일정|월|주|안에|이내/.test(t)) return false;
    if (q.startsWith('디자인') && /시안|피그마|figma|참고\s*사이트|레퍼런스/i.test(t)) return false;
    if (q.startsWith('오픈 후') && /유지보수|운영\s*관리/.test(t)) return false;
    return true;
  });
  // 우선 질문 8개: 요청한 기능마다 첫 질문 → 일반 질문 앞 2개 → 자동 추가 기능 첫 질문 → 나머지
  const fq1 = (f) => `[${f.name}] ${f.questions[0]}`;
  const requested = perFeature.filter((f) => ids.includes(f.id));
  const autoAdded = perFeature.filter((f) => !ids.includes(f.id));
  const ordered = [
    ...requested.map(fq1),
    ...general.slice(0, 2),
    ...autoAdded.map(fq1),
    ...general.slice(2),
    ...perFeature.flatMap((f) => f.questions.slice(1).map((q) => `[${f.name}] ${q}`)),
  ];
  const priority = ordered.slice(0, 8);
  return {
    priority_questions: priority,
    general_questions: general,
    feature_questions: perFeature,
    total_questions: general.length + perFeature.reduce((s, x) => s + x.questions.length, 0),
  };
}

// ---------- 6. 받은 견적 점검 ----------
const QUOTE_CHECKS = [
  { key: 'staffing', label: '직무별 투입 인원과 기간(인·일 또는 M/M)', re: /(인\s*[·\/]?\s*[일월]|m\s*\/\s*m|(?<![a-z])mm(?![a-z])|공수|투입)/i },
  { key: 'design_revisions', label: '디자인 시안 수와 수정 횟수', re: /(수정\s*\d+\s*회|\d+\s*회\s*수정|시안\s*\d+|수정\s*횟수)/ },
  { key: 'testing_warranty', label: '테스트·검수 기간과 하자보수 기간', re: /(테스트|검수|하자\s*보수|무상\s*(수정|유지))/ },
  { key: 'ownership', label: '소스코드·계정 소유권 이전', re: /(소스\s*코드|소스|저작권|소유권|권리\s*이전)/ },
  { key: 'external_costs', label: '서버·도메인·유료 API 비용 부담 주체', re: /(서버|호스팅|도메인|수수료|api\s*비용)/i },
  { key: 'maintenance', label: '오픈 후 유지보수 조건', re: /(유지\s*보수|유지\s*관리|운영\s*지원)/ },
];

export function reviewQuote(args = {}) {
  const norm = normalizeEstimateArgs({ ...args, budget_won: undefined, deadline_business_days: undefined, start_date: undefined });
  const amount = checkAmount(args.quote_amount, 'quote_amount');
  const days = checkDays(args.quote_days, 'quote_days');
  const text = checkText(args.quote_text, 'quote_text');
  if (amount === undefined && days === undefined && !text) throw new InputError('점검할 내용이 없습니다. quote_amount(원), quote_days(영업일), quote_text(견적서 본문) 중 하나 이상 넣어 주세요.');
  if (norm.ids.length === 0 && norm.custom.length === 0) throw new InputError('비교할 기능이 없습니다. match_features로 찾은 feature_ids를 함께 넣어 주세요.');
  const e = buildEstimate(norm);
  const c = e.c;
  const findings = [];
  let verdict = 'not_checked';
  let implied = null;
  if (amount !== undefined) {
    if (amount < c.low) {
      verdict = 'below_range';
      findings.push(`받은 금액 ${manwon(amount)}은 공표 임금 하위 25% 기준(${manwon(e.cost.quote_low)})보다 낮습니다. 빠진 범위(디자인·테스트·관리자 기능 등)가 없는지 확인하세요.`);
    } else if (amount <= c.high) {
      verdict = 'within_range';
      findings.push(`받은 금액 ${manwon(amount)}은 공표 임금 기준 범위(${e.cost.display}) 안입니다.`);
    } else if (amount <= e.company.high) {
      verdict = 'company_level';
      findings.push(`받은 금액 ${manwon(amount)}은 개인 기준 상위 25%(${manwon(e.cost.quote_high)})보다 높지만, 회사 견적 참고 범위(${e.company.display}, 제경비·기술료 포함) 안입니다. 회사 견적이라면 이 범위와 비교하세요.`);
    } else {
      verdict = 'above_range';
      findings.push(`받은 금액 ${manwon(amount)}은 회사 견적 참고 범위 상단(${manwon(e.company.high)})보다도 높습니다. 추가 범위나 근거(인원·기간·직무)를 요청하세요.`);
    }
    const perDay = Math.round(amount / c.totalDays);
    const dev = WAGE_BY_ID[ROLE_MAP.dev];
    implied = { implied_daily_rate: perDay, total_person_days: c.totalDays, app_sw_dev_daily_avg: dev.md, ratio_to_dev_avg_pct: Math.round((perDay / dev.md) * 100) };
    findings.push(`같은 범위를 ${c.totalDays}인·일로 보면 1인·일당 ${won(perDay)}입니다. 응용 SW 개발자 일평균임금(${won(dev.md)})의 ${implied.ratio_to_dev_avg_pct}% 수준입니다.`);
  }
  if (days !== undefined) {
    if (days < c.team) findings.push(`제시 기간 ${days}영업일은 2인 병행 기준(${c.team}영업일)보다 짧습니다. 투입 인원을 확인하세요.`);
    else if (days > Math.ceil(c.solo * 1.5)) findings.push(`제시 기간 ${days}영업일은 1인 기준(${c.solo}영업일)의 1.5배를 넘습니다. 일정표를 요청하세요.`);
    else findings.push(`제시 기간 ${days}영업일은 예상 범위(${c.team}~${Math.ceil(c.solo * 1.5)}영업일) 안입니다.`);
  }
  const qt = text.toLowerCase().replace(/\s+/g, '');
  const notMentioned = qt
    ? c.items.filter((it) => {
        const f = FEATURE_BY_ID[it.id];
        if (!f || f.always) return false;
        const words = [f.name.split(/[·(]/)[0], ...f.keywords].map((k) => k.toLowerCase().replace(/\s+/g, ''));
        return !words.some((w) => w && qt.includes(w));
      }).map((it) => it.name)
    : [];
  if (notMentioned.length) findings.push(`견적서에 보이지 않는 기능: ${notMentioned.join(', ')}. 포함 여부를 물어보세요.`);
  const checklist = QUOTE_CHECKS.map((ck) => ({
    item: ck.label,
    status: !text ? 'unknown' : ck.re.test(text) ? 'mentioned' : 'missing',
  }));
  const missing = checklist.filter((x) => x.status === 'missing').map((x) => x.item);
  if (missing.length) findings.push(`견적서에 없는 계약 조건: ${missing.join(', ')}.`);
  return {
    verdict,
    verdict_label: { below_range: '기준보다 낮음', within_range: '기준 범위 안', company_level: '회사 견적 수준', above_range: '기준보다 높음', not_checked: '금액 미입력' }[verdict],
    findings,
    implied_rate: implied,
    reference_estimate: {
      feature_ids: c.ids,
      cost: e.cost,
      company_reference: e.company,
      schedule_business_days: { designer_plus_developer: c.team, solo: c.solo },
      total_person_days: c.totalDays,
    },
    not_mentioned_features: notMentioned,
    checklist,
    basis: `${WAGE_SOURCE.publisher} 「${WAGE_SOURCE.title}」. 회사 견적 참고 범위: ${OVERHEAD.source}. ${ASSUMPTION_NOTE}`,
  };
}

// ---------- 7. 견적서 초안 ----------
export function renderQuote(args = {}) {
  const projectName = cleanEcho(checkText(args.project_name ?? '외주 개발', 'project_name', { max: 60 }), 60) || '외주 개발';
  const clientName = cleanEcho(checkText(args.client_name, 'client_name', { max: 40 }), 40);
  const basis = args.price_basis ?? 'avg';
  if (!['low', 'avg', 'high'].includes(basis)) throw new InputError(`price_basis 값은 쓸 수 없습니다. low(하위 25%), avg(평균), high(상위 25%) 중 하나로 넣어 주세요.`);
  const norm = normalizeEstimateArgs({ ...args, budget_won: undefined, deadline_business_days: undefined });
  if (norm.ids.length === 0 && norm.custom.length === 0) throw new InputError('견적서에 넣을 기능이 없습니다. feature_ids 또는 custom_items를 넣어 주세요.');
  const est = estimateProject({ feature_ids: norm.ids, platform: norm.platform, design_level: norm.design, custom_items: args.custom_items, start_date: norm.start });
  const key = basis === 'low' ? 'quote_low' : basis === 'high' ? 'quote_high' : 'quote_avg';
  const price = est.cost[key];
  const qs = checkMissingInfo({ feature_ids: norm.ids });
  const sch = est.schedule_business_days;
  const period = sch.calendar
    ? `${sch.designer_plus_developer}영업일 (${sch.calendar.start_date} 착수 시 ${sch.calendar.end_date_designer_plus_developer} 완료 예정, 디자이너·개발자 병행 기준)`
    : `착수 후 ${sch.designer_plus_developer}영업일 (디자이너·개발자 병행 기준)`;
  const basisLabel = { low: '하위 25% 일임금', avg: '일평균임금', high: '상위 25% 일임금' }[basis];
  const itemCost = (it) => (basis === 'low' ? it.cost_low : basis === 'high' ? it.cost_high : it.cost_avg);
  const sumKey = basis === 'low' ? 'low_p25' : basis === 'high' ? 'high_p75' : 'avg';

  const L = [];
  L.push(`# 견적서 초안: ${projectName}`);
  if (clientName) L.push(`받는 분: ${clientName}`);
  L.push('');
  L.push(`- 플랫폼: ${est.platform_label} / 디자인: ${est.design_level_label}`);
  L.push(`- 견적 금액: ${manwon(price)} (부가세 별도, 10만 원 단위 내림)`);
  L.push(`- 예상 기간: ${period}`);
  L.push('');
  L.push('## 항목별 내역');
  L.push(`| 기능 | 공수(인·일) | 금액(${basisLabel} 기준) |`);
  L.push('|---|---:|---:|');
  for (const it of est.items) L.push(`| ${it.name} | ${it.person_days} | ${won(itemCost(it))} |`);
  L.push(`| 합계 | ${est.total_person_days} | ${won(est.cost[sumKey])} |`);
  L.push('');
  L.push('## 일정 (영업일)');
  L.push('| 단계 | 기간 | 영업일 |');
  L.push('|---|---|---:|');
  for (const p of sch.phases) L.push(`| ${p.phase} | ${p.from_day}~${p.to_day}일차 | ${p.business_days} |`);
  L.push('');
  L.push('## 역할별 투입');
  L.push('| 역할 | 공수(인·일) | 일임금(평균) |');
  L.push('|---|---:|---:|');
  for (const r of est.by_role) L.push(`| ${r.label} | ${r.person_days} | ${won(r.daily_avg)} |`);
  L.push('');
  L.push('## 포함하지 않는 것');
  L.push(`- ${est.basis.excludes}`);
  if (est.risks.length) {
    L.push('');
    L.push('## 일정·비용에 영향을 줄 수 있는 점');
    for (const r of est.risks) L.push(`- ${r.text}`);
  }
  L.push('');
  L.push('## 계약 전 확인할 것');
  for (const q of qs.priority_questions) L.push(`- ${q}`);
  L.push('');
  L.push('## 산정 근거');
  L.push(`- ${est.basis.wage_source}`);
  L.push(`- ${est.basis.formula}`);
  L.push(`- ${est.basis.assumption}`);
  const markdown = L.join('\n');

  const names = est.items.filter((it) => it.id !== 'base_setup').map((it) => it.name.replace(/\(.*?\)/g, '').trim());
  const M = [];
  M.push(`안녕하세요${clientName ? ` ${clientName}님` : ''}. 요청하신 "${projectName}" 견적 보내드립니다.`);
  M.push('');
  M.push(`견적 금액: ${manwon(price)} (부가세 별도)`);
  M.push(`예상 기간: ${period}`);
  M.push(`포함 범위: ${names.join(', ')}, 서버 배포`);
  M.push('별도 비용: 서버·도메인, 유료 API, 결제·문자 수수료 등 외부 서비스 비용');
  M.push('');
  M.push('계약 전에 아래 내용을 확인 부탁드립니다.');
  qs.priority_questions.slice(0, 5).forEach((q, i) => M.push(`${i + 1}. ${q}`));
  M.push('');
  M.push(`금액은 ${WAGE_SOURCE.publisher}가 공표한 2026년 적용 SW기술자 ${basisLabel}에 기능별 예상 공수를 곱해 산정했습니다. 확인해 주시는 내용에 따라 범위와 금액을 조정하겠습니다.`);
  const message_text = M.join('\n');

  return {
    price,
    price_display: `${manwon(price)} (부가세 별도)`,
    price_basis: key,
    schedule_business_days: sch.designer_plus_developer,
    message_text,
    markdown,
    estimate_summary: { total_person_days: est.total_person_days, cost: est.cost, schedule_business_days: { designer_plus_developer: sch.designer_plus_developer, solo: sch.solo } },
  };
}
