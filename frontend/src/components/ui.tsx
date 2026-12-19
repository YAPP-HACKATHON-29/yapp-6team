import type { ReactNode } from 'react'
import { snowHead, type SnowColor } from '../data/characters'

export function TopBar({ title = '', onBack, step }: { title?: string; onBack?: () => void; step?: number }) {
  return (
    <header className="topbar">
      {onBack && (
        <button className="topbar__back" aria-label="뒤로" onClick={onBack}>
          <svg width="10" height="17" viewBox="0 0 10 17" fill="none" aria-hidden><path d="M8.5 1.5 1.5 8.5l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      {title && <h1 className="topbar__title t-nav">{title}</h1>}
      {step && (
        <div className="topbar__right dots" aria-label={`${step}/5 단계`}>
          {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`dots__dot${n === step ? ' dots__dot--on' : ''}`} />)}
        </div>
      )}
    </header>
  )
}

export function PointButton({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return <button className="btn-point t-button" onClick={onClick} disabled={disabled}>{children}</button>
}

export function TextButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <button className="btn-text" onClick={onClick}>{children}</button>
}

export function ChipButton({ children, onClick, red }: { children: ReactNode; onClick?: () => void; red?: boolean }) {
  return <button className={`chip-btn${red ? ' chip-btn--red' : ''}`} onClick={onClick}>{children}</button>
}

export function Avatar({ color, size = 48 }: { color: SnowColor; size?: number }) {
  return <img className="avatar" src={snowHead(color)} width={size} height={size} alt="" />
}

export function SpeechBubble({ color, children }: { color: SnowColor; children: ReactNode }) {
  return (
    <div className="bubble" style={{ marginTop: 20 }}>
      <Avatar color={color} />
      <p className="bubble__text">{children}</p>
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

export function HeroHeading({ eyebrow, title }: { eyebrow: ReactNode; title: ReactNode }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <p className="heading__eyebrow">{eyebrow}</p>
      <h2 className="t-display c-white" style={{ whiteSpace: 'pre-line' }}>{title}</h2>
    </div>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>
}

// 빨간 빛 번짐 배경. town 을 켜면 O1 의 마을 그림을 깔아요
export function HeroBackground({ town }: { town?: boolean }) {
  return (
    <div className="hero-bg" aria-hidden>
      {town && <img className="hero-bg__town" src="/hero/town-bg.png" alt="" />}
      <img className="hero-bg__glow hero-bg__glow--outer" src="/hero/glow-outer.svg" alt="" />
      <img className="hero-bg__glow hero-bg__glow--inner" src="/hero/glow-inner.svg" alt="" />
    </div>
  )
}

// 눈송이: 시안의 큰 눈(18)·작은 눈(12) 그림. 위에서 천천히 내리며 옆으로 살짝 흘러요
const FLAKES: [left: number, size: 18 | 12, duration: number, delay: number, drift: number][] = [
  [45, 18, 11, -2, 18], [231, 18, 13, -7, -14], [287, 18, 12, -4, 22], [315, 12, 9, -1, -10],
  [81, 12, 10, -6, 12], [321, 12, 8, -3, 16], [140, 12, 12, -9, -12], [190, 18, 14, -11, 20],
  [20, 12, 9, -5, 14], [360, 18, 15, -12, -18], [110, 18, 13, -1, 16], [265, 12, 10, -8, -8],
]

export function Snowfall() {
  return (
    <div className="snowfall" aria-hidden>
      {FLAKES.map(([left, size, dur, delay, drift], i) => (
        <img key={i} className="snowfall__flake" src={size === 18 ? '/hero/snow-lg.svg' : '/hero/snow-sm.svg'} width={size} height={size} alt=""
          style={{ left: `${(left / 390) * 100}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s`, ['--drift' as string]: `${drift}px`, ['--still-top' as string]: `${((i * 7) % 40) + 5}%` }} />
      ))}
    </div>
  )
}

export function Bottom({ point, onPoint, text, onText, disabled, top }: { point: string; onPoint: () => void; text?: string; onText?: () => void; disabled?: boolean; top?: ReactNode }) {
  return (
    <div className="bottom" style={top ? { paddingTop: 16 } : undefined}>
      {top}
      {text ? <TextButton onClick={onText}>{text}</TextButton> : <div className="bottom__gap" />}
      <PointButton onClick={onPoint} disabled={disabled}>{point}</PointButton>
    </div>
  )
}
