import { useEffect, useState } from 'react'
import { KAKAO_LOGIN_URL, acceptHeart, createAssistant, getHearts, type Hearts, getCandidates, getLiveChat, getMetAssistants, getMyAssistant, restoreLogin, saveTraits, myInstagram, saveInstagram, sendHeart, simulateDate, useMock, type MetAssistant } from './api/client'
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
    if (step === 'home' || step === 'notices') getHearts().then(setHearts)
    if (step === 'home') {
      getLiveChat().then(setChat).catch(() => toast('대화를 불러오지 못했어요'))
      getMetAssistants().then(setMet).catch(() => setMet([]))
    }
    if (step === 'candidates' && candidates.length === 0) getCandidates().then(setCandidates).catch(() => toast('후보를 불러오지 못했어요'))
  }, [step, candidates.length])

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
      {step === 'insta' && <Instagram initial={myInstagram()} onBack={() => go('review')} onNext={async (id) => { await saveInstagram(id); go('born') }} />}
      {step === 'born' && assistant && <SnowmanBorn assistant={assistant} onNext={() => go('how')} />}
      {step === 'how' && assistant && <HowItWorks assistant={assistant} onBack={() => go('born')} onNext={() => go('home')} />}
      {step === 'home' && assistant && <Home assistant={assistant} chat={chat} met={met} onCandidates={() => go('candidates')} onNotices={() => go('notices')} />}
      {step === 'notices' && assistant && <Notices assistant={assistant} partner={met[0]?.name} hearts={hearts} onBack={() => go('home')} onCandidates={() => go('candidates')}
        onAccept={async (h) => { const r = await acceptHeart(h); toast(r.matched ? (r.instagram ? `마음이 통했어요! @${r.instagram}` : '마음이 통했어요!') : '마음을 보내지 못했어요. 다시 눌러 주세요'); setHearts(await getHearts()) }}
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
