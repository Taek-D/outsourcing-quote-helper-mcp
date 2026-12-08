// 데이터: 공수 기준표(작성자 가정)와 2026년 적용 SW기술자 평균임금(KOSA 공표)
// 공수 기준표는 공공 기준이 아니라 이 에이전트가 정한 기본값이다. 결과에 항상 "가정"으로 표시한다.

export const WAGE_SOURCE = {
  title: '2026년 적용 SW기술자 평균임금 공표 (조사년도 2025년)',
  publisher: '한국인공지능·소프트웨어산업협회(KOSA)',
  published: '2025-12-19',
  period: '2026-01-01 ~ 2026-12-31',
  url: 'https://www.sw.or.kr/site/sw/ex/board/View.do?bcIdx=64717&cbIdx=304',
  note: '기본급·제수당·상여금·퇴직급여충당금·법인부담금 포함 평균값. 일평균 = 월평균 ÷ 20.5일. 발주자·수주자 협의로 유연하게 적용 가능한 참고 기준이다.',
};

// 단위: 원. mm=월평균, md=일평균, mh=시간평균, p25/p75=일평균 사분위(참고2)
export const WAGES = [
  { id: 'it_planner', name: 'IT 기획자', mm: 11853218, md: 578206, mh: 72276, p25: 409146, p75: 869906 },
  { id: 'it_consultant', name: 'IT 컨설턴트', mm: 10707960, md: 522340, mh: 65292, p25: 327120, p75: 619566 },
  { id: 'business_analyst', name: '업무분석가', mm: 9740667, md: 475154, mh: 59394, p25: 273647, p75: 683813 },
  { id: 'data_analyst', name: '데이터분석가', mm: 8499309, md: 414600, mh: 51825, p25: 229167, p75: 600256 },
  { id: 'it_pm', name: 'IT PM', mm: 10086804, md: 492039, mh: 61505, p25: 348998, p75: 629825 },
  { id: 'it_architect', name: 'IT 아키텍트', mm: 11103230, md: 541621, mh: 67703, p25: 507393, p75: 611552 },
  { id: 'uiux_dev', name: 'UI/UX 기획/개발자', mm: 6901660, md: 336666, mh: 42083, p25: 212985, p75: 431286 },
  { id: 'uiux_designer', name: 'UI/UX 디자이너', mm: 5159246, md: 251671, mh: 31459, p25: 168914, p75: 298239 },
  { id: 'app_sw_dev', name: '응용 SW 개발자', mm: 7754124, md: 378250, mh: 47281, p25: 216132, p75: 492325 },
  { id: 'sys_sw_dev', name: '시스템 SW 개발자', mm: 5840196, md: 284888, mh: 35611, p25: 199695, p75: 349228 },
  { id: 'it_operator', name: '정보시스템운용자', mm: 10649117, md: 519469, mh: 64934, p25: 313869, p75: 810648 },
  { id: 'it_support', name: 'IT 지원기술자', mm: 5170016, md: 252196, mh: 31524, p25: 179756, p75: 289225 },
  { id: 'it_marketer', name: 'IT 마케터', mm: 11793500, md: 575293, mh: 71912, p25: 394658, p75: 834941 },
  { id: 'it_qa_manager', name: 'IT 품질관리자', mm: 11042071, md: 538638, mh: 67330, p25: 297782, p75: 634845 },
  { id: 'it_tester', name: 'IT 테스터', mm: 4053137, md: 197714, mh: 24714, p25: 157878, p75: 219350 },
  { id: 'it_auditor', name: 'IT 감리', mm: 11745154, md: 572934, mh: 71617, p25: 479701, p75: 729390 },
  { id: 'security', name: '정보보안전문가', mm: 10411680, md: 507887, mh: 63486, p25: 358932, p75: 748484 },
];

// 견적 계산에 쓰는 역할 → KOSA 직무
export const ROLE_MAP = {
  pm: 'it_pm',
  design: 'uiux_designer',
  dev: 'app_sw_dev',
  qa: 'it_tester',
};
export const ROLE_LABEL = { pm: '기획·관리(IT PM)', design: '디자인(UI/UX 디자이너)', dev: '개발(응용 SW 개발자)', qa: '테스트(IT 테스터)' };

// 기능 카탈로그. days = 인·일(person-day) 기본값(웹 기준, 작성자 가정)
// ui: 화면이 있는 기능이면 true (앱 플랫폼 배수 적용 대상)
export const FEATURES = [
  { id: 'base_setup', name: '프로젝트 기본 구성·서버 배포', category: '공통', ui: false, always: true,
    keywords: [], days: { pm: 1, design: 0, dev: 2, qa: 0.5 },
    questions: ['서버·도메인 비용은 누가 부담하나요? (발주자 명의 계정 권장)'] },
  { id: 'landing', name: '소개·랜딩 페이지', category: '화면', ui: true,
    keywords: ['랜딩', '소개페이지', '홈페이지', '회사소개', '브랜드사이트', '원페이지', '메인페이지'],
    days: { pm: 0.5, design: 2, dev: 2, qa: 0.5 },
    questions: ['페이지 수와 섹션 구성은 정해졌나요?', '문구·사진 원고는 누가 준비하나요?'] },
  { id: 'responsive', name: '반응형(모바일 대응) 화면', category: '화면', ui: true,
    keywords: ['반응형', '모바일대응', '모바일웹', '모바일에서도'],
    days: { pm: 0, design: 1, dev: 2, qa: 0.5 },
    questions: ['PC와 모바일 중 어느 쪽이 주 사용 환경인가요?'] },
  { id: 'auth_basic', name: '회원가입·로그인(이메일)', category: '회원', ui: true,
    keywords: ['회원가입', '로그인', '회원관리', '아이디', '비밀번호찾기'],
    days: { pm: 0.5, design: 1, dev: 3, qa: 0.5 },
    questions: ['회원 유형이 여러 개인가요? (예: 일반·사업자·관리자)'] },
  { id: 'auth_social', name: '소셜 로그인(카카오·네이버·구글)', category: '회원', ui: true,
    keywords: ['소셜로그인', '카카오로그인', '네이버로그인', '구글로그인', '간편로그인', '애플로그인'],
    days: { pm: 0.5, design: 0.5, dev: 2, qa: 0.5 },
    questions: ['어떤 소셜 로그인이 필요한가요?', '각 플랫폼 개발자 계정은 발주자 명의로 만들 수 있나요?'] },
  { id: 'identity', name: '휴대폰 본인인증', category: '회원', ui: true,
    keywords: ['본인인증', '휴대폰인증', '실명인증', '성인인증', 'pass인증'],
    days: { pm: 0.5, design: 0.5, dev: 2, qa: 0.5 },
    questions: ['본인인증 업체 계약(유료)은 발주자가 진행하나요?'] },
  { id: 'mypage', name: '마이페이지·회원정보 수정', category: '회원', ui: true,
    keywords: ['마이페이지', '내정보', '회원정보수정', '회원탈퇴'],
    days: { pm: 0.5, design: 1, dev: 2, qa: 0.5 },
    questions: [] },
  { id: 'board', name: '게시판·공지사항', category: '콘텐츠', ui: true,
    keywords: ['게시판', '공지사항', '커뮤니티', '자유게시판', 'faq', '질문답변', 'q&a'],
    days: { pm: 0.5, design: 1, dev: 2.5, qa: 0.5 },
    questions: ['게시판 종류와 개수, 댓글·좋아요·신고 기능이 필요한가요?'] },
  { id: 'file_upload', name: '파일·이미지 업로드', category: '콘텐츠', ui: true,
    keywords: ['파일업로드', '이미지업로드', '사진업로드', '첨부파일', '업로드'],
    days: { pm: 0, design: 0.5, dev: 1.5, qa: 0.5 },
    questions: ['파일 최대 크기와 보관 기간은 어떻게 하나요?'] },
  { id: 'search', name: '검색·필터·정렬', category: '콘텐츠', ui: true,
    keywords: ['검색', '필터', '정렬', '카테고리별'],
    days: { pm: 0.5, design: 0.5, dev: 2, qa: 0.5 },
    questions: ['검색 대상(상품·게시글 등)과 필터 조건은 무엇인가요?'] },
  { id: 'product', name: '상품 등록·목록·상세', category: '커머스', ui: true,
    keywords: ['상품등록', '상품목록', '상품상세', '쇼핑몰', '스토어', '판매', '상품관리'],
    days: { pm: 1, design: 2, dev: 4, qa: 1 },
    questions: ['상품 옵션(색상·사이즈 등)과 재고 관리가 필요한가요?', '예상 상품 수는 몇 개인가요?'] },
  { id: 'cart_order', name: '장바구니·주문', category: '커머스', ui: true,
    keywords: ['장바구니', '주문', '주문내역', '구매'],
    days: { pm: 1, design: 1.5, dev: 4, qa: 1 },
    questions: ['비회원 주문이 필요한가요?', '주문 취소·환불 처리 흐름은 어떻게 되나요?'] },
  { id: 'payment', name: '결제(PG) 연동', category: '커머스', ui: true,
    keywords: ['결제', 'pg', '카드결제', '간편결제', '카카오페이', '네이버페이', '토스페이먼츠', '포트원'],
    days: { pm: 1, design: 0.5, dev: 4, qa: 1.5 },
    questions: ['PG사 계약은 되어 있나요? (사업자 필요)', '필요한 결제 수단은 무엇인가요?'] },
  { id: 'subscription', name: '정기결제·구독', category: '커머스', ui: true,
    keywords: ['정기결제', '구독', '멤버십', '월결제', '자동결제'],
    days: { pm: 1, design: 1, dev: 4, qa: 1.5 },
    questions: ['구독 주기와 해지·환불 규정은 정해졌나요?'] },
  { id: 'coupon_point', name: '쿠폰·포인트', category: '커머스', ui: true,
    keywords: ['쿠폰', '포인트', '적립금', '할인코드', '리워드'],
    days: { pm: 1, design: 1, dev: 3, qa: 1 },
    questions: ['쿠폰 발급 조건과 사용 제한 규칙은 무엇인가요?'] },
  { id: 'delivery', name: '배송 관리', category: '커머스', ui: true,
    keywords: ['배송', '택배', '송장', '배송조회'],
    days: { pm: 0.5, design: 0.5, dev: 2.5, qa: 0.5 },
    questions: ['택배사 연동(송장 자동 조회)이 필요한가요?'] },
  { id: 'review', name: '리뷰·별점', category: '커머스', ui: true,
    keywords: ['리뷰', '후기', '별점', '평점'],
    days: { pm: 0.5, design: 1, dev: 2, qa: 0.5 },
    questions: ['구매·이용한 사람만 리뷰를 쓰게 하나요?'] },
  { id: 'reservation', name: '예약·일정 관리', category: '예약', ui: true,
    keywords: ['예약', '예약관리', '일정관리', '스케줄', '캘린더', '타임슬롯', '시간선택'],
    days: { pm: 1, design: 2, dev: 5, qa: 1.5 },
    questions: ['예약 단위(시간·일·좌석)와 중복 예약 방지 규칙은 무엇인가요?', '예약 확정에 사장님 승인이 필요한가요?'] },
  { id: 'map', name: '지도·위치 기반 기능', category: '연동', ui: true,
    keywords: ['지도', '위치', '내주변', 'gps', '카카오맵', '네이버지도', '주소검색'],
    days: { pm: 0.5, design: 1, dev: 3, qa: 0.5 },
    questions: ['지도 API(카카오·네이버·구글) 중 무엇을 쓸까요?'] },
  { id: 'chat', name: '1:1 채팅', category: '소통', ui: true,
    keywords: ['채팅', '메신저', '실시간대화', '1:1문의채팅', '대화방'],
    days: { pm: 1, design: 1.5, dev: 6, qa: 1.5 },
    questions: ['채팅에 파일 전송·읽음 표시가 필요한가요?', '채팅 기록 보관 기간은 어떻게 하나요?'] },
  { id: 'notify_push', name: '앱 푸시 알림', category: '소통', ui: false,
    keywords: ['푸시', '푸쉬', 'push', '앱알림'],
    days: { pm: 0.5, design: 0, dev: 2.5, qa: 0.5 },
    questions: ['어떤 상황에 알림을 보내나요?'] },
  { id: 'notify_msg', name: '문자·알림톡 발송', category: '소통', ui: false,
    keywords: ['문자', 'sms', '알림톡', '카카오톡알림', '메시지발송', '안내문자'],
    days: { pm: 0.5, design: 0, dev: 2, qa: 0.5 },
    questions: ['알림톡 발송 대행사·발신 프로필은 준비되어 있나요? (건당 유료)'] },
  { id: 'email', name: '이메일 발송', category: '소통', ui: false,
    keywords: ['이메일발송', '메일발송', '뉴스레터', '메일알림'],
    days: { pm: 0, design: 0.5, dev: 1, qa: 0.5 },
    questions: [] },
  { id: 'admin', name: '관리자 페이지', category: '관리', ui: true,
    keywords: ['관리자', '어드민', 'admin', '백오피스', '관리페이지', '관리화면'],
    days: { pm: 1, design: 1.5, dev: 5, qa: 1 },
    questions: ['관리자가 다룰 데이터(회원·주문·게시글 등) 범위는 어디까지인가요?', '관리자 권한을 나눠야 하나요?'] },
  { id: 'dashboard', name: '통계·대시보드', category: '관리', ui: true,
    keywords: ['통계', '대시보드', '매출현황', '리포트', '차트', '그래프'],
    days: { pm: 1, design: 1, dev: 3, qa: 0.5 },
    questions: ['꼭 봐야 하는 지표 3~5개는 무엇인가요?'] },
  { id: 'excel', name: '엑셀 업로드·다운로드', category: '관리', ui: false,
    keywords: ['엑셀', 'excel', 'csv', '일괄등록', '대량등록', '엑셀다운로드'],
    days: { pm: 0.5, design: 0, dev: 1.5, qa: 0.5 },
    questions: ['엑셀 양식 샘플을 받을 수 있나요?'] },
  { id: 'i18n', name: '다국어 지원', category: '공통', ui: true,
    keywords: ['다국어', '영문', '영어버전', '일본어', '중국어', '번역'],
    days: { pm: 0.5, design: 0.5, dev: 2, qa: 1 },
    questions: ['지원 언어와 번역 원고 준비 주체는 누구인가요?'] },
  { id: 'seo', name: '검색 노출(SEO) 기본 설정', category: '공통', ui: false,
    keywords: ['seo', '검색노출', '네이버노출', '구글노출', '검색엔진'],
    days: { pm: 0.5, design: 0, dev: 1, qa: 0 },
    questions: [] },
  { id: 'external_api', name: '외부 API 연동(공공데이터·사내 시스템 등)', category: '연동', ui: false,
    keywords: ['api연동', '외부연동', '공공데이터', 'erp', '시스템연동', '데이터연동', 'open api', 'openapi'],
    days: { pm: 1, design: 0, dev: 3, qa: 1 },
    questions: ['연동할 API 문서와 테스트 키를 받을 수 있나요?'] },
  { id: 'crawling', name: '웹 데이터 수집(크롤링)', category: '연동', ui: false,
    keywords: ['크롤링', '스크래핑', '자동수집', '데이터수집'],
    days: { pm: 0.5, design: 0, dev: 3, qa: 1 },
    questions: ['수집 대상 사이트의 이용약관·robots 정책을 확인했나요?', '수집 주기는 어떻게 되나요?'] },
  { id: 'ai_chatbot', name: 'AI 챗봇·생성형 AI 기능', category: 'AI', ui: true,
    keywords: ['ai', '챗봇', 'gpt', 'llm', '인공지능', '자동응답', '생성형', '클로드', 'claude', 'gemini'],
    days: { pm: 1, design: 1, dev: 5, qa: 1.5 },
    questions: ['AI 사용료(API 비용)는 누가 부담하나요?', '답변 근거로 쓸 자료(FAQ·매뉴얼)가 있나요?'] },
  { id: 'app_release', name: '앱 스토어 출시(안드로이드·iOS)', category: '앱', ui: false,
    keywords: ['앱출시', '스토어등록', '앱스토어', '플레이스토어', '구글플레이', '앱심사'],
    days: { pm: 1, design: 0.5, dev: 2, qa: 1 },
    questions: ['개발자 계정(애플 연 129,000원 등)은 발주자 명의로 만들 수 있나요?'] },
];

export const GENERAL_QUESTIONS = [
  '예산 범위와 오픈 희망일이 있나요?',
  '디자인 시안이나 참고 사이트가 있나요?',
  '오픈 후 유지보수(수정·서버 관리)가 필요한가요?',
  '소스코드와 계정 소유권을 발주자에게 넘기는 조건인가요?',
];

export const PLATFORMS = {
  web: { label: '웹', uiDevFactor: 1.0, addRelease: false },
  app: { label: '모바일 앱(크로스플랫폼)', uiDevFactor: 1.3, addRelease: true },
  web_app: { label: '웹 + 모바일 앱', uiDevFactor: 1.6, addRelease: true },
};

export const DESIGN_LEVELS = {
  template: { label: '템플릿 활용', designFactor: 0.5 },
  custom: { label: '맞춤 디자인', designFactor: 1.0 },
};

// 입력 별칭(한국어로 넘겨도 받는다)
export const PLATFORM_ALIASES = {
  web: 'web', '웹': 'web', '홈페이지': 'web', '웹사이트': 'web',
  app: 'app', '앱': 'app', '모바일앱': 'app', '모바일 앱': 'app', '어플': 'app',
  web_app: 'web_app', 'web+app': 'web_app', '웹+앱': 'web_app', '웹앱': 'web_app', '웹과앱': 'web_app', '웹과 앱': 'web_app',
};
export const DESIGN_ALIASES = {
  template: 'template', '템플릿': 'template', '템플릿 활용': 'template',
  custom: 'custom', '맞춤': 'custom', '맞춤 디자인': 'custom', '커스텀': 'custom',
};

// 회사(법인) 견적 비교용 참고 배수. 직접인건비에 제경비·기술료를 붙이는 투입공수 방식 산정식을 준용한다.
// 출처: KOSA 「SW사업 대가산정 가이드」 2025년 개정판(2025-08), 투입공수 방식(컨설팅·SW운영) 산정식.
// 제경비 = 직접인건비의 144~154%, 기술료 = (직접인건비 + 제경비)의 20~40%.
// 가이드는 개발사업(기능점수 방식)의 제경비율을 따로 정하지 않으므로 '준용한 참고값'으로만 쓴다.
export const OVERHEAD = {
  source: '한국인공지능·소프트웨어산업협회(KOSA) 「SW사업 대가산정 가이드」 2025년 개정판, 투입공수 방식 산정식(제경비 = 직접인건비의 144~154%, 기술료 = (직접인건비+제경비)의 20~40%)',
  url: 'https://www.sw.or.kr/site/sw/ex/board/List.do?cbIdx=276',
  overhead_low: 1.44, overhead_high: 1.54,
  techfee_low: 0.20, techfee_high: 0.40,
  note: '가이드의 컨설팅·운영 사업 비율을 준용한 참고 배수다. 개발사업 제경비율은 가이드에 따로 없다.',
};

// 관공서의 공휴일(평일·주말 모두 기록, 주말은 어차피 영업일이 아님).
// 2026-12: 「2026년 월력요항」(한국천문연구원·우주항공청, 2025-06-30 발표) 기독탄신일
// 2027: 우주항공청공고 제2026-0078호 「2027년 월력요항」(2026-06-29 발표)
export const HOLIDAY_RANGE = { from: '2026-12-01', to: '2027-12-31' };
export const HOLIDAY_SOURCE = '우주항공청 「2027년 월력요항」(2026-06-29 발표), 「2026년 월력요항」(2025-06-30 발표)';
export const HOLIDAYS = {
  '2026-12-25': '기독탄신일',
  '2027-01-01': '1월 1일',
  '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일(설날)',
  '2027-03-01': '3·1절',
  '2027-05-01': '노동절', '2027-05-03': '대체공휴일(노동절)',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님 오신 날',
  '2027-06-06': '현충일',
  '2027-07-17': '제헌절', '2027-07-19': '대체공휴일(제헌절)',
  '2027-08-15': '광복절', '2027-08-16': '대체공휴일(광복절)',
  '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절', '2027-10-04': '대체공휴일(개천절)',
  '2027-10-09': '한글날', '2027-10-11': '대체공휴일(한글날)',
  '2027-12-25': '기독탄신일', '2027-12-27': '대체공휴일(기독탄신일)',
};

// 기간 환산: KOSA 평균임금의 월 근무일수 20.5일 → 1개월 = 20영업일(내림), 1주 = 5영업일
export const BUSINESS_DAYS_PER_MONTH = 20;

// 기능별 위험·외부 의존 메모 (계약 전에 알려야 할 것)
export const FEATURE_RISKS = {
  auth_social: '소셜 로그인은 각 플랫폼 개발자 계정과 앱 검수(비즈 앱 전환 등)가 필요할 수 있어, 발주자 명의 계정 준비가 늦으면 일정이 밀린다.',
  identity: '본인인증은 인증 대행사와 별도 계약(유료)이 필요하다. 계약 기간이 개발 일정에 들어가지 않는다.',
  payment: 'PG 연동은 사업자등록과 PG사 심사가 끝나야 실결제 테스트가 된다. 심사 기간은 견적 일정에 들어가지 않는다.',
  subscription: '정기결제는 PG사의 빌링(자동결제) 별도 승인이 필요할 수 있다.',
  notify_msg: '알림톡·문자는 발송 대행사 계약, 발신 프로필·템플릿 사전 검수가 필요하고 건당 비용이 든다.',
  notify_push: '푸시 알림은 앱 스토어 계정과 푸시 인증서 설정이 필요하다.',
  map: '지도 API는 호출량이 많으면 유료가 될 수 있다. 사용량 한도를 미리 확인해야 한다.',
  chat: '실시간 채팅은 서버 상시 연결이 필요해 서버 비용과 운영 부담이 늘어난다.',
  ai_chatbot: '생성형 AI 기능은 사용량에 따라 API 비용이 계속 나가고, 답변 품질 확인(테스트 질문 세트) 기간이 따로 필요하다.',
  crawling: '크롤링은 대상 사이트의 이용약관·robots 정책과 구조 변경에 따라 중단될 수 있다.',
  external_api: '외부 API 연동은 상대 시스템의 문서·테스트 키가 늦게 오면 일정이 밀린다.',
  app_release: '앱 스토어 심사는 반려·재심사가 생길 수 있어 출시일을 확정하기 어렵다. 개발자 계정 비용은 발주자 부담이다.',
  i18n: '다국어는 번역 원고가 늦게 오면 오픈이 밀린다.',
  file_upload: '파일 업로드는 저장 용량에 따라 스토리지 비용이 늘어난다.',
  delivery: '택배사 송장 자동 조회는 외부 조회 API 계약이 필요할 수 있다.',
};

// 예산이 모자랄 때 2차로 미루기 쉬운 순서(앞쪽부터 뺀다). 여기에 없는 기능은 핵심으로 보고 빼지 않는다.
export const DEFER_ORDER = [
  'i18n', 'dashboard', 'coupon_point', 'chat', 'subscription', 'review', 'excel', 'email',
  'seo', 'map', 'search', 'notify_push', 'notify_msg', 'mypage', 'file_upload', 'delivery', 'identity', 'board', 'auth_social', 'crawling',
];

