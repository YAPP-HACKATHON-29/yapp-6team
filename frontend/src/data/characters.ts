// 눈사람 6색 캐릭터 (노션 "캐릭터" 페이지와 같은 내용)
export type SnowColor = 'blue' | 'yellow' | 'pink' | 'green' | 'red' | 'purple'

export interface Character {
  color: SnowColor
  keyword: string // "테토" -> "테토 눈사람"
  oneLine: string
  tone: string
  dateStyle: string
}

export const CHARACTERS: Record<SnowColor, Character> = {
  blue: { color: 'blue', keyword: '테토', oneLine: '결론부터 말하고 뒤끝 없는 쿨한 테토형', tone: '짧고 담백하게 말해요', dateStyle: '동선이 짧고 결정이 빠른 데이트' },
  yellow: { color: 'yellow', keyword: '엔프피', oneLine: '텐션 높고 리액션 큰 엔프피형', tone: '감탄사와 느낌표가 많아요', dateStyle: '크리스마스 마켓 여러 곳 돌기' },
  pink: { color: 'pink', keyword: '에겐', oneLine: '낯가리지만 섬세하고 다정한 에겐형', tone: '조심스럽고 말끝을 흐려요', dateStyle: '조용한 카페, 작은 선물이나 손편지' },
  green: { color: 'green', keyword: '든든한', oneLine: '차분하고 계획적인 어른스러운 형', tone: '정돈된 존댓말을 써요', dateStyle: '미리 예약한 저녁, 조명 보며 산책' },
  red: { color: 'red', keyword: '다정한', oneLine: '균형 잡힌 기본 캐릭터, 서비스 안내 담당', tone: '"주인님!"으로 시작하는 친근한 말투', dateStyle: '무난하고 따뜻한 코스' },
  purple: { color: 'purple', keyword: '엉뚱한', oneLine: '알수록 매력 있는 볼매, 장난기 많은 형', tone: '장난스럽게 말해요', dateStyle: '방탈출, 이색 체험' },
}

export const snowImg = (c: SnowColor) => `/snowman/${c}.png`
// 옆모습(오른쪽을 봄)·서 있는 앞모습. 빨강은 옆모습이 없어 기본 그림을 써요
const HAS_SIDE: SnowColor[] = ['blue', 'yellow', 'pink', 'green', 'purple']
export const hasSide = (c: SnowColor) => HAS_SIDE.includes(c)
export const snowSide = (c: SnowColor) => (hasSide(c) ? `/snowman/${c}-side.png` : snowImg(c))
export const snowHead = (c: SnowColor) => `/snowman/${c}-head.png`
export const greeting = (c: SnowColor) => `저는 주인님의 성격과 쏙 빼닮은 ${CHARACTERS[c].keyword} 눈사람이에요! 잘 부탁드려요.`

export const PROMPT = `나에 대해 지금까지 알고 있는 걸 바탕으로, 처음 만나는 사람에게 나를 소개하는 프로필을 써 줘.
아래 항목만 1~2문장으로 쓰고, 모르는 항목은 "잘 모르겠음"이라고 써.
실명, 연락처, 사는 곳, 회사나 학교 이름, 건강 정보는 절대 넣지 마.
1. 한 줄 소개
2. 요즘 빠져 있는 것
3. 쉬는 날 보내는 법
4. 말투와 대화 스타일
5. 대화에서 좋아하는 주제와 피하고 싶은 주제
6. 연애할 때 중요하게 여기는 것
7. 잘 안 맞는 사람
8. 올해 크리스마스를 보내고 싶은 방식`

export const TRAIT_LABELS = ['한 줄 소개', '요즘 빠져 있는 것', '쉬는 날 보내는 법', '말투와 대화 스타일', '좋아하는 주제와 피하고 싶은 주제', '연애할 때 중요하게 여기는 것', '잘 안 맞는 사람', '크리스마스 계획']
