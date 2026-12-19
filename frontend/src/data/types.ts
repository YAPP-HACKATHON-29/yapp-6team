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

export interface DateScene { scene: string; mood: 'heart' | 'crisis' | 'calm'; event: string; line: string }

export interface DateResult {
  candidate: Candidate
  chemistry: number
  heart: string
  crisis: string
  scenes: DateScene[]
}
