/** 눈사람 생성·조회·수정·후보 찾기 (3~6번 API 의 로직). */
import { getAiService, PERSONA_FIELDS, toPersona, visibleOnly, type CandidateChat, type Persona, type SnowColor } from '../ai/index.js';
import {
  DuplicateError, findSnowman, insertIfMissing, insertSnowman, listOthers, updatePersona,
  type SnowmanRow,
} from './db.js';
import { DEMO_PAIR_CODES, demoRows } from './demo.js';
import { ApiError } from './http.js';

export const PROFILE_MIN = 20;
const PROFILE_MAX = 4000;
const NICKNAME_MAX = 12;

const COLOR_KEYWORD: Record<SnowColor, string> = {
  blue: '테토', yellow: '엔프피', pink: '에겐', green: '든든한', red: '다정한', purple: '엉뚱한',
};

// ---------- 응답 모양 ----------

export interface SnowmanView {
  id: string;
  ownerToken?: string;
  nickname: string;
  gender: 'M' | 'F';
  targetGender: 'M' | 'F' | 'ANY';
  pairCode: string;
  isDemo: boolean;
  persona: Persona;
  createdAt: string;
}

/** 주인이면 전체, 남이면 숨긴 항목과 PII 경고를 뺀다. ownerToken 은 생성 응답에서만 붙인다. */
export function toView(row: SnowmanRow, owner: boolean): SnowmanView {
  const persona = toPersona(row.persona);
  return {
    id: row.id,
    nickname: row.nickname,
    gender: row.gender,
    targetGender: row.target_gender,
    pairCode: row.pair_code,
    isDemo: row.is_demo,
    persona: owner ? persona : { ...visibleOnly(persona), piiWarnings: [] },
    createdAt: row.created_at,
  };
}

// ---------- 3번 생성 ----------

export async function createSnowman(body: Record<string, unknown>, userId: string | null = null): Promise<SnowmanView> {
  const gender = body.gender;
  const targetGender = body.targetGender;
  if (gender !== 'M' && gender !== 'F') throw new ApiError('BAD_REQUEST', '성별(gender)은 M 또는 F 로 보내 주세요');
  if (targetGender !== 'M' && targetGender !== 'F' && targetGender !== 'ANY') {
    throw new ApiError('BAD_REQUEST', '만나고 싶은 성별(targetGender)은 M, F, ANY 중 하나로 보내 주세요');
  }
  const profileText = typeof body.profileText === 'string' ? body.profileText.trim() : '';
  if (Array.from(profileText).length < PROFILE_MIN) {
    throw new ApiError('BAD_REQUEST', `자기소개를 ${PROFILE_MIN}자 이상 붙여넣어 주세요`);
  }
  let nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
  if (Array.from(nickname).length > NICKNAME_MAX) throw new ApiError('BAD_REQUEST', `닉네임은 ${NICKNAME_MAX}자까지예요`);

  const persona = await getAiService().createPersona(Array.from(profileText).slice(0, PROFILE_MAX).join(''));
  if (nickname === '') nickname = `${COLOR_KEYWORD[persona.color]}눈사람`;

  // id·짝 코드가 겹치면 새로 뽑아 다시 넣는다
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = {
      id: newSnowmanId(),
      owner_token: crypto.randomUUID(),
      nickname,
      gender,
      target_gender: targetGender,
      pair_code: newPairCode(),
      is_demo: false,
      persona,
    } as const;
    try {
      // user_id 는 로그인했을 때만 보낸다 (users SQL 을 실행하기 전에도 생성이 깨지지 않게)
      const saved = await insertSnowman(userId ? { ...row, user_id: userId } : { ...row });
      return { ...toView(saved, true), ownerToken: saved.owner_token };
    } catch (e) {
      if (!(e instanceof DuplicateError)) throw e;
    }
  }
  throw new ApiError('INTERNAL', '잠시 후 다시 시도해 주세요');
}

// ---------- 4번 조회 ----------

export async function getSnowman(id: string, token: string | null): Promise<SnowmanView> {
  const row = await mustFind(id);
  return toView(row, token !== null && token === row.owner_token);
}

// ---------- 5번 수정 ----------

export async function patchSnowman(id: string, token: string | null, body: Record<string, unknown>): Promise<SnowmanView> {
  const row = await mustOwn(id, token);
  const next = toPersona(row.persona);
  const input = body.persona && typeof body.persona === 'object' && !Array.isArray(body.persona)
    ? (body.persona as Record<string, unknown>) : {};

  for (const f of ['oneLiner', 'weekend', 'talkStyle', 'loveValue', 'notMatch', 'christmasWish'] as const) {
    if (f in input) next[f] = cleanText(input[f], f === 'oneLiner' ? 40 : 60);
  }
  for (const f of ['interests', 'likeTopics', 'avoidTopics'] as const) {
    if (f in input) next[f] = cleanList(input[f]);
  }
  if ('hidden' in body) {
    if (!Array.isArray(body.hidden)) throw new ApiError('BAD_REQUEST', 'hidden 은 항목 이름 배열로 보내 주세요');
    next.hidden = [...new Set(body.hidden.filter((h): h is string => typeof h === 'string' && (PERSONA_FIELDS as readonly string[]).includes(h)))];
  }
  return toView(await updatePersona(id, next), true);
}

// ---------- 6번 후보 ----------

export interface CandidateView {
  partnerId: string;
  partnerNickname: string;
  partnerOneLiner: string;
  partnerColor: SnowColor;
  tags: string[];
  lines: CandidateChat['lines'];
  chemistry: number;
  comment: string;
}

export async function findCandidates(id: string, token: string | null): Promise<{ candidates: CandidateView[]; recommendedId: string | null }> {
  const me = await mustOwn(id, token);
  await insertIfMissing(demoRows());

  const startOfToday = kstStartOfToday();
  const others = (await listOthers(me.id)).filter((o) => canMatch(me, o));
  const todays = others.filter((o) => !o.is_demo && o.created_at >= startOfToday);
  const demos = others.filter((o) => o.is_demo);
  const picked = uniqueByLook([...todays, ...demos]).slice(0, 3);

  const myPersona = toPersona(me.persona);
  const ai = getAiService();
  const chats = await Promise.all(picked.map((p) => ai.chat(myPersona, toPersona(p.persona))));

  const candidates = picked.map((p, i): CandidateView => {
    const pp = visibleOnly(toPersona(p.persona));
    return {
      partnerId: p.id,
      partnerNickname: p.nickname,
      partnerOneLiner: pp.oneLiner,
      partnerColor: pp.color,
      tags: pp.interests.slice(0, 2),
      lines: chats[i].lines,
      chemistry: chats[i].chemistry,
      comment: chats[i].comment,
    };
  }).sort((a, b) => b.chemistry - a.chemistry);

  return { candidates, recommendedId: candidates[0]?.partnerId ?? null };
}

// ---------- 공통 ----------

type Matchable = Pick<SnowmanRow, 'gender' | 'target_gender'>;
const wants = (from: Matchable, to: Matchable) => from.target_gender === 'ANY' || from.target_gender === to.gender;
/** 닉네임과 색이 같으면 같은 사람으로 보고 한 번만 (다시 만든 눈사람이 후보로 겹치지 않게). 앞쪽(최신)을 남긴다. */
function uniqueByLook(rows: SnowmanRow[]): SnowmanRow[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = `${r.nickname.trim()}|${toPersona(r.persona).color}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const canMatch = (a: Matchable, b: Matchable) => wants(a, b) && wants(b, a);

async function mustFind(id: string): Promise<SnowmanRow> {
  const row = /^sm_[a-z0-9]{8}$/.test(id) ? await findSnowman(id) : null;
  if (!row) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');
  return row;
}

async function mustOwn(id: string, token: string | null): Promise<SnowmanRow> {
  const row = await mustFind(id);
  if (!token || token !== row.owner_token) throw new ApiError('FORBIDDEN', '주인만 할 수 있어요');
  return row;
}

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
function newSnowmanId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return 'sm_' + Array.from(bytes, (b) => ID_CHARS[b % ID_CHARS.length]).join('');
}

/** 1000~9999 중 하나. 시연용(1001~1008)은 피한다. 겹치면 DB unique 제약에 걸려 다시 뽑는다. */
function newPairCode(): string {
  for (;;) {
    const code = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
    if (!DEMO_PAIR_CODES.has(code)) return code;
  }
}

function kstStartOfToday(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return new Date(`${kst}T00:00:00+09:00`).toISOString();
}

function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') throw new ApiError('BAD_REQUEST', '요약 항목은 글자로 보내 주세요');
  return Array.from(v.trim()).slice(0, max).join('');
}

function cleanList(v: unknown): string[] {
  const items = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,，、]/) : null;
  if (!items) throw new ApiError('BAD_REQUEST', '목록 항목은 배열로 보내 주세요');
  const out: string[] = [];
  for (const item of items) {
    const t = typeof item === 'string' ? Array.from(item.trim()).slice(0, 20).join('') : '';
    if (t && !out.includes(t) && out.length < 5) out.push(t);
  }
  return out;
}
