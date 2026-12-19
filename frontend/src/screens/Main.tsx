import { useEffect, useRef, useState } from 'react'
import { Avatar, Bottom, Heading, Snowfall, SpeechBubble, Tag, TopBar } from '../components/ui'
import { CHARACTERS, snowImg, type SnowColor } from '../data/characters'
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
  const met: [string, SnowColor][] = [['토토', 'green'], ['모모', 'blue'], ['별이', 'purple']]
  const now = new Date()
  const dday = Math.max(0, Math.ceil((new Date(now.getFullYear(), 11, 25).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000))
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일 · 크리스마스까지 ${dday}일`
  return (
    <section className="screen screen--flush">
      <header style={{ position: 'relative', flex: 'none', overflow: 'hidden', background: 'var(--red-500)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', padding: 'max(44px, env(safe-area-inset-top)) 0 28px' }}>
        <div className="row row--between" style={{ padding: '6px 20px' }}>
          <h1 className="t-title2 c-white">눈맞춤</h1>
          <button onClick={onCandidates} aria-label="알림" style={{ position: 'relative', width: 24, height: 24 }}>
            <img src="/bell.svg" width={24} height={24} alt="" />
            {noti && <span style={{ position: 'absolute', top: 0, right: 0, width: 8, height: 8, borderRadius: '50%', background: 'var(--gray-900)', border: '1.5px solid var(--white)' }} />}
          </button>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8, padding: '20px 20px 0' }}>
          <p className="t-caption c-white" style={{ opacity: 0.8 }}>{today}</p>
          <h2 className="t-display c-white" style={{ position: 'relative', zIndex: 1 }}>{assistant.name}가 지금<br />토토랑 수다 떠는 중</h2>
          <p className="t-body c-white" style={{ opacity: 0.85, position: 'relative', zIndex: 1 }}>오늘 4번째 대화예요.<br />잘 맞으면 바로 알려 드릴게요.</p>
          <div className="crop" aria-hidden style={{ position: 'absolute', left: 'calc(100% - 132px)', top: 44, width: 147, height: 175 }}>
            <img src={snowImg(assistant.color)} alt="" style={{ width: '167.89%', height: '141.11%', left: '-33.95%', top: 0 }} />
          </div>
        </div>
        <Snowfall fall={300} />
      </header>

      <div className="body body--grow" style={{ paddingTop: 19, paddingBottom: 'calc(var(--space-xxxl) + env(safe-area-inset-bottom))' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)' }}>
          <div className="row row--between"><span className="t-title2">오늘 만난 비서</span><span className="t-caption c-gray500">12명</span></div>
          <div style={{ display: 'flex', alignItems: 'flex-start' }}>
            {met.map(([n, c], i) => (
              <div key={n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-s)', marginRight: i < met.length - 1 ? -12 : 0, position: 'relative', zIndex: met.length - i }}>
                <Avatar color={c} size={52} /><span className="t-caption c-gray700">{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)', flex: 1, minHeight: 0 }}>
          <div className="row row--between"><span className="t-title2">실시간 대화</span><Tag>LIVE</Tag></div>
          <div className="card" style={{ gap: 14, flex: '0 1 292px', minHeight: 0, overflowY: 'auto' }}>
            <span className="t-caption c-gray500">{assistant.name} × 토토</span>
            {chat.slice(0, shown).map((m, i) => {
              const me = m.from === 'me'
              return (
                <div key={i} style={{ display: 'flex', gap: 'var(--layout-label)', alignItems: 'flex-start', justifyContent: me ? 'flex-end' : 'flex-start', animation: 'pop .4s ease' }}>
                  {!me && <Avatar color="green" size={32} />}
                  <span className="t-body" style={{ maxWidth: 250, padding: 'var(--space-sm) var(--space-md)', borderRadius: 'var(--radius-md)', background: me ? 'var(--red-500)' : 'var(--gray-100)', color: me ? 'var(--white)' : 'var(--gray-900)' }}>{m.text}</span>
                  {me && <Avatar color={assistant.color} size={32} />}
                </div>
              )
            })}
            {shown < chat.length && <span className="t-caption c-gray500">토토가 입력 중 …</span>}
            <div ref={endRef} />
          </div>
        </div>
      </div>

      {noti && (
        <button onClick={onCandidates} className="row" style={{ position: 'absolute', top: 'calc(108px + env(safe-area-inset-top))', left: 'var(--layout-gutter)', right: 'var(--layout-gutter)', zIndex: 5, background: 'var(--white)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', padding: 'var(--layout-block)', textAlign: 'left', boxShadow: '0 8px 24px rgba(0,0,0,.12)', animation: 'pop .4s ease' }}>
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

// M2 애인 후보 세 명: 300 카드를 옆으로 넘기고, 다음 카드가 살짝 보여요
export function Candidates({ assistant, candidates, onBack, onPick, loading }: { assistant: Assistant; candidates: Candidate[]; onBack: () => void; onPick: (c: Candidate) => void; onMore?: () => void; loading: boolean }) {
  const [sel, setSel] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const STEP = 312
  const onScroll = () => {
    const el = track.current; if (!el) return
    const i = Math.max(0, Math.min(candidates.length - 1, Math.round(el.scrollLeft / STEP))); if (i !== sel) setSel(i)
  }
  const goTo = (i: number) => { setSel(i); track.current?.scrollTo({ left: i * STEP, behavior: 'smooth' }) }
  const cur = candidates[sel]
  return (
    <section className="screen">
      <TopBar title="애인 후보" onBack={onBack} />
      <div className="body" style={{ paddingTop: 32 }}>
        <Heading title="한 분을 골라 주세요" sub="고른 분과 제가 먼저 데이트해 볼게요!" />
      </div>
      <div ref={track} onScroll={onScroll}
        style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: '24px 20px 0', scrollPaddingLeft: 20, scrollbarWidth: 'none', flex: 'none' }}>
        {candidates.map((c, i) => (
          <div key={c.id} onClick={() => goTo(i)}
            style={{ flex: '0 0 300px', scrollSnapAlign: 'start', cursor: 'pointer', background: 'var(--white)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <div style={{ position: 'relative', height: 196 }}>
              <div className="crop" style={{ position: 'absolute', left: 78, top: 18, width: 142, height: 178 }}>
                <img src={snowImg(c.color)} alt="" style={{ width: '193.55%', height: '154.93%', left: '-41.44%', top: '-4.66%' }} />
              </div>
              <span className="t-label" style={{ position: 'absolute', left: 16, top: 16, padding: '6px 10px', borderRadius: 'var(--radius-pill)', background: 'rgba(255, 179, 184, 0.6)' }}>케미 {c.chemistry}%</span>
            </div>
            <div style={{ borderTop: '1px solid var(--gray-100)', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="stack">
                <span className="t-title1">{c.assistantName}의 주인</span>
                <span className="t-caption c-gray500">{CHARACTERS[c.color].keyword} 눈사람의 주인</span>
              </div>
              <div style={{ background: 'var(--red-50)', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="t-caption c-red">{assistant.name}의 한마디</span>
                <span className="t-body-strong">{c.comment}</span>
              </div>
            </div>
          </div>
        ))}
        <span style={{ flex: '0 0 8px' }} />
      </div>
      <div className="dots" style={{ paddingTop: 16 }}>
        {candidates.map((c, i) => <button key={c.id} aria-label={`${i + 1}번째 후보`} onClick={() => goTo(i)} className={`dots__dot${i === sel ? ' dots__dot--on' : ''}`} />)}
      </div>
      {cur && <Bottom point={loading ? `${cur.assistantName}와 데이트 다녀오는 중…` : '다음'} onPoint={() => onPick(cur)} disabled={loading} />}
    </section>
  )
}

// M3 데이트 결과
export function DateResultScreen({ assistant, result, onBack, onWatch, onRetry }: { assistant: Assistant; result: DateResult; onBack: () => void; onWatch: () => void; onRetry: () => void }) {
  return (
    <section className="screen">
      <TopBar title="데이트 결과" onBack={onBack} />
      <div className="body body--grow">
        <SpeechBubble color={assistant.color}>{result.candidate.assistantName}의 주인과 데이트 다녀왔어요!</SpeechBubble>
        <Heading title={<><span className="c-red">케미 {result.chemistry}</span>, 꽤 잘 맞았어요</>} sub="설렌 순간과 파토날 뻔한 순간을 정리했어요." />
        <div className="card" style={{ alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Avatar color={assistant.color} size={88} />
            <span className="num num--on t-label" style={{ width: 36, height: 36 }}>♥</span>
            <Avatar color={result.candidate.color} size={88} />
          </div>
        </div>
        <div className="card" style={{ gap: 'var(--layout-group)' }}>
          {([['♥', '설렌 순간', result.heart], ['!', '파토날 뻔한 순간', result.crisis]] as const).map(([ic, k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span className="num t-label">{ic}</span>
              <div className="stack grow"><span className="t-caption c-gray500">{k}</span><span className="t-body-strong">{v}</span></div>
            </div>
          ))}
        </div>
      </div>
      <Bottom point="데이트 엿보기" onPoint={onWatch} text="다른 후보로 다시 해보기" onText={onRetry} />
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
      <TopBar title="데이트 엿보기" onBack={onDone} right={`${i + 1}/${result.scenes.length}`} />
      <div className="body body--grow">
        <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
          {result.scenes.map((_, j) => <span key={j} style={{ flex: 1, height: 4, borderRadius: 2, background: j <= i ? 'var(--red-500)' : 'var(--gray-200)', transition: 'background .3s' }} />)}
        </div>
        <Heading title={s.scene} sub={s.event} />
        <div key={i} className="card" style={{ background: moodBg, alignItems: 'center', animation: 'pop .5s ease' }}>
          <div className="row" style={{ justifyContent: 'center' }}>
            <img src={snowImg(assistant.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.6s ease-in-out infinite' }} />
            <img src={snowImg(result.candidate.color)} alt="" style={{ width: 130, height: 130, objectFit: 'contain', animation: 'bob 1.6s ease-in-out .4s infinite' }} />
          </div>
          {s.mood !== 'calm' && <Tag>{s.mood === 'heart' ? '설렌 순간' : '파토날 뻔한 순간'}</Tag>}
          <p className="t-body-strong center">“{s.line}”</p>
        </div>
      </div>
      <Bottom point={last ? '결과로 돌아가기' : '건너뛰기'} onPoint={last ? onDone : () => setI(result.scenes.length - 1)} />
    </section>
  )
}
