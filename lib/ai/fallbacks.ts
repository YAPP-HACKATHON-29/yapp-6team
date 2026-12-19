/**
 * AI 키가 없거나 호출·파싱이 실패했을 때 돌려주는 기본 결과.
 * 시연이 끊기지 않는 것이 목적이라 예외를 던지지 않는다.
 */
import {
  emptyPersona, visibleOnly,
  type CandidateChat, type ChatLine, type Crisis, type DateResult, type DateSummary,
  type Greetings, type Persona, type Scene, type SceneName, type SnowColor,
} from './types.js';

export const SCENE_ORDER: readonly SceneName[] = ['tree', 'cafe', 'market', 'dinner', 'walk'];

// ---------- 3번 ----------

/** 색마다 기본 이유 ("산타가 본 주인님"). AI 이유가 비거나 너무 길 때도 쓴다. */
export const COLOR_REASON: Record<SnowColor, string> = {
  purple: '유머 코드가 확실하고 취향이 독특한 편이에요.',
  blue: '결정이 빠르고 돌려 말하지 않는 편이에요.',
  yellow: '새로운 걸 좋아하고 사람을 만나며 힘을 얻는 편이에요.',
  pink: '깊은 대화를 좋아하고 상대를 먼저 배려하는 편이에요.',
  green: '약속을 잘 지키고 안정적인 관계를 원하는 편이에요.',
  red: '이것저것 두루 잘 맞는 다정한 편이에요.',
};

/** AI 없이 자기소개 단어로 눈사람 색을 고른다 (프론트 mock 의 규칙과 같음). */
export function guessColor(text: string): { color: SnowColor; reason: string } {
  const pick = (color: SnowColor) => ({ color, reason: COLOR_REASON[color] });
  const has = (...w: string[]) => w.some((x) => text.includes(x));
  if (has('덕질', '엉뚱', '드립', '유머', '방탈출')) return pick('purple');
  const out = has('친구', '사람 만나', '여행', '파티', '활발', '모임');
  const straight = has('직설', '솔직', '빠르게', '즉흥', '돌려 말');
  const careful = has('배려', '공감', '조용', '깊은', '천천히', '낯');
  if (out && straight) return pick('blue');
  if (out) return pick('yellow');
  if (careful) return pick('pink');
  if (has('약속', '계획', '루틴', '안정')) return pick('green');
  return pick('red');
}

export function fallbackPersona(piiWarnings: string[], profileText = ''): Persona {
  const { color, reason } = guessColor(profileText);
  return {
    oneLiner: '크리스마스를 기다리는 눈사람',
    interests: ['겨울', '맛집', '산책'],
    weekend: '집에서 쉬다가 가끔 산책',
    talkStyle: '다정하고 차분한 말투',
    likeTopics: ['음식', '여행'],
    avoidTopics: [],
    loveValue: '서로를 배려하는 것',
    notMatch: '약속을 자주 어기는 사람',
    christmasWish: '따뜻한 데서 케이크 먹기',
    color,
    reason,
    hidden: [],
    piiWarnings: [...piiWarnings],
  };
}

// ---------- 6번 ----------

export function fallbackChat(me: Persona | null | undefined, partner: Persona | null | undefined): CandidateChat {
  const m = visibleOnly(safe(me));
  const p = visibleOnly(safe(partner));
  const partnerLike = first(p.interests, '겨울');
  const myLike = first(m.interests, '맛집 탐방');
  const wish = p.christmasWish.trim() === '' ? '따뜻한 데서 케이크 먹기' : p.christmasWish;

  const lines: ChatLine[] = [
    { speaker: 'me', text: `안녕하세요! 혹시 ${partnerLike} 좋아하세요?` },
    { speaker: 'partner', text: '네 완전요! 요즘 제일 빠져 있어요' },
    { speaker: 'me', text: `저는 요즘 ${myLike} 생각만 해요` },
    { speaker: 'partner', text: `오 ${myLike}! 저도 궁금했어요` },
    { speaker: 'me', text: '크리스마스엔 뭐 하고 싶으세요?' },
    { speaker: 'partner', text: `${wish}! 같이 하면 좋겠네요` },
  ];

  const common = shared(m, p);
  const comment = common.length === 0 ? '서로 궁금한 게 많은 사이' : `${common[0]} 얘기로 금방 친해짐`;
  return { lines, chemistry: chemistry(m, p), comment };
}

export function fallbackChatLine(index: number, me: Persona, partner: Persona): ChatLine {
  const lines = fallbackChat(me, partner).lines;
  return lines[((index % lines.length) + lines.length) % lines.length];
}

// ---------- 7번 ----------

export function fallbackDate(a: Persona | null | undefined, b: Persona | null | undefined): DateResult {
  return {
    chemistry: chemistry(visibleOnly(safe(a)), visibleOnly(safe(b))),
    scenes: SCENE_ORDER.map(fallbackScene),
    crisis: fallbackCrisis(),
    summary: fallbackSummary(),
  };
}

/** 기본 위기 상세. fallbackScene('cafe') 의 민트초코 위기와 짝이 맞는다. */
export function fallbackCrisis(): Crisis {
  return {
    scene: 'cafe',
    cause: '카페 메뉴 앞에서 민트초코 취향이 정반대로 갈림',
    a: '민트초코는 치약 맛 아니에요...?',
    b: '한 입만 먹어 봐요, 생각이 바뀔걸요?',
    result: '각자 메뉴 시키고 한 입씩 바꿔 먹기로 함',
  };
}

/** 빠진 장면을 채울 기본 장면. */
export function fallbackScene(name: SceneName): Scene {
  switch (name) {
    case 'tree': return { scene: 'tree', mood: 1, event: '설렘', speaker: 'b', line: '어? 목도리 색 같네요', desc: '트리 앞에서 같은 색 목도리를 발견했어요' };
    case 'cafe': return { scene: 'cafe', mood: -1, event: '위기', speaker: 'a', line: '민트초코는 치약 맛인데...', desc: '카페에서 민트초코 논쟁이 붙었어요' };
    case 'market': return { scene: 'market', mood: 2, event: '설렘', speaker: 'b', line: '이 오너먼트 당신 닮았어요', desc: '마켓에서 서로 오너먼트를 골라 줬어요' };
    case 'dinner': return { scene: 'dinner', mood: 0, event: null, speaker: 'a', line: '더치페이 할까요?', desc: '따뜻한 저녁을 먹으며 수다를 떨었어요' };
    default: return { scene: 'walk', mood: 2, event: '설렘', speaker: 'b', line: '다음엔 주인들이 와도 될 것 같아요', desc: '눈 내리는 길을 나란히 걸었어요' };
  }
}

/** AI 가 desc 를 빠뜨렸을 때 쓰는, 대사와 어긋나지 않는 일반 문장. */
export function genericDesc(name: SceneName): string {
  switch (name) {
    case 'tree': return '크리스마스트리 앞에서 처음 만났어요';
    case 'cafe': return '카페에서 따뜻한 음료를 골랐어요';
    case 'market': return '크리스마스 마켓을 함께 구경했어요';
    case 'dinner': return '저녁을 먹으며 이야기를 나눴어요';
    default: return '눈 내리는 길을 함께 걸었어요';
  }
}

export function fallbackSummary(): DateSummary {
  return {
    heart: ['트리 앞에서 같은 목도리 색', '마켓에서 오너먼트 선물'],
    crisis: ['카페에서 민트초코 논쟁'],
    tip: '첫 데이트는 카페 메뉴를 각자 고르세요',
  };
}

// ---------- 9번 ----------

export function fallbackGreetings(summary: DateSummary | null | undefined): Greetings {
  const heart = summary && summary.heart.length > 0 ? summary.heart[0] : '데이트';
  return {
    a: `눈사람들 데이트 얘기 들었어요! ${heart} 얘기에 저도 설렜어요`,
    b: `안녕하세요! ${heart} 얘기 듣고 꼭 만나 보고 싶었어요`,
  };
}

// ---------- 공통 ----------

/**
 * 규칙 기반 케미 (40~95). 같은 두 사람이면 항상 같은 값이고, A·B 순서를 바꿔도 같다.
 * 60 + 겹치는 관심사·주제 x 8 - 한쪽이 피하는 주제를 상대가 좋아하면 x 8 + 0~9 고정값
 */
export function chemistry(a: Persona, b: Persona): number {
  // shared(a, b) 는 a 쪽 항목 기준이라 방향마다 개수가 다를 수 있다 → 큰 쪽을 써서 순서와 무관하게
  const sharedCount = Math.max(shared(a, b).length, shared(b, a).length);
  const conflicts = conflictCount(a, b) + conflictCount(b, a);
  const pairKey = a.oneLiner <= b.oneLiner ? `${a.oneLiner}|${b.oneLiner}` : `${b.oneLiner}|${a.oneLiner}`;
  const score = 60 + sharedCount * 8 - conflicts * 8 + floorMod(javaHash(pairKey), 10);
  return Math.max(40, Math.min(95, score));
}

/** a 의 관심사·주제 중 b 와 겹치는 것. "디저트"와 "디저트 이야기"처럼 한쪽이 다른 쪽을 포함해도 겹친 것으로 본다. */
function shared(a: Persona, b: Persona): string[] {
  const theirs = [...b.interests, ...b.likeTopics];
  const result: string[] = [];
  for (const mine of [...a.interests, ...a.likeTopics]) {
    if (theirs.some((t) => similar(mine, t)) && !result.includes(mine)) result.push(mine);
  }
  return result;
}

/** from 이 피하는 주제를 to 가 좋아하는 개수. */
function conflictCount(from: Persona, to: Persona): number {
  const likes = [...to.interests, ...to.likeTopics];
  return from.avoidTopics.filter((avoid) => likes.some((like) => similar(avoid, like))).length;
}

function similar(x: string, y: string): boolean {
  const a = normalizeTopic(x);
  const b = normalizeTopic(y);
  if (a.length < 2 || b.length < 2) return a !== '' && a === b;
  return a.includes(b) || b.includes(a);
}

function normalizeTopic(s: string): string {
  return s.replace(/\s+/g, '').replace(/이야기|얘기/g, '').toLowerCase();
}

function first(list: string[], fallback: string): string {
  return list.length === 0 || !list[0] || list[0].trim() === '' ? fallback : list[0];
}

export function safe(p: Persona | null | undefined): Persona {
  return p ?? emptyPersona();
}

/** Java String.hashCode 와 같은 값 (Java 버전과 같은 케미 점수를 내기 위해). */
function javaHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

function floorMod(x: number, m: number): number {
  return ((x % m) + m) % m;
}
