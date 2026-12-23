import type { Session } from './store'

const STEP = 26
const ROW = 84
const PER_ROW = 24

/** Her oyun çizgiye bir kıvrım ekler; kıvrımın boyu doğru oranıdır. */
export function FoldLine({ sessions }: { sessions: Session[] }) {
  const shown = sessions.slice(-PER_ROW * 3)
  const rows = Math.max(1, Math.ceil(shown.length / PER_ROW))
  const width = PER_ROW * STEP * 2 + 20
  const paths = Array.from({ length: rows }, (_, row) => {
    const base = ROW * (row + 1) - 12
    const folds = shown.slice(row * PER_ROW, (row + 1) * PER_ROW)
    const r = STEP / 2
    let d = `M0 ${base}`
    if (folds.length) d += `H1a${r} ${r} 0 0 0 ${r} ${-r}`
    folds.forEach((s, i) => {
      const top = base - 16 - 44 * (s.total ? s.correct / s.total : 0)
      const last = i === folds.length - 1
      d += `V${top + r}a${r} ${r} 0 0 1 ${STEP} 0V${base - r}`
      d += last ? `a${r} ${r} 0 0 0 ${r} ${r}` : `a${r} ${r} 0 0 0 ${STEP} 0`
    })
    return `${d}H${width}`
  })
  return (
    <svg className="fold" viewBox={`-5 0 ${width + 10} ${ROW * rows}`} role="img"
      aria-label={sessions.length ? `${sessions.length} oyunluk kıvrım çizgin` : 'Henüz kıvrım yok, düz bir çizgi'}>
      {paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}
