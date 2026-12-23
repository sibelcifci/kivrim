import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isCorrect, ITEMS, questionFor, ROUND, type Game } from './games'
import { newSeed } from './rng'
import { CHALLENGE_LEVEL, challengeHash, median, nextProgress, points, type Answer, type Challenge } from './session'
import { Plan, StageView } from './Stage'
import { lastLevel, type Data, type Session } from './store'

type Phase = 'intro' | 'practice' | 'play' | 'result'

export function Play(props: {
  game: Game; seed: string; challenge: Challenge | null; data: Data
  onFinish: (s: Session) => void; onCalm: (calm: boolean) => void; onAgain: () => void; onHome: () => void
}) {
  const { game, seed, challenge, data } = props
  const [phase, setPhase] = useState<Phase>('intro')
  const [practiceSeed] = useState(newSeed)
  const [index, setIndex] = useState(0)
  // Meydan okumada herkes aynı düzeyden başlar; normalde kaldığın yerin bir altından.
  const [startLevel] = useState(() => (challenge ? CHALLENGE_LEVEL : Math.max(1, lastLevel(data, game.id) - 1)))
  const [progress, setProgress] = useState({ level: startLevel, streak: 0 })
  const [answers, setAnswers] = useState<(Answer & { points: number })[]>([])
  const calm = challenge ? challenge.calm : data.calm
  const score = answers.reduce((sum, a) => sum + a.points, 0)

  function next(answer: Answer, limitMs: number) {
    const after = nextProgress(progress, answer.correct)
    setProgress(after)
    setIndex(index + 1)
    if (phase === 'practice') return
    const all = [...answers, { ...answer, points: points(answer, limitMs, calm) }]
    setAnswers(all)
    if (all.length < ROUND) return
    setPhase('result')
    props.onFinish({
      game: game.id, at: new Date().toISOString(), calm,
      score: all.reduce((sum, a) => sum + a.points, 0),
      correct: all.filter((a) => a.correct).length,
      total: ROUND,
      ms: Math.round(median(all.map((a) => a.ms))),
      level: Math.max(...all.map((a) => a.level)),
      last: after.level,
    })
  }
  function start(to: Phase) {
    setIndex(0)
    setAnswers([])
    setProgress({ level: to === 'practice' ? 1 : startLevel, streak: 0 })
    setPhase(to)
  }

  if (phase === 'intro')
    return (
      <main className="play intro">
        <button type="button" className="text" onClick={props.onHome}>Oyunlara dön</button>
        <h1>{game.name}</h1>
        {challenge && !challenge.score && <p className="versus">Meydan okuma turu: bitirince aynı soruları arkadaşına gönderebilirsin.</p>}
        {challenge && challenge.score > 0 && <p className="versus">Arkadaşın <b>{challenge.score}</b> puan yaptı. Sana aynı sorular gelecek{challenge.calm ? ', süre sınırı yok' : ', süre var'}.</p>}
        <ol>{game.how.map((h) => <li key={h}>{h}</li>)}</ol>
        {!challenge && (
          <label className="check">
            <input type="checkbox" checked={data.calm} onChange={(e) => props.onCalm(e.target.checked)} />
            Sakin mod: süre sınırı yok
          </label>
        )}
        <div className="row">
          <button type="button" className="primary" onClick={() => start('play')}>Başla</button>
          <button type="button" className="secondary" onClick={() => start('practice')}>Önce alıştırma yap</button>
        </div>
      </main>
    )

  if (phase === 'result')
    return <Result {...props} calm={calm} answers={answers} score={score} />

  const practice = phase === 'practice'
  return (
    <main className="play">
      <header className="bar">
        <button type="button" className="text" onClick={practice ? () => setPhase('intro') : props.onHome}>{practice ? 'Alıştırmayı bitir' : 'Bırak'}</button>
        <span>{practice ? 'Alıştırma, puan yok' : `${index + 1} / ${ROUND}`}</span>
        <span>Düzey {progress.level}</span>
      </header>
      <Round
        key={`${phase}${index}`}
        game={game} seed={practice ? practiceSeed : seed} index={index} level={progress.level}
        calm={calm || practice} onDone={next}
      />
    </main>
  )
}

const KEYS: Record<string, string> = { ArrowLeft: 'sol', ArrowRight: 'sağ', ArrowUp: 'yukarı', ArrowDown: 'aşağı' }

function Round({ game, seed, index, level, calm, onDone }: {
  game: Game; seed: string; index: number; level: number; calm: boolean; onDone: (a: Answer, limitMs: number) => void
}) {
  const q = useMemo(() => questionFor(game, seed, index, level), [game, seed, index, level])
  const steps = q.stage.type === 'file' ? q.stage.steps.length : 0
  const stepMs = q.stage.type === 'file' ? q.stage.stepMs : 0
  const [step, setStep] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [result, setResult] = useState<Answer | null>(null)
  const began = useRef(0)
  const nextRef = useRef<HTMLButtonElement>(null)
  const watching = step < steps

  const answer = useCallback((ids: string[], timeout = false) => {
    setPicked(ids)
    setResult((r) => r ?? {
      correct: !timeout && isCorrect(q, ids), level,
      ms: timeout ? q.limitMs : Math.round(performance.now() - began.current),
    })
  }, [q, level])

  useEffect(() => {
    if (!watching || calm) return
    const t = setTimeout(() => setStep((s) => s + 1), stepMs)
    return () => clearTimeout(t)
  }, [watching, calm, step, stepMs])

  useEffect(() => { if (!watching) began.current = performance.now() }, [watching])

  useEffect(() => {
    if (watching || calm || result) return
    const t = setTimeout(() => answer([], true), q.limitMs)
    return () => clearTimeout(t)
  }, [watching, calm, result, q, answer])

  // Doğruysa kendiliğinden geçer; yanlışta açıklamayı okumak için beklenir.
  useEffect(() => {
    if (!result) return
    if (!result.correct) { nextRef.current?.focus(); return }
    const t = setTimeout(() => onDone(result, q.limitMs), 650)
    return () => clearTimeout(t)
  }, [result])

  useEffect(() => {
    if (q.kind !== 'single' || result) return
    const onKey = (e: KeyboardEvent) => {
      const id = KEYS[e.key]
      if (!id || e.repeat || !q.options.some((o) => o.id === id)) return
      e.preventDefault()
      answer([id])
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [q, result, answer])

  function choose(id: string) {
    if (result) return
    if (q.kind === 'single') return answer([id])
    if (picked.includes(id)) return setPicked(picked.filter((p) => p !== id))
    if (q.kind === 'order' && picked.length >= q.answer.length) return
    setPicked([...picked, id])
  }

  const labels = picked.map((id) => q.options.find((o) => o.id === id)?.label ?? '')
  return (
    <div className={`round ${result ? (result.correct ? 'right' : 'wrong') : ''}`} data-game={game.id}>
      {!calm && !result && !watching && <div className="timer" aria-hidden="true"><i style={{ animationDuration: `${q.limitMs}ms` }} /></div>}
      <h1>{watching ? 'Fileyi aklında tut' : q.prompt}</h1>
      <StageView stage={q.stage} step={step} picked={labels} />
      {watching ? (
        calm && <button type="button" className="primary" onClick={() => setStep(step + 1)}>Sonraki</button>
      ) : (
        <div className={`options ${q.stage.type}`} role="group" aria-label="Seçenekler">
          {q.options.map((o) => (
            <button
              key={o.id} type="button" disabled={Boolean(result)} data-option={o.id}
              aria-pressed={q.kind === 'single' ? undefined : picked.includes(o.id)}
              className={result ? (q.answer.includes(o.id) ? 'good' : picked.includes(o.id) ? 'bad' : '') : ''}
              onClick={() => choose(o.id)} aria-label={o.cells ? o.label : undefined}
            >
              {o.cells && q.stage.type === 'plan' ? <Plan cells={o.cells} size={q.stage.size} /> : (
                <>{ITEMS[o.id] && <span aria-hidden="true">{ITEMS[o.id]}</span>}{o.label}</>
              )}
            </button>
          ))}
        </div>
      )}
      {!watching && !result && q.kind !== 'single' && (
        <button type="button" className="primary" disabled={!picked.length} onClick={() => answer(picked)}>Tamam</button>
      )}
      <div className="verdict" role="status">
        {result && <p><b>{result.correct ? '✓ Doğru' : '✗ Olmadı'}</b> {!result.correct && q.why}</p>}
        {result && !result.correct && <button type="button" ref={nextRef} className="primary" onClick={() => onDone(result, q.limitMs)}>Devam</button>}
      </div>
    </div>
  )
}

function Result({ game, seed, challenge, data, calm, answers, score, onAgain, onHome }: {
  game: Game; seed: string; challenge: Challenge | null; data: Data; calm: boolean
  answers: (Answer & { points: number })[]; score: number; onAgain: () => void; onHome: () => void
}) {
  const [copied, setCopied] = useState('')
  const [nextSeed] = useState(newSeed)
  const correct = answers.filter((a) => a.correct).length
  const previous = data.sessions.slice(0, -1).filter((s) => s.game === game.id && s.calm === calm)
  const best = Math.max(0, ...previous.map((s) => s.score))
  // Normal oyunda düzey kişiye göre başladığı için yalnızca meydan okuma turu paylaşılır.
  const link = `${location.origin}${location.pathname}${challengeHash({ game: game.id, seed, calm, score })}`

  async function share() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Bağlantı kopyalandı. Arkadaşına gönder.')
    } catch {
      setCopied('Kopyalanamadı. Aşağıdaki bağlantıyı elle kopyala.')
    }
  }
  const versus = challenge && challenge.score > 0 && (score > challenge.score ? 'Arkadaşını geçtin.' : score === challenge.score ? 'Berabere kaldınız.' : `Arkadaşın ${challenge.score - score} puan önde.`)

  return (
    <main className="play result">
      <h1>{score} puan</h1>
      <p className="versus">{versus || (!previous.length ? 'İlk turun, kıvrım çizgine eklendi.' : score > best ? `Yeni rekor. Eskisi ${best} idi.` : `Rekorun ${best}.`)}</p>
      <ol className="marks" aria-label="Soruların sonucu">
        {answers.map((a, i) => (
          <li key={i} className={a.correct ? 'ok' : ''} style={{ height: `${18 + a.level * 6}px` }} aria-label={`${i + 1}. soru, düzey ${a.level}, ${a.correct ? 'doğru' : 'yanlış'}`}>
            {a.correct ? '✓' : '✗'}
          </li>
        ))}
      </ol>
      <dl>
        <div><dt>Doğru</dt><dd>{correct} / {answers.length}</dd></div>
        <div><dt>En yüksek düzey</dt><dd>{Math.max(...answers.map((a) => a.level))}</dd></div>
        <div><dt>Ortanca süre</dt><dd>{(median(answers.map((a) => a.ms)) / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn</dd></div>
      </dl>
      <div className="row">
        <button type="button" className="primary" onClick={onAgain}>Yeniden oyna</button>
        {challenge ? <button type="button" className="secondary" onClick={share}>Sen de meydan oku</button>
          : <a className="secondary" href={challengeHash({ game: game.id, seed: nextSeed, calm, score: 0 })}>Meydan okuma turu</a>}
        <button type="button" className="text" onClick={onHome}>Oyunlara dön</button>
      </div>
      {!challenge && <p className="lead">Meydan okuma turunda herkes düzey {CHALLENGE_LEVEL}’ten başlar ve aynı soruları görür. Bitince bağlantını paylaşırsın.</p>}
      {copied && <p role="status">{copied}</p>}
      {copied && <input readOnly value={link} aria-label="Meydan okuma bağlantısı" onFocus={(e) => e.target.select()} />}
    </main>
  )
}
