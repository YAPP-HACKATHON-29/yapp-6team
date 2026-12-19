/**
 * 시연용 눈사람 8명. 페르소나가 고정값이라 AI 없이 동작한다.
 * 후보 찾기(6번)에서 없으면 넣는다 (이미 있으면 건드리지 않음).
 */
import type { Persona, SnowColor } from '../ai/index.js';
import type { NewSnowman } from './db.js';

interface Demo {
  n: number;
  gender: 'M' | 'F';
  nickname: string;
  persona: Omit<Persona, 'hidden' | 'piiWarnings' | 'color' | 'reason'>;
  color: SnowColor;
  reason: string;
}

const DEMOS: Demo[] = [
  {
    n: 1, gender: 'M', nickname: '스키타는눈사람', color: 'blue', reason: '결정이 빠르고 돌려 말하지 않는 편이에요.',
    persona: {
      oneLiner: '겨울엔 무조건 스키장 야간 개장', interests: ['스키', '온천', '겨울 여행'], weekend: '새벽같이 스키장 가기',
      talkStyle: '짧고 시원시원하게 말함', likeTopics: ['여행', '운동'], avoidTopics: ['정치'],
      loveValue: '같이 움직이는 활동적인 연애', notMatch: '추위 핑계로 집에만 있는 사람', christmasWish: '야간 스키 타고 어묵 먹기',
    },
  },
  {
    n: 2, gender: 'M', nickname: '게임하는눈사람', color: 'purple', reason: '유머 코드가 확실하고 취향이 독특한 편이에요.',
    persona: {
      oneLiner: '이브에도 랭크 게임, 대신 케이크는 먹음', interests: ['게임', '케이크', '애니'], weekend: '집에서 게임하고 배달 음식',
      talkStyle: '드립 많고 ㅋㅋ 많이 씀', likeTopics: ['게임', '음식'], avoidTopics: ['연봉'],
      loveValue: '서로 취미를 존중하는 것', notMatch: '게임을 한심하게 보는 사람', christmasWish: '케이크 먹으면서 협동 게임',
    },
  },
  {
    n: 3, gender: 'M', nickname: '카페투어눈사람', color: 'yellow', reason: '새로운 걸 좋아하고 사람을 만나며 힘을 얻는 편이에요.',
    persona: {
      oneLiner: '크리스마스 한정 메뉴는 다 먹어봐야 함', interests: ['카페 투어', '디저트', '필름 사진'], weekend: '새로 생긴 카페 찾아가기',
      talkStyle: '리액션 크고 감탄사 많음', likeTopics: ['음식', '사진'], avoidTopics: ['다이어트'],
      loveValue: '맛있는 걸 같이 먹는 기쁨', notMatch: '아무거나 먹자는 사람', christmasWish: '한정 메뉴 도장 깨기',
    },
  },
  {
    n: 4, gender: 'M', nickname: '러닝하는눈사람', color: 'green', reason: '약속을 잘 지키고 안정적인 관계를 원하는 편이에요.',
    persona: {
      oneLiner: '산타런 완주가 올해 목표', interests: ['러닝', '마라톤', '건강식'], weekend: '아침 러닝 후 브런치',
      talkStyle: '차분하고 정돈된 존댓말', likeTopics: ['운동', '여행'], avoidTopics: ['술자리'],
      loveValue: '약속을 잘 지키는 것', notMatch: '약속 시간에 자주 늦는 사람', christmasWish: '산타 옷 입고 같이 달리기',
    },
  },
  {
    n: 5, gender: 'F', nickname: '귤까는눈사람', color: 'pink', reason: '깊은 대화를 좋아하고 상대를 먼저 배려하는 편이에요.',
    persona: {
      oneLiner: '이불 밖은 위험해, 귤 한 박스면 행복', interests: ['귤', '보드게임', '드라마'], weekend: '집에서 드라마 몰아보기',
      talkStyle: '조심스럽지만 이모티콘 많이 씀', likeTopics: ['음식', '드라마'], avoidTopics: ['정치'],
      loveValue: '연락 자주 하는 것', notMatch: '약속 자주 바꾸는 사람', christmasWish: '따뜻한 데서 케이크 먹기',
    },
  },
  {
    n: 6, gender: 'F', nickname: '베이킹눈사람', color: 'red', reason: '이것저것 두루 잘 맞는 다정한 편이에요.',
    persona: {
      oneLiner: '슈톨렌 직접 굽는 중, 민트초코 극혐', interests: ['베이킹', '디저트', '홈카페'], weekend: '빵 굽고 친구들 나눠 주기',
      talkStyle: '다정하고 설명을 잘함', likeTopics: ['음식', '디저트'], avoidTopics: ['민트초코'],
      loveValue: '작은 것도 챙겨 주는 마음', notMatch: '민트초코 강요하는 사람', christmasWish: '직접 구운 케이크 나눠 먹기',
    },
  },
  {
    n: 7, gender: 'F', nickname: '전시보는눈사람', color: 'green', reason: '약속을 잘 지키고 안정적인 관계를 원하는 편이에요.',
    persona: {
      oneLiner: '연말엔 미술관 투어와 일루미네이션', interests: ['전시', '일루미네이션', '필름 사진'], weekend: '전시 보고 조용한 카페',
      talkStyle: '차분하고 생각을 정리해서 말함', likeTopics: ['예술', '사진'], avoidTopics: ['연예인 가십'],
      loveValue: '대화가 잘 통하는 것', notMatch: '계획 없이 즉흥만 좋아하는 사람', christmasWish: '일루미네이션 보며 산책',
    },
  },
  {
    n: 8, gender: 'F', nickname: '캠핑하는눈사람', color: 'blue', reason: '결정이 빠르고 돌려 말하지 않는 편이에요.',
    persona: {
      oneLiner: '눈 오는 날 캠핑이 로망', interests: ['캠핑', '불멍', '겨울 여행'], weekend: '차 타고 캠핑장 가기',
      talkStyle: '솔직하고 털털함', likeTopics: ['여행', '음식'], avoidTopics: ['명품'],
      loveValue: '같이 새로운 경험을 하는 것', notMatch: '벌레 하나에 집에 가자는 사람', christmasWish: '눈 오는 캠핑장에서 불멍',
    },
  },
];

export const DEMO_PAIR_CODES = new Set(DEMOS.map((d) => String(1000 + d.n)));

export function demoRows(): NewSnowman[] {
  return DEMOS.map((d) => ({
    id: `sm_demo000${d.n}`,
    owner_token: crypto.randomUUID(),
    nickname: d.nickname,
    gender: d.gender,
    target_gender: d.gender === 'M' ? 'F' : 'M',
    pair_code: String(1000 + d.n),
    is_demo: true,
    persona: { ...d.persona, color: d.color, reason: d.reason, hidden: [], piiWarnings: [] },
  }));
}
