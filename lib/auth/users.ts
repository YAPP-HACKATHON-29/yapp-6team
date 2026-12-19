/** users 테이블과 눈사람 연결 (Supabase REST). */
import { rest, type SnowmanRow } from '../snowman/db.js';
import { ApiError } from '../snowman/http.js';
import type { KakaoProfile } from './kakao.js';

export interface UserRow {
  id: string;
  kakao_id: string;
  nickname: string;
  created_at: string;
}

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const newUserId = () =>
  'us_' + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ID_CHARS[b % ID_CHARS.length]).join('');

export async function findUser(id: string): Promise<UserRow | null> {
  const res = await rest(`users?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  return ((await res.json()) as UserRow[])[0] ?? null;
}

/** 카카오 id 로 찾고, 없으면 만든다. 닉네임은 매번 최신으로 바꾼다. */
export async function upsertKakaoUser(p: KakaoProfile): Promise<UserRow> {
  const found = await rest(`users?kakao_id=eq.${encodeURIComponent(p.kakaoId)}&select=*&limit=1`);
  const existing = ((await found.json()) as UserRow[])[0];
  if (existing) {
    if (p.nickname && p.nickname !== existing.nickname) {
      await rest(`users?id=eq.${existing.id}`, { method: 'PATCH', body: JSON.stringify({ nickname: p.nickname }) });
    }
    return { ...existing, nickname: p.nickname || existing.nickname };
  }
  const res = await rest('users', {
    method: 'POST',
    body: JSON.stringify({ id: newUserId(), kakao_id: p.kakaoId, nickname: p.nickname }),
    prefer: 'return=representation',
  });
  return ((await res.json()) as UserRow[])[0];
}

/** 로그인한 사용자의 가장 최근 눈사람. */
export async function latestSnowmanOf(userId: string): Promise<SnowmanRow | null> {
  const res = await rest(`snowmen?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc&limit=1`);
  return ((await res.json()) as SnowmanRow[])[0] ?? null;
}

/** 눈사람을 사용자에게 연결한다. 이미 다른 사용자에게 연결된 눈사람이면 409. */
export async function linkSnowman(snowman: SnowmanRow & { user_id?: string | null }, userId: string): Promise<void> {
  if (snowman.user_id && snowman.user_id !== userId) throw new ApiError('CONFLICT', '이미 다른 계정에 연결된 눈사람이에요');
  await rest(`snowmen?id=eq.${encodeURIComponent(snowman.id)}`, { method: 'PATCH', body: JSON.stringify({ user_id: userId }) });
}
