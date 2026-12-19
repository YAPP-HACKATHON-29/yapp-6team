import type { SnowColor } from './characters'

export interface Trait { label: string; value: string }

export interface Assistant {
  name: string
  color: SnowColor
  reason: string // "산타가 본 주인님"
  traits: Trait[]
}

export interface Candidate {
  id: string
  assistantName: string
  color: SnowColor
  chemistry: number
  tags: string[]
  comment: string
}

export interface ChatMessage { from: 'me' | 'other'; text: string }

export interface DateScene { scene: string; mood: 'heart' | 'crisis' | 'calm'; event: string; line: string; speaker?: 'me' | 'other' }
/** 위기의 근거와 두 눈사람의 대처. mine 은 내 눈사람, theirs 는 상대 눈사람의 대사 */
export interface DateCrisis { scene: string; cause: string; mine: string; theirs: string; result: string }

export interface DateResult {
  candidate: Candidate
  chemistry: number
  heart: string
  crisis: string
  scenes: DateScene[]
  /** 위기 상세 (없으면 하이라이트에서 생략) */
  crisisDetail?: DateCrisis
  /** 두 주인이 실제로 만날 때 쓸 팁 */
  tip?: string
  /** 각 눈사람의 판단: mine 은 내 눈사람이 나에게, theirs 는 상대 눈사람이 상대 주인에게 */
  verdict?: { mine: string; theirs: string }
}
