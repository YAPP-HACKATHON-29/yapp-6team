/**
 * 인스타그램 아이디와 "마음 보내기".
 * - 인스타그램 아이디는 서로 마음을 보낸(matched) 상대에게만 보인다. 조회(4번)·후보(6번) 응답에는 넣지 않는다.
 * - 시연용 눈사람은 주인이 없으므로 마음을 받으면 바로 마음을 돌려준다 (시연이 연결까지 가도록).
 */
import { toPersona, visibleOnly, type SnowColor } from '../ai/index.js';
import { findSnowman, rest, type SnowmanRow } from './db.js';
import { ApiError } from './http.js';
import { mustOwn } from './service.js';

/** 시연용 눈사람이 연결됐을 때 보여 줄 인스타그램 아이디. 실제 계정과 겹치지 않게 팀 계정으로 바꿔 쓴다. */
const DEMO_INSTAGRAM = 'snowman.demo.xmas';
const INSTAGRAM_RE = /^[A-Za-z0-9._]{1,30}$/;

export interface HeartResult {
  matched: boolean;
  /** matched 일 때만: 상대의 인스타그램 아이디 (상대가 안 적었으면 없음) */
  instagram?: string;
}

/** 알림함에 보여 줄 마음 하나. 상대 id 는 수락(마음 돌려주기)에 쓴다. */
export interface HeartView {
  snowmanId: string;
  nickname: string;
  color: SnowColor;
  matched: boolean;
  instagram?: string;
  createdAt: string;
}

// ---------- PUT /api/snowmen/{id}/instagram ----------

export async function setInstagram(id: string, token: string | null, body: Record<string, unknown>): Promise<{ ok: true }> {
  const me = await mustOwn(id, token);
  const raw = typeof body.instagram === 'string' ? body.instagram.trim().replace(/^@+/, '') : '';
  if (raw !== '' && !INSTAGRAM_RE.test(raw)) {
    throw new ApiError('BAD_REQUEST', '인스타그램 아이디는 영문, 숫자, 마침표, 밑줄로 30자까지예요');
  }
  await rest(`snowmen?id=eq.${encodeURIComponent(me.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ instagram: raw === '' ? null : raw }),
    prefer: 'return=minimal',
  });
  return { ok: true };
}

// ---------- POST /api/snowmen/{id}/hearts ----------

export async function sendHeart(id: string, token: string | null, body: Record<string, unknown>): Promise<HeartResult> {
  const me = await mustOwn(id, token);
  const toId = typeof body.toSnowmanId === 'string' ? body.toSnowmanId.trim() : '';
  if (!toId) throw new ApiError('BAD_REQUEST', 'toSnowmanId 가 필요해요');
  if (toId === me.id) throw new ApiError('BAD_REQUEST', '자기 자신에게는 마음을 보낼 수 없어요');
  const to = /^sm_[a-z0-9]{8}$/.test(toId) ? await findSnowman(toId) : null;
  if (!to) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');

  await insertHeart(me.id, to.id);
  // 시연용 눈사람은 바로 수락
  if (to.is_demo) await insertHeart(to.id, me.id);

  const matched = to.is_demo || (await hasHeart(to.id, me.id));
  console.info(`[heart] ${me.id} -> ${to.id}${to.is_demo ? ' (시연용, 자동 수락)' : ''}: ${matched ? '연결' : '기다리는 중'}`);
  return matched ? withInstagram({ matched: true }, to) : { matched: false };
}

// ---------- GET /api/snowmen/{id}/hearts ----------

export async function listHearts(id: string, token: string | null): Promise<{ received: HeartView[]; sent: HeartView[] }> {
  const me = await mustOwn(id, token);
  const res = await rest(
    `hearts?or=(from_id.eq.${encodeURIComponent(me.id)},to_id.eq.${encodeURIComponent(me.id)})&select=from_id,to_id,created_at&order=created_at.desc&limit=200`,
  );
  const rows = (await res.json()) as { from_id: string; to_id: string; created_at: string }[];
  const sentTo = new Set(rows.filter((r) => r.from_id === me.id).map((r) => r.to_id));
  const gotFrom = new Set(rows.filter((r) => r.to_id === me.id).map((r) => r.from_id));

  const otherIds = [...new Set([...sentTo, ...gotFrom])];
  const others = await findMany(otherIds);
  const view = (otherId: string, createdAt: string): HeartView | null => {
    const o = others.get(otherId);
    if (!o) return null;
    const matched = sentTo.has(otherId) && gotFrom.has(otherId);
    return withInstagram({
      snowmanId: o.id,
      nickname: o.nickname,
      color: visibleOnly(toPersona(o.persona)).color,
      matched,
      createdAt,
    }, o);
  };
  const received = rows.filter((r) => r.to_id === me.id).map((r) => view(r.from_id, r.created_at)).filter((v): v is HeartView => v !== null);
  const sent = rows.filter((r) => r.from_id === me.id).map((r) => view(r.to_id, r.created_at)).filter((v): v is HeartView => v !== null);
  return { received, sent };
}

// ---------- 공통 ----------

/** matched 일 때만 상대 인스타그램 아이디를 붙인다. */
function withInstagram<T extends { matched: boolean; instagram?: string }>(v: T, other: SnowmanRow): T {
  if (!v.matched) return v;
  const insta = other.is_demo ? DEMO_INSTAGRAM : (other.instagram ?? '').trim();
  return insta ? { ...v, instagram: insta } : v;
}

async function insertHeart(fromId: string, toId: string): Promise<void> {
  await rest('hearts', {
    method: 'POST',
    body: JSON.stringify({ from_id: fromId, to_id: toId }),
    prefer: 'resolution=ignore-duplicates,return=minimal',
  });
}

async function hasHeart(fromId: string, toId: string): Promise<boolean> {
  const res = await rest(`hearts?from_id=eq.${encodeURIComponent(fromId)}&to_id=eq.${encodeURIComponent(toId)}&select=from_id&limit=1`);
  return ((await res.json()) as unknown[]).length > 0;
}

async function findMany(ids: string[]): Promise<Map<string, SnowmanRow>> {
  if (ids.length === 0) return new Map();
  const list = ids.map((i) => `"${i}"`).join(',');
  const res = await rest(`snowmen?id=in.(${encodeURIComponent(list)})&select=*`);
  const rows = (await res.json()) as SnowmanRow[];
  return new Map(rows.map((r) => [r.id, r]));
}
