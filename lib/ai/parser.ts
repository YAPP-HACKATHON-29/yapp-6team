/**
 * LLM 이 준 JSON 을 검증·보정해 계약 모양으로 바꾼다.
 * 고칠 수 없을 만큼 망가진 응답이면 InvalidResponseError 를 던진다 (재시도 후 기본 결과).
 */
import {
  SCENE_ORDER, chemistry as fallbackChemistry, fallbackChat, fallbackChatLine,
  COLOR_REASON, fallbackGreetings, fallbackScene, fallbackSummary, genericDesc, guessColor, safe,
} from './fallbacks.js';
import {
  SNOW_COLORS, visibleOnly,
  type CandidateChat, type ChatLine, type DateResult, type DateSummary,
  type Greetings, type Persona, type Scene, type SceneEvent, type SceneName,
} from './types.js';

export const SCENE_LINE_MAX = 40;
export const CHAT_LINES = 6;

export class InvalidResponseError extends Error {}

type Json = Record<string, unknown>;

// ---------- 3번 ----------

export function parsePersona(n: Json, piiWarnings: string[], profileText = ''): Persona {
  const oneLiner = text(n.oneLiner, 40);
  const interests = list(n.interests, 5, 20);
  if (oneLiner === '' || interests.length === 0) {
    throw new InvalidResponseError('oneLiner 또는 interests 가 비어 있음');
  }
  return {
    oneLiner,
    interests,
    weekend: text(n.weekend, 60),
    talkStyle: text(n.talkStyle, 60),
    likeTopics: list(n.likeTopics, 5, 20),
    avoidTopics: list(n.avoidTopics, 5, 20),
    loveValue: text(n.loveValue, 60),
    notMatch: text(n.notMatch, 60),
    christmasWish: text(n.christmasWish, 60),
    ...colorAndReason(n, profileText),
    hidden: [],
    piiWarnings: [...piiWarnings],
  };
}

export const REASON_MAX = 40;

/**
 * 색이 6색 밖이면 자기소개 단어로 다시 고른다.
 * 이유는 "산타가 본 주인님은" 같은 머리말을 떼고, 그래도 비거나 40자를 넘으면
 * 문장 중간에서 자르지 않고 그 색의 기본 이유를 쓴다.
 */
function colorAndReason(n: Json, profileText: string): Pick<Persona, 'color' | 'reason'> {
  const raw = typeof n.color === 'string' ? n.color.trim().toLowerCase() : '';
  if (!(SNOW_COLORS as readonly string[]).includes(raw)) return guessColor(profileText);
  const color = raw as Persona['color'];
  const reason = cleanReason(n.reason);
  return { color, reason: reason !== '' && Array.from(reason).length <= REASON_MAX ? reason : COLOR_REASON[color] };
}

const REASON_PREFIX = /^["'“‘]?\s*(?:산타가\s*(?:본|보기에)\s*)?(?:우리\s*)?주인님(?:은|는|께서는|께선)?\s*[,:·-]?\s*/;

export function cleanReason(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.trim().replace(REASON_PREFIX, '').replace(/["'”’]\s*$/, '').trim();
}

// ---------- 6번 ----------

export function parseChat(n: Json, me: Persona, partner: Persona): CandidateChat {
  const texts: string[] = [];
  for (const line of arr(n.lines)) {
    const t = text(obj(line).text, 60);
    if (t !== '') texts.push(t);
  }
  if (texts.length < 4) {
    throw new InvalidResponseError(`대화 줄이 너무 적음: ${texts.length}`);
  }

  // 화자는 순서로 강제한다: me, partner 번갈아. 모자라면 기본 대사로 채운다.
  const lines: ChatLine[] = [];
  for (let i = 0; i < CHAT_LINES; i++) {
    const speaker = i % 2 === 0 ? 'me' : 'partner';
    const t = i < texts.length ? texts[i] : fallbackChatLine(i, me, partner).text;
    lines.push({ speaker, text: t });
  }

  const chem = intOr(n.chemistry, fallbackChemistry(visibleOnly(safe(me)), visibleOnly(safe(partner))));
  let comment = text(n.comment, 30);
  if (comment === '') comment = fallbackChat(me, partner).comment;
  return { lines, chemistry: clamp(chem, 0, 100), comment };
}

// ---------- 7번 ----------

export function parseDate(n: Json, a: Persona, b: Persona): DateResult {
  // 장면 이름으로 찾고, 이름이 이상하면 위치로 짝짓는다
  const byName = new Map<SceneName, Json>();
  const unnamed: Json[] = [];
  for (const raw of arr(n.scenes)) {
    const s = obj(raw);
    const name = (typeof s.scene === 'string' ? s.scene : '').trim().toLowerCase() as SceneName;
    if (SCENE_ORDER.includes(name) && !byName.has(name)) byName.set(name, s);
    else unnamed.push(s);
  }

  const scenes: Scene[] = [];
  let valid = 0;
  SCENE_ORDER.forEach((name, i) => {
    let s = byName.get(name);
    if (!s && unnamed.length > 0) s = unnamed.shift();
    const line = s ? text(s.line, SCENE_LINE_MAX) : '';
    if (!s || line === '') {
      scenes.push(fallbackScene(name));
      return;
    }
    valid++;
    let speaker = (typeof s.speaker === 'string' ? s.speaker : '').trim().toLowerCase();
    if (speaker !== 'a' && speaker !== 'b') speaker = i % 2 === 0 ? 'a' : 'b';
    scenes.push({
      scene: name,
      mood: clamp(intOr(s.mood, 0), -2, 2),
      event: event(s.event),
      speaker: speaker as 'a' | 'b',
      line,
      desc: text(s.desc, 30) || genericDesc(name),
    });
  });
  if (valid === 0) throw new InvalidResponseError('쓸 수 있는 장면이 없음');

  const chem = intOr(n.chemistry, fallbackChemistry(visibleOnly(safe(a)), visibleOnly(safe(b))));
  return { chemistry: clamp(chem, 0, 100), scenes, summary: summary(obj(n.summary), scenes) };
}

function summary(n: Json, scenes: Scene[]): DateSummary {
  let heart = list(n.heart, 3, 40);
  let crisis = list(n.crisis, 3, 40);
  // 요약이 비면 장면에서 직접 뽑는다 (장면과 요약이 어긋나지 않도록)
  if (heart.length === 0) heart = linesWithEvent(scenes, '설렘');
  if (crisis.length === 0) crisis = linesWithEvent(scenes, '위기');
  let tip = text(n.tip, 60);
  if (tip === '') tip = fallbackSummary().tip;
  return { heart, crisis, tip };
}

function linesWithEvent(scenes: Scene[], ev: '설렘' | '위기'): string[] {
  return scenes.filter((s) => s.event === ev).slice(0, 2).map((s) => s.line);
}

function event(v: unknown): SceneEvent {
  const e = typeof v === 'string' ? v.trim() : '';
  return e === '설렘' || e === '위기' ? e : null;
}

// ---------- 9번 ----------

export function parseGreetings(n: Json, s: DateSummary): Greetings {
  const a = text(n.a, 100);
  const b = text(n.b, 100);
  if (a === '' && b === '') throw new InvalidResponseError('첫인사가 비어 있음');
  const fb = fallbackGreetings(s);
  return { a: a === '' ? fb.a : a, b: b === '' ? fb.b : b };
}

// ---------- 공통 ----------

/** 문자열이면 다듬고 max 글자로 자른다. 숫자는 문자열로, 그 외는 빈 문자열. */
export function text(v: unknown, max: number): string {
  if (typeof v === 'string') return cut(v.trim(), max);
  if (typeof v === 'number' && Number.isFinite(v)) return cut(String(v), max);
  return '';
}

/** 글자(코드 포인트) 기준으로 자른다. 이모지가 반으로 잘리지 않게. */
export function cut(s: string, max: number): string {
  const chars = Array.from(s);
  return chars.length <= max ? s : chars.slice(0, max).join('').trim();
}

function list(v: unknown, maxItems: number, maxLen: number): string[] {
  const result: string[] = [];
  const add = (t: string) => {
    if (t !== '' && !result.includes(t) && result.length < maxItems) result.push(t);
  };
  if (Array.isArray(v)) {
    for (const item of v) add(text(item, maxLen));
  } else if (typeof v === 'string') {
    // "귤, 보드게임" 처럼 문자열로 오면 쉼표로 나눈다
    for (const part of v.split(/[,，、]/)) add(cut(part.trim(), maxLen));
  }
  return result;
}

function intOr(v: unknown, fallback: number): number {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.round(v);
  if (typeof v === 'string' && v.trim() !== '') {
    const d = Number(v.trim());
    return Number.isFinite(d) ? Math.round(d) : fallback;
  }
  return fallback;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function obj(v: unknown): Json {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {};
}
