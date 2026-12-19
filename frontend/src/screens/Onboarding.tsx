import { useState } from 'react'
import { Bottom, ChipButton, Heading, HeroBackground, HeroHeading, Snowfall, SpeechBubble, TopBar } from '../components/ui'
import { CHARACTERS, PROMPT, greeting, snowImg } from '../data/characters'
import type { Assistant, Trait } from '../data/types'

// O1 비서 인사
export function Intro({ onNext }: { onNext: () => void }) {
  return (
    <section className="screen">
      <HeroBackground town />
      <Snowfall />
      <div className="body body--grow body--hero">
        <HeroHeading eyebrow="나의 크리스마스 비서" title={'올해도 혼자\n보내시려구요?'} />
        <span style={{ alignSelf: 'flex-start', marginTop: 12, background: 'var(--white)', color: 'var(--red-500)', padding: '10px 16px', borderRadius: '20px 20px 20px 6px', boxShadow: '0 6px 7px rgba(176, 16, 28, 0.15)', fontSize: 14, lineHeight: 1.4, fontWeight: 600 }}>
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
      <TopBar title="AI 비서 만들기" onBack={onBack} step={1} />
      <div className="body body--grow">
        <SpeechBubble color="red">평소 쓰는 AI한테 이 문장을 보내 주세요!</SpeechBubble>
        <Heading title="나에 대해 알려주세요" sub="ChatGPT, Claude, Gemini 어디든 괜찮아요." />
        <div className="card card--fill" style={{ gap: 16 }}>
          <div className="row row--between" style={{ alignItems: 'flex-start' }}>
            <div className="stack" style={{ gap: 4 }}>
              <span className="t-title2">내 소개 프롬프트</span>
              <span className="t-caption c-gray500">8개 항목 · 개인정보는 빼고</span>
            </div>
            <button className="copy-btn t-label" onClick={copy}>복사</button>
          </div>
          <div className="divider" />
          <p className="c-gray700" style={{ fontSize: 13, lineHeight: 1.55, whiteSpace: 'pre-line', overflowY: 'auto', minHeight: 0 }}>{PROMPT}</p>
        </div>
      </div>
      <Bottom point="프롬프트 복사하기" onPoint={async () => { await copy(); onNext() }} text="복사했어요, 다음  ›" onText={onNext} />
    </section>
  )
}

// O3 붙여넣기
export function Paste({ onBack, onSubmit, loading }: { onBack: () => void; onSubmit: (text: string) => void; loading: boolean }) {
  const [text, setText] = useState('')
  return (
    <section className="screen">
      <TopBar title="붙여넣기" onBack={onBack} step={2} />
      <div className="body body--grow">
        <SpeechBubble color="red">AI가 써 준 답을 여기에 붙여 주세요!</SpeechBubble>
        <Heading title="AI의 답을 붙여 넣어 주세요" sub="실명이나 연락처가 섞여 있으면 비서가 빼고 기억해요." />
        <label className="card card--fill" style={{ gap: 10 }}>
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
      <TopBar title="내 비서가 본 나" onBack={onBack} step={3} />
      <div className="body body--grow">
        <SpeechBubble color="red">틀린 건 고치고, 빈 건 채워 주세요!</SpeechBubble>
        <Heading title="제가 본 주인님은 이래요" sub="항목을 눌러 언제든 고칠 수 있어요." />
        <div className="card card--fill" style={{ padding: '6px 12px', overflowY: 'auto' }}>
          {traits.map((t, i) => {
            const empty = !t.value
            return (
              <div key={t.label}>
                {i > 0 && <div className="divider" style={{ margin: '0 8px' }} />}
                <div className="row" style={{ padding: '12px 8px 20px', margin: '6px 0', borderRadius: 16, ...(empty ? { background: 'var(--red-50)', border: '1.5px dashed var(--red-500)' } : {}) }}>
                  <div className="stack grow">
                    <span className="t-caption c-gray500">{t.label}</span>
                    {editing === i ? (
                      <input autoFocus className="t-body-strong" value={t.value} onChange={(e) => update(i, e.target.value)} onBlur={() => setEditing(null)}
                        style={{ border: 0, outline: 0, padding: 0, background: 'transparent', color: 'var(--gray-900)' }} placeholder="여기에 적어 주세요" />
                    ) : (
                      <span className="t-body-strong" style={{ lineHeight: 1.35 }}>{t.value || '비서가 아직 잘 모르겠대요'}</span>
                    )}
                  </div>
                  <ChipButton red={empty} onClick={() => setEditing(i)}>{empty ? '채우기' : '수정'}</ChipButton>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <Bottom point="다음" onPoint={() => onNext(traits)} text="+ 더 알려주기" onText={() => { const i = traits.findIndex((t) => !t.value); setEditing(i >= 0 ? i : 0) }} />
    </section>
  )
}

// O4-1 내 눈사람 탄생
export function SnowmanBorn({ assistant, onNext }: { assistant: Assistant; onNext: () => void }) {
  const ch = CHARACTERS[assistant.color]
  const kw = `${ch.keyword} 눈사람`
  const [before, after] = greeting(assistant.color).split(kw)
  return (
    <section className="screen">
      <HeroBackground />
      <div className="body body--grow body--hero">
        <HeroHeading eyebrow="AI 산타가 주인님 닮은 비서를 만들었어요" title={`${kw}이\n태어났어요!`} />
        <div style={{ position: 'relative', alignSelf: 'center', marginTop: 34, width: 200, height: 234 }}>
          <img src={snowImg(assistant.color)} alt={kw} width={200} height={220}
            style={{ width: 200, height: 220, objectFit: 'contain', background: 'var(--white)', borderRadius: 32, boxShadow: '0 14px 30px rgba(176, 16, 28, 0.22)' }} />
          <span style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)', width: 100, height: 32, display: 'grid', placeItems: 'center', borderRadius: 16, background: 'var(--white)', boxShadow: '0 4px 5px rgba(0, 0, 0, 0.12)', color: 'var(--red-500)', fontSize: 13, lineHeight: 1.4, fontWeight: 700, whiteSpace: 'nowrap' }}>{kw}</span>
        </div>
        <p className="center" style={{ marginTop: 24, fontSize: 18, lineHeight: 1.5, fontWeight: 600 }}>
          {before.trim()}<br /><span className="c-red">{kw}</span>{after}
        </p>
        <div className="card" style={{ marginTop: 30, padding: '18px 20px', gap: 4 }}>
          <span className="t-label c-red">산타가 본 주인님</span>
          <span className="t-body c-gray700" style={{ lineHeight: 1.45 }}>{assistant.reason}</span>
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
      <TopBar title="진행 방식" onBack={onBack} step={5} />
      <div className="body body--grow">
        <SpeechBubble color={assistant.color}>좋아요! 이제부터 제가 이렇게 움직일게요.</SpeechBubble>
        <Heading title="크리스마스까지 이렇게 진행돼요" sub="내 정보는 상대 비서에게 그대로 넘기지 않아요." />
        <div className="card card--fill">
          {steps.map(([k, v], i) => (
            <div key={k} style={{ position: 'relative', height: i < steps.length - 1 ? 96 : 'auto' }}>
              <div className="step">
                <span className={`step__num${i === 0 ? ' step__num--on' : ''}`}>{i + 1}</span>
                <div className="stack grow" style={{ gap: 4 }}>
                  <span className="t-body-strong">{k}</span>
                  <span className="t-desc c-gray500">{v}</span>
                </div>
              </div>
              {i < steps.length - 1 && <span style={{ position: 'absolute', left: 19, top: 48, height: 40, borderLeft: '1.5px dashed var(--red-200)' }} />}
            </div>
          ))}
        </div>
      </div>
      <Bottom point="시작하기" onPoint={onNext} />
    </section>
  )
}
