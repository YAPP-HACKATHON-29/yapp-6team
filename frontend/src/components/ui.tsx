import type { ReactNode } from 'react'
import { snowHead, type SnowColor } from '../data/characters'

// TopBar 56: 왼쪽 뒤로(‹) · 가운데 제목(Title 2) · 오른쪽 단계(Label, 회색)
export function TopBar({ title = '', onBack, right, white }: { title?: string; onBack?: () => void; right?: ReactNode; white?: boolean }) {
  return (
    <header className="topbar" style={white ? { color: 'var(--white)' } : undefined}>
      <div className="topbar__side">
        {onBack && (
          <button className="topbar__back" aria-label="뒤로" onClick={onBack}>
            <svg width="10" height="17" viewBox="0 0 10 17" fill="none" aria-hidden><path d="M8.5 1.5 1.5 8.5l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </div>
      {title && <h1 className="topbar__title t-title2">{title}</h1>}
      <div className="topbar__side topbar__side--right t-label c-gray500">{right}</div>
    </header>
  )
}

export function PointButton({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return <button className="btn-point t-button" onClick={onClick} disabled={disabled}>{children}</button>
}

export function TextButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <button className="btn-text t-button" onClick={onClick}>{children}</button>
}

export function SmallButton({ children, onClick, red }: { children: ReactNode; onClick?: () => void; red?: boolean }) {
  return <button className={`btn-small t-label${red ? ' btn-small--red' : ''}`} onClick={onClick}>{children}</button>
}

export function Avatar({ color, size = 40 }: { color: SnowColor; size?: number }) {
  return <img className="avatar" src={snowHead(color)} width={size} height={size} alt="" />
}

export function SpeechBubble({ color, children }: { color: SnowColor; children: ReactNode }) {
  return (
    <div className="bubble">
      <Avatar color={color} />
      <p className="bubble__text t-body-strong">{children}</p>
    </div>
  )
}

export function Heading({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="heading">
      <h2 className="t-title1">{title}</h2>
      {sub && <p className="t-body c-gray500">{sub}</p>}
    </div>
  )
}

export function HeroHeading({ eyebrow, title, eyebrowColor = 'var(--white)' }: { eyebrow: ReactNode; title: ReactNode; eyebrowColor?: string }) {
  return (
    <div className="heading">
      <p className="t-label" style={{ color: eyebrowColor }}>{eyebrow}</p>
      <h2 className="t-display c-white" style={{ whiteSpace: 'pre-line' }}>{title}</h2>
    </div>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag t-caption">{children}</span>
}

// O1: 마을 그림 + 빨간 빛 번짐
export function HeroGlow() {
  return (
    <div className="hero-bg" aria-hidden>
      <img className="hero-bg__town" src="/hero/town-bg.png" alt="" />
      <img className="hero-bg__glow hero-bg__glow--outer" src="/hero/glow-outer.svg" alt="" />
      <img className="hero-bg__glow hero-bg__glow--inner" src="/hero/glow-inner.svg" alt="" />
    </div>
  )
}

// O4-1: 분홍·빨강 큰 원 두 겹
export function HeroDisc() {
  return (
    <div className="hero-bg" aria-hidden>
      <img className="hero-bg__disc" src="/hero/born-bg-outer.svg" width={880} height={880} alt="" />
      <img className="hero-bg__disc" src="/hero/born-bg-inner.svg" width={820} height={820} alt="" />
    </div>
  )
}

// 눈송이: 시안의 큰 눈(18)·작은 눈(12) 그림. 위에서 천천히 내리며 옆으로 살짝 흘러요
const FLAKES: [left: number, size: 18 | 12, duration: number, delay: number, drift: number][] = [
  [45, 18, 11, -2, 18], [231, 18, 13, -7, -14], [287, 18, 12, -4, 22], [315, 12, 9, -1, -10],
  [81, 12, 10, -6, 12], [321, 12, 8, -3, 16], [140, 12, 12, -9, -12], [190, 18, 14, -11, 20],
  [20, 12, 9, -5, 14], [360, 18, 15, -12, -18], [110, 18, 13, -1, 16], [265, 12, 10, -8, -8],
]

export function Snowfall({ fall }: { fall?: number } = {}) {
  return (
    <div className="snowfall" aria-hidden style={fall ? { ['--fall' as string]: `${fall}px` } : undefined}>
      {FLAKES.map(([left, size, dur, delay, drift], i) => (
        <img key={i} className="snowfall__flake" src={size === 18 ? '/hero/snow-lg.svg' : '/hero/snow-sm.svg'} width={size} height={size} alt=""
          style={{ left: `${(left / 390) * 100}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s`, ['--drift' as string]: `${drift}px`, ['--still-top' as string]: `${((i * 7) % 40) + 5}%` }} />
      ))}
    </div>
  )
}

export function Bottom({ point, onPoint, text, onText, disabled }: { point: string; onPoint: () => void; text?: string; onText?: () => void; disabled?: boolean }) {
  return (
    <div className="bottom">
      {text && <TextButton onClick={onText}>{text}</TextButton>}
      <PointButton onClick={onPoint} disabled={disabled}>{point}</PointButton>
    </div>
  )
}
