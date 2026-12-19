/**
 * 7번: 두 눈사람의 크리스마스 데이트 시뮬레이션.
 * a = 데이트를 신청한 내 눈사람, b = 상대. 프론트는 a 를 "내 눈사람"으로 보여 준다.
 * AI 가 실패해도 기본 결과가 오고, 저장이 실패해도 결과는 그대로 돌려준다 (시연이 끊기지 않게).
 */
import { getAiService, toPersona, type DateResult } from '../ai/index.js';
import { findSnowman, rest } from '../snowman/db.js';
import { ApiError } from '../snowman/http.js';

export interface DateView extends DateResult {
  /** 저장된 데이트 id. 저장에 실패하면 null */
  dateId: string | null;
  snowmanId: string;
  partnerId: string;
}

export async function createDate(token: string | null, body: Record<string, unknown>): Promise<DateView> {
  const snowmanId = str(body.snowmanId);
  // 프론트가 두 이름으로 보낸다 (partnerId, candidateId)
  const partnerId = str(body.partnerId) || str(body.candidateId);
  if (!snowmanId || !partnerId) throw new ApiError('BAD_REQUEST', 'snowmanId 와 partnerId 가 필요해요');
  if (snowmanId === partnerId) throw new ApiError('BAD_REQUEST', '자기 자신과는 데이트할 수 없어요');

  const [me, partner] = await Promise.all([findValid(snowmanId), findValid(partnerId)]);
  if (!me || !partner) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');
  if (!token || token !== me.owner_token) throw new ApiError('FORBIDDEN', '주인만 할 수 있어요');

  const result = await getAiService().simulateDate(toPersona(me.persona), toPersona(partner.persona));
  const dateId = await save(me.id, partner.id, result);
  console.info(`[date] ${me.id} x ${partner.id}: 케미 ${result.chemistry}, 장면 ${result.scenes.map((s) => s.scene).join('>')}, 저장 ${dateId ?? '실패'}`);
  return { dateId, snowmanId: me.id, partnerId: partner.id, ...result };
}

async function findValid(id: string) {
  return /^sm_[a-z0-9]{8}$/.test(id) ? findSnowman(id) : null;
}

/** 저장은 최선을 다하되 실패해도 데이트 결과는 돌려준다 (dates 테이블을 아직 만들지 않았을 때 등). */
async function save(snowmanId: string, partnerId: string, result: DateResult): Promise<string | null> {
  const id = newDateId();
  try {
    await rest('dates', {
      method: 'POST',
      body: JSON.stringify({ id, snowman_id: snowmanId, partner_id: partnerId, result }),
      prefer: 'return=minimal',
    });
    return id;
  } catch (e) {
    console.warn('[date] 저장 실패, 결과만 돌려줌 (supabase/2026-12-19-05-dates.sql 실행 여부 확인)', e instanceof Error ? e.message : e);
    return null;
  }
}

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
function newDateId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return 'dt_' + Array.from(bytes, (b) => ID_CHARS[b % ID_CHARS.length]).join('');
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}
