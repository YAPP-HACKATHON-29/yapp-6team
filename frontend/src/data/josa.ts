/**
 * 이름 뒤 조사 고르기: 마지막 글자에 받침이 있으면 앞의 것, 없으면 뒤의 것.
 * 예) josa('든든한눈사람', '이', '가') → '든든한눈사람이', josa('토토', '이', '가') → '토토가'
 * 한글이 아니면(영문·숫자·이모지) 받침 없는 쪽을 쓴다.
 */
export function hasBatchim(word: string): boolean {
  const last = [...word.trim()].pop() ?? ''
  const code = last.charCodeAt(0) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

export const josa = (word: string, withBatchim: string, without: string): string =>
  word + (hasBatchim(word) ? withBatchim : without)

/** 자주 쓰는 조합 */
export const iga = (w: string) => josa(w, '이', '가')
export const irang = (w: string) => josa(w, '이랑', '랑')
export const gwawa = (w: string) => josa(w, '과', '와')
export const ieyo = (w: string) => josa(w, '이에요', '예요')
