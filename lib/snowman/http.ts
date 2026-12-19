/**
 * 응답과 에러 형식. (공통 유틸 lib/common 이 생기면 그쪽으로 옮길 수 있게 작게 둔다)
 * 에러 형식: { "code": "NOT_FOUND", "message": "눈사람을 찾을 수 없어요" }
 */

export type ErrorCode = 'BAD_REQUEST' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL';

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409, INTERNAL: 500,
};

export class ApiError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** 핸들러를 감싸 ApiError 는 정해진 형식으로, 그 외 오류는 500 으로 응답한다. */
export function handle(fn: (request: Request) => Promise<Response>): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await fn(request);
    } catch (e) {
      if (e instanceof ApiError) return json({ code: e.code, message: e.message }, STATUS[e.code]);
      console.error('[api] 처리 중 오류', e);
      return json({ code: 'INTERNAL', message: '잠시 후 다시 시도해 주세요' }, 500);
    }
  };
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // 아래에서 400
  }
  throw new ApiError('BAD_REQUEST', '요청 본문이 JSON 객체가 아니에요');
}

/** /api/snowmen/{id}... 경로에서 id 를 꺼낸다. Vercel 이 query 로 넘겨 주는 경우도 받는다. */
export function snowmanIdFrom(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get('id');
  if (fromQuery) return fromQuery;
  const parts = url.pathname.split('/').filter(Boolean);
  const i = parts.indexOf('snowmen');
  const id = i >= 0 ? parts[i + 1] : undefined;
  if (!id) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');
  return decodeURIComponent(id);
}
