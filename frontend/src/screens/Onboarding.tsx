import { useState } from 'react'
import { Bottom, Heading, HeroGlow, HeroHeading, SmallButton, Snowfall, SpeechBubble, TopBar } from '../components/ui'
import { CHARACTERS, PROMPT, greeting, snowImg } from '../data/characters'
import type { Assistant, Trait } from '../data/types'

// O1 비서 인사
export function Intro({ onNext }: { onNext: () => void }) {
  return (
    <section className="screen">
      <HeroGlow />
      <Snowfall />
      <div className="body body--grow body--hero" style={{ gap: 0 }}>
        <HeroHeading eyebrow="나의 크리스마스 비서" eyebrowColor="rgba(255, 255, 255, 0.85)" title={'올해도 혼자\n보내시려구요?'} />
        <span className="t-body-strong c-red" style={{ alignSelf: 'flex-start', marginTop: 12, background: 'var(--white)', padding: '9px 16px', borderRadius: '20px 20px 20px 6px' }}>
          저는 주인님을 그렇게 둘 순 없어요!
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 40 }}>
          <img src="/hero/hero-snowman.png" alt="빨간 모자를 쓴 눈사람 비서" width={300} height={300} style={{ objectFit: 'contain' }} />
          <p className="t-body center" style={{ color: 'var(--ink-soft)' }}>
            크리스마스까지 제가 먼저 다른 비서들을 만나서<br />주인님과 잘 맞는 사람을 찾아올게요.
          </p>
        </div>
      </div>
      <Bottom point="좋아, 날 도와줘" onPoint={onNext} />
    </section>
  )
}

// O2 나에 대해 알려주세요
export function PromptCopy({ onBack, onNext, toast }: { onBack: () => void; onNext: () => void; toast: (m: string) => void }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(PROMPT); toast('프롬프트를 복사했어요') } catch { toast('복사가 안 됐어요. 길게 눌러 직접 복사해 주세요') }
  }
  return (
    <section className="screen">
      <TopBar title="AI 비서 만들기" onBack={onBack} right="1/5" />
      <div className="body body--grow">
        <SpeechBubble color="red">평소 쓰는 AI한테 이 문장을 보내 주세요!</SpeechBubble>
        <Heading title="나에 대해 알려주세요" sub="ChatGPT, Claude, Gemini 어디든 괜찮아요." />
        <div className="card" style={{ minHeight: 0, flexShrink: 1 }}>
          <div className="row row--between">
            <div className="stack">
              <span className="t-title2">내 소개 프롬프트</span>
              <span className="t-caption c-gray500">8개 항목 · 개인정보는 빼고</span>
            </div>
            <SmallButton red onClick={copy}>복사</SmallButton>
          </div>
          <div className="divider" />
          <p className="t-body c-gray700" style={{ whiteSpace: 'pre-line', overflowY: 'auto', minHeight: 0 }}>{PROMPT}</p>
        </div>
      </div>
      <Bottom point="프롬프트 복사하기" onPoint={async () => { await copy(); onNext() }} text="복사했어요, 다음 ›" onText={onNext} />
    </section>
  )
}

// O3 붙여넣기
export function Paste({ onBack, onSubmit, loading }: { onBack: () => void; onSubmit: (text: string) => void; loading: boolean }) {
  const [text, setText] = useState('')
  return (
    <section className="screen">
      <TopBar title="붙여넣기" onBack={onBack} right="2/5" />
      <div className="body body--grow">
        <SpeechBubble color="red">AI가 써 준 답을 여기에 붙여 주세요!</SpeechBubble>
        <Heading title="AI의 답을 붙여 넣어 주세요" sub="실명이나 연락처가 섞여 있으면 비서가 빼고 기억해요." />
        <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-label)', flex: 1, minHeight: 0 }}>
          <span className="t-label c-gray700">붙여넣기</span>
          <textarea
            className="textarea t-body"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'1. 한 줄 소개: 필름 카메라 들고 동네 걷는 걸 좋아하는 사람\n2. 요즘 빠져 있는 것: 빵집 투어\n3. 쉬는 날 보내는 법: 늦잠 자고 전시 보기\n…'}
          />
        </label>
      </div>
      <Bottom point={loading ? 'AI 산타가 비서를 만드는 중…' : '내 비서 만들기'} onPoint={() => onSubmit(text)} disabled={!text.trim() || loading} />
    </section>
  )
}

// O4 내 비서가 본 나
export function ProfileReview({ assistant, onBack, onNext }: { assistant: Assistant; onBack: () => void; onNext: (traits: Trait[]) => void }) {
  const [traits, setTraits] = useState<Trait[]>(assistant.traits)
  const [editing, setEditing] = useState<number | null>(null)
  const update = (i: number, value: string) => setTraits((t) => t.map((x, j) => (j === i ? { ...x, value } : x)))
  return (
    <section className="screen">
      <TopBar title="내 비서가 본 나" onBack={onBack} right="3/5" />
      <div className="body body--grow">
        <SpeechBubble color="red">틀린 건 고치고, 빈 건 채워 주세요!</SpeechBubble>
        <Heading title="제가 본 주인님은 이래요" sub="항목을 눌러 언제든 고칠 수 있어요." />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-item)', overflowY: 'auto', minHeight: 0, flexShrink: 1 }}>
          {traits.map((t, i) => {
            const empty = !t.value
            return (
              <div key={t.label} className="card card--md" style={{ flexDirection: 'row', alignItems: 'center', gap: 0, ...(empty ? { background: 'var(--red-50)', border: '1px dashed var(--red-500)' } : {}) }}>
                <div className="stack grow">
                  <span className="t-caption c-gray500">{t.label}</span>
                  {editing === i ? (
                    <input autoFocus className="t-body-strong" value={t.value} onChange={(e) => update(i, e.target.value)} onBlur={() => setEditing(null)}
                      style={{ border: 0, outline: 0, padding: 0, background: 'transparent', color: 'var(--gray-900)' }} placeholder="여기에 적어 주세요" />
                  ) : (
                    <span className="t-body-strong">{t.value || '비서가 아직 잘 모르겠대요'}</span>
                  )}
                </div>
                <SmallButton red={empty} onClick={() => setEditing(i)}>{empty ? '채우기' : '수정'}</SmallButton>
              </div>
            )
          })}
        </div>
      </div>
      <Bottom point="다음" onPoint={() => onNext(traits)} text="+ 더 알려주기" onText={() => { const i = traits.findIndex((t) => !t.value); setEditing(i >= 0 ? i : 0) }} />
    </section>
  )
}

// O4-1 내 눈사람 탄생: 밤 마을 배경 위에 눈사람이 가슴께까지 보여요
export function SnowmanBorn({ assistant, onNext }: { assistant: Assistant; onNext: () => void }) {
  const kw = `${CHARACTERS[assistant.color].keyword} 눈사람`
  const [before, after] = greeting(assistant.color).split(kw)
  return (
    <section className="screen">
      <div className="hero-bg" aria-hidden>
        <img className="hero-bg__town" src="/hero/born-night-bg.png" alt="" style={{ opacity: 1 }} />
      </div>
      <div className="body body--grow body--hero" style={{ gap: 0 }}>
        <div className="heading" style={{ color: 'var(--gray-100)' }}>
          <p className="t-label">AI 산타가 주인님 닮은 비서를 만들었어요</p>
          <h2 className="t-display" style={{ whiteSpace: 'pre-line' }}>{`${kw}이\n태어났어요!`}</h2>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 58 }}>
          <p className="t-body-strong center">
            {before.trim()}<br /><span className="c-red">{kw}</span>{after}
          </p>
          <div style={{ width: 319, height: 226, overflow: 'hidden', flex: 'none' }}>
            <img src={snowImg(assistant.color)} alt={kw} width={319} height={319} style={{ width: 319, height: 319, maxWidth: 'none', objectFit: 'contain' }} />
          </div>
          <span className="tag t-caption" style={{ position: 'absolute', left: 242, top: 214 }}>{kw}</span>
          <div className="card" style={{ gap: 'var(--layout-text)', width: '100%' }}>
            <span className="t-label c-red">산타가 본 주인님</span>
            <span className="t-body c-gray700">{assistant.reason}</span>
          </div>
        </div>
      </div>
      <Bottom point="좋아, 날 도와줘" onPoint={onNext} />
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
      <TopBar title="진행 방식" onBack={onBack} right="5/5" />
      <div className="body body--grow">
        <SpeechBubble color={assistant.color}>좋아요! 이제부터 제가 이렇게 움직일게요.</SpeechBubble>
        <Heading title="크리스마스까지 이렇게 진행돼요" sub="내 정보는 상대 비서에게 그대로 넘기지 않아요." />
        <div className="card" style={{ border: 0, boxShadow: 'var(--shadow-card)', padding: 20, gap: 0, minHeight: 412 }}>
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
      <Bottom point="시작하기" onPoint={onNext} />
    </section>
  )
}
