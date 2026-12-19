/**
 * AI 키가 없거나 호출·파싱이 실패했을 때 돌려주는 기본 결과.
 * 시연이 끊기지 않는 것이 목적이라 예외를 던지지 않는다.
 */
import {
  emptyPersona, visibleOnly,
  type CandidateChat, type ChatLine, type DateResult, type DateSummary,
  type Greetings, type Persona, type Scene, type SceneName,
} from './types.js';

export const SCENE_ORDER: readonly SceneName[] = ['tree', 'cafe', 'market', 'dinner', 'walk'];

// ---------- 3번 ----------

export function fallbackPersona(piiWarnings: string[]): Persona {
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
    summary: fallbackSummary(),
  };
}

/** 빠진 장면을 채울 기본 장면. */
export function fallbackScene(name: SceneName): Scene {
  switch (name) {
    case 'tree': return { scene: 'tree', mood: 1, event: '설렘', speaker: 'b', line: '어? 목도리 색 같네요' };
    case 'cafe': return { scene: 'cafe', mood: -1, event: '위기', speaker: 'a', line: '민트초코는 치약 맛인데...' };
    case 'market': return { scene: 'market', mood: 2, event: '설렘', speaker: 'b', line: '이 오너먼트 당신 닮았어요' };
    case 'dinner': return { scene: 'dinner', mood: 0, event: null, speaker: 'a', line: '더치페이 할까요?' };
    default: return { scene: 'walk', mood: 2, event: '설렘', speaker: 'b', line: '다음엔 주인들이 와도 될 것 같아요' };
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

/** 공통 관심사·주제가 많을수록 높게, 같은 두 사람이면 항상 같은 값 (55~95). */
export function chemistry(a: Persona, b: Persona): number {
  const score = 65 + shared(a, b).length * 8 + floorMod(javaHash(`${a.oneLiner}|${b.oneLiner}`), 10);
  return Math.max(55, Math.min(95, score));
}

function shared(a: Persona, b: Persona): string[] {
  const mine = new Set([...a.interests, ...a.likeTopics]);
  const result: string[] = [];
  for (const s of [...b.interests, ...b.likeTopics]) {
    if (mine.has(s) && !result.includes(s)) result.push(s);
  }
  return result;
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
