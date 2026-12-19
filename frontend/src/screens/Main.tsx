import { useEffect, useRef, useState } from 'react'
import { Avatar, Bottom, Heading, SpeechBubble, Tag, TopBar } from '../components/ui'
import { CHARACTERS, snowImg } from '../data/characters'
import type { Assistant, Candidate, ChatMessage, DateResult } from '../data/types'

export function Home({ assistant, chat, onCandidates }: { assistant: Assistant; chat: ChatMessage[]; onCandidates: () => void }) {
  const [shown, setShown] = useState(1)
  const [noti, setNoti] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (shown < chat.length) { const t = setTimeout(() => setShown((n) => n + 1), 1400); return () => clearTimeout(t) }
    const t = setTimeout(() => setNoti(true), 1200); return () => clearTimeout(t)
  }, [shown, chat.length])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [shown])
  const others = [['토토', 'green'], ['모모', 'blue'], ['별이', 'purple']] as const
  return (
    <section className="screen">
      <div style={{ background: 'var(--red-500)', borderRadius: '0 0 24px 24px', paddingBottom: 'var(--layout-group)' }}>
        <TopBar title="홈" white right={<span className="c-white">알림</span>} />
        <div className="row" style={{ padding: 'var(--layout-page-top) var(--layout-gutter) 0' }}>
          <Avatar color={assistant.color} size={48} />
          <div className="stack grow">
            <span className="t-caption c-white">안녕하세요 주인님,</span>
            <span className="t-title2 c-white">{assistant.name}가 지금 수다 떠는 중이에요</span>
          </div>
        </div>
      </div>
      <div className="body body--grow" style={{ paddingTop: 'var(--layout-group)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)' }}>
          <div className="row row--between"><span className="t-title2">오늘 만난 비서</span><span className="t-caption c-gray500">12명</span></div>
          <div className="row">
            {others.map(([n, c]) => (
              <div key={n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-s)' }}>
                <Avatar color={c} size={52} /><span className="t-caption c-gray700">{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)', flex: 1 }}>
          <div className="row row--between"><span className="t-title2">실시간 대화</span><Tag>LIVE</Tag></div>
          <div className="card" style={{ gap: 'var(--layout-label)', flex: 1, maxHeight: 320, overflowY: 'auto' }}>
            <span className="t-caption c-gray500">{assistant.name} × 토토</span>
            {chat.slice(0, shown).map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.from === 'me' ? 'flex-end' : 'flex-start' }}>
                <span className="t-body" style={{ maxWidth: 250, padding: '8px 12px', borderRadius: 'var(--radius-md)', background: m.from === 'me' ? 'var(--red-500)' : 'var(--gray-100)', color: m.from === 'me' ? 'var(--white)' : 'var(--gray-900)' }}>{m.text}</span>
              </div>
            ))}
            {shown < chat.length && <span className="t-caption c-gray500">토토가 입력 중 …</span>}
            <div ref={endRef} />
          </div>
        </div>
      </div>
      <nav className="row row--between" style={{ background: 'var(--white)', borderTop: '1px solid var(--gray-200)', padding: '8px var(--layout-gutter) calc(var(--space-xxxl) + env(safe-area-inset-bottom))', marginTop: 'var(--layout-group)' }}>
        {['홈', '후보', '데이트', '내 비서'].map((n, i) => (
          <button key={n} className="t-label" onClick={i === 1 ? onCandidates : undefined}
            style={{ padding: '8px 16px', borderRadius: 999, background: i === 0 ? 'var(--button-point)' : 'transparent', color: i === 0 ? 'var(--white)' : 'var(--gray-500)' }}>{n}</button>
        ))}
      </nav>
      {noti && (
        <button onClick={onCandidates} className="row" style={{ position: 'absolute', top: 'calc(12px + env(safe-area-inset-top))', left: 'var(--layout-gutter)', right: 'var(--layout-gutter)', zIndex: 5, background: 'var(--white)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', padding: 'var(--layout-block)', textAlign: 'left', boxShadow: '0 8px 24px rgba(0,0,0,.12)' }}>
          <Avatar color={assistant.color} />
          <span className="stack grow">
            <span className="t-caption c-gray500">{assistant.name} · 방금</span>
            <span className="t-body-strong">주인님! 제가 세 명의 애인 후보를 데리고 왔어요!</span>
          </span>
        </button>
      )}
    </section>
  )
}

export function Candidates({ assistant, candidates, onBack, onPick, loading }: { assistant: Assistant; candidates: Candidate[]; onBack: () => void; onPick: (c: Candidate) => void; loading: boolean }) {
  const [sel, setSel] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const onScroll = () => {
    const el = track.current; if (!el) return
    const i = Math.round(el.scrollLeft / (296 + 12)); if (i !== sel) setSel(Math.max(0, Math.min(candidates.length - 1, i)))
  }
  const cur = candidates[sel]
  return (
    <section className="screen">
      <TopBar title="애인 후보" onBack={onBack} />
      <div className="body">
        <SpeechBubble color={assistant.color}>주인님! 제가 세 명의 애인 후보를 데리고 왔어요!</SpeechBubble>
        <Heading title="한 분을 골라 주세요" sub="옆으로 넘겨 보고, 고른 분과 제가 먼저 데이트해 볼게요." />
      </div>
      <div ref={track} onScroll={onScroll}
        style={{ display: 'flex', gap: 'var(--layout-item)', overflowX: 'auto', scrollSnapType: 'x mandatory', padding: 'var(--layout-group) var(--layout-gutter) 0', scrollPaddingLeft: 'var(--layout-gutter)', scrollbarWidth: 'none' }}>
        {candidates.map((c, i) => {
          const on = i === sel
          return (
            <button key={c.id} onClick={() => setSel(i)} className="card" style={{ flex: '0 0 296px', scrollSnapAlign: 'start', textAlign: 'left', borderColor: on ? 'var(--red-500)' : 'var(--gray-200)', borderWidth: on ? 2 : 1 }}>
              <img src={snowImg(c.color)} alt="" style={{ width: '100%', height: 200, objectFit: 'contain', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }} />
              <div className="row row--between">
                <div className="stack">
                  <span className="t-title2">{CHARACTERS[c.color].keyword} 눈사람의 주인</span>
                  <span className="t-caption c-gray500">비서 {c.assistantName} · 케미 {c.chemistry}</span>
                </div>
                <span className="t-label" style={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', background: on ? 'var(--red-500)' : 'var(--gray-100)', color: on ? 'var(--white)' : 'var(--gray-500)' }}>✓</span>
              </div>
              <div className="row" style={{ gap: 'var(--layout-inline)' }}>{c.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
              <span className="t-body c-gray700">“{c.comment}”</span>
            </button>
          )
        })}
      </div>
      {cur && (
        <Bottom point={loading ? `${cur.assistantName}와 데이트 다녀오는 중…` : `${cur.assistantName}의 주인과 데이트해 봐`} onPoint={() => onPick(cur)} disabled={loading} text="다른 후보도 찾아 줘" />
      )}
    </section>
  )
}

export function DateResultScreen({ assistant, result, onBack, onWatch, onRetry }: { assistant: Assistant; result: DateResult; onBack: () => void; onWatch: () => void; onRetry: () => void }) {
  return (
    <section className="screen">
      <TopBar title="데이트 결과" onBack={onBack} />
      <div className="body body--grow">
        <SpeechBubble color={assistant.color}>{result.candidate.assistantName}의 주인과 데이트 다녀왔어요!</SpeechBubble>
        <Heading title={<><span className="c-red">케미 {result.chemistry}</span>, 꽤 잘 맞았어요</>} sub="설렌 순간과 파토날 뻔한 순간을 정리했어요." />
        <div className="card" style={{ alignItems: 'center' }}>
          <div className="row">
            <Avatar color={assistant.color} size={88} />
            <span className="num num--on t-label" style={{ width: 36, height: 36 }}>♥</span>
            <Avatar color={result.candidate.color} size={88} />
          </div>
        </div>
        <div className="card" style={{ gap: 'var(--layout-group)' }}>
          {[['♥', '설렌 순간', result.heart], ['!', '파토날 뻔한 순간', result.crisis]].map(([ic, k, v]) => (
            <div key={k} className="row" style={{ alignItems: 'flex-start' }}>
              <span className="num t-label">{ic}</span>
              <div className="stack grow"><span className="t-caption c-gray500">{k}</span><span className="t-body-strong">{v}</span></div>
            </div>
          ))}
        </div>
      </div>
      <Bottom point="데이트 엿보기" onPoint={onWatch} text="다른 후보로 다시 해 볼래요" onText={onRetry} />
    </section>
  )
}

// 10~20초짜리 데이트 엿보기: 장면 5개를 3.5초씩 넘겨요
export function DateWatch({ assistant, result, onDone }: { assistant: Assistant; result: DateResult; onDone: () => void }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (i >= result.scenes.length - 1) return
    const t = setTimeout(() => setI((n) => n + 1), 3500); return () => clearTimeout(t)
  }, [i, result.scenes.length])
  const s = result.scenes[i]
  const moodBg = s.mood === 'heart' ? 'var(--red-50)' : s.mood === 'crisis' ? 'var(--gray-100)' : 'var(--white)'
  return (
    <section className="screen">
      <TopBar title="데이트 엿보기" onBack={onDone} right={`${i + 1}/${result.scenes.length}`} />
      <div className="body body--grow">
        <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
          {result.scenes.map((_, j) => <span key={j} style={{ flex: 1, height: 4, borderRadius: 2, background: j <= i ? 'var(--red-500)' : 'var(--gray-200)', transition: 'background .3s' }} />)}
        </div>
        <Heading eyebrow={`장면 ${i + 1}`} title={s.scene} sub={s.event} />
        <div key={i} className="card" style={{ background: moodBg, alignItems: 'center', animation: 'pop .5s ease' }}>
          <div className="row" style={{ justifyContent: 'center' }}>
            <img src={snowImg(assistant.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.2s ease-in-out infinite' }} />
            <img src={snowImg(result.candidate.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.2s ease-in-out .3s infinite' }} />
          </div>
          {s.mood !== 'calm' && <span className="tag t-caption">{s.mood === 'heart' ? '설렌 순간' : '파토날 뻔한 순간'}</span>}
          <p className="t-body-strong center" style={{ margin: 0 }}>“{s.line}”</p>
        </div>
      </div>
      <Bottom point={i < result.scenes.length - 1 ? '건너뛰기' : '결과로 돌아가기'} onPoint={i < result.scenes.length - 1 ? () => setI(result.scenes.length - 1) : onDone} />
    </section>
  )
}
