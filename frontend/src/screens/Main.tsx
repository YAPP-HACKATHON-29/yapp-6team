import { useEffect, useRef, useState } from 'react'
import { Avatar, Bottom, Heading, PointButton, Snowfall, SpeechBubble, Tag, TextButton, TopBar } from '../components/ui'
import { CHARACTERS, hasSide, snowImg, snowSide, type SnowColor } from '../data/characters'
import type { Assistant, Candidate, ChatMessage, DateResult } from '../data/types'
import type { HeartItem, HeartResult, Hearts } from '../api/client'
import { gwawa, iga, ieyo, irang } from '../data/josa'
import '../styles/date.css'

// M1 메인 · 비서들의 실시간 채팅
let candSheetSeen = false

export function Home({ assistant, chat, met = [], alerts = 0, onCandidates, onNotices }: { assistant: Assistant; chat: ChatMessage[]; met?: { id: string; name: string; color: SnowColor }[]; alerts?: number; onCandidates: () => void; onNotices: () => void }) {
  const [shown, setShown] = useState(1)
  const [noti, setNoti] = useState(false)
  // 한 번 닫았거나 알림함·후보로 넘어갔으면 다시 올라오지 않아요
  const [sheetClosed, setSheetClosedState] = useState(candSheetSeen)
  const setSheetClosed = (v: boolean) => { if (v) candSheetSeen = true; setSheetClosedState(v) }
  const goNotices = () => { candSheetSeen = true; onNotices() }
  const goCandidates = () => { candSheetSeen = true; onCandidates() }
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // 탐색 안내 줄은 빠르게, 대화 줄은 읽을 시간만큼
    if (shown < chat.length) { const t = setTimeout(() => setShown((n) => n + 1), chat[shown]?.from === 'system' ? 800 : 1400); return () => clearTimeout(t) }
    // 대화를 불러온 뒤 끝까지 보여 주고 나서 "후보 도착"을 띄워요
    if (chat.length === 0) return
    const t = setTimeout(() => setNoti(true), 1200); return () => clearTimeout(t)
  }, [shown, chat.length])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [shown])
  // 지금 대화 중인 상대: 보여 준 줄 중 마지막 상대 (여러 후보와 차례로 대화해요). 상대 정보가 없는 대화(mock)는 오늘 만난 첫 비서
  const fallbackPartner = met[0] ?? { id: '', name: '후보', color: 'green' as SnowColor }
  const visible = chat.slice(0, shown)
  const partnerOf = (m?: ChatMessage) => m?.partner ?? fallbackPartner
  const lastTalk = [...visible].reverse().find((m) => m.from !== 'system')
  const current = lastTalk ? partnerOf(lastTalk) : null
  const talkedCount = new Set(visible.filter((m) => m.from !== 'system').map((m) => partnerOf(m).name)).size
  const next = chat[shown]
  const now = new Date()
  const dday = Math.max(0, Math.ceil((new Date(now.getFullYear(), 11, 25).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000))
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일 · 크리스마스까지 ${dday}일`
  return (
    <section className="screen screen--flush">
      <header style={{ position: 'relative', flex: 'none', overflow: 'hidden', background: 'var(--red-500)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', padding: 'max(44px, env(safe-area-inset-top)) 0 28px' }}>
        <div className="row row--between" style={{ padding: '6px 20px' }}>
          <h1 className="t-title2 c-white">눈사랑</h1>
          <button onClick={goNotices} aria-label={alerts > 0 ? `알림 ${alerts}개` : '알림'} style={{ position: 'relative', width: 24, height: 24 }}>
            <img src="/bell.svg" width={24} height={24} alt="" />
            {alerts > 0 ? (
              <span className="t-caption" style={{ position: 'absolute', top: -6, right: -8, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: 'var(--white)', color: 'var(--red-500)', fontWeight: 700, fontSize: 11, lineHeight: '18px', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,.18)' }}>{alerts > 9 ? '9+' : alerts}</span>
            ) : noti && <span style={{ position: 'absolute', top: 0, right: 0, width: 8, height: 8, borderRadius: '50%', background: 'var(--gray-900)', border: '1.5px solid var(--white)' }} />}
          </button>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8, padding: '20px 20px 0' }}>
          <p className="t-caption c-white" style={{ opacity: 0.8 }}>{today}</p>
          <h2 className="t-display c-white" style={{ position: 'relative', zIndex: 1 }}>{iga(assistant.name)} 지금<br />{current ? `${irang(current.name)} 수다 떠는 중` : '후보를 찾아보는 중'}</h2>
          <p className="t-body c-white" style={{ opacity: 0.85, position: 'relative', zIndex: 1 }}>{current ? `오늘 ${talkedCount}번째 대화예요.` : '오늘의 눈사람들을 둘러보고 있어요.'}<br />잘 맞으면 바로 알려 드릴게요.</p>
          <div className="crop" aria-hidden style={{ position: 'absolute', left: 'calc(100% - 132px)', top: 44, width: 147, height: 175 }}>
            <img src={snowImg(assistant.color)} alt="" style={{ width: '167.89%', height: '141.11%', left: '-33.95%', top: 0 }} />
          </div>
        </div>
        <Snowfall fall={300} />
      </header>

      <div className="body body--grow" style={{ paddingTop: 19, paddingBottom: 'calc(var(--space-xxxl) + env(safe-area-inset-bottom))' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)' }}>
          <div className="row row--between"><span className="t-title2">오늘 만난 비서</span><span className="t-caption c-gray500">{met.length}명</span></div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, overflowX: 'auto' }}>
            {met.map(({ id, name: n, color: c }) => (
              <div key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-s)', width: 64, flex: 'none' }}>
                <Avatar color={c} size={52} />
                <span className="t-caption c-gray700" title={n} style={{ width: '100%', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--layout-block)', flex: 1, minHeight: 0 }}>
          <div className="row row--between"><span className="t-title2">실시간 대화</span><Tag>LIVE</Tag></div>
          <div className="card" style={{ gap: 14, flex: '0 1 292px', minHeight: 0, overflowY: 'auto' }}>
            <span className="t-caption c-gray500">{current ? `${assistant.name} × ${current.name}` : `${iga(assistant.name)} 후보를 찾아보는 중`}</span>
            {visible.map((m, i) => {
              if (m.from === 'system') {
                return <span key={i} className="t-caption c-gray500" style={{ alignSelf: 'center', textAlign: 'center', padding: '4px 10px', borderRadius: 'var(--radius-pill)', background: 'var(--gray-50)', animation: 'pop .4s ease' }}>{m.text}</span>
              }
              const me = m.from === 'me'
              const partner = partnerOf(m)
              return (
                <div key={i} style={{ display: 'flex', gap: 'var(--layout-label)', alignItems: 'flex-start', justifyContent: me ? 'flex-end' : 'flex-start', animation: 'pop .4s ease' }}>
                  {!me && <Avatar color={partner.color} size={32} />}
                  <span className="t-body" style={{ maxWidth: 250, padding: 'var(--space-sm) var(--space-md)', borderRadius: 'var(--radius-md)', background: me ? 'var(--red-500)' : 'var(--gray-100)', color: me ? 'var(--white)' : 'var(--gray-900)' }}>{m.text}</span>
                  {me && <Avatar color={assistant.color} size={32} />}
                </div>
              )
            })}
            {next && <span className="t-caption c-gray500">{next.from === 'system' ? `${iga(assistant.name)} 후보를 찾아보는 중 …` : `${iga(next.from === 'me' ? assistant.name : partnerOf(next).name)} 입력 중 …`}</span>}
            <div ref={endRef} />
          </div>
        </div>
      </div>

      {noti && !sheetClosed && (
        <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="애인 후보 도착">
          <div className="sheet-dim" onClick={() => setSheetClosed(true)} />
          <div className="sheet">
            <span className="sheet__handle" aria-hidden />
            <img src={snowImg(assistant.color)} alt="" className="sheet__snow" />
            <div className="stack" style={{ gap: 6, alignItems: 'center', textAlign: 'center' }}>
              <span className="t-caption c-gray500">{assistant.name} · 방금</span>
              <h2 className="t-title1">주인님! 애인 후보 세 명을<br />데리고 왔어요</h2>
              <p className="t-body c-gray500">대화가 잘 통한 분들만 골랐어요.</p>
            </div>
            <div className="stack" style={{ gap: 4, width: '100%' }}>
              <PointButton onClick={goCandidates}>후보 보러 가기</PointButton>
              <TextButton onClick={() => setSheetClosed(true)}>조금 이따 볼게요</TextButton>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

// 후보 카드 사진: 색마다 오로라 배경과 눈사람 자세가 달라요 (시안 69:1680 등 6장)
type Box = [number, number, number, number]
const CAND_ART: Record<SnowColor, { bg: Box; bgOpacity?: number; snow: Box; img: Box }> = {
  pink: { bg: [-3, -30, 303, 227], snow: [64, 5, 169, 192], img: [167.89, 146.95, -33.95, 0] },
  green: { bg: [0, -20, 298, 224], bgOpacity: 0.69, snow: [74, 10, 150, 187], img: [193.55, 154.93, -41.44, -4.66] },
  purple: { bg: [-5, -112, 309, 309], snow: [0, 1, 302, 196], img: [100, 154.15, -0.14, 0] },
  blue: { bg: [-1, -21, 302, 226], snow: [8, 9, 285, 188], img: [100, 151.83, 0, 0] },
  red: { bg: [0, -29, 301, 226], snow: [64, 6, 179, 191], img: [164.63, 154.14, -32.99, 0] },
  yellow: { bg: [-3, -31, 304, 228], snow: [55, 23, 191, 177], img: [150.78, 162.42, -23.68, -7.72] },
}
function CandPhoto({ color, chemistry }: { color: SnowColor; chemistry: number }) {
  const a = CAND_ART[color]
  const [bl, bt, bw, bh] = a.bg, [sl, st, sw, sh] = a.snow, [iw, ih, il, it] = a.img
  return (
    <div style={{ position: 'relative', height: 198, overflow: 'hidden', borderRadius: '24px 24px 0 0', background: 'linear-gradient(to top, #fff 43.7%, #e1f4ce 107%)' }}>
      <img src={`/cand/${color}-bg.webp`} alt="" style={{ position: 'absolute', left: bl, top: bt, width: bw, height: bh, objectFit: 'cover', maxWidth: 'none', opacity: a.bgOpacity ?? 1 }} />
      <div className="crop" aria-hidden style={{ position: 'absolute', left: sl, top: st, width: sw, height: sh }}>
        <img src={`/cand/${color}-snow.webp`} alt="" style={{ width: `${iw}%`, height: `${ih}%`, left: `${il}%`, top: `${it}%` }} />
      </div>
      <span className="t-label" style={{ position: 'absolute', left: 16, top: 16, padding: '6px 10px', borderRadius: 'var(--radius-pill)', background: 'var(--red-500)', color: 'var(--gray-100)' }}>케미 {chemistry}%</span>
    </div>
  )
}

// 알림함: 종을 누르면 지금까지 온 알림이 모여 있어요
export function Notices({ assistant, partner, hearts, fresh = [], onBack, onCandidates, onAccept, onCopy, instagram, onSaveInstagram }: { assistant: Assistant; partner?: string; hearts?: Hearts; fresh?: string[]; onBack: () => void; onCandidates: () => void; onAccept?: (h: HeartItem) => void; onCopy?: (instagram: string) => void; instagram?: string; onSaveInstagram?: (id: string) => Promise<boolean> }) {
  const kw = CHARACTERS[assistant.color].keyword
  // 서로 통한 마음(받은 쪽·보낸 쪽 어느 쪽이든 한 번만) → 인스타그램 아이디, 받기만 한 마음 → 눌러서 수락
  const matched = [...(hearts?.received ?? []), ...(hearts?.sent ?? [])].filter((h, i, all) => h.matched && all.findIndex((x) => x.snowmanId === h.snowmanId) === i)
  const waiting = (hearts?.received ?? []).filter((h) => !h.matched)
  const heartItems = [
    ...matched.map((h) => ({
      id: `m-${h.snowmanId}`, unread: fresh.includes(`m-${h.snowmanId}`), time: ago(h.createdAt), color: h.color, who: `${h.nickname}의 주인`,
      title: '마음이 통했어요! 🎄',
      body: h.instagram ? `@${h.instagram} · 눌러서 아이디 복사` : '상대가 아직 인스타그램 아이디를 적지 않았어요',
      onClick: h.instagram && onCopy ? () => onCopy(h.instagram!) : undefined,
    })),
    ...waiting.map((h) => ({
      id: `w-${h.snowmanId}`, unread: true, time: ago(h.createdAt), color: h.color, who: `${h.nickname}의 주인`,
      title: '나에게 마음을 보냈어요',
      body: '눌러서 마음을 돌려주면 서로의 인스타그램 아이디를 알려 드려요.',
      onClick: onAccept ? () => onAccept(h) : undefined,
    })),
  ]
  const base = [
    { id: 'cands', unread: true, time: '방금', title: '애인 후보 세 명을 데리고 왔어요!', body: '대화가 잘 통한 분들만 골랐어요. 한 분을 골라 주세요.', onClick: onCandidates },
    { id: 'chat', unread: false, time: '10분 전', title: `${irang(partner ?? '다른 비서')} 수다를 시작했어요`, body: '홈에서 실시간 대화를 엿볼 수 있어요.' },
    { id: 'born', unread: false, time: '오늘', title: `${kw} 눈사람이 태어났어요`, body: `저는 ${ieyo(assistant.name)}. 크리스마스까지 잘 부탁드려요!` },
  ]
  const items: { id: string; unread: boolean; time: string; title: string; body: string; onClick?: () => void; color?: SnowColor; who?: string }[] = [...heartItems, ...base]
  return (
    <section className="screen">
      <TopBar title="알림" onBack={onBack} />
      {onSaveInstagram && <MyInstagram initial={instagram ?? ''} onSave={onSaveInstagram} />}
      <div className="notice-list">
        {items.map((n) => (
          <button key={n.id} className={`notice${n.unread ? ' notice--unread' : ''}`} onClick={n.onClick} disabled={!n.onClick}>
            <Avatar color={n.color ?? assistant.color} size={44} />
            <span className="stack grow" style={{ gap: 2 }}>
              <span className="row row--between"><span className="t-caption c-gray500">{n.who ?? assistant.name}</span><span className="t-caption c-gray500">{n.time}</span></span>
              <span className="t-body-strong">{n.title}</span>
              <span className="t-body c-gray500">{n.body}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

const IG_RULE = /^[a-z0-9._]{1,30}$/

/** 알림함 맨 위: 내 인스타그램 아이디 보기·등록·수정. 서로 마음이 통한 상대에게만 전해져요 */
function MyInstagram({ initial, onSave }: { initial: string; onSave: (id: string) => Promise<boolean> }) {
  const [saved, setSaved] = useState(initial)
  const [editing, setEditing] = useState(false)
  const [id, setId] = useState(initial)
  const [busy, setBusy] = useState(false)
  const clean = id.trim().replace(/^@+/, '').toLowerCase()
  const ok = IG_RULE.test(clean)
  const save = async () => {
    if (!ok || busy) return
    setBusy(true)
    const done = await onSave(clean)
    setBusy(false)
    if (done) { setSaved(clean); setEditing(false) }
  }
  return (
    <div className="stack" style={{ gap: 8, margin: '4px 20px 12px', padding: '14px 16px', borderRadius: 16, background: 'var(--gray-50)', flex: 'none' }}>
      <div className="row row--between" style={{ alignItems: 'center' }}>
        <span className="stack" style={{ gap: 2 }}>
          <span className="t-caption c-gray500">내 인스타그램 · 마음이 통한 상대에게만 보여요</span>
          {!editing && <span className="t-body-strong">{saved ? `@${saved}` : '아직 등록하지 않았어요'}</span>}
        </span>
        {!editing && <button className="btn-small t-label" onClick={() => { setId(saved); setEditing(true) }}>{saved ? '수정' : '등록'}</button>}
      </div>
      {editing && (
        <>
          <label className={`ig-field${clean ? ' ig-field--filled' : ''}${clean && !ok ? ' ig-field--bad' : ''}`}>
            <span className="t-body-strong c-gray500" aria-hidden>@</span>
            <input className="t-body-strong" value={id} autoFocus onChange={(e) => setId(e.target.value.replace(/^@+/, ''))} onKeyDown={(e) => { if (e.key === 'Enter') save() }} placeholder="instagram_id" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" aria-label="인스타그램 아이디" />
          </label>
          {clean && !ok && <p className="t-caption c-red">영문 소문자, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요</p>}
          <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-small t-label" onClick={() => setEditing(false)} disabled={busy}>취소</button>
            <button className={`btn-small t-label${ok ? ' btn-small--red' : ''}`} onClick={save} disabled={!ok || busy}>{busy ? '저장 중…' : '저장'}</button>
          </div>
        </>
      )}
    </div>
  )
}

/** "방금", "5분 전", "2시간 전", "오늘" */
function ago(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (!Number.isFinite(min) || min < 1) return '방금'
  if (min < 60) return `${min}분 전`
  if (min < 24 * 60) return `${Math.floor(min / 60)}시간 전`
  return '오늘'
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
  const [picked, setPicked] = useState<number | null>(null)
  const goTo = (i: number) => { setSel(i); setPicked((p) => (p === i ? null : i)); track.current?.scrollTo({ left: i * STEP, behavior: 'smooth' }) }
  const cur = picked === null ? null : candidates[picked]
  return (
    <section className="screen">
      <TopBar title="애인 후보" onBack={onBack} />
      <div className="body" style={{ paddingTop: 32 }}>
        <Heading title="한 분을 골라 주세요" sub="고른 분과 제가 먼저 데이트해 볼게요!" />
      </div>
      <div ref={track} onScroll={onScroll}
        style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: '24px 20px 0', scrollPaddingLeft: 20, scrollbarWidth: 'none', flex: 'none' }}>
        {candidates.map((c, i) => (
          <div key={c.id} onClick={() => goTo(i)} role="button" aria-pressed={picked === i}
            className={`cand${picked === i ? ' cand--on' : ''}`}>
            <span className="cand__check" aria-hidden><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 7.2 5.8 10 11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <CandPhoto color={c.color} chemistry={c.chemistry} />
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
      <Bottom point={loading && cur ? `${gwawa(cur.assistantName)} 데이트 다녀오는 중…` : cur ? `${cur.assistantName}의 주인과 데이트하기` : '한 분을 골라 주세요'} onPoint={() => cur && onPick(cur)} disabled={!cur || loading} />
    </section>
  )
}

// M3 데이트 결과: 빨간 머리에 두 눈사람과 케미, 아래는 하이라이트와 다시 보기
export function DateResultScreen({ assistant, result, onBack, onRetry, onSend, toast }: { assistant: Assistant; result: DateResult; onBack: () => void; onWatch?: () => void; onRetry: () => void; onSend: () => Promise<HeartResult>; toast: (m: string) => void }) {
  const [heart, setHeart] = useState<'idle' | 'sending' | HeartResult>('idle')
  const send = async () => {
    setHeart('sending')
    const r = await onSend()
    // 저장에 실패했으면 "보냈어요"로 바꾸지 않고 다시 누를 수 있게
    if (r.failed) { toast(`마음을 보내지 못했어요. 다시 눌러 주세요 (${r.failed})`); setHeart('idle'); return }
    setHeart(r)
  }
  const owner = `${result.candidate.assistantName}의 주인`
  const copyId = async (id: string) => { try { await navigator.clipboard.writeText(id); toast('아이디를 복사했어요') } catch { toast('복사가 안 됐어요') } }
  return (
    <section className="screen screen--flush">
      <header style={{ flex: 'none', background: 'var(--red-500)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', paddingTop: 'max(44px, env(safe-area-inset-top))' }}>
        <div className="topbar" style={{ color: 'var(--gray-100)' }}>
          <div className="topbar__side">
            <button className="topbar__back" aria-label="뒤로" onClick={onBack} style={{ color: 'inherit' }}>
              <svg width="10" height="17" viewBox="0 0 10 17" fill="none" aria-hidden><path d="M8.5 1.5 1.5 8.5l7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <h1 className="topbar__title t-title2">데이트 결과</h1>
          <div className="topbar__side topbar__side--right" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 20px 20px' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', alignSelf: 'flex-start' }}>
            <span style={{ marginRight: -8 }}><Avatar color={assistant.color} size={60} /></span>
            <Avatar color={result.candidate.color} size={60} />
            <span style={{ position: 'absolute', left: 42, top: 16, width: 27, height: 27, borderRadius: 16, background: 'var(--white)', border: '1px solid var(--red-50)', display: 'grid', placeItems: 'center' }}>
              <img src="/heart.svg" width={16} height={16} alt="" />
            </span>
          </div>
          <span style={{ height: 8 }} />
          <p className="t-caption c-white" style={{ opacity: 0.8 }}>{assistant.name} × {result.candidate.assistantName}의 주인 · 12월 24일 데이트</p>
          <h2 className="t-display c-white">케미 {result.chemistry}점,<br />꽤 잘 맞았어요</h2>
        </div>
      </header>
      <div className="body body--grow" style={{ padding: '24px 20px 0', gap: 16 }}>
        <span className="t-title2">데이트 하이라이트</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', minHeight: 0, paddingBottom: 24, WebkitMaskImage: 'linear-gradient(to bottom, #000 calc(100% - 56px), transparent)', maskImage: 'linear-gradient(to bottom, #000 calc(100% - 56px), transparent)' }}>
          {result.verdict && (
            <div className="stack" style={{ gap: 10, padding: '14px 16px', borderRadius: 16, background: 'var(--red-50)', flex: 'none' }}>
              <span className="t-body-strong">눈사람들의 판단</span>
              <Verdict color={assistant.color} who={`내 눈사람 ${assistant.name}`} text={result.verdict.mine} />
              <Verdict color={result.candidate.color} who={`상대 눈사람 ${result.candidate.assistantName}`} text={result.verdict.theirs} />
            </div>
          )}
          {result.scenes.map((m, i) => {
            const tag = m.mood === 'heart' ? '설렘' : m.mood === 'crisis' ? '위기' : '평온'
            const bg = m.mood === 'heart' ? 'var(--red-50)' : 'var(--gray-50)'
            const chip = m.mood === 'heart' ? 'var(--red-500)' : m.mood === 'crisis' ? 'var(--gray-700)' : 'var(--gray-500)'
            const who = m.speaker === 'me' ? assistant.name : m.speaker === 'other' ? result.candidate.assistantName : ''
            const crisis = m.mood === 'crisis' ? result.crisisDetail : undefined
            return (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', borderRadius: 16, background: bg, flex: 'none' }}>
                <span className="t-caption c-white" style={{ padding: '3px 8px', borderRadius: 'var(--radius-pill)', background: chip, flex: 'none' }}>{tag}</span>
                <div className="stack grow" style={{ gap: 4 }}>
                  <span className="t-caption c-gray500">{i + 1}. {m.scene}</span>
                  <span className="t-body-strong">{m.event}</span>
                  {m.line && <span className="t-caption">“{m.line}”{who && <span className="c-gray500"> — {who}</span>}</span>}
                  {crisis && (
                    <div className="stack" style={{ gap: 4, marginTop: 6, paddingTop: 8, borderTop: '1px solid var(--gray-200)' }}>
                      <span className="t-caption"><b>왜 부딪쳤나</b> · {crisis.cause}</span>
                      <span className="t-caption"><b>{assistant.name}</b> “{crisis.mine}”</span>
                      <span className="t-caption"><b>{result.candidate.assistantName}</b> “{crisis.theirs}”</span>
                      <span className="t-caption"><b>어떻게 넘겼나</b> · {crisis.result}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {result.tip && (
            <div className="stack" style={{ gap: 4, padding: '14px 16px', borderRadius: 16, background: 'var(--gray-50)', flex: 'none' }}>
              <span className="t-caption c-gray500">실제로 만난다면</span>
              <span className="t-body-strong">{result.tip}</span>
            </div>
          )}
        </div>
      </div>
      <Bottom point={heart === 'sending' ? '마음 보내는 중…' : typeof heart === 'object' ? (heart.matched ? '인스타그램 아이디 다시 보기' : '마음을 보냈어요') : `${owner}에게 마음 보내기`} onPoint={() => (typeof heart === 'object' ? setHeart({ ...heart }) : send())} disabled={heart === 'sending'} text="다른 후보를 찾아볼래요" onText={onRetry} />
      {typeof heart === 'object' && (
        <HeartSheet key={JSON.stringify(heart)} res={heart} me={assistant} other={result.candidate} owner={owner} onCopy={copyId} />
      )}
    </section>
  )
}

/** 눈사람 한 명의 판단 한 줄 */
function Verdict({ color, who, text }: { color: Assistant['color']; who: string; text: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span style={{ flex: 'none' }}><Avatar color={color} size={32} /></span>
      <div className="stack" style={{ gap: 2 }}>
        <span className="t-caption c-gray500">{who}</span>
        <span className="t-caption">{text}</span>
      </div>
    </div>
  )
}

// 마음 보내기 결과 바텀시트: 서로 보냈으면 상대 인스타그램 아이디, 아니면 기다리는 중
function HeartSheet({ res, me, other, owner, onCopy }: { res: HeartResult; me: Assistant; other: Candidate; owner: string; onCopy: (id: string) => void }) {
  const [open, setOpen] = useState(true)
  if (!open) return null
  const close = () => setOpen(false)
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={res.matched ? '마음이 통했어요' : '마음을 보냈어요'}>
      <div className="sheet-dim" onClick={close} />
      <div className="sheet">
        <span className="sheet__handle" aria-hidden />
        <div className="heart-pair" aria-hidden>
          <img src={snowImg(me.color)} alt="" />
          <span className={`heart-pair__heart${res.matched ? ' heart-pair__heart--on' : ''}`}><img src="/heart.svg" width={18} height={18} alt="" /></span>
          <img src={snowImg(other.color)} alt="" />
        </div>
        {res.matched && res.instagram ? (
          <>
            <div className="stack" style={{ gap: 6, alignItems: 'center', textAlign: 'center' }}>
              <h2 className="t-title1">서로 마음이 통했어요!</h2>
              <p className="t-body c-gray500">{owner}도 주인님께 마음을 보냈어요.<br />주인님 아이디도 상대에게 전해졌어요.</p>
            </div>
            <div className="ig-card">
              <span className="t-caption c-gray500">{owner}의 인스타그램</span>
              <span className="t-title2">@{res.instagram}</span>
              <button className="btn-small t-label" onClick={() => onCopy(res.instagram!)}>복사</button>
            </div>
            <div className="stack" style={{ gap: 4, width: '100%' }}>
              <a className="btn-point t-button" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }} href={`https://instagram.com/${res.instagram}`} target="_blank" rel="noreferrer">인스타그램에서 보기</a>
              <TextButton onClick={close}>닫기</TextButton>
            </div>
          </>
        ) : (
          <>
            <div className="stack" style={{ gap: 6, alignItems: 'center', textAlign: 'center' }}>
              <h2 className="t-title1">{owner}에게<br />마음을 보냈어요</h2>
              <p className="t-body c-gray500">상대도 마음을 보내면<br />서로의 인스타그램 아이디를 알려 드릴게요.</p>
            </div>
            <div className="stack" style={{ width: '100%' }}>
              <PointButton onClick={close}>확인</PointButton>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// 데이트 엿보기: 장면 5개를 3.5초씩 넘기며 두 눈사람이 다가가거나(설렘) 멀어져요(위기)
const SCENE_MS = 3500
const WALK_MS = 1300
// 장소별 배경: public/date/{키}.webp (저녁은 붕어빵 노점). 회전목마·다리 야경·아이스링크는 서버에 장면이 생기면 쓰여요
const SCENE_BG: Record<string, string> = {
  '트리 앞에서 만남': 'tree', '카페': 'cafe', '크리스마스 마켓': 'market', '저녁': 'dinner', '식당 앞': 'dinner', '눈길 산책': 'walk', '붕어빵 가게 앞': 'dinner', bungeoppang: 'dinner',
  tree: 'tree', cafe: 'cafe', market: 'market', dinner: 'dinner', walk: 'walk',
  carousel: 'carousel', bridge: 'bridge', rink: 'rink', 회전목마: 'carousel', '다리 야경': 'bridge', 전망대: 'bridge', 아이스링크: 'rink', 스케이트장: 'rink',
  만남: 'tree', '마켓 구경': 'market', '줄 서기': 'cafe', 붕어빵: 'dinner', 헤어짐: 'tree',
}
const sceneBg = (scene: string) => `url(/date/${SCENE_BG[scene] ?? 'none'}.webp), url(/hero/town-bg.png)`
function gaugeAt(result: DateResult, i: number) {
  const n = result.scenes.length
  if (i >= n - 1) return result.chemistry
  const mood = result.scenes[i].mood
  const base = 40 + (result.chemistry - 40) * ((i + 1) / n)
  return Math.max(5, Math.min(99, Math.round(base + (mood === 'heart' ? 8 : mood === 'crisis' ? -12 : 0))))
}
export function DateWatch({ assistant, result, onDone }: { assistant: Assistant; result: DateResult; onDone: () => void }) {
  const [i, setI] = useState(0)
  const n = result.scenes.length
  const last = i >= n - 1
  useEffect(() => {
    if (last) return
    const t = setTimeout(() => setI((k) => k + 1), SCENE_MS); return () => clearTimeout(t)
  }, [i, last])
  // 장소를 옮길 때마다 옆모습으로 걸어 들어온 뒤 돌아서요
  const [walking, setWalking] = useState(true)
  useEffect(() => {
    setWalking(true)
    const t = setTimeout(() => setWalking(false), WALK_MS); return () => clearTimeout(t)
  }, [i])
  const s = result.scenes[i]
  const mine = i % 2 === 0
  const gap = s.mood === 'heart' ? 18 : s.mood === 'crisis' ? -22 : 0
  const score = gaugeAt(result, i)
  return (
    <section className="screen">
      <TopBar title="데이트 엿보기" onBack={onDone} />
      <div className="body body--grow" style={{ gap: 16, paddingBottom: 0 }}>
        <div className="stack" style={{ gap: 4, flex: 'none' }}>
          <p className="t-caption c-gray500">{assistant.name} × {result.candidate.assistantName}</p>
          <h2 className="t-title1">{last ? '데이트가 끝났어요' : '눈사람들이 데이트 중이에요'}</h2>
        </div>
        <div className="stack" style={{ gap: 6, flex: 'none' }}>
          <div className="row row--between">
            <span className="t-label c-gray500">케미 게이지</span>
            <span className="t-title2 c-red">{score}</span>
          </div>
          <div className="date-gauge__track"><div className="date-gauge__fill" style={{ width: `${score}%` }} /></div>
        </div>
        <div className="date-stage">
          <div key={`bg${i}`} className="date-stage__bg" style={{ backgroundImage: sceneBg(s.scene) }} />
          <div className={`date-stage__tint date-stage__tint--heart${s.mood === 'heart' ? ' is-on' : ''}`} />
          <div className={`date-stage__tint date-stage__tint--crisis${s.mood === 'crisis' ? ' is-on' : ''}`} />
          <div className="date-stage__head" key={`h${i}`}>
            <span className="t-label" style={{ opacity: 0.8 }}>장면 {i + 1}/{n} · {s.scene}</span>
            <span className="t-body-strong" style={{ animationDelay: '.1s' }}>{s.event}</span>
          </div>
          {([['me', assistant.color, assistant.name, 1], ['you', result.candidate.color, result.candidate.assistantName, -1]] as const).map(([who, color, name, face]) => {
            const speaking = (who === 'me') === mine
            // 걷는 중·설렘엔 서로를 보고, 위기엔 등을 돌려요(옆모습). 평소엔 앞모습
            const side = hasSide(color) && (walking || s.mood !== 'calm')
            const lookRight = walking || s.mood === 'heart' ? face === 1 : face === -1
            return (
              <div key={`${who}${i}`} className={`date-snow date-snow--${who} is-${s.mood}`} style={{ transform: `translateX(${gap * face}px)`, ['--face' as string]: face }}>
                <div className={`date-snow__body${side && !lookRight ? ' is-flip' : ''}`}>
                  <img className={speaking ? 'is-speaking' : 'is-listening'} src={side ? snowSide(color) : snowImg(color)} alt={name} style={{ animationDelay: speaking ? '1.4s, 2.15s' : '1.9s, 3s' }} />
                </div>
              </div>
            )
          })}
          {i > 0 && (
            <button type="button" className="date-nav date-nav--prev" onClick={() => setI(i - 1)} aria-label="이전 장소">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
            </button>
          )}
          {!last && (
            <button type="button" className="date-nav date-nav--next" onClick={() => setI(i + 1)} aria-label="다음 장소">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
            </button>
          )}
          <p key={`b${i}`} className={`date-bubble t-body-strong ${mine ? 'date-bubble--me' : 'date-bubble--you'}`}>{s.line}</p>
          {s.mood === 'heart' && (
            <div key={`m${i}`} aria-hidden>
              {[-26, 4, 30, -8].map((x, k) => <img key={k} className="date-heart" src="/heart.svg" alt="" style={{ left: `calc(50% + ${x}px)`, animationDelay: `${0.6 + k * 0.45}s` }} />)}
            </div>
          )}
          {s.mood === 'crisis' && (
            <svg key={`z${i}`} className="date-break" width="48" height="44" viewBox="0 0 44 40" aria-hidden>
              <path className="date-break__l" d="M22 8C18 2 4 2 4 14c0 10 10 17 18 24l-3-10 5-7-5-7 3-6Z" />
              <path className="date-break__r" d="M22 8c4-6 18-6 18 6 0 10-10 17-18 24l-3-10 5-7-5-7 3-6Z" />
            </svg>
          )}
          {s.mood !== 'calm' && <span key={`t${i}`} className={`date-mood date-mood--${s.mood} t-label`}>{s.mood === 'heart' ? '설렘!' : '파토 위기!'}</span>}
        </div>
        <div className="date-steps">
          {result.scenes.map((x, j) => <button key={j} onClick={() => setI(j)} aria-current={j === i ? 'step' : undefined} className={`date-step t-caption${j < i ? ' is-done' : ''}${j === i ? ' is-now' : ''}`}>{x.scene}</button>)}
        </div>
      </div>
      <Bottom point={last ? '데이트 결과 보기' : '건너뛰고 결과 보기'} onPoint={onDone} />
    </section>
  )
}
