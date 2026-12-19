/**
 * snowmen 테이블을 Supabase REST(PostgREST)로 읽고 쓴다. 의존성 없이 fetch 만 쓴다.
 * 서버 함수 전용: SUPABASE_SERVICE_ROLE_KEY 는 RLS 를 무시하므로 절대 프론트로 내보내지 않는다.
 */
import type { Persona } from '../ai/index.js';
import { ApiError } from './http.js';

export interface SnowmanRow {
  id: string;
  owner_token: string;
  nickname: string;
  gender: 'M' | 'F';
  target_gender: 'M' | 'F' | 'ANY';
  pair_code: string;
  is_demo: boolean;
  persona: Persona;
  created_at: string;
  /** 카카오 로그인 사용자 (선택). 2026-12-19-04-users.sql 실행 후 생긴다 */
  user_id?: string | null;
  /** 인스타그램 아이디 (선택). 서로 마음을 보냈을 때만 상대에게 보인다. 2026-12-19-06-hearts.sql 실행 후 생긴다 */
  instagram?: string | null;
}

export type NewSnowman = Omit<SnowmanRow, 'created_at'>;

/** unique 제약(id, pair_code) 위반. 새 값으로 다시 시도할 때 쓴다. */
export class DuplicateError extends Error {}

function env(): { url: string; key: string } {
  const e = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  const url = (e.SUPABASE_URL ?? '').replace(/\/+$/, '');
  const key = e.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!url || !key) {
    console.error('[db] SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY 가 없음');
    throw new ApiError('INTERNAL', '서버 설정이 아직 끝나지 않았어요');
  }
  return { url, key };
}

export async function rest(path: string, init: RequestInit & { prefer?: string } = {}): Promise<Response> {
  const { url, key } = env();
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
  if (init.prefer) headers.Prefer = init.prefer;
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers, signal: AbortSignal.timeout(10_000) });
  if (res.ok) return res;
  const body = await res.text().catch(() => '');
  if (res.status === 409 || body.includes('23505')) throw new DuplicateError(body);
  console.error(`[db] ${init.method ?? 'GET'} ${path} -> ${res.status} ${body.slice(0, 300)}`);
  throw new ApiError('INTERNAL', '잠시 후 다시 시도해 주세요');
}

export async function findSnowman(id: string): Promise<SnowmanRow | null> {
  const res = await rest(`snowmen?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  const rows = (await res.json()) as SnowmanRow[];
  return rows[0] ?? null;
}

export async function insertSnowman(row: NewSnowman): Promise<SnowmanRow> {
  const res = await rest('snowmen', { method: 'POST', body: JSON.stringify(row), prefer: 'return=representation' });
  const rows = (await res.json()) as SnowmanRow[];
  return rows[0];
}

export async function updatePersona(id: string, persona: Persona): Promise<SnowmanRow> {
  const res = await rest(`snowmen?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ persona }),
    prefer: 'return=representation',
  });
  const rows = (await res.json()) as SnowmanRow[];
  if (!rows[0]) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');
  return rows[0];
}

/** 이미 있는 id 는 건드리지 않고 없는 것만 넣는다 (시연용 눈사람 시드). */
export async function insertIfMissing(rows: NewSnowman[]): Promise<void> {
  await rest('snowmen', {
    method: 'POST',
    body: JSON.stringify(rows),
    prefer: 'resolution=ignore-duplicates,return=minimal',
  });
}

/** 후보 고르기용: 나를 뺀 눈사람을 최근 순으로. */
export async function listOthers(excludeId: string, limit = 100): Promise<SnowmanRow[]> {
  const res = await rest(`snowmen?id=neq.${encodeURIComponent(excludeId)}&select=*&order=created_at.desc&limit=${limit}`);
  return (await res.json()) as SnowmanRow[];
}
