// 백엔드 연동 지점. 계약은 docs/api.md 의 "프론트 연동" 섹션.
// - 프론트와 API는 같은 Vercel 주소라 BASE 는 비워 두는 게 정상이에요.
// - VITE_USE_MOCK=true 일 때만 더미 데이터로 동작해요.
import { TRAIT_LABELS, type SnowColor } from '../data/characters'
import type { Assistant, Candidate, ChatMessage, DateResult, DateScene, Trait } from '../data/types'
import { MOCK_CHAT, mockCandidates, mockCreateAssistant, mockDate } from './mock'

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
export const useMock = import.meta.env.VITE_USE_MOCK === 'true'

// TODO(성별 입력 화면이 생기면 바꾸기): 지금은 입력이 없어서 임시 기본값을 보내요.
// F + ANY 면 시연용 남자 눈사람과 오늘 만든 다른 사용자가 모두 후보로 잡혀요.
const DEFAULT_GENDER = 'F'
const DEFAULT_TARGET_GENDER = 'ANY'

// ---------- 백엔드 응답 모양 (docs/api.md) ----------

interface Persona {
  oneLiner: string; interests: string[]; weekend: string; talkStyle: string
  likeTopics: string[]; avoidTopics: string[]; loveValue: string; notMatch: string; christmasWish: string
  color: SnowColor; reason: string; hidden: string[]; piiWarnings: string[]
}
interface SnowmanRes { id: string; ownerToken?: string; nickname: string; persona: Persona; instagram?: string | null }
interface CandidateRes {
  partnerId: string; partnerNickname: string; partnerColor: SnowColor; tags: string[]
  lines: { speaker: 'me' | 'partner'; text: string }[]; chemistry: number; comment: string
}
interface SearchRes {
  scanned: number; matched: number; byAi: boolean
  shortlist: { nickname: string; color: SnowColor; score: number; reason: string; picked: boolean }[]
}
interface CandidatesRes { candidates: CandidateRes[]; recommendedId: string | null; search?: SearchRes }
interface SceneRes { scene: string; mood: number; desc?: string; line: string; speaker?: 'a' | 'b' }
interface CrisisRes { scene: string; cause: string; a: string; b: string; result: string }
interface DateRes { chemistry: number; scenes: SceneRes[]; crisis?: CrisisRes; verdict?: { a: string; b: string }; summary: { heart: string[]; crisis: string[]; tip?: string } }

// ---------- 내 눈사람 id·토큰 (새로고침해도 남게) ----------

const KEY_ID = 'snowman.id'
const KEY_TOKEN = 'snowman.ownerToken'

function session(): { id: string; token: string } {
  const id = localStorage.getItem(KEY_ID)
  const token = localStorage.getItem(KEY_TOKEN)
  if (!id || !token) throw new Error('눈사람을 먼저 만들어 주세요')
  return { id, token }
}

async function request<T>(path: string, init?: RequestInit & { auth?: boolean }): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (init?.auth) headers['X-Owner-Token'] = session().token
  const res = await fetch(`${BASE}${path}`, { ...init, headers })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    throw new Error(body?.message ?? `API ${res.status}: ${path}`)
  }
  return res.json() as Promise<T>
}

// ---------- traits <-> persona (TRAIT_LABELS 순서) ----------

const join = (xs: string[]) => xs.join(', ')
const split = (s: string) => s.split(/[,，、]/).map((x) => x.trim()).filter(Boolean)

function toTraits(p: Persona): Trait[] {
  const topics = p.avoidTopics.length ? `${join(p.likeTopics)} / ${join(p.avoidTopics)}` : join(p.likeTopics)
  const values = [p.oneLiner, join(p.interests), p.weekend, p.talkStyle, topics, p.loveValue, p.notMatch, p.christmasWish]
  return TRAIT_LABELS.map((label, i) => ({ label, value: values[i] ?? '' }))
}

function fromTraits(traits: Trait[]): Partial<Persona> {
  const v = (i: number) => traits.find((t) => t.label === TRAIT_LABELS[i])?.value.trim() ?? ''
  const [like, avoid = ''] = v(4).split('/')
  return {
    oneLiner: v(0), interests: split(v(1)), weekend: v(2), talkStyle: v(3),
    likeTopics: split(like), avoidTopics: split(avoid), loveValue: v(5), notMatch: v(6), christmasWish: v(7),
  }
}

const toAssistant = (s: SnowmanRes): Assistant =>
  ({ name: s.nickname, color: s.persona.color, reason: s.persona.reason, traits: toTraits(s.persona) })

// ---------- 화면에서 부르는 함수 (이름과 모양은 그대로) ----------

/** 3번 POST /api/snowmen -> Assistant. id 와 ownerToken 을 저장해요. */
export async function createAssistant(profileText: string): Promise<Assistant> {
  if (useMock) return mockCreateAssistant(profileText)
  const s = await request<SnowmanRes>('/api/snowmen', {
    method: 'POST',
    body: JSON.stringify({ profileText, gender: DEFAULT_GENDER, targetGender: DEFAULT_TARGET_GENDER }),
  })
  localStorage.setItem(KEY_ID, s.id)
  if (s.ownerToken) localStorage.setItem(KEY_TOKEN, s.ownerToken)
  candidatesCache = null
  return toAssistant(s)
}

/** 5번 PATCH /api/snowmen/{id} -> Assistant */
export async function saveTraits(assistant: Assistant, traits: Trait[]): Promise<Assistant> {
  if (useMock) return { ...assistant, traits }
  const s = await request<SnowmanRes>(`/api/snowmen/${session().id}`, {
    method: 'PATCH', auth: true, body: JSON.stringify({ persona: fromTraits(traits) }),
  })
  return toAssistant(s)
}

// 6번은 AI를 부르니 한 번 받아서 홈 대화와 후보 화면이 같이 써요.
let candidatesCache: Promise<CandidatesRes> | null = null
function fetchCandidates(): Promise<CandidatesRes> {
  candidatesCache ??= request<CandidatesRes>(`/api/snowmen/${session().id}/candidates`, { method: 'POST', auth: true })
    .catch((e: unknown) => { candidatesCache = null; throw e })
  return candidatesCache
}

/** 탐색 과정에서 보여 줄 평가 후보 수 (나머지는 "외 N명") */
const SHOW_SHORTLIST = 5

/**
 * 홈의 실시간 대화: 눈사람이 실제로 후보를 찾아본 과정 전체 (6번 응답 그대로).
 * 둘러보기 → AI 한 번 평가(점수·이유) → 고른 후보들과 차례로 대화 → 가장 잘 맞은 분.
 */
export async function getLiveChat(): Promise<ChatMessage[]> {
  if (useMock) return MOCK_CHAT
  const { candidates, recommendedId, search } = await fetchCandidates()
  const sys = (text: string): ChatMessage => ({ from: 'system', text })
  const out: ChatMessage[] = []

  if (search && search.scanned > 0) {
    out.push(sys(`오늘의 눈사람 ${search.scanned}명을 둘러보는 중…`))
    const list = search.shortlist
    if (list.length > candidates.length) {
      out.push(sys(`조건이 맞는 ${search.matched}명 중 ${list.length}명을 ${search.byAi ? 'AI가 한 번에' : '취향 점수로'} 평가했어요`))
      for (const s of list.slice(0, SHOW_SHORTLIST)) {
        out.push(sys(`${s.nickname} · ${s.score}점${s.reason ? ` · ${s.reason}` : ''} ${s.picked ? '→ 대화해 볼게요' : '→ 패스'}`))
      }
      if (list.length > SHOW_SHORTLIST) out.push(sys(`외 ${list.length - SHOW_SHORTLIST}명은 아쉽지만 패스`))
    } else if (candidates.length > 0) {
      out.push(sys(`조건이 맞는 ${search.matched}명과 모두 이야기해 볼게요`))
    }
  }

  // 고른 후보들과 차례로 대화 (케미 높은 순)
  for (const c of candidates) {
    const partner = { name: c.partnerNickname, color: c.partnerColor }
    out.push(sys(`💬 ${c.partnerNickname} 비서와 이야기해 볼게요`))
    for (const l of c.lines) out.push({ from: l.speaker === 'me' ? 'me' : 'other', text: l.text, partner })
    out.push(sys(`케미 ${c.chemistry}점 · ${c.comment}`))
  }

  const best = candidates.find((c) => c.partnerId === recommendedId) ?? candidates[0]
  if (candidates.length > 1 && best) out.push(sys(`가장 잘 맞은 분은 ${best.partnerNickname}의 주인 (케미 ${best.chemistry}점)이에요!`))
  return out
}

/** 6번 후보 3명 (케미 높은 순) */
export async function getCandidates(): Promise<Candidate[]> {
  if (useMock) return mockCandidates()
  const { candidates } = await fetchCandidates()
  return candidates.map((c) => ({
    id: c.partnerId, assistantName: c.partnerNickname, color: c.partnerColor,
    chemistry: c.chemistry, tags: c.tags, comment: c.comment,
  }))
}

const SCENE_LABEL: Record<string, string> = {
  tree: '트리 앞에서 만남', cafe: '카페', market: '크리스마스 마켓', dinner: '식당 앞', walk: '눈길 산책',
  rink: '아이스링크', bungeoppang: '붕어빵 가게 앞', carousel: '회전목마', bridge: '다리 야경',
}
const toScene = (s: SceneRes): DateScene => ({
  scene: SCENE_LABEL[s.scene] ?? s.scene,
  mood: s.mood > 0 ? 'heart' : s.mood < 0 ? 'crisis' : 'calm',
  event: s.desc ?? '',
  line: s.line,
  // 데이트 요청을 보낸 쪽(내 눈사람)이 a
  speaker: s.speaker === 'b' ? 'other' : s.speaker === 'a' ? 'me' : undefined,
})

/** 7번 POST /api/dates -> DateResult. 요청 모양은 date 담당(yeonu)과 맞추는 중이라 후보 id 를 두 이름으로 보내요. */
export async function simulateDate(candidate: Candidate): Promise<DateResult> {
  if (useMock) return mockDate(candidate)
  rememberDate(candidate)
  try {
    const raw = await request<DateRes | { result: DateRes }>('/api/dates', {
      method: 'POST', auth: true,
      body: JSON.stringify({ snowmanId: session().id, partnerId: candidate.id, candidateId: candidate.id }),
    })
    const d = 'result' in raw ? raw.result : raw
    return {
      candidate,
      chemistry: d.chemistry,
      heart: d.summary.heart[0] ?? '',
      crisis: d.summary.crisis[0] ?? '',
      scenes: d.scenes.map(toScene),
      crisisDetail: d.crisis && {
        scene: SCENE_LABEL[d.crisis.scene] ?? d.crisis.scene,
        cause: d.crisis.cause, mine: d.crisis.a, theirs: d.crisis.b, result: d.crisis.result,
      },
      tip: d.summary.tip,
      verdict: d.verdict && { mine: d.verdict.a, theirs: d.verdict.b },
    }
  } catch (e) {
    // TODO(7번 API가 배포되면 지우기): 시연이 끊기지 않게 더미 데이트로 넘어가요.
    console.warn('[api] 데이트 API 실패, 더미 데이트 사용', e)
    return mockDate(candidate)
  }
}

// ---------- 카카오 로그인 (선택 기능. 로그인하지 않아도 위 기능은 모두 동작해요) ----------

/** 로그인 버튼의 링크. 예: <a href={KAKAO_LOGIN_URL}>카카오로 이어하기</a>
 *  끝나면 /?login=ok | cancel | fail | unavailable 로 돌아와요. */
export const KAKAO_LOGIN_URL = `${BASE}/api/auth/kakao`

export interface LoginState { loggedIn: boolean; nickname: string | null; hasSnowman: boolean }

/** 앱을 열 때 불러요. 로그인한 계정에 눈사람이 있으면 이 기기에서도 이어서 쓸 수 있게 저장해요. */
export async function restoreLogin(): Promise<LoginState> {
  if (useMock) return { loggedIn: false, nickname: null, hasSnowman: false }
  const me = await request<{ loggedIn: boolean; user: { nickname: string } | null; snowman: { id: string; ownerToken: string } | null }>('/api/auth/me')
  if (me.snowman) {
    localStorage.setItem(KEY_ID, me.snowman.id)
    localStorage.setItem(KEY_TOKEN, me.snowman.ownerToken)
    candidatesCache = null
  }
  return { loggedIn: me.loggedIn, nickname: me.user?.nickname ?? null, hasSnowman: Boolean(me.snowman) }
}

// ---------- 오늘 만난 비서: 실제로 대화한 후보 + 데이트를 다녀온 상대 ----------

export interface MetAssistant { id: string; name: string; color: SnowColor }

const KEY_DATED = 'snowman.dated'

// TODO(7번 API가 데이트를 저장하면 서버에서 읽기): 지금은 이 기기에 기록해요.
function datedPartners(): MetAssistant[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY_DATED) ?? '{}') as Record<string, MetAssistant[]>
    return all[localStorage.getItem(KEY_ID) ?? ''] ?? []
  } catch { return [] }
}

function rememberDate(c: Candidate): void {
  const me = localStorage.getItem(KEY_ID)
  if (!me) return
  try {
    const all = JSON.parse(localStorage.getItem(KEY_DATED) ?? '{}') as Record<string, MetAssistant[]>
    const list = (all[me] ?? []).filter((m) => m.id !== c.id)
    all[me] = [{ id: c.id, name: c.assistantName, color: c.color }, ...list]
    localStorage.setItem(KEY_DATED, JSON.stringify(all))
  } catch { /* 기록 실패는 무시 */ }
}

/** 홈의 "오늘 만난 비서". 첫 번째가 실시간 대화 상대예요. 6번은 캐시를 써서 AI를 다시 부르지 않아요. */
export async function getMetAssistants(): Promise<MetAssistant[]> {
  if (useMock) return (await mockCandidates()).map((c) => ({ id: c.id, name: c.assistantName, color: c.color }))
  const talked = (await getCandidates()).map((c) => ({ id: c.id, name: c.assistantName, color: c.color }))
  // 같은 id, 또는 이름·색이 같은 눈사람(다시 만든 눈사람)은 한 번만
  const seen = new Set<string>()
  return [...talked, ...datedPartners()].filter((m) => {
    const keys = [`id:${m.id}`, `look:${m.name}|${m.color}`]
    if (keys.some((k) => seen.has(k))) return false
    keys.forEach((k) => seen.add(k))
    return true
  })
}

/** 4번 GET /api/snowmen/{id}: 이 기기에 저장된 내 눈사람 (로그인 후 이어 보기) */
export async function getMyAssistant(): Promise<Assistant> {
  return toAssistant(await request<SnowmanRes>(`/api/snowmen/${session().id}`, { auth: true }))
}

/** 로그인 전에 만든 눈사람을 방금 로그인한 계정에 연결해요. */
export async function linkSnowmanToKakao(): Promise<void> {
  if (useMock) return
  await request<{ ok: true }>('/api/auth/link', { method: 'POST', auth: true, body: JSON.stringify({ snowmanId: session().id }) })
}

export async function logout(): Promise<void> {
  if (useMock) return
  await request<{ ok: true }>('/api/auth/logout', { method: 'POST' })
}

// ---------- 인스타그램 아이디와 서로 마음 보내기 ----------
//   PUT  /api/snowmen/{id}/instagram  { instagram }                                        (auth)
//   POST /api/snowmen/{id}/hearts     { toSnowmanId }  → { matched, instagram? }           (auth)
//   GET  /api/snowmen/{id}/hearts     → { received: HeartItem[], sent: HeartItem[] }      (auth)
// 인스타그램 아이디는 서로 마음을 보냈을 때만 와요. 실패하면 "상대 답을 기다리는 중"으로 보여 줘요.

const KEY_INSTAGRAM = 'snowman.instagram'

export const myInstagram = (): string => localStorage.getItem(KEY_INSTAGRAM) ?? ''

/**
 * 기기와 서버의 인스타그램 아이디 맞추기 (홈에 들어올 때 한 번).
 * 서버에 있으면 그 값을 기기에, 서버가 비어 있고 기기에만 있으면 서버에 다시 저장해요.
 * (API 배포 전 가입, 저장 실패, 다른 기기 로그인으로 생긴 어긋남을 고쳐요)
 */
export async function syncInstagram(): Promise<void> {
  if (useMock) return
  try {
    const me = await request<SnowmanRes>(`/api/snowmen/${session().id}`, { auth: true })
    const server = (me.instagram ?? '').trim()
    const local = myInstagram().trim()
    if (server) { if (server !== local) localStorage.setItem(KEY_INSTAGRAM, server); return }
    if (local) await saveInstagram(local)
  } catch (e) { console.warn('[api] 인스타그램 맞추기 실패', e) }
}

/** 인스타그램 아이디 저장. 서버 저장에 실패하면 false (기기에는 남아요). */
export async function saveInstagram(id: string): Promise<boolean> {
  localStorage.setItem(KEY_INSTAGRAM, id)
  if (useMock) return true
  try {
    await request<{ ok: true }>(`/api/snowmen/${session().id}/instagram`, { method: 'PUT', auth: true, body: JSON.stringify({ instagram: id }) })
    return true
  } catch { return false }
}

/** failed: 서버에 저장되지 않음 (보낸 것으로 보여 주면 안 돼요) */
export interface HeartResult { matched: boolean; instagram?: string; failed?: string }

/** 「주인에게 마음 보내기」. 상대도 이미 보냈으면 matched 와 상대 인스타그램 아이디가 와요. */
export async function sendHeart(c: Candidate): Promise<HeartResult> {
  if (useMock) {
    await new Promise((r) => setTimeout(r, 900))
    return { matched: true, instagram: `${c.assistantName === '토토' ? 'toto' : c.assistantName === '모모' ? 'momo' : 'byeol'}_owner.xmas` }
  }
  return sendHeartTo(c.id)
}

async function sendHeartTo(toSnowmanId: string): Promise<HeartResult> {
  try {
    return await request<HeartResult>(`/api/snowmen/${session().id}/hearts`, { method: 'POST', auth: true, body: JSON.stringify({ toSnowmanId }) })
  } catch (e) {
    console.warn('[api] 마음 보내기 실패', toSnowmanId, e)
    return { matched: false, failed: e instanceof Error ? e.message : '마음을 보내지 못했어요' }
  }
}

/** 알림함의 마음 하나: 받은 마음(수락 전), 서로 통한 마음(인스타그램 아이디 있음) */
export interface HeartItem { snowmanId: string; nickname: string; color: SnowColor; matched: boolean; instagram?: string; createdAt: string }
export interface Hearts { received: HeartItem[]; sent: HeartItem[] }

/** 알림함용 받은 마음·보낸 마음. 실패하면 빈 목록 (알림함의 기본 알림은 그대로 보여요). */
export async function getHearts(): Promise<Hearts> {
  if (useMock) return { received: [], sent: [] }
  try { return await request<Hearts>(`/api/snowmen/${session().id}/hearts`, { auth: true }) } catch { return { received: [], sent: [] } }
}

/** 알림 키: 통한 마음 m-{상대 id}, 수락 전 받은 마음 w-{상대 id}. 알림함 항목 id 와 같아요. */
export function heartAlertKeys(h: Hearts): string[] {
  const matched = new Set([...h.received, ...h.sent].filter((x) => x.matched).map((x) => x.snowmanId))
  return [...[...matched].map((id) => `m-${id}`), ...h.received.filter((x) => !x.matched).map((x) => `w-${x.snowmanId}`)]
}

const KEY_HEARTS_SEEN = 'snowman.heartsSeen'

/** 알림함에서 이미 본 알림 키 (이 기기, 내 눈사람 기준) */
export function seenHeartKeys(): Set<string> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY_HEARTS_SEEN) ?? '{}') as Record<string, string[]>
    return new Set(all[localStorage.getItem(KEY_ID) ?? ''] ?? [])
  } catch { return new Set() }
}

export function markHeartsSeen(keys: string[]): void {
  const me = localStorage.getItem(KEY_ID)
  if (!me) return
  try {
    const all = JSON.parse(localStorage.getItem(KEY_HEARTS_SEEN) ?? '{}') as Record<string, string[]>
    all[me] = [...new Set([...(all[me] ?? []), ...keys])]
    localStorage.setItem(KEY_HEARTS_SEEN, JSON.stringify(all))
  } catch { /* 기록 실패는 무시 */ }
}

/** 받은 마음 수락 = 상대에게 마음 돌려주기. 서로 통하면 상대 인스타그램 아이디가 와요. */
export const acceptHeart = (h: HeartItem): Promise<HeartResult> => sendHeartTo(h.snowmanId)
