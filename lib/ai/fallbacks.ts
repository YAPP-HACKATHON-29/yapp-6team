/**
 * AI 키가 없거나 호출·파싱이 실패했을 때 돌려주는 기본 결과.
 * 시연이 끊기지 않는 것이 목적이라 예외를 던지지 않는다.
 */
import {
  emptyPersona, visibleOnly,
  type CandidateChat, type ChatLine, type Crisis, type DateResult, type DateSummary,
  type Greetings, type Persona, type RankInput, type RankedCandidate, type Scene, type SceneName, type SnowColor, type Verdict,
} from './types.js';

/** 데이트 한 번의 장면 수. */
export const DATE_SCENES = 5;

/** 고를 수 있는 모든 장소와 프롬프트에 쓰는 한국어 이름. */
export const SCENE_PLACES: Record<SceneName, string> = {
  tree: '트리 앞',
  cafe: '카페',
  market: '크리스마스 마켓',
  dinner: '식당 앞(저녁)',
  walk: '눈길 산책',
  rink: '아이스링크',
  bungeoppang: '붕어빵 가게 앞',
  carousel: '회전목마',
  bridge: '전망대·다리 야경',
};
export const SCENE_NAMES = Object.keys(SCENE_PLACES) as SceneName[];
/** 마지막 장면으로 어울리는 장소. */
export const ENDING_SCENES: readonly SceneName[] = ['walk', 'bridge'];
/** AI 결과에 장면이 모자랄 때 채우는 순서. */
const FILL_ORDER: readonly SceneName[] = ['market', 'cafe', 'carousel', 'bungeoppang', 'dinner', 'rink', 'walk', 'bridge', 'tree'];

/** 기본 코스 (예전 고정 순서). */
export const SCENE_ORDER: readonly SceneName[] = ['tree', 'cafe', 'market', 'dinner', 'walk'];

/** AI 장면 목록에서 빈 자리를 채울 장소: 아직 안 쓴 장소를 FILL_ORDER 순으로. */
export function spareScene(used: ReadonlySet<SceneName>): SceneName {
  return FILL_ORDER.find((x) => !used.has(x)) ?? 'market';
}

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

  // 두 눈사람은 비서라서 자기 이야기가 아니라 주인 이야기를 한다
  const lines: ChatLine[] = [
    { speaker: 'me', text: `안녕하세요! 그쪽 주인님도 ${partnerLike} 좋아하세요?` },
    { speaker: 'partner', text: '네! 우리 주인님 요즘 제일 빠져 있어요' },
    { speaker: 'me', text: `우리 주인님은 요즘 ${myLike} 얘기만 해요` },
    { speaker: 'partner', text: `오 ${myLike}! 우리 주인님도 궁금해할 것 같아요` },
    { speaker: 'me', text: '그쪽 주인님은 크리스마스에 뭐 하고 싶어 하세요?' },
    { speaker: 'partner', text: `${quoteWish(wish)} 두 분 잘 맞겠어요` },
  ];

  const common = shared(m, p);
  const comment = common.length === 0 ? '서로 궁금한 게 많은 사이' : `${common[0]} 얘기로 금방 친해짐`;
  return { lines, chemistry: chemistry(m, p), comment };
}

/** 소원을 전하는 말. 소원이 명사형이든 문장이든 어색하지 않게 따옴표로 감싼다. */
function quoteWish(wish: string): string {
  return `"${wish.trim().replace(/[.!~]+$/, '')}"래요!`;
}

export function fallbackChatLine(index: number, me: Persona, partner: Persona): ChatLine {
  const lines = fallbackChat(me, partner).lines;
  return lines[((index % lines.length) + lines.length) % lines.length];
}

// ---------- 7번 ----------

interface Course {
  scenes: SceneName[];
  crisis: Crisis;
  summary: DateSummary;
}

/** 기본 결과 코스. 커플마다 하나를 고정으로 고른다. 위기 장면은 crisisScene() 으로 만든다. */
const COURSES: Course[] = [
  {
    scenes: ['tree', 'cafe', 'market', 'dinner', 'walk'],
    crisis: {
      scene: 'cafe',
      cause: '카페 메뉴 앞에서 민트초코 취향이 정반대로 갈림',
      a: '민트초코는 치약 맛 아니에요...?',
      b: '한 입만 먹어 봐요, 생각이 바뀔걸요?',
      result: '각자 메뉴 시키고 한 입씩 바꿔 먹기로 함',
    },
    summary: {
      heart: ['트리 앞에서 같은 목도리 색', '마켓에서 오너먼트 선물'],
      crisis: ['카페에서 민트초코 논쟁'],
      tip: '첫 데이트는 카페 메뉴를 각자 고르세요',
    },
  },
  {
    scenes: ['tree', 'rink', 'carousel', 'dinner', 'walk'],
    crisis: {
      scene: 'rink',
      cause: '한 명은 씽씽 달리고 싶고 한 명은 천천히 돌고 싶음',
      a: '한 바퀴만 전력으로 돌고 올게요!',
      b: '저는 난간이랑 친해지는 중이에요...',
      result: '한 바퀴씩 각자 속도로 돌고 중간에 만나기로 함',
    },
    summary: {
      heart: ['트리 앞에서 같은 목도리 색', '회전목마 나란히 타기'],
      crisis: ['아이스링크 속도 차이'],
      tip: '스케이트장에선 서로 원하는 속도부터 물어보세요',
    },
  },
  {
    scenes: ['tree', 'market', 'bungeoppang', 'carousel', 'bridge'],
    crisis: {
      scene: 'bungeoppang',
      cause: '붕어빵 앞에서 팥파와 슈크림파로 갈림',
      a: '붕어빵은 팥이 근본이에요, 양보 못 해요',
      b: '슈크림 한 입이면 생각 바뀔걸요?',
      result: '반반 사서 머리랑 꼬리 바꿔 먹기로 함',
    },
    summary: {
      heart: ['마켓에서 오너먼트 선물', '다리 위 야경 감상'],
      crisis: ['붕어빵 팥 vs 슈크림 논쟁'],
      tip: '붕어빵은 반반으로 사면 평화로워요',
    },
  },
];

export function fallbackDate(a: Persona | null | undefined, b: Persona | null | undefined): DateResult {
  const pa = visibleOnly(safe(a));
  const pb = visibleOnly(safe(b));
  const course = COURSES[floorMod(javaHash(pairKey(pa, pb)), COURSES.length)];
  return {
    chemistry: chemistry(pa, pb),
    scenes: course.scenes.map((name) => (name === course.crisis.scene ? crisisScene(name) : fallbackScene(name))),
    crisis: { ...course.crisis },
    verdict: fallbackVerdict(chemistry(pa, pb)),
    summary: { heart: [...course.summary.heart], crisis: [...course.summary.crisis], tip: course.summary.tip },
  };
}

/** AI 가 판단을 빠뜨렸을 때 케미 점수에 맞춰 쓰는 기본 판단. */
export function fallbackVerdict(chem: number): Verdict {
  if (chem >= 75) {
    return {
      a: '위기도 웃으면서 넘겼어요. 대화가 끊기지 않아서 주인님이랑도 잘 맞을 것 같아요!',
      b: '취향 차이는 있었지만 먼저 맞춰 주는 모습이 좋았어요. 꼭 만나 보세요!',
    };
  }
  if (chem >= 60) {
    return {
      a: '같이 웃은 순간이 많았어요. 다만 취향 차이는 미리 얘기해 두면 좋겠어요.',
      b: '설렌 장면도 있었고 위기도 무난했어요. 한 번 만나 볼 만해요!',
    };
  }
  return {
    a: '착한 사람이지만 취향이 꽤 달랐어요. 주인님이 맞춰 줄 수 있을지 생각해 보세요.',
    b: '어색한 순간이 조금 있었어요. 그래도 대화해 보면 또 다를 수 있어요.',
  };
}

/** 기본 위기 상세 (첫 코스의 민트초코 위기). */
export function fallbackCrisis(): Crisis {
  return { ...COURSES[0].crisis };
}

/** 기본 코스의 위기 장면. */
function crisisScene(name: SceneName): Scene {
  switch (name) {
    case 'rink': return { scene: 'rink', mood: -1, event: '위기', speaker: 'a', line: '저 먼저 한 바퀴 돌고 올게요!', desc: '아이스링크에서 속도 차이로 티격태격했어요' };
    case 'bungeoppang': return { scene: 'bungeoppang', mood: -1, event: '위기', speaker: 'a', line: '붕어빵은 무조건 팥이죠!', desc: '붕어빵 팥 vs 슈크림 논쟁이 붙었어요' };
    default: return { scene: 'cafe', mood: -1, event: '위기', speaker: 'a', line: '민트초코는 치약 맛인데...', desc: '카페에서 민트초코 논쟁이 붙었어요' };
  }
}

/** 빠진 장면을 채울 기본 장면 (위기가 아닌 장면). */
export function fallbackScene(name: SceneName): Scene {
  switch (name) {
    case 'tree': return { scene: 'tree', mood: 1, event: '설렘', speaker: 'b', line: '어? 목도리 색 같네요', desc: '트리 앞에서 같은 색 목도리를 발견했어요' };
    case 'cafe': return { scene: 'cafe', mood: 0, event: null, speaker: 'a', line: '저는 뱅쇼요, 그쪽은요?', desc: '카페에서 따뜻한 음료를 골랐어요' };
    case 'market': return { scene: 'market', mood: 2, event: '설렘', speaker: 'b', line: '이 오너먼트 당신 닮았어요', desc: '마켓에서 서로 오너먼트를 골라 줬어요' };
    case 'dinner': return { scene: 'dinner', mood: 0, event: null, speaker: 'a', line: '더치페이 할까요?', desc: '식당 앞에서 메뉴판을 같이 봤어요' };
    case 'rink': return { scene: 'rink', mood: 1, event: '설렘', speaker: 'b', line: '우리 둘 다 난간파네요?', desc: '아이스링크를 난간 잡고 같이 돌았어요' };
    case 'bungeoppang': return { scene: 'bungeoppang', mood: 1, event: '설렘', speaker: 'a', line: '마지막 하나는 반 나눠요', desc: '붕어빵을 하나씩 나눠 먹었어요' };
    case 'carousel': return { scene: 'carousel', mood: 1, event: '설렘', speaker: 'b', line: '저 하얀 말 타고 싶었어요!', desc: '회전목마를 나란히 탔어요' };
    case 'bridge': return { scene: 'bridge', mood: 2, event: '설렘', speaker: 'b', line: '다음엔 주인들이 여기 와야겠어요', desc: '다리 위에서 반짝이는 야경을 봤어요' };
    default: return { scene: 'walk', mood: 2, event: '설렘', speaker: 'b', line: '다음엔 주인들이 와도 될 것 같아요', desc: '눈 내리는 길을 나란히 걸었어요' };
  }
}

/** AI 가 desc 를 빠뜨렸을 때 쓰는, 대사와 어긋나지 않는 일반 문장. */
export function genericDesc(name: SceneName): string {
  switch (name) {
    case 'tree': return '크리스마스트리 앞에서 처음 만났어요';
    case 'cafe': return '카페에서 따뜻한 음료를 골랐어요';
    case 'market': return '크리스마스 마켓을 함께 구경했어요';
    case 'dinner': return '식당 앞에서 저녁 메뉴를 골랐어요';
    case 'rink': return '아이스링크에서 같이 스케이트를 탔어요';
    case 'bungeoppang': return '붕어빵 가게 앞에서 줄을 섰어요';
    case 'carousel': return '반짝이는 회전목마를 탔어요';
    case 'bridge': return '다리 위에서 야경을 봤어요';
    default: return '눈 내리는 길을 함께 걸었어요';
  }
}

export function fallbackSummary(): DateSummary {
  const s = COURSES[0].summary;
  return { heart: [...s.heart], crisis: [...s.crisis], tip: s.tip };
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
  const score = 60 + sharedCount * 8 - conflicts * 8 + floorMod(javaHash(pairKey(a, b)), 10);
  return Math.max(40, Math.min(95, score));
}

/** A·B 순서와 무관한 커플 키. */
function pairKey(a: Persona, b: Persona): string {
  return a.oneLiner <= b.oneLiner ? `${a.oneLiner}|${b.oneLiner}` : `${b.oneLiner}|${a.oneLiner}`;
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

// ---------- 후보 일괄 평가 ----------

/** 규칙 점수로 매기는 기본 평가. 입력 순서대로 돌려준다. */
export function fallbackRank(me: Persona | null | undefined, others: RankInput[]): RankedCandidate[] {
  const m = visibleOnly(safe(me));
  return others.map(({ key, persona }) => {
    const p = visibleOnly(safe(persona));
    return { key, score: chemistry(m, p), reason: ruleReason(m, p), byAi: false };
  });
}

/** 규칙 점수의 근거 한 줄: 부딪치는 주제, 겹치는 관심사, 아니면 일반 문장. */
export function ruleReason(a: Persona, b: Persona): string {
  const common = shared(a, b);
  if (conflictCount(a, b) + conflictCount(b, a) > 0) return '피하는 주제가 부딪쳐요';
  if (common.length >= 2) return `${common[0]}, ${common[1]} 취향이 겹쳐요`;
  if (common.length === 1) return `${common[0]} 취향이 겹쳐요`;
  return '겹치는 관심사는 적지만 궁금한 사이';
}
