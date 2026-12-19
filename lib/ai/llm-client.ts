/**
 * OpenAI 호환 Chat Completions API 호출. JSON 응답만 요청한다.
 * 환경 변수 LLM_API_KEY, LLM_BASE_URL, LLM_MODEL, LLM_FALLBACK_MODEL 을 읽는다.
 * 키만 넣으면 Gemini 로 동작한다. 나머지는 바꿀 때만 넣는다.
 */

/** 기본값은 Gemini (OpenAI 호환 주소). OpenAI 를 쓰려면 환경 변수로 바꾼다. */
export const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_FALLBACK_MODEL = 'gemini-flash-lite-latest';

export const TIMEOUT_MS = 20_000;
export const RETRY_DELAY_MS = 700;

export interface LlmConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  fallbackModel?: string;
}

/** HTTP 상태 코드를 가진 호출 실패. 재시도 여부 판단에 쓴다. */
export class LlmHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class LlmClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  readonly model: string;
  private readonly retryModel: string;

  constructor(config: LlmConfig = {}) {
    this.apiKey = (config.apiKey ?? '').trim();
    this.model = blank(config.model) ? DEFAULT_MODEL : config.model!.trim();
    this.retryModel = blank(config.fallbackModel) ? this.model : config.fallbackModel!.trim();
    const base = blank(config.baseUrl) ? DEFAULT_BASE_URL : config.baseUrl!.trim();
    this.baseUrl = base.replace(/\/+$/, '');
  }

  static fromEnv(env: Record<string, string | undefined> = processEnv()): LlmClient {
    return new LlmClient({
      apiKey: env.LLM_API_KEY,
      baseUrl: env.LLM_BASE_URL,
      model: env.LLM_MODEL,
      fallbackModel: env.LLM_FALLBACK_MODEL ?? DEFAULT_FALLBACK_MODEL,
    });
  }

  get enabled(): boolean {
    return this.apiKey !== '';
  }

  /**
   * 시스템/사용자 프롬프트를 보내고 모델이 준 content 문자열(JSON)을 돌려준다.
   * 실패하면 예외를 던진다 (호출하는 쪽에서 기본 결과로 대체).
   */
  async complete(systemPrompt: string, userPrompt: string): Promise<string> {
    try {
      return await this.completeWith(this.model, systemPrompt, userPrompt);
    } catch (e) {
      if (!isTransient(e)) throw e;
      // 503(과부하)·429(한도)·연결 실패는 잠깐 쉬고 한 번만 다시 부른다. 대체 모델이 있으면 그걸로.
      console.warn(`[ai] 일시적 오류, ${RETRY_DELAY_MS}ms 후 ${this.retryModel} 로 재시도: ${String(e)}`);
      await sleep(RETRY_DELAY_MS);
      return this.completeWith(this.retryModel, systemPrompt, userPrompt);
    }
  }

  private async completeWith(model: string, systemPrompt: string, userPrompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new LlmHttpError(res.status, `LLM HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    const raw = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = raw?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim() === '') {
      throw new Error('LLM 응답에 content 가 없음');
    }
    return content;
  }
}

/** 5xx, 429, 연결 실패만 재시도한다. 타임아웃은 재시도하지 않는다 (20초를 또 기다리면 시연이 멈춘 것처럼 보임). */
export function isTransient(e: unknown): boolean {
  if (e instanceof LlmHttpError) return e.status >= 500 || e.status === 429;
  if (e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')) return false;
  // fetch 의 네트워크 오류(연결 거부, DNS 등)는 TypeError 로 온다
  return e instanceof TypeError;
}

/** @types/node 없이 process.env 를 읽는다. */
function processEnv(): Record<string, string | undefined> {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
}

function blank(s: string | undefined): boolean {
  return s == null || s.trim() === '';
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
