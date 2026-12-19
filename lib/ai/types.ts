/**
 * AI 계약에 쓰는 데이터 모양. (Java ai/dto 를 옮긴 것)
 */

/** 눈사람의 성격 요약. hidden 에 든 필드명은 AI 프롬프트에 넣지 않고, 남의 눈사람 조회 시 빈 값으로 응답한다. */
export interface Persona {
  oneLiner: string;
  interests: string[];
  weekend: string;
  talkStyle: string;
  likeTopics: string[];
  avoidTopics: string[];
  loveValue: string;
  notMatch: string;
  christmasWish: string;
  /** 눈사람 색. 프론트 CHARACTERS 와 같은 6색 */
  color: SnowColor;
  /** "산타가 본 주인님": 색을 고른 이유 한 문장 */
  reason: string;
  hidden: string[];
  piiWarnings: string[];
}

export type SnowColor = 'blue' | 'yellow' | 'pink' | 'green' | 'red' | 'purple';
export const SNOW_COLORS: readonly SnowColor[] = ['blue', 'yellow', 'pink', 'green', 'red', 'purple'];

export function toColor(v: unknown): SnowColor {
  const c = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return (SNOW_COLORS as readonly string[]).includes(c) ? (c as SnowColor) : 'red';
}

/** 후보와의 대화 한 줄. speaker 는 "me" 또는 "partner". */
export interface ChatLine {
  speaker: 'me' | 'partner';
  text: string;
}

/** 후보 한 명과 나눈 대화. lines 는 6줄(me/partner 번갈아), chemistry 는 0~100. */
export interface CandidateChat {
  lines: ChatLine[];
  chemistry: number;
  comment: string;
}

/**
 * 데이트 장소. dinner 는 식당 앞(저녁), bungeoppang 은 붕어빵 가게 앞, rink 는 아이스링크,
 * carousel 은 회전목마, bridge 는 전망대·다리 야경. 데이트마다 이 중 5곳을 고른다.
 */
export type SceneName =
  | 'tree' | 'cafe' | 'market' | 'dinner' | 'walk'
  | 'rink' | 'bungeoppang' | 'carousel' | 'bridge';
export type SceneEvent = '설렘' | '위기' | null;

/** 데이트 장면 하나. mood: -2~2, line: 40자 이내, desc: 장면에서 일어난 일 30자 이내 */
export interface Scene {
  scene: SceneName;
  mood: number;
  event: SceneEvent;
  speaker: 'a' | 'b';
  line: string;
  desc: string;
}

/** 데이트 요약: 설렘 포인트, 위기 포인트, 실제 데이트 팁. */
export interface DateSummary {
  heart: string[];
  crisis: string[];
  tip: string;
}

/**
 * 데이트의 위기 장면 상세. 데이트마다 정확히 1개.
 * scene 은 scenes 중 event 가 "위기"인 장면과 같다.
 */
export interface Crisis {
  scene: SceneName;
  /** 근거: 두 사람의 프로필 중 어떤 차이에서 위기가 생겼는지 */
  cause: string;
  /** a 의 대처 대사 */
  a: string;
  /** b 의 대처 대사 */
  b: string;
  /** 위기를 어떻게 넘겼는지 */
  result: string;
}

/**
 * 데이트 시뮬레이션 결과. scenes 는 서로 다른 장소 정확히 5개 (첫 장면 tree, 마지막은 walk 나 bridge 가 기본)이고,
 * 그중 정확히 1개가 "위기" 장면이다. crisis 는 그 위기의 근거와 두 사람의 대처.
 */
export interface DateResult {
  chemistry: number;
  scenes: Scene[];
  crisis: Crisis;
  /** 각 눈사람이 자기 주인에게 전하는 판단 (1인칭): 좋았던 점, 걱정되는 점, 만나 볼 만한지 */
  verdict: Verdict;
  summary: DateSummary;
}

/** a 는 a 의 눈사람이 a 의 주인에게, b 는 b 의 눈사람이 b 의 주인에게 하는 말. */
export interface Verdict {
  a: string;
  b: string;
}

/** 두 주인에게 보여 줄 첫인사 초안. */
export interface Greetings {
  a: string;
  b: string;
}

type StringField = 'oneLiner' | 'weekend' | 'talkStyle' | 'loveValue' | 'notMatch' | 'christmasWish';
type ListField = 'interests' | 'likeTopics' | 'avoidTopics';
export type PersonaField = StringField | ListField;

/** 숨길 수 있는 필드 이름 (hidden 에 들어갈 수 있는 값). */
export const PERSONA_FIELDS: readonly PersonaField[] = [
  'oneLiner', 'interests', 'weekend', 'talkStyle', 'likeTopics',
  'avoidTopics', 'loveValue', 'notMatch', 'christmasWish',
];

const STRING_FIELDS: readonly StringField[] = ['oneLiner', 'weekend', 'talkStyle', 'loveValue', 'notMatch', 'christmasWish'];
const LIST_FIELDS: readonly ListField[] = ['interests', 'likeTopics', 'avoidTopics'];

export function emptyPersona(): Persona {
  return toPersona({});
}

/** DB 에서 읽은 JSON 등 모양이 불확실한 값을 빈 칸 없는 Persona 로 만든다. */
export function toPersona(value: unknown): Persona {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === 'string' ? x : '');
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : []);
  return {
    oneLiner: str(v.oneLiner),
    interests: list(v.interests),
    weekend: str(v.weekend),
    talkStyle: str(v.talkStyle),
    likeTopics: list(v.likeTopics),
    avoidTopics: list(v.avoidTopics),
    loveValue: str(v.loveValue),
    notMatch: str(v.notMatch),
    christmasWish: str(v.christmasWish),
    color: toColor(v.color),
    reason: str(v.reason),
    hidden: list(v.hidden),
    piiWarnings: list(v.piiWarnings),
  };
}

/** hidden 에 든 필드를 빈 값으로 바꾼 사본. AI 프롬프트와 남의 눈사람 조회에 쓴다. */
export function visibleOnly(persona: Persona): Persona {
  const p = toPersona(persona);
  const out: Persona = { ...p, interests: [...p.interests], likeTopics: [...p.likeTopics], avoidTopics: [...p.avoidTopics] };
  for (const f of STRING_FIELDS) if (p.hidden.includes(f)) out[f] = '';
  for (const f of LIST_FIELDS) if (p.hidden.includes(f)) out[f] = [];
  return out;
}

/** 후보 일괄 평가의 입력 하나. key 는 호출한 쪽이 결과를 짝짓는 데 쓰는 값 (AI 에는 보내지 않는다). */
export interface RankInput {
  key: string;
  persona: Persona;
}

/** 후보 일괄 평가 결과 하나. score 0~100, reason 은 둘의 공통점이나 부딪치는 점 한 줄. */
export interface RankedCandidate {
  key: string;
  score: number;
  reason: string;
  /** AI 가 매긴 점수가 섞였는지 (false 면 규칙 점수만) */
  byAi: boolean;
}
