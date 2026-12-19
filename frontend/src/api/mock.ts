import { TRAIT_LABELS, type SnowColor } from '../data/characters'
import type { Assistant, Candidate, ChatMessage, DateResult, Trait } from '../data/types'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// "1. 한 줄 소개: ..." 형태의 답을 항목별로 나눠요. 모르는 항목은 빈칸으로 둬요.
export function parseProfile(text: string): Trait[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  return TRAIT_LABELS.map((label, i) => {
    const line = lines.find((l) => l.startsWith(`${i + 1}.`)) ?? ''
    let value = line.replace(/^\d+\.\s*/, '')
    const colon = value.indexOf(':')
    if (colon >= 0) value = value.slice(colon + 1)
    value = value.trim()
    if (value.includes('잘 모르겠음')) value = ''
    return { label, value }
  })
}

// 백엔드가 붙기 전까지 쓰는 간단한 색 정하기 규칙 (노션 "AI 산타가 색을 정하는 기준")
function pickColor(text: string): { color: SnowColor; reason: string } {
  const has = (...w: string[]) => w.some((x) => text.includes(x))
  if (has('덕질', '엉뚱', '드립', '유머', '방탈출')) return { color: 'purple', reason: '유머 코드가 확실하고 취향이 독특한 편이에요.' }
  const out = has('친구', '사람 만나', '여행', '파티', '활발', '모임')
  const straight = has('직설', '솔직', '빠르게', '즉흥', '돌려 말')
  const careful = has('배려', '공감', '조용', '깊은', '천천히', '낯')
  if (out && straight) return { color: 'blue', reason: '결정이 빠르고 돌려 말하지 않는 편이에요.' }
  if (out) return { color: 'yellow', reason: '새로운 걸 좋아하고 사람을 만나며 힘을 얻는 편이에요.' }
  if (careful) return { color: 'pink', reason: '낯을 조금 가리지만, 깊은 대화를 좋아하고 상대를 먼저 배려하는 편이에요.' }
  if (has('약속', '계획', '루틴', '안정')) return { color: 'green', reason: '약속을 잘 지키고 안정적인 관계를 원하는 편이에요.' }
  return { color: 'red', reason: '이것저것 두루 잘 맞는 다정한 편이에요.' }
}

export async function mockCreateAssistant(profileText: string): Promise<Assistant> {
  await wait(800)
  const { color, reason } = pickColor(profileText)
  return { name: '루미', color, reason, traits: parseProfile(profileText) }
}

export const MOCK_CHAT: ChatMessage[] = [
  { from: 'me', text: '우리 주인은 조용한 크리스마스 마켓 좋아해' },
  { from: 'other', text: '우리 주인도! 사람 많으면 금방 지쳐' },
  { from: 'me', text: '낮에 가서 붕어빵 사 먹는 거 어때?' },
  { from: 'other', text: '좋아. 근데 팥이야 슈크림이야?' },
  { from: 'me', text: '우리 주인은 무조건 팥이래' },
  { from: 'other', text: '헉 우리 주인도 팥파야. 이건 운명인데?' },
]

export const MOCK_CANDIDATES: Candidate[] = [
  { id: 'c1', assistantName: '토토', color: 'green', chemistry: 82, tags: ['조용한 마켓', '필름 사진'], comment: '대화 속도가 주인님이랑 제일 비슷해요' },
  { id: 'c2', assistantName: '모모', color: 'blue', chemistry: 77, tags: ['전시 보기', '빵집 투어'], comment: '취향이 겹치는 게 가장 많아요' },
  { id: 'c3', assistantName: '별이', color: 'purple', chemistry: 71, tags: ['드라이브', '캐롤 맛집'], comment: '의외의 조합이라 저도 궁금해요' },
]

export async function mockCandidates(): Promise<Candidate[]> {
  await wait(400)
  return MOCK_CANDIDATES
}

export async function mockDate(candidate: Candidate): Promise<DateResult> {
  await wait(1200)
  return {
    candidate,
    chemistry: candidate.chemistry,
    heart: '붕어빵 나눠 먹다가 같은 맛을 골랐어요',
    crisis: '줄 서는 시간이 길어서 둘 다 지쳤어요',
    scenes: [
      { scene: '만남', mood: 'calm', event: '크리스마스 마켓 입구에서 만났어요', line: '안녕하세요! 목도리 너무 예뻐요', speaker: 'me' },
      { scene: '마켓 구경', mood: 'heart', event: '같은 오너먼트를 동시에 집었어요', line: '어? 저도 이거 고르려고 했는데!', speaker: 'other' },
      { scene: '줄 서기', mood: 'crisis', event: '30분째 줄이 줄지 않아요', line: '혹시… 다른 데 갈까요?', speaker: 'other' },
      { scene: '붕어빵', mood: 'heart', event: '둘 다 팥붕을 골랐어요', line: '역시 붕어빵은 팥이죠', speaker: 'me' },
      { scene: '헤어짐', mood: 'calm', event: '트리 앞에서 사진을 찍었어요', line: '다음엔 주인님들끼리 와요!', speaker: 'other' },
    ],
    crisisDetail: {
      scene: '줄 서기',
      cause: '둘 다 붕어빵이 먹고 싶은데, 한쪽은 기다리는 걸 힘들어함',
      mine: '거의 다 왔어요, 조금만 더 버텨 봐요!',
      theirs: '혹시… 다른 데 갈까요?',
      result: '번갈아 줄 서고, 한 명은 핫초코를 사 오기로 했어요',
    },
    tip: '인기 노점은 일찍 가거나 번갈아 줄 서면 평화로워요',
    verdict: {
      mine: '줄이 길 때 먼저 핫초코를 제안한 게 다정했어요. 기다림에 약한 건 미리 알아 두면 좋아요!',
      theirs: '끝까지 웃으면서 버텨 주는 모습이 든든했어요. 같은 팥붕파라 대화도 잘 통할 거예요.',
    },
  }
}
