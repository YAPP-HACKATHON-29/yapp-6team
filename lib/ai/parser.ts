/**
 * LLM 이 준 JSON 을 검증·보정해 계약 모양으로 바꾼다.
 * 고칠 수 없을 만큼 망가진 응답이면 InvalidResponseError 를 던진다 (재시도 후 기본 결과).
 */
import {
  DATE_SCENES, ENDING_SCENES, SCENE_NAMES, chemistry as fallbackChemistry, fallbackVerdict, ruleReason, spareScene, fallbackChat, fallbackChatLine,
  COLOR_REASON, fallbackGreetings, fallbackScene, fallbackSummary, genericDesc, guessColor, safe,
} from './fallbacks.js';
import {
  SNOW_COLORS, visibleOnly,
  type CandidateChat, type ChatLine, type Crisis, type DateResult, type DateSummary,
  type Greetings, type Persona, type RankedCandidate, type Scene, type SceneEvent, type SceneName,
} from './types.js';

export const SCENE_LINE_MAX = 40;
export const CHAT_LINE_MAX = 45;
export const GREETING_MAX = 80;
export const VERDICT_MAX = 80;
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
    const t = text(obj(line).text, CHAT_LINE_MAX);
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

  // 최종 케미 = AI 70% + 규칙 30% (AI 점수가 없으면 규칙 점수만)
  const rule = fallbackChemistry(visibleOnly(safe(me)), visibleOnly(safe(partner)));
  const ai = aiScore(n);
  const chem = ai < 0 ? rule : Math.round(ai * 0.7 + rule * 0.3);
  console.info(`[ai] chat 케미: AI ${ai < 0 ? '없음' : ai} x0.7 + 규칙 ${rule} x0.3 = ${chem}`);
  let comment = text(n.comment, 30);
  if (comment === '') comment = fallbackChat(me, partner).comment;
  return { lines, chemistry: clamp(chem, 0, 100), comment };
}

// ---------- 7번 ----------

export function parseDate(n: Json, a: Persona, b: Persona): DateResult {
  // AI 가 고른 장소를 순서대로 쓴다. 이름이 이상하거나 겹치면 아직 안 쓴 장소로 바꾼다
  const used = new Set<SceneName>();
  let slots: { name: SceneName; s?: Json }[] = [];
  for (const raw of arr(n.scenes)) {
    if (slots.length >= SCENE_NAMES.length) break;
    const s = obj(raw);
    let name = sceneName(s.scene);
    if (!name || used.has(name)) name = spareScene(used);
    used.add(name);
    slots.push({ name, s });
  }
  // 많으면 앞 장면들과 마지막(마무리) 장면을 남긴다
  if (slots.length > DATE_SCENES) slots = [...slots.slice(0, DATE_SCENES - 1), slots[slots.length - 1]];
  // 모자라면 기본 장면으로 채운다. 마지막이 마무리 장소면 그 앞에 끼운다
  while (slots.length < DATE_SCENES) {
    const name = spareScene(used);
    used.add(name);
    const last = slots[slots.length - 1];
    if (last && ENDING_SCENES.includes(last.name)) slots.splice(slots.length - 1, 0, { name });
    else slots.push({ name });
  }

  const parsed: Scene[] = [];
  const filled: boolean[] = [];
  let valid = 0;
  slots.forEach(({ name, s }, i) => {
    const line = s ? text(s.line, SCENE_LINE_MAX) : '';
    if (!s || line === '') {
      parsed.push(fallbackScene(name));
      filled.push(true);
      return;
    }
    valid++;
    filled.push(false);
    let speaker = (typeof s.speaker === 'string' ? s.speaker : '').trim().toLowerCase();
    if (speaker !== 'a' && speaker !== 'b') speaker = i % 2 === 0 ? 'a' : 'b';
    parsed.push({
      scene: name,
      mood: clamp(intOr(s.mood, 0), -2, 2),
      event: event(s.event),
      speaker: speaker as 'a' | 'b',
      line,
      desc: text(s.desc, 30) || genericDesc(name),
    });
  });
  if (valid === 0) throw new InvalidResponseError('쓸 수 있는 장면이 없음');

  const crisis = parseCrisis(obj(n.crisis), parsed);
  const scenes = withSingleCrisis(parsed, filled, crisis);

  // 최종 케미 = AI 60% + 규칙 20% + 장면 기분 20% (장면 분위기와 점수가 어긋나지 않도록)
  const rule = fallbackChemistry(visibleOnly(safe(a)), visibleOnly(safe(b)));
  const moodSum = scenes.reduce((sum, s) => sum + s.mood, 0);
  const moodScore = clamp(50 + moodSum * 5, 0, 100);
  const ai = aiScore(n);
  const chem = ai < 0
    ? Math.round(rule * 0.6 + moodScore * 0.4)
    : Math.round(ai * 0.6 + rule * 0.2 + moodScore * 0.2);
  console.info(`[ai] date 케미: AI ${ai < 0 ? '없음' : ai} x0.6 + 규칙 ${rule} x0.2 + 기분 ${moodScore}(합 ${moodSum}) x0.2 = ${chem}`);
  const finalChem = clamp(chem, 0, 100);
  // 판단은 빠져도 재요청하지 않고 점수에 맞는 기본 문장으로 채운다
  const v = obj(n.verdict);
  const fv = fallbackVerdict(finalChem);
  const verdict = { a: text(v.a, VERDICT_MAX) || fv.a, b: text(v.b, VERDICT_MAX) || fv.b };
  return { chemistry: finalChem, scenes, crisis, verdict, summary: summary(obj(n.summary), scenes, crisis) };
}

/** 위기 상세. 근거와 두 사람의 대처가 모두 있어야 한다 (없으면 재요청). */
function parseCrisis(n: Json, scenes: Scene[]): Crisis {
  const cause = text(n.cause, 60);
  const a = text(n.a, SCENE_LINE_MAX);
  const b = text(n.b, SCENE_LINE_MAX);
  if (cause === '' || a === '' || b === '') {
    throw new InvalidResponseError('위기의 근거나 대처가 없음');
  }
  // 위기 장소가 이번 데이트에 없으면 event 가 "위기"인 첫 장면, 그것도 없으면 가운데 장면
  let scene = sceneName(n.scene);
  if (!scene || !scenes.some((s) => s.scene === scene)) {
    scene = scenes.find((s) => s.event === '위기')?.scene ?? scenes[Math.floor(scenes.length / 2)].scene;
  }
  const result = text(n.result, SCENE_LINE_MAX) || '서로 한발씩 양보하며 넘김';
  return { scene, cause, a, b, result };
}

/** 위기 장면을 정확히 1개로 맞춘다: crisis.scene 은 위기(mood 음수), 나머지 장면의 "위기" 표시는 지운다. */
function withSingleCrisis(scenes: Scene[], filled: boolean[], crisis: Crisis): Scene[] {
  return scenes.map((s, i) => {
    if (s.scene === crisis.scene) {
      // 기본 장면으로 채운 자리가 위기로 지정되면 기본 대사가 위기와 어긋나므로 a 의 대처 대사로 바꾼다
      return filled[i]
        ? { ...s, mood: Math.min(s.mood, -1), event: '위기', speaker: 'a', line: crisis.a, desc: genericDesc(s.scene) }
        : { ...s, mood: Math.min(s.mood, -1), event: '위기' };
    }
    return s.event === '위기' ? { ...s, event: null } : s;
  });
}

function summary(n: Json, scenes: Scene[], crisis: Crisis): DateSummary {
  let heart = list(n.heart, 3, 40);
  let crisisPoints = list(n.crisis, 2, 40);
  // 요약이 비면 장면과 위기 상세에서 직접 뽑는다 (장면과 요약이 어긋나지 않도록)
  if (heart.length === 0) heart = linesWithEvent(scenes, '설렘');
  if (crisisPoints.length === 0) crisisPoints = [cut(crisis.cause, 40)];
  let tip = text(n.tip, 60);
  if (tip === '') tip = fallbackSummary().tip;
  return { heart, crisis: crisisPoints, tip };
}

function linesWithEvent(scenes: Scene[], ev: '설렘' | '위기'): string[] {
  return scenes.filter((s) => s.event === ev).slice(0, 2).map((s) => s.line);
}

function sceneName(v: unknown): SceneName | null {
  const name = (typeof v === 'string' ? v : '').trim().toLowerCase();
  return (SCENE_NAMES as string[]).includes(name) ? (name as SceneName) : null;
}

function event(v: unknown): SceneEvent {
  const e = typeof v === 'string' ? v.trim() : '';
  return e === '설렘' || e === '위기' ? e : null;
}

// ---------- 9번 ----------

export function parseGreetings(n: Json, s: DateSummary): Greetings {
  const a = text(n.a, GREETING_MAX);
  const b = text(n.b, GREETING_MAX);
  if (a === '' && b === '') throw new InvalidResponseError('첫인사가 비어 있음');
  const fb = fallbackGreetings(s);
  return { a: a === '' ? fb.a : a, b: b === '' ? fb.b : b };
}

// ---------- 6번: 후보 일괄 평가 ----------

/**
 * labeled 는 AI 에 보낸 이름표(c1..)와 원래 key. 결과는 labeled 순서대로.
 * 최종 점수 = AI 70% + 규칙 30%. AI 가 빠뜨린 후보는 규칙 점수만.
 * 절반도 못 받으면 재요청한다.
 */
export function parseRank(n: Json, me: Persona, labeled: { id: string; key: string; persona: Persona }[]): RankedCandidate[] {
  const byId = new Map<string, Json>();
  for (const raw of arr(n.ranks)) {
    const r = obj(raw);
    const id = (typeof r.id === 'string' ? r.id : '').trim().toLowerCase();
    if (id !== '' && !byId.has(id)) byId.set(id, r);
  }
  const m = visibleOnly(safe(me));
  let got = 0;
  const result = labeled.map(({ id, key, persona }) => {
    const p = visibleOnly(safe(persona));
    const rule = fallbackChemistry(m, p);
    const r = byId.get(id);
    const ai = r ? intOr(r.score, -1) : -1;
    if (ai < 0) return { key, score: rule, reason: ruleReason(m, p), byAi: false };
    got++;
    return {
      key,
      score: clamp(Math.round(clamp(ai, 0, 100) * 0.7 + rule * 0.3), 0, 100),
      reason: text(r!.reason, 24) || ruleReason(m, p),
      byAi: true,
    };
  });
  if (got * 2 < labeled.length) throw new InvalidResponseError(`평가 받은 후보가 너무 적음 (${got}/${labeled.length})`);
  return result;
}

// ---------- 공통 ----------

/** AI 가 매긴 세부 점수 합 (0~100). scores 가 없으면 chemistry 값, 둘 다 없으면 -1. */
export function aiScore(n: Json): number {
  const s = obj(n.scores);
  const interest = intOr(s.interest, -1);
  const value = intOr(s.value, -1);
  const vibe = intOr(s.vibe, -1);
  if (interest >= 0 && value >= 0 && vibe >= 0) {
    return clamp(interest, 0, 40) + clamp(value, 0, 30) + clamp(vibe, 0, 30);
  }
  const chem = intOr(n.chemistry, -1);
  return chem < 0 ? -1 : clamp(chem, 0, 100);
}

/** 문자열이면 다듬고 max 글자로 자른다. 숫자는 문자열로, 그 외는 빈 문자열. */
export function text(v: unknown, max: number): string {
  if (typeof v === 'string') return cut(v.trim(), max);
  if (typeof v === 'number' && Number.isFinite(v)) return cut(String(v), max);
  return '';
}

/**
 * 글자(코드 포인트) 기준으로 자른다. 이모지가 반으로 잘리지 않게.
 * 가능하면 띄어쓰기나 문장 부호에서 끊어 말이 중간에 잘리지 않게 한다 (앞 60% 안쪽까지만 물러남).
 */
export function cut(s: string, max: number): string {
  const chars = Array.from(s);
  if (chars.length <= max) return s;
  const head = chars.slice(0, max);
  for (let i = head.length - 1; i >= 0; i--) {
    const c = head[i];
    if (c === ' ' || c === '.' || c === ',' || c === '!' || c === '?' || c === '~') {
      const boundary = c === ' ' ? i : i + 1;
      if (boundary >= head.length * 0.6) return head.slice(0, boundary).join('').trim();
      break;
    }
  }
  return head.join('').trim();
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
