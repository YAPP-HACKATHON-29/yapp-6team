import { useEffect, useRef, useState } from 'react'
import { Avatar, Bottom, Heading, SpeechBubble, Tag, TopBar } from '../components/ui'
import { CHARACTERS, snowImg } from '../data/characters'
import type { Assistant, Candidate, ChatMessage, DateResult } from '../data/types'

// M1 메인 · 비서들의 실시간 채팅
export function Home({ assistant, chat, onCandidates }: { assistant: Assistant; chat: ChatMessage[]; onCandidates: () => void }) {
  const [shown, setShown] = useState(1)
  const [noti, setNoti] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (shown < chat.length) { const t = setTimeout(() => setShown((n) => n + 1), 1400); return () => clearTimeout(t) }
    const t = setTimeout(() => setNoti(true), 1200); return () => clearTimeout(t)
  }, [shown, chat.length])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [shown])
  const met = ['토토', '모모', '별이', '콩이', '+8']
  return (
    <section className="screen" style={{ background: 'var(--red-500)' }}>
      <div style={{ height: 268 - 32, flex: 'none', padding: '52px var(--layout-gutter) 0' }}>
        <div className="row row--between">
          <Avatar color={assistant.color} size={44} />
          <button onClick={onCandidates} aria-label="알림" style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--white)', color: 'var(--red-500)', fontSize: 12, lineHeight: 1.4, fontWeight: 600, position: 'relative' }}>
            알림
            {noti && <span style={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: '50%', background: 'var(--gray-900)', border: '1.5px solid var(--white)' }} />}
          </button>
        </div>
        <p style={{ marginTop: 20, color: 'rgba(255, 255, 255, 0.85)', fontSize: 14, lineHeight: 1.4, fontWeight: 500 }}>안녕하세요 주인님,</p>
        <p className="t-title1 c-white" style={{ marginTop: 4 }}>{assistant.name}가 지금 수다 떠는 중이에요</p>
      </div>

      <div style={{ flex: 1, background: 'var(--gray-50)', borderRadius: '32px 32px 0 0', padding: '32px var(--layout-gutter) calc(34px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column' }}>
        <div className="row row--between">
          <span className="t-title2">오늘 만난 비서</span>
          <span className="c-gray500" style={{ fontSize: 13, lineHeight: 1.4 }}>12명</span>
        </div>
        <div className="row" style={{ gap: 16, marginTop: 10 }}>
          {met.map((n, i) => (
            <span key={n} style={{ width: 52, height: 52, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, lineHeight: 1.4, fontWeight: 600, ...(i === 0 ? { background: 'var(--red-500)', color: 'var(--white)' } : { background: 'var(--white)', color: 'var(--red-500)', border: '1.5px solid var(--red-200)' }) }}>{n}</span>
          ))}
        </div>

        <div className="row row--between" style={{ marginTop: 24 }}>
          <span className="t-title2">실시간 대화</span>
          <span style={{ width: 60, height: 24, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--red-500)', color: 'var(--white)', fontSize: 11, lineHeight: 1.4, fontWeight: 700 }}>LIVE</span>
        </div>
        <div className="card" style={{ marginTop: 12, gap: 8, height: 312, overflowY: 'auto' }}>
          <span className="c-gray500" style={{ fontSize: 12, lineHeight: 1.4, fontWeight: 500, marginBottom: 2 }}>{assistant.name} × 토토</span>
          {chat.slice(0, shown).map((m, i) => {
            const me = m.from === 'me'
            return (
              <div key={i} style={{ display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start', animation: 'pop .4s ease' }}>
                <span className="t-body" style={{ maxWidth: 220, padding: '10px 14px', borderRadius: me ? '18px 18px 6px 18px' : '18px 18px 18px 6px', background: me ? 'var(--red-500)' : 'var(--gray-100)', color: me ? 'var(--white)' : 'var(--gray-900)' }}>{m.text}</span>
              </div>
            )
          })}
          {shown < chat.length && <span className="t-caption c-gray500" style={{ marginTop: 4 }}>토토가 입력 중 …</span>}
          <div ref={endRef} />
        </div>
      </div>

      {noti && (
        <button onClick={onCandidates} className="row" style={{ position: 'absolute', top: 'calc(108px + env(safe-area-inset-top))', left: 'var(--layout-gutter)', right: 'var(--layout-gutter)', zIndex: 5, background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: 16, textAlign: 'left', boxShadow: '0 8px 24px rgba(0,0,0,.12)', animation: 'pop .4s ease' }}>
          <Avatar color={assistant.color} size={40} />
          <span className="stack grow">
            <span className="t-caption c-gray500">{assistant.name} · 방금</span>
            <span className="t-body-strong">주인님! 제가 세 명의 애인 후보를 데리고 왔어요!</span>
          </span>
        </button>
      )}
    </section>
  )
}

// M2 애인 후보 세 명: 가운데 카드가 지금 고른 후보
const CARD_W = 280
const CARD_GAP = 12
export function Candidates({ assistant, candidates, onBack, onPick, loading }: { assistant: Assistant; candidates: Candidate[]; onBack: () => void; onPick: (c: Candidate) => void; loading: boolean }) {
  const [sel, setSel] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const onScroll = () => {
    const el = track.current; if (!el) return
    const i = Math.round(el.scrollLeft / (CARD_W + CARD_GAP)); if (i !== sel) setSel(Math.max(0, Math.min(candidates.length - 1, i)))
  }
  const goTo = (i: number) => { setSel(i); track.current?.scrollTo({ left: i * (CARD_W + CARD_GAP), behavior: 'smooth' }) }
  const cur = candidates[sel]
  return (
    <section className="screen">
      <TopBar title="애인 후보" onBack={onBack} />
      <div className="body">
        <SpeechBubble color={assistant.color}>주인님! 제가 세 명의 애인 후보를 데리고 왔어요!</SpeechBubble>
        <Heading title="한 분을 골라 주세요" sub="고른 분과 제가 먼저 데이트해 볼게요!" />
      </div>
      <div ref={track} onScroll={onScroll}
        style={{ flex: 1, display: 'flex', gap: CARD_GAP, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: `22px calc((100% - ${CARD_W}px) / 2) 32px`, scrollbarWidth: 'none', minHeight: 0 }}>
        {candidates.map((c, i) => {
          const on = i === sel
          return (
            <div key={c.id} onClick={() => goTo(i)} className="card"
              style={{ flex: `0 0 ${CARD_W}px`, scrollSnapAlign: 'center', boxShadow: on ? '0 14px 15px rgba(255, 59, 71, 0.14)' : 'var(--shadow-card)', cursor: 'pointer', transition: 'box-shadow .2s' }}>
              <div style={{ position: 'relative', height: 220, flex: 'none' }}>
                <img src={snowImg(c.color)} alt="" style={{ width: '100%', height: 220, objectFit: 'contain', background: 'var(--white)', borderRadius: 16 }} />
                <span style={{ position: 'absolute', top: 10, right: 10, height: 26, padding: '0 12px', display: 'grid', placeItems: 'center', borderRadius: 13, background: 'var(--red-500)', color: 'var(--white)', fontSize: 12, lineHeight: 1.4, fontWeight: 700 }}>케미 {c.chemistry}</span>
              </div>
              <p style={{ marginTop: 16, fontSize: 18, lineHeight: 1.4, fontWeight: 700 }}>{CHARACTERS[c.color].keyword} 눈사람의 주인</p>
              <p className="t-caption c-gray500" style={{ marginTop: 3 }}>비서 {c.assistantName}가 소개해요</p>
              <div className="row" style={{ gap: 8, marginTop: 9, flexWrap: 'wrap' }}>{c.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
              <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
                <span className="t-desc c-gray700 grow">“{c.comment}”</span>
                <span style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', background: on ? 'var(--red-500)' : 'var(--gray-100)', color: on ? 'var(--white)' : 'var(--gray-500)', fontSize: 17, fontWeight: 700 }}>✓</span>
              </div>
            </div>
          )
        })}
      </div>
      {cur && (
        <Bottom
          top={<div className="dots" style={{ justifyContent: 'center' }}>{candidates.map((c, i) => <button key={c.id} aria-label={`${i + 1}번째 후보`} onClick={() => goTo(i)} className={`dots__dot${i === sel ? ' dots__dot--on' : ''}`} />)}</div>}
          point={loading ? `${cur.assistantName}와 데이트 다녀오는 중…` : `${cur.assistantName}의 주인과 데이트해 봐`} onPoint={() => onPick(cur)} disabled={loading} text="다른 후보도 찾아 줘" />
      )}
    </section>
  )
}

// M3 데이트 결과
export function DateResultScreen({ assistant, result, onBack, onWatch, onRetry }: { assistant: Assistant; result: DateResult; onBack: () => void; onWatch: () => void; onRetry: () => void }) {
  const pair = (color: typeof assistant.color) => (
    <img src={snowImg(color)} alt="" width={96} height={96} style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%', background: 'var(--white)', border: '1.5px solid var(--red-200)' }} />
  )
  return (
    <section className="screen">
      <TopBar title="데이트 결과" onBack={onBack} />
      <div className="body body--grow">
        <SpeechBubble color={assistant.color}>{result.candidate.assistantName}의 주인과 데이트 다녀왔어요!</SpeechBubble>
        <Heading title={<><span className="c-red">케미 {result.chemistry}</span>, 꽤 잘 맞았어요</>} sub="설렌 순간과 파토날 뻔한 순간을 정리했어요." />
        <div className="card" style={{ marginTop: 22, height: 148, flex: 'none', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'relative', display: 'flex' }}>
            {pair(assistant.color)}
            <div style={{ marginLeft: -8 }}>{pair(result.candidate.color)}</div>
            <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--red-500)', color: 'var(--white)', fontSize: 15, fontWeight: 700, boxShadow: '0 4px 5px rgba(255, 59, 71, 0.2)' }}>♥</span>
          </div>
        </div>
        <div className="card card--fill" style={{ marginTop: 16 }}>
          {([['♥', '설렌 순간', result.heart], ['!', '파토날 뻔한 순간', result.crisis]] as const).map(([ic, k, v], i) => (
            <div key={k} style={{ position: 'relative', height: i === 0 ? 108 : 'auto' }}>
              <div className="step">
                <span className="step__num">{ic}</span>
                <div className="stack grow" style={{ gap: 3 }}>
                  <span className="t-caption c-gray500">{k}</span>
                  <span className="t-body-strong">{v}</span>
                </div>
              </div>
              {i === 0 && <span style={{ position: 'absolute', left: 19, top: 48, height: 52, borderLeft: '1.5px dashed var(--red-200)' }} />}
            </div>
          ))}
        </div>
      </div>
      <Bottom point="데이트 엿보기" onPoint={onWatch} text="다른 후보로 다시 해 볼래요" onText={onRetry} />
    </section>
  )
}

// 데이트 엿보기 (시안 없음 · 같은 틀로 맞춤): 장면 5개를 3.5초씩 넘겨요
export function DateWatch({ assistant, result, onDone }: { assistant: Assistant; result: DateResult; onDone: () => void }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (i >= result.scenes.length - 1) return
    const t = setTimeout(() => setI((n) => n + 1), 3500); return () => clearTimeout(t)
  }, [i, result.scenes.length])
  const s = result.scenes[i]
  const moodBg = s.mood === 'heart' ? 'var(--red-50)' : s.mood === 'crisis' ? 'var(--gray-100)' : 'var(--white)'
  const last = i >= result.scenes.length - 1
  return (
    <section className="screen">
      <TopBar title="데이트 엿보기" onBack={onDone} />
      <div className="body body--grow">
        <div style={{ display: 'flex', gap: 4, marginTop: 20 }}>
          {result.scenes.map((_, j) => <span key={j} style={{ flex: 1, height: 4, borderRadius: 2, background: j <= i ? 'var(--red-500)' : 'var(--red-200)', transition: 'background .3s' }} />)}
        </div>
        <Heading title={s.scene} sub={s.event} />
        <div key={i} className="card card--fill" style={{ background: moodBg, alignItems: 'center', justifyContent: 'center', gap: 16, animation: 'pop .5s ease' }}>
          <div className="row" style={{ justifyContent: 'center' }}>
            <img src={snowImg(assistant.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.6s ease-in-out infinite' }} />
            <img src={snowImg(result.candidate.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.6s ease-in-out .4s infinite' }} />
          </div>
          {s.mood !== 'calm' && <span className="tag" style={{ background: 'var(--white)', color: 'var(--red-500)', fontWeight: 600 }}>{s.mood === 'heart' ? '설렌 순간' : '파토날 뻔한 순간'}</span>}
          <p className="t-body-strong center">“{s.line}”</p>
        </div>
      </div>
      <Bottom point={last ? '결과로 돌아가기' : '건너뛰기'} onPoint={last ? onDone : () => setI(result.scenes.length - 1)} />
    </section>
  )
}
