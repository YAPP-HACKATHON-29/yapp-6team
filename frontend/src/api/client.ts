// 백엔드 연동 지점. VITE_API_BASE_URL 이 비어 있으면 더미 데이터로 동작해요.
import type { Assistant, Candidate, ChatMessage, DateResult, Trait } from '../data/types'
import { MOCK_CHAT, mockCandidates, mockCreateAssistant, mockDate } from './mock'

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
export const useMock = !BASE

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
  return res.json() as Promise<T>
}

/** POST /api/assistants  { profileText } -> Assistant */
export function createAssistant(profileText: string): Promise<Assistant> {
  if (useMock) return mockCreateAssistant(profileText)
  return request<Assistant>('/api/assistants', { method: 'POST', body: JSON.stringify({ profileText }) })
}

/** PUT /api/assistants/me/traits  { traits } -> Assistant */
export async function saveTraits(assistant: Assistant, traits: Trait[]): Promise<Assistant> {
  if (useMock) return { ...assistant, traits }
  return request<Assistant>('/api/assistants/me/traits', { method: 'PUT', body: JSON.stringify({ traits }) })
}

/** GET /api/chats/live -> ChatMessage[] (메인 화면에서 몇 초마다 다시 불러요) */
export async function getLiveChat(): Promise<ChatMessage[]> {
  if (useMock) return MOCK_CHAT
  return request<ChatMessage[]>('/api/chats/live')
}

/** GET /api/candidates -> Candidate[] (3명) */
export function getCandidates(): Promise<Candidate[]> {
  if (useMock) return mockCandidates()
  return request<Candidate[]>('/api/candidates')
}

/** POST /api/dates  { candidateId } -> DateResult */
export function simulateDate(candidate: Candidate): Promise<DateResult> {
  if (useMock) return mockDate(candidate)
  return request<DateResult>('/api/dates', { method: 'POST', body: JSON.stringify({ candidateId: candidate.id }) })
}
