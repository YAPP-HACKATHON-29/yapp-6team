import { useEffect, useRef, useState } from 'react'
import { KAKAO_LOGIN_URL, acceptHeart, syncInstagram, createAssistant, getHearts, heartAlertKeys, markHeartsSeen, seenHeartKeys, type Hearts, getCandidates, getLiveChat, getMetAssistants, getMyAssistant, restoreLogin, saveTraits, myInstagram, saveInstagram, sendHeart, simulateDate, useMock, type MetAssistant } from './api/client'
import type { Assistant, Candidate, ChatMessage, DateResult } from './data/types'
import { HowItWorks, Instagram, Intro, Paste, ProfileReview, PromptCopy, SnowmanBorn } from './screens/Onboarding'
import { Candidates, DateResultScreen, DateWatch, Home, Notices } from './screens/Main'

type Step = 'intro' | 'prompt' | 'paste' | 'review' | 'insta' | 'born' | 'how' | 'home' | 'notices' | 'candidates' | 'result' | 'watch'

export default function App() {
  const [step, setStep] = useState<Step>('intro')
  const [assistant, setAssistant] = useState<Assistant | null>(null)
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [met, setMet] = useState<MetAssistant[]>([])
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [result, setResult] = useState<DateResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [hearts, setHearts] = useState<Hearts>({ received: [], sent: [] })
  // 알림함을 열었을 때 새로 보인 알림 (강조용). 알림함을 나가면 비워요
  const [fresh, setFresh] = useState<string[]>([])
  const [, setSeenVersion] = useState(0)
  const toasted = useRef(new Set<string>())
  const synced = useRef(false)

  const toast = (m: string) => { setToastMsg(m); setTimeout(() => setToastMsg(null), 1800) }
  const go = (s: Step) => { setStep(s); window.scrollTo(0, 0) }

  // 카카오 로그인에서 돌아왔을 때 (/?login=ok|cancel|fail|unavailable).
  // 실패해도 로그인 없이 다음 화면으로 넘어가서 시연이 막히지 않게 해요.
  useEffect(() => {
    const login = new URLSearchParams(window.location.search).get('login')
    if (!login) return
    window.history.replaceState(null, '', window.location.pathname)
    if (login !== 'ok') {
      toast(login === 'cancel' ? '로그인을 취소했어요. 그냥 시작할게요' : '카카오 로그인 없이 시작할게요')
      go('prompt')
      return
    }
    restoreLogin()
      .then(async (s) => {
        if (!s.hasSnowman) return go('prompt')
        setAssistant(await getMyAssistant())
        go('home')
      })
      .catch(() => { toast('카카오 로그인 없이 시작할게요'); go('prompt') })
  }, [])

  const startKakao = () => {
    if (useMock) return go('prompt')
    window.location.href = KAKAO_LOGIN_URL
  }

  useEffect(() => {
    if (step === 'home') {
      getLiveChat().then(setChat).catch(() => toast('대화를 불러오지 못했어요'))
      getMetAssistants().then(setMet).catch(() => setMet([]))
    }
    if (step === 'candidates' && candidates.length === 0) getCandidates().then(setCandidates).catch(() => toast('후보를 불러오지 못했어요'))
  }, [step, candidates.length])

  // 인스타그램 아이디를 서버와 맞춰요 (홈에 처음 들어올 때 한 번)
  useEffect(() => {
    if (step !== 'home' || synced.current) return
    synced.current = true
    syncInstagram()
  }, [step])

  // 마음 알림: 홈·알림함에 있는 동안 15초마다 다시 불러와요 (앱이 뒤에 있으면 쉬어요)
  useEffect(() => {
    if (step !== 'home' && step !== 'notices') return
    let alive = true
    const load = async () => {
      if (document.hidden) return
      const h = await getHearts()
      if (alive) setHearts(h)
    }
    load()
    const t = setInterval(load, 15_000)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', onVisible) }
  }, [step])

  const alertKeys = heartAlertKeys(hearts)
  const seen = seenHeartKeys()
  const unseen = alertKeys.filter((k) => !seen.has(k))

  // 홈에서 새 알림이 생기면 토스트로 한 번 알려요
  useEffect(() => {
    if (step !== 'home') return
    const added = unseen.filter((k) => !toasted.current.has(k))
    if (added.length === 0) return
    added.forEach((k) => toasted.current.add(k))
    toast(added.some((k) => k.startsWith('m-')) ? '마음이 통했어요! 알림함에서 확인해 보세요' : '누군가 마음을 보냈어요! 알림함을 열어 보세요')
  }, [step, unseen.join(',')])

  // 알림함에 있는 동안 보인 알림은 본 것으로 처리하고, 이번에 처음 본 것만 강조해요
  useEffect(() => {
    if (step !== 'notices') { setFresh([]); return }
    if (unseen.length === 0) return
    setFresh((f) => [...new Set([...f, ...unseen])])
    markHeartsSeen(unseen)
    setSeenVersion((v) => v + 1)
  }, [step, unseen.join(',')])

  const onPaste = async (text: string) => {
    setLoading(true)
    try { setAssistant(await createAssistant(text)); go('review') } catch { toast('비서를 만들지 못했어요. 다시 시도해 주세요') } finally { setLoading(false) }
  }
  const onPick = async (c: Candidate) => {
    setLoading(true)
    try { setResult(await simulateDate(c)); go('watch') } catch { toast('데이트를 다녀오지 못했어요') } finally { setLoading(false) }
  }

  return (
    <main className="app">
      {step === 'intro' && <Intro onNext={startKakao} />}
      {step === 'prompt' && <PromptCopy onBack={() => go('intro')} onNext={() => go('paste')} toast={toast} />}
      {step === 'paste' && <Paste onBack={() => go('prompt')} onSubmit={onPaste} loading={loading} />}
      {step === 'review' && assistant && (
        <ProfileReview assistant={assistant} onBack={() => go('paste')} onNext={async (traits) => { setAssistant(await saveTraits(assistant, traits)); go('insta') }} />
      )}
      {step === 'insta' && <Instagram initial={myInstagram()} onBack={() => go('review')} onNext={async (id) => { if (!(await saveInstagram(id))) toast('인스타그램 아이디를 서버에 저장하지 못했어요. 알림함에서 다시 등록해 주세요'); go('born') }} />}
      {step === 'born' && assistant && <SnowmanBorn assistant={assistant} onNext={() => go('how')} />}
      {step === 'how' && assistant && <HowItWorks assistant={assistant} onBack={() => go('born')} onNext={() => go('home')} />}
      {step === 'home' && assistant && <Home assistant={assistant} chat={chat} met={met} alerts={unseen.length} onCandidates={() => go('candidates')} onNotices={() => go('notices')} />}
      {step === 'notices' && assistant && <Notices assistant={assistant} partner={met[0]?.name} hearts={hearts} fresh={fresh} onBack={() => go('home')} onCandidates={() => go('candidates')}
        onAccept={async (h) => { const r = await acceptHeart(h); toast(r.failed ? `마음을 보내지 못했어요. 다시 눌러 주세요 (${r.failed})` : r.matched ? (r.instagram ? `마음이 통했어요! @${r.instagram}` : '마음이 통했어요!') : '마음을 보냈어요'); setHearts(await getHearts()) }}
        onCopy={(id) => { navigator.clipboard?.writeText(id).catch(() => {}); toast(`@${id} 복사했어요`) }}
        instagram={myInstagram()}
        onSaveInstagram={async (id) => { const ok = await saveInstagram(id); toast(ok ? `@${id} 로 저장했어요` : '저장하지 못했어요. 다시 시도해 주세요'); return ok }} />}
      {step === 'candidates' && assistant && (
        <Candidates assistant={assistant} candidates={candidates} onBack={() => go('home')} onPick={onPick} loading={loading} />
      )}
      {step === 'result' && assistant && result && (
        <DateResultScreen assistant={assistant} result={result} onBack={() => go('candidates')} onWatch={() => go('watch')} onRetry={() => go('candidates')} onSend={() => sendHeart(result.candidate)} toast={toast} />
      )}
      {step === 'watch' && assistant && result && <DateWatch assistant={assistant} result={result} onDone={() => go('result')} />}
      {toastMsg && <div className="toast t-label">{toastMsg}</div>}
    </main>
  )
}
