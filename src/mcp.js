// MCP 서버 정의 (전송 방식과 분리). 툴 7개, 모두 읽기 전용·결정적.
// 툴 결과: text = 정제된 마크다운(모델이 읽는 용), structuredContent = 전체 JSON(테스트·다른 에이전트용)
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { VERSION, InputError, matchFeatures, listFeatureCatalog, getWageRates, estimateProject, checkMissingInfo, reviewQuote, renderQuote } from './core.js';
import { fmtMatch, fmtCatalog, fmtWages, fmtEstimate, fmtQuestions, fmtReview, fmtQuote } from './format.js';
import { FEATURES } from './data.js';

export const SERVER_NAME = 'outsourcing-quote-helper';
const SVC = 'Outsourcing Quote Helper(외주 견적 도우미)';
const FEATURE_IDS = FEATURES.filter((f) => !f.always).map((f) => f.id);

const PLATFORM = z.string().optional().describe('web(웹) | app(모바일 앱) | web_app(웹+앱). 기본 web. match_features의 suggested_platform과 같은 값');
const DESIGN = z.string().optional().describe('custom(맞춤 디자인, 기본) | template(템플릿 활용)');
const FIDS = z.array(z.string()).optional().describe(`기능 id 목록(match_features의 feature_ids와 같은 형식). 한국어 기능 이름도 받는다. 가능한 id: ${FEATURE_IDS.join(', ')}`);
const CUSTOM = z.array(z.object({
  name: z.string().describe('작업 이름(1~40자)'),
  dev_days: z.number().optional().describe('개발 공수(인·일)'),
  design_days: z.number().optional().describe('디자인 공수(인·일)'),
  pm_days: z.number().optional().describe('기획·관리 공수(인·일)'),
  qa_days: z.number().optional().describe('테스트 공수(인·일)'),
})).optional().describe('카탈로그에 없는 작업과 그 공수(최대 10개). 예: [{"name":"POS 연동","dev_days":5,"qa_days":1}]');

const RO = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };

function wrap(fn, fmt) {
  return async (args) => {
    try {
      const r = fn(args || {});
      return { content: [{ type: 'text', text: fmt(r) }], structuredContent: r };
    } catch (e) {
      if (e instanceof InputError) return { isError: true, content: [{ type: 'text', text: `입력 오류: ${e.message}` }] };
      console.error(e);
      return { isError: true, content: [{ type: 'text', text: '내부 오류가 발생했습니다. 입력을 확인한 뒤 다시 시도해 주세요.' }] };
    }
  };
}

export function buildServer() {
  const server = new McpServer({ name: SERVER_NAME, version: VERSION });

  server.registerTool('match_features', {
    title: '요청서에서 기능 찾기',
    description: `${SVC}: Reads a Korean outsourcing request (요청서 원문) and returns catalog feature ids with evidence keywords, features the client said they do NOT need or want later (excluded), a suggested platform (web/app/web_app), and any budget or deadline written in the text. Rule-based and deterministic. Text taken from the request is sanitized and shortened. 요청서 원문을 넣으면 기능 id, 빼 달라고 한 기능, 추천 플랫폼, 예산·기한을 돌려준다.`,
    inputSchema: { request_text: z.string().describe('요청서·문의 메시지 원문(5,000자 이내)') },
    annotations: { title: '요청서에서 기능 찾기', ...RO },
  }, wrap(matchFeatures, fmtMatch));

  server.registerTool('list_feature_catalog', {
    title: '기능 카탈로그 보기',
    description: `${SVC}: Lists the standard feature catalog (id, Korean name, category, base person-days, dependencies, keywords), optionally filtered by category. 표준 기능 목록과 기본 공수를 보여 준다.`,
    inputSchema: { category: z.string().optional().describe('분류로 거르기: 화면, 회원, 콘텐츠, 커머스, 예약, 연동, 소통, 관리, 공통, AI, 앱') },
    annotations: { title: '기능 카탈로그 보기', ...RO },
  }, wrap(listFeatureCatalog, fmtCatalog));

  server.registerTool('get_wage_rates', {
    title: 'SW기술자 평균임금 조회',
    description: `${SVC}: Returns the 2026 Korean SW engineer average wages published by KOSA (한국인공지능·소프트웨어산업협회, 2025-12-19): monthly, daily, hourly and daily 25th/75th percentiles per job, with the source URL. 2026년 적용 SW기술자 평균임금을 직무별로 돌려준다.`,
    inputSchema: { role: z.string().optional().describe('직무 id 또는 이름 일부(예: 응용 SW 개발자, it_pm). 비우면 17개 직무 전체') },
    annotations: { title: 'SW기술자 평균임금 조회', ...RO },
  }, wrap(getWageRates, fmtWages));

  server.registerTool('estimate_project', {
    title: '공수·금액·기간 계산',
    description: `${SVC}: Calculates person-days per feature and role, a price range from KOSA 2026 published wages (25th pct / average / 75th pct, floored to 100,000 KRW), a business-day schedule with phases (optionally calendar dates from start_date, skipping Korean public holidays), risk notes, a company-quote reference range, and, if budget or deadline is given, which features to move to phase 2. Dependencies are added automatically. 기능 목록으로 공수·금액 범위·영업일 일정·위험·예산 맞춤 제안을 계산한다.`,
    inputSchema: {
      feature_ids: FIDS,
      platform: PLATFORM,
      design_level: DESIGN,
      custom_items: CUSTOM,
      budget_won: z.number().optional().describe('발주자 예산(원, 부가세 별도). 예: 400만 원 → 4000000'),
      deadline_business_days: z.number().optional().describe('희망 기간(영업일). 예: 3주 → 15'),
      start_date: z.string().optional().describe('착수일 YYYY-MM-DD(선택). 넣으면 완료 예정일을 계산한다'),
    },
    annotations: { title: '공수·금액·기간 계산', ...RO },
  }, wrap(estimateProject, fmtEstimate));

  server.registerTool('check_missing_info', {
    title: '계약 전 확인 질문 만들기',
    description: `${SVC}: Builds the questions to ask the client before fixing a quote, ordered by priority (top 8 first), per selected feature plus general ones (budget, design reference, maintenance, ownership). General questions already answered in request_text are skipped. 계약 전에 물어볼 질문을 우선순위대로 만든다.`,
    inputSchema: { feature_ids: FIDS, request_text: z.string().optional().describe('요청서 원문(선택). 이미 답이 있는 일반 질문을 거르는 데만 쓰이고 결과에는 다시 나오지 않음') },
    annotations: { title: '계약 전 확인 질문 만들기', ...RO },
  }, wrap(checkMissingInfo, fmtQuestions));

  server.registerTool('review_quote', {
    title: '받은 견적 점검',
    description: `${SVC}: Checks a quote someone received. Compares amount (KRW) and period (business days) with the same-scope calculation, returns a verdict (below_range / within_range / company_level / above_range), the implied daily rate, features not mentioned in the quote text, and a contract checklist (staffing, design revisions, testing/warranty, ownership, external costs, maintenance). 받은 견적의 금액·기간·문구를 기준값과 비교해 판정한다.`,
    inputSchema: {
      feature_ids: FIDS,
      platform: PLATFORM,
      design_level: DESIGN,
      custom_items: CUSTOM,
      quote_amount: z.number().optional().describe('받은 견적 총액(원, 부가세 별도). 300만 원 → 3000000'),
      quote_days: z.number().optional().describe('받은 견적의 기간(영업일)'),
      quote_text: z.string().optional().describe('받은 견적서 본문(선택). 빠진 기능과 계약 조건 확인에만 쓰이고 결과에는 다시 나오지 않음'),
    },
    annotations: { title: '받은 견적 점검', ...RO },
  }, wrap(reviewQuote, fmtReview));

  server.registerTool('render_quote', {
    title: '견적서 초안 만들기',
    description: `${SVC}: Writes a ready-to-send quote. Returns one price and one schedule, a short message to paste into a messenger or email, and a markdown quote with line items, phase schedule, role staffing, exclusions, risks, questions and the wage source. price_basis: low(25th pct) / avg / high(75th pct). project_name and client_name are sanitized. 바로 보낼 견적 메시지와 견적서 본문을 만든다.`,
    inputSchema: {
      project_name: z.string().optional().describe('프로젝트 이름(60자 이내)'),
      client_name: z.string().optional().describe('받는 분(선택)'),
      feature_ids: FIDS,
      platform: PLATFORM,
      design_level: DESIGN,
      custom_items: CUSTOM,
      start_date: z.string().optional().describe('착수일 YYYY-MM-DD(선택)'),
      price_basis: z.string().optional().describe('low | avg(기본) | high'),
    },
    annotations: { title: '견적서 초안 만들기', ...RO },
  }, wrap(renderQuote, fmtQuote));

  return server;
}
