import type { ReactNode } from 'react'
import { snowHead, type SnowColor } from '../data/characters'

export function TopBar({ title = '', onBack, right, white }: { title?: string; onBack?: () => void; right?: ReactNode; white?: boolean }) {
  return (
    <header className={`topbar${white ? ' topbar--white' : ''}`}>
      <div className="topbar__side">
        {onBack && (
          <button className="t-title2" aria-label="뒤로" onClick={onBack}>←</button>
        )}
      </div>
      <h1 className="topbar__title t-title2" style={{ margin: 0 }}>{title}</h1>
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
      <p className="bubble__text t-body-strong" style={{ margin: 0 }}>{children}</p>
    </div>
  )
}

export function Heading({ title, sub, eyebrow, display, white }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; display?: boolean; white?: boolean }) {
  const c = white ? 'c-white' : ''
  return (
    <div className="heading">
      {eyebrow && <p className={`t-label ${white ? 'c-white' : 'c-gray500'}`} style={{ margin: 0 }}>{eyebrow}</p>}
      <h2 className={`${display ? 't-display' : 't-title1'} ${c}`} style={{ margin: 0, whiteSpace: 'pre-line' }}>{title}</h2>
      {sub && <p className={`t-body ${white ? 'c-white' : 'c-gray500'}`} style={{ margin: 0 }}>{sub}</p>}
    </div>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag t-caption">{children}</span>
}

export function Bottom({ point, onPoint, text, onText, disabled }: { point: string; onPoint: () => void; text?: string; onText?: () => void; disabled?: boolean }) {
  return (
    <div className="bottom">
      {text && <TextButton onClick={onText}>{text}</TextButton>}
      <PointButton onClick={onPoint} disabled={disabled}>{point}</PointButton>
    </div>
  )
}
