/**
 * LLM 호출 진입점. 모든 메서드는 예외를 던지지 않는다 (Promise 가 reject 되지 않는다).
 * - 키가 없으면 바로 기본 결과
 * - HTTP 호출이 실패(타임아웃 포함)하면 바로 기본 결과 (재시도하면 시연이 너무 길어짐)
 * - JSON 파싱·검증이 실패하면 한 번 더 호출, 두 번 다 실패하면 기본 결과
 * 시그니처 변경 금지 (date 쪽이 사용).
 */
import {
  fallbackChat, fallbackDate, fallbackGreetings, fallbackPersona, fallbackRank, fallbackSummary, safe,
} from './fallbacks.js';
import { LlmClient } from './llm-client.js';
import { InvalidResponseError, parseChat, parseDate, parseGreetings, parsePersona, parseRank } from './parser.js';
import { maskPii } from './pii.js';
import * as P from './prompts.js';
import type { CandidateChat, DateResult, DateSummary, Greetings, Persona, RankInput, RankedCandidate } from './types.js';

export interface AiService {
  /** 3번 API: 자기소개 텍스트로 페르소나 생성. */
  createPersona(profileText: string): Promise<Persona>;
  /** 6번 API: 내 눈사람과 후보의 짧은 대화(6줄)와 케미. 후보 3명에 대해 동시에 호출된다. */
  chat(me: Persona, partner: Persona): Promise<CandidateChat>;
  /** 7번 API: 크리스마스 데이트 5장면 시뮬레이션. */
  simulateDate(a: Persona, b: Persona): Promise<DateResult>;
  /** 9번 API: 데이트 요약의 설렘 포인트를 언급하는 첫인사 초안. */
  greetings(a: Persona, b: Persona, summary: DateSummary): Promise<Greetings>;
  /**
   * 6번 API: 후보 여러 명을 AI 한 번 호출로 평가한다 (사람이 많아도 호출 수 고정).
   * 결과는 others 순서대로, 같은 개수. 실패하면 규칙 점수.
   */
  rankCandidates(me: Persona, others: RankInput[]): Promise<RankedCandidate[]>;
}

const MAX_ATTEMPTS = 2;

export class LlmAiService implements AiService {
  private readonly llm: LlmClient;

  constructor(llm: LlmClient) {
    this.llm = llm;
  }

  createPersona(profileText: string): Promise<Persona> {
    const masked = maskPii(profileText);
    return this.run('createPersona', P.PERSONA_SYSTEM,
      () => P.personaUser(masked.text),
      (json) => parsePersona(json, masked.warnings, masked.text),
      () => fallbackPersona(masked.warnings, masked.text));
  }

  chat(me: Persona, partner: Persona): Promise<CandidateChat> {
    const m = safe(me);
    const p = safe(partner);
    return this.run('chat', P.CHAT_SYSTEM,
      () => P.chatUser(m, p),
      (json) => parseChat(json, m, p),
      () => fallbackChat(m, p));
  }

  simulateDate(a: Persona, b: Persona): Promise<DateResult> {
    const pa = safe(a);
    const pb = safe(b);
    return this.run('simulateDate', P.DATE_SYSTEM,
      () => P.dateUser(pa, pb),
      (json) => parseDate(json, pa, pb),
      () => fallbackDate(pa, pb));
  }

  greetings(a: Persona, b: Persona, summary: DateSummary): Promise<Greetings> {
    const pa = safe(a);
    const pb = safe(b);
    const s = summary ?? fallbackSummary();
    return this.run('greetings', P.GREETINGS_SYSTEM,
      () => P.greetingsUser(pa, pb, s),
      (json) => parseGreetings(json, s),
      () => fallbackGreetings(s));
  }

  rankCandidates(me: Persona, others: RankInput[]): Promise<RankedCandidate[]> {
    const m = safe(me);
    const list = (others ?? []).filter((o) => o && typeof o.key === 'string');
    if (list.length === 0) return Promise.resolve([]);
    // AI 에는 DB id 대신 이름표(c1..)만 보내고, 목록 순서를 섞어 앞쪽 편향을 줄인다
    const labeled = list.map((o, i) => ({ id: `c${i + 1}`, key: o.key, persona: safe(o.persona) }));
    const shuffled = [...labeled].sort(() => Math.random() - 0.5);
    return this.run('rankCandidates', P.RANK_SYSTEM,
      () => P.rankUser(m, shuffled),
      (json) => parseRank(json, m, labeled),
      () => fallbackRank(m, list));
  }

  private async run<T>(
    name: string,
    systemPrompt: string,
    userPrompt: () => string,
    parse: (json: Record<string, unknown>) => T,
    fallback: () => T,
  ): Promise<T> {
    try {
      if (!this.llm.enabled) {
        console.info(`[ai] ${name}: LLM_API_KEY 없음, 기본 결과 사용`);
        return fallback();
      }
      const user = userPrompt();
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        const start = Date.now();
        let content: string;
        try {
          content = await this.llm.complete(systemPrompt, user);
        } catch (e) {
          console.warn(`[ai] ${name}: 호출 실패 (${Date.now() - start}ms), 기본 결과 사용: ${String(e)}`);
          return fallback();
        }
        try {
          const result = parse(readJson(content));
          console.info(`[ai] ${name}: 성공 (${Date.now() - start}ms, ${attempt}번째 시도)`);
          return result;
        } catch (e) {
          console.warn(`[ai] ${name}: 응답 파싱 실패 (${attempt}번째 시도): ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    } catch (e) {
      console.warn(`[ai] ${name}: 예상치 못한 오류, 기본 결과 사용`, e);
    }
    try {
      return fallback();
    } catch (e) {
      // 기본 결과 만들기조차 실패하는 일은 없어야 하지만, 계약상 reject 하지 않는다
      console.error(`[ai] ${name}: 기본 결과 생성 실패`, e);
      throw e;
    }
  }
}

/** 코드 블록이나 앞뒤 설명이 섞여 와도 첫 { 부터 마지막 } 까지를 JSON 으로 읽는다. */
function readJson(content: string): Record<string, unknown> {
  const from = content.indexOf('{');
  const to = content.lastIndexOf('}');
  if (from < 0 || to <= from) throw new InvalidResponseError('JSON 객체가 없음');
  const node: unknown = JSON.parse(content.slice(from, to + 1));
  if (!node || typeof node !== 'object' || Array.isArray(node)) throw new InvalidResponseError('JSON 객체가 아님');
  return node as Record<string, unknown>;
}

/** 함수들이 함께 쓰는 기본 인스턴스. 환경 변수는 처음 쓸 때 읽는다. */
let instance: AiService | undefined;
export function getAiService(): AiService {
  instance ??= new LlmAiService(LlmClient.fromEnv());
  return instance;
}
