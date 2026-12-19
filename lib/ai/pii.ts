/** AI 에 보내기 전에 전화번호·이메일을 지우고, 무엇을 지웠는지 기록한다. */

export const MASK = '[삭제됨]';

// 010-1234-5678, 01012345678, 02 123 4567, +82 10-1234-5678 등
const PHONE = /(?<!\d)(?:\+?82[-.\s]?0?|0)\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

export interface MaskResult {
  text: string;
  warnings: string[];
}

export function maskPii(text: string | null | undefined): MaskResult {
  if (text == null) return { text: '', warnings: [] };
  const warnings: string[] = [];
  let out = text;
  // 이메일을 먼저 지워야 이메일 속 숫자가 전화번호로 잡히지 않는다
  if (out.match(EMAIL)) {
    warnings.push('이메일');
    out = out.replace(EMAIL, MASK);
  }
  if (out.match(PHONE)) {
    warnings.push('전화번호');
    out = out.replace(PHONE, MASK);
  }
  return { text: out, warnings };
}
