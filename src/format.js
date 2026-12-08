// 도구 결과를 모델이 그대로 옮겨 쓰기 쉬운 짧은 마크다운으로 바꾼다.
// (PlayMCP 개발가이드: tool result는 작게, text content는 정제된 텍스트 권장)
// 숫자는 core 결과를 그대로 쓰고 새로 계산하지 않는다.
import { manwon, won } from './core.js';

const NOTE = '숫자는 이 결과를 그대로 인용하세요(반올림·재계산 금지).';

export function fmtMatch(r) {
  const L = ['## 요청서에서 찾은 기능'];
  if (r.matched_features.length) for (const f of r.matched_features) L.push(`- ${f.name} (\`${f.id}\`) - 근거: ${f.matched_keywords.join(', ')}`);
  else L.push('- 없음');
  if (r.excluded_features.length) {
    L.push('', '## 빼 달라고 한 기능(계산 제외)');
    for (const f of r.excluded_features) L.push(`- ${f.name} (\`${f.id}\`) - ${f.reason}${f.phrase ? `: "${f.phrase}"` : ''}`);
  }
  L.push('', `- 추천 플랫폼: ${r.suggested_platform_label} (\`${r.suggested_platform}\`)`);
  if (r.budget_won) L.push(`- 요청서의 예산: ${manwon(r.budget_won)}${r.budget_text ? ` ("${r.budget_text}")` : ''} → budget_won=${r.budget_won}`);
  if (r.deadline_text || r.deadline_business_days) L.push(`- 요청서의 기한: ${r.deadline_text ? `"${r.deadline_text}"` : ''}${r.deadline_business_days ? ` → deadline_business_days=${r.deadline_business_days}` : ''}${r.deadline_note ? ` (${r.deadline_note})` : ''}`);
  L.push(`- feature_ids: ${JSON.stringify(r.feature_ids)}`);
  L.push('', `다음 단계: ${r.next_step}`);
  return L.join('\n');
}

export function fmtCatalog(r) {
  const L = [`## 기능 카탈로그 (${r.count}개)`, '| id | 기능 | 분류 | 기본 공수(인·일) |', '|---|---|---|---:|'];
  for (const f of r.features) L.push(`| ${f.id} | ${f.name} | ${f.category} | ${f.base_person_days} |`);
  L.push('', `분류: ${r.categories.join(', ')}`, r.note);
  return L.join('\n');
}

export function fmtWages(r) {
  const L = [`## SW기술자 평균임금 (${r.source.title})`, '| 직무 | 일평균 | 일 25%~75% | 월평균 | 시간평균 |', '|---|---:|---:|---:|---:|'];
  for (const w of r.rates) L.push(`| ${w.name} (${w.id}) | ${won(w.daily)} | ${won(w.daily_p25)} ~ ${won(w.daily_p75)} | ${won(w.monthly)} | ${won(w.hourly)} |`);
  L.push('', `출처: ${r.source.publisher}, ${r.source.published} 공표, 적용기간 ${r.source.period}. ${r.source.url}`, r.source.note);
  return L.join('\n');
}

export function fmtEstimate(r) {
  const s = r.schedule_business_days;
  const L = [
    `## 견적 계산 (${r.platform_label}, ${r.design_level_label})`,
    `- 금액 범위: **${r.cost.display}**, ${r.cost.vat}`,
    `- 예상 기간: 디자이너·개발자 2인 병행 **${s.designer_plus_developer}영업일** / 1인 ${s.solo}영업일`,
    `- 총 공수: ${r.total_person_days}인·일`,
  ];
  if (s.calendar) L.push(`- 달력: ${s.calendar.start_date} 착수 → 2인 ${s.calendar.end_date_designer_plus_developer}, 1인 ${s.calendar.end_date_solo} 완료 예정${s.calendar.holidays_skipped.length ? ` (공휴일 제외: ${s.calendar.holidays_skipped.join(', ')})` : ''}. ${s.calendar.note}`);
  L.push(`- 회사(법인) 견적 참고 범위: ${r.company_reference.display} (제경비·기술료 포함 준용값)`);
  L.push('', '| 기능 | 공수(인·일) | 평균 기준 금액 |', '|---|---:|---:|');
  for (const it of r.items) L.push(`| ${it.name} | ${it.person_days} | ${won(it.cost_avg)} |`);
  L.push(`| 합계 | ${r.total_person_days} | ${won(r.cost.avg)} |`);
  if (r.auto_added.length) L.push('', `자동 추가: ${r.auto_added.map((a) => `${a.name}(${a.because} 때문)`).join(', ')}`);
  L.push('', '일정: ' + s.phases.map((p) => `${p.phase} ${p.from_day}~${p.to_day}일차`).join(' / '));
  if (r.constraints) {
    L.push('', `## 예산·기한 확인`, `- 예산: ${r.constraints.budget_won ? `${manwon(r.constraints.budget_won)} → ${r.constraints.budget_status}` : '없음'}`, `- 기한: ${r.constraints.deadline_business_days ? `${r.constraints.deadline_business_days}영업일 → ${r.constraints.deadline_status}` : '없음'}`);
    const sg = r.scope_suggestion;
    if (sg) {
      if (sg.defer_to_phase2.length) L.push(`- 2차로 미룰 기능 제안: ${sg.defer_to_phase2.map((d) => d.name).join(', ')}`);
      L.push(`- ${sg.note}`);
    }
  }
  if (r.risks.length) {
    L.push('', '## 위험·외부 의존');
    for (const k of r.risks) L.push(`- ${k.level === 'high' ? '[중요] ' : ''}${k.text}`);
  }
  L.push('', `근거: ${r.basis.wage_source}. ${r.basis.formula} ${r.basis.excludes}. ${r.basis.assumption}`, NOTE);
  return L.join('\n');
}

export function fmtQuestions(r) {
  const L = ['## 계약 전에 먼저 물어볼 질문 (우선순위 순)'];
  r.priority_questions.forEach((q, i) => L.push(`${i + 1}. ${q}`));
  L.push('', `전체 질문 ${r.total_questions}개 중 상위 ${r.priority_questions.length}개입니다.`);
  const rest = r.total_questions - r.priority_questions.length;
  if (rest > 0) {
    L.push('', '### 나머지 질문');
    const shown = new Set(r.priority_questions);
    for (const q of r.general_questions) if (!shown.has(q)) L.push(`- ${q}`);
    for (const fq of r.feature_questions) for (const q of fq.questions) if (!shown.has(`[${fq.name}] ${q}`)) L.push(`- [${fq.name}] ${q}`);
  }
  return L.join('\n');
}

export function fmtReview(r) {
  const L = [`## 받은 견적 점검: ${r.verdict_label}`];
  for (const f of r.findings) L.push(`- ${f}`);
  const ref = r.reference_estimate;
  L.push('', `기준 계산: ${ref.cost.display}, 2인 병행 ${ref.schedule_business_days.designer_plus_developer}영업일, 총 ${ref.total_person_days}인·일. 회사 견적 참고 범위 ${ref.company_reference.display}.`);
  L.push('', '### 견적서 체크리스트');
  const mark = { mentioned: '있음', missing: '없음', unknown: '견적서 본문 없음' };
  for (const c of r.checklist) L.push(`- ${c.item}: ${mark[c.status]}`);
  L.push('', `근거: ${r.basis}`, NOTE);
  return L.join('\n');
}

export function fmtQuote(r) {
  return [
    `## 견적서 초안 (금액 ${r.price_display}, ${r.schedule_business_days}영업일)`,
    '',
    '### 바로 보낼 메시지',
    '```',
    r.message_text,
    '```',
    '',
    '### 견적서 본문',
    r.markdown,
  ].join('\n');
}
