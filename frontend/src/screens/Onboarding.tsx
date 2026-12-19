import { useEffect, useState } from 'react'
import { Bottom, Heading, SmallButton, Snowfall, SpeechBubble, TopBar } from '../components/ui'
import { CHARACTERS, PROMPT, TRAIT_LABELS, snowImg } from '../data/characters'
import type { Assistant, Trait } from '../data/types'

// O1 비서 인사: 벽난로 방 그림 위로 빨간 빛이 번져요
export function Intro({ onNext }: { onNext: () => void }) {
  const total = [...HEADLINE].length
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [typed, setTyped] = useState(reduce ? total : 0)
  const [login, setLogin] = useState(false)
  const typing = typed < total
  useEffect(() => {
    if (!typing) return
    const t = setTimeout(() => setTyped((n) => n + 1), typed === 0 ? 500 : HEADLINE[typed] === '\n' ? 220 : 85)
    return () => clearTimeout(t)
  }, [typed, typing])
  return (
    <section className="screen">
      <div className="hero-bg" aria-hidden>
        <div className="intro-stage">
          <img src="/hero/intro-room.png" alt="" style={{ left: -28, top: 88, width: 431, height: 804 }} />
          <img src="/hero/intro-scene.png" alt="" style={{ left: -26, top: 102, width: 428, height: 804 }} />
        </div>
        <img className="hero-bg__glow hero-bg__glow--outer" src="/hero/glow-outer.svg" alt="" />
        <img className="hero-bg__glow hero-bg__glow--inner" src="/hero/glow-inner.svg" alt="" />
      </div>
      <div className="intro-stage" aria-hidden style={{ zIndex: 2 }}><img src="/hero/intro-snowman-top.png" alt="" style={{ left: -26, top: 103, width: 428, height: 804 }} /></div>
      <Snowfall />
      <div className="body body--grow" style={{ paddingTop: 54, gap: 12 }}>
        <div className="heading" style={{ gap: 6 }}>
          <p className="t-label" style={{ color: 'rgba(255, 255, 255, 0.85)' }}>나의 크리스마스 비서</p>
          <h2 className="t-display c-white" aria-label={HEADLINE.replace('\n', ' ')}>
            {[...HEADLINE].map((ch, i) => ch === '\n' ? <br key={i} /> : <span key={i} aria-hidden style={{ opacity: i < typed ? 1 : 0 }}>{ch}</span>)}
          </h2>
        </div>
        <span className={`t-body-strong c-red intro-chip${typing ? '' : ' intro-chip--in'}`}>
          저는 주인님을 그렇게 둘 순 없어요!
        </span>
      </div>
      <div style={{ zIndex: 3, marginTop: 'auto' }}>
        <div className="bottom">
          <button className={`btn-point t-button intro-cta${login ? ' intro-cta--kakao' : ''}`} onClick={() => (login ? onNext() : setLogin(true))}>
            <span className="intro-cta__label intro-cta__label--help">좋아, 날 도와줘</span>
            <span className="intro-cta__label intro-cta__label--kakao"><img src="/kakao.svg" width={18} height={18} alt="" />카카오로 시작하기</span>
          </button>
        </div>
      </div>
    </section>
  )
}

const HEADLINE = '올해도 혼자\n보내시려구요?'

// O2 나에 대해 알려주세요
export function PromptCopy({ onBack, onNext, toast }: { onBack: () => void; onNext: () => void; toast: (m: string) => void }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(PROMPT); toast('프롬프트를 복사했어요') } catch { toast('복사가 안 됐어요. 길게 눌러 직접 복사해 주세요') }
  }
  return (
    <section className="screen">
      <TopBar title="AI 비서 만들기" onBack={onBack} />
      <div className="body body--grow">
        <Heading title="나에 대해 알려주세요" sub="ChatGPT, Claude, Gemini 어디든 괜찮아요." />
        <div className="ask-card">
          <div className="stack" style={{ gap: 2 }}>
            <span className="t-body-strong">AI에게 물어볼 8가지</span>
            <span className="t-caption c-gray500">복사하면 질문이 통째로 담겨요</span>
          </div>
          <ol className="ask-list">
            {TRAIT_LABELS.map((l, i) => (
              <li key={l} className="t-body c-gray700"><span className="ask-list__num t-caption">{i + 1}</span>{l}</li>
            ))}
          </ol>
          <p className="ask-note t-caption c-gray500">실명·연락처·사는 곳은 빼 달라고 함께 부탁해요</p>
        </div>
      </div>
      <Bottom point="프롬프트 복사하기" onPoint={async () => { await copy(); onNext() }} text="복사했어요, 다음 ›" onText={onNext} />
    </section>
  )
}

// O3 붙여넣기
export function Paste({ onBack, onSubmit, loading }: { onBack: () => void; onSubmit: (text: string) => void; loading: boolean }) {
  const [text, setText] = useState('')
  const pasteFromClipboard = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) setText(t) } catch { (document.querySelector('.paste-box__input') as HTMLTextAreaElement | null)?.focus() }
  }
  return (
    <section className="screen">
      <TopBar title="붙여넣기" onBack={onBack} />
      <div className="body body--grow">
        <Heading title="AI의 답을 붙여 넣어 주세요" sub="실명이나 연락처가 섞여 있으면 비서가 빼고 기억해요." />
        <div className={`paste-box${text ? ' paste-box--filled' : ''}`}>
          <textarea
            className="paste-box__input t-body"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="AI가 써 준 답을 그대로 붙여 넣어 주세요"
            aria-label="AI의 답"
          />
          <div className="row row--between">
            <span className="t-caption c-gray500">{text.length ? `${text.length}자` : ''}</span>
            {text
              ? <button className="btn-small t-label" onClick={() => setText('')}>지우기</button>
              : <button className="btn-small btn-small--red t-label" onClick={pasteFromClipboard}>붙여넣기</button>}
          </div>
        </div>
      </div>
      <Bottom point={loading ? 'AI 산타가 비서를 만드는 중…' : '내 비서 만들기'} onPoint={() => onSubmit(text)} disabled={!text.trim() || loading} />
    </section>
  )
}

// O4 내 비서가 본 나: 줄 목록, 연필로 고치고 빈 칸은 「채우기」
export function ProfileReview({ assistant, onBack, onNext }: { assistant: Assistant; onBack: () => void; onNext: (traits: Trait[]) => void }) {
  const [traits, setTraits] = useState<Trait[]>(assistant.traits)
  const [editing, setEditing] = useState<number | null>(null)
  const update = (i: number, value: string) => setTraits((t) => t.map((x, j) => (j === i ? { ...x, value } : x)))
  return (
    <section className="screen">
      <TopBar title="내 비서가 본 나" onBack={onBack} />
      <div className="body body--grow">
        <Heading title="제가 본 주인님은 이래요" sub="항목을 눌러 언제든 고칠 수 있어요." />
        <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', minHeight: 0, flexShrink: 1 }}>
          {traits.map((t, i) => {
            const empty = !t.value
            return (
              <div key={t.label} className="trait" onClick={() => setEditing(i)} style={{ cursor: 'pointer' }}>
                <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span className="t-caption c-gray500">{t.label}</span>
                  {editing === i ? (
                    <input autoFocus className="t-body-strong" value={t.value} onChange={(e) => update(i, e.target.value)} onBlur={() => setEditing(null)}
                      style={{ border: 0, outline: 0, padding: 0, background: 'transparent', color: 'var(--gray-900)' }} placeholder="여기에 적어 주세요" />
                  ) : empty ? (
                    <span className="t-body c-gray500">아직 잘 모르겠어요.<br />알려 주시면 데이트 짤 때 써요.</span>
                  ) : (
                    <span className="t-body-strong">{t.value}</span>
                  )}
                </div>
                {empty && editing !== i
                  ? <span className="pill-fill t-label">채우기</span>
                  : <img src="/edit.svg" width={18} height={18} alt="고치기" style={{ flex: 'none' }} />}
              </div>
            )
          })}
        </div>
      </div>
      <Bottom point="다음" onPoint={() => onNext(traits)} />
    </section>
  )
}

// 인스타그램 아이디: 서로 마음을 보냈을 때만 상대에게 전해져요
const IG_RULE = /^[a-z0-9._]{1,30}$/
export function Instagram({ initial, onBack, onNext }: { initial: string; onBack: () => void; onNext: (id: string) => void }) {
  const [id, setId] = useState(initial)
  const clean = id.trim().replace(/^@/, '').toLowerCase()
  const ok = IG_RULE.test(clean)
  return (
    <section className="screen">
      <TopBar title="인스타그램" onBack={onBack} />
      <div className="body body--grow">
        <Heading title={<>마음에 드는 상대가 생기면<br />전달할 인스타그램 아이디를<br />알려주세요!</>} sub="서로 마음을 보냈을 때만 상대에게 전해져요." />
        <label className={`ig-field${clean ? ' ig-field--filled' : ''}${clean && !ok ? ' ig-field--bad' : ''}`}>
          <span className="t-body-strong c-gray500" aria-hidden>@</span>
          <input className="t-body-strong" value={id} onChange={(e) => setId(e.target.value.replace(/^@+/, ''))} placeholder="instagram_id" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" aria-label="인스타그램 아이디" />
        </label>
        <p className="t-caption" style={{ color: clean && !ok ? 'var(--red-500)' : 'var(--gray-500)', marginTop: -16 }}>
          {clean && !ok ? '영문 소문자, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요' : '마음이 통하기 전에는 누구에게도 보이지 않아요'}
        </p>
      </div>
      <Bottom point="다음" onPoint={() => onNext(clean)} disabled={!ok} />
    </section>
  )
}

// O4-1 내 눈사람 탄생: 분홍 하트 빛 앞에 눈사람이 가슴께까지 보여요
export function SnowmanBorn({ assistant, onNext }: { assistant: Assistant; onNext: () => void }) {
  const kw = `${CHARACTERS[assistant.color].keyword} 눈사람`
  return (
    <section className="screen">
      <div className="hero-bg" aria-hidden>
        <div aria-hidden style={{ position: 'absolute', left: 'calc(50% + 7px)', top: 212, width: 469, height: 442, transform: 'translateX(-50%)' }}>
          <HeartDraw />
        </div>
      </div>
      <div className="body body--grow" style={{ paddingTop: 72, gap: 0 }}>
        <div className="heading c-gray700">
          <p className="t-label">AI 산타가 주인님 닮은 비서를 만들었어요</p>
          <h2 className="t-display">{kw}이<br />태어났어요!</h2>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 50 }}>
          <div className="crop" style={{ width: 226, height: 268 }}>
            <img src={snowImg(assistant.color)} alt={kw} style={{ width: '167.89%', height: '141.11%', left: '-33.95%', top: 0 }} />
          </div>
          <span className="tag t-caption" style={{ position: 'absolute', right: 17, top: 258, zIndex: 2 }}>{kw}</span>
          <div className="card" style={{ gap: 'var(--layout-text)', width: '100%', boxShadow: '2px 2px 4px rgba(0, 0, 0, 0.06)' }}>
            <span className="t-label c-red">산타가 본 주인님</span>
            <span className="t-body c-gray700">{assistant.reason}</span>
          </div>
        </div>
      </div>
      <Bottom point="다음" onPoint={onNext} />
    </section>
  )
}

// O5 이렇게 진행돼요
export function HowItWorks({ assistant, onBack, onNext }: { assistant: Assistant; onBack: () => void; onNext: () => void }) {
  const steps = [
    ['비서끼리 랜덤 채팅', '다른 비서들과 대화하며 잘 맞는 사람을 찾아요.'],
    ['애인 후보 세 명 데려오기', '잘 맞을 것 같은 세 명 중 주인님이 한 명을 골라요.'],
    ['미리 다녀오는 데이트', '고른 분과 먼저 데이트하고 설렌 순간, 파토날 뻔한 순간을 보여 드려요.'],
    ['둘 다 OK하면 연결', '두 주인 모두 좋다고 하면 대화방이 열려요.'],
  ]
  return (
    <section className="screen">
      <TopBar title="진행 방식" onBack={onBack} />
      <div className="body body--grow" style={{ paddingTop: 29 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SpeechBubble color={assistant.color}>크리스마스까지 이렇게 진행돼요!</SpeechBubble>
          <p className="t-body c-gray500">내 정보는 상대 비서에게 그대로 넘기지 않아요.</p>
        </div>
        <div className="card" style={{ border: 0, boxShadow: 'var(--shadow-card)', padding: 20, gap: 0 }}>
          {steps.map(([k, v], i) => (
            <div key={k} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 'none' }}>
                <span className={`num${i === 0 ? ' num--on' : ''}`} style={{ width: 40, height: 40, fontSize: 15, fontWeight: 700 }}>{i + 1}</span>
                {i < steps.length - 1 && <span style={{ height: 40, margin: '8px 0', borderLeft: '1.5px dashed var(--red-200)' }} />}
              </div>
              <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 600 }}>{k}</span>
                <span className="c-gray500" style={{ fontSize: 13, lineHeight: 1.45 }}>{v}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Bottom point="다음" onPoint={onNext} />
    </section>
  )
}

// 탄생 화면 하트: 하트의 분홍 빛 테두리가 왼쪽부터 테두리를 따라 번지며 그려져요
const HEART_D = 'M287 190 C250 120 95 115 92 250 C90 340 200 410 287 468 C374 410 484 340 482 250 C479 115 324 120 287 190 Z'
function HeartDraw() {
  const ease = { calcMode: 'spline', keyTimes: '0;1', keySplines: '.3 .15 .3 1' } as const
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return <img src="/hero/born-heart.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', maxWidth: 'none' }} />
  }
  return (
    <svg viewBox="0 0 571 538" width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <filter id="heart-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26" /></filter>
        <mask id="heart-reveal" maskUnits="userSpaceOnUse" x="-100" y="-100" width="771" height="738">
          <path d={HEART_D} fill="none" stroke="#fff" strokeWidth="170" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset="1" filter="url(#heart-soft)">
            <animate attributeName="stroke-dashoffset" from="1" to="0" begin=".3s" dur="1.9s" fill="freeze" {...ease} />
          </path>
          <rect x="-100" y="-100" width="771" height="738" fill="#fff" opacity="0">
            <animate attributeName="opacity" from="0" to="1" begin="1.9s" dur=".7s" fill="freeze" />
          </rect>
        </mask>
      </defs>
      <image href="/hero/born-heart.png" width="571" height="538" preserveAspectRatio="xMidYMid slice" mask="url(#heart-reveal)" />
    </svg>
  )
}
