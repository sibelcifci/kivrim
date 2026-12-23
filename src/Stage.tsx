import { ITEMS, type Cells, type Direction, type Shape, type Stage } from './games'

export function Plan({ cells, size }: { cells: Cells; size: number }) {
  return (
    <svg className="plan" viewBox={`0 0 ${size * 10 + 2} ${size * 10 + 2}`} aria-hidden="true">
      {Array.from({ length: size * size }, (_, i) => (
        <rect key={i} x={(i % size) * 10 + 2} y={Math.floor(i / size) * 10 + 2} width="8" height="8" rx="1.500" className={cells.includes(i) ? 'on' : ''} />
      ))}
    </svg>
  )
}

const SHAPES: Record<Shape, React.ReactNode> = {
  üçgen: <polygon points="50,6 96,92 4,92" />,
  kare: <rect x="9" y="9" width="82" height="82" />,
  beşgen: <polygon points="50,4 97,40 79,95 21,95 3,40" />,
  daire: <circle cx="50" cy="50" r="45" />,
  elips: <ellipse cx="50" cy="50" rx="48" ry="33" />,
  damla: <path d="M50 4C62 28 88 42 88 62a38 34 0 01-76 0C12 42 38 28 50 4z" />,
}
const upper = (d: Direction) => d.toLocaleUpperCase('tr-TR')

export function StageView({ stage, step, picked }: { stage: Stage; step: number; picked: string[] }) {
  switch (stage.type) {
    case 'file': {
      const s = stage.steps[step]
      if (!s) return <div className="stage bag"><span className="big" aria-hidden="true">🛍️</span></div>
      return (
        <div className={`stage bag ${s.add ? 'in' : 'out'}`} aria-live="assertive">
          <span className="big" key={step} aria-hidden="true">{ITEMS[s.item]}</span>
          <strong>{s.add ? '+' : '−'} {s.item}</strong>
          <span>{s.add ? 'fileye girdi' : 'fileden çıktı'}</span>
          <small>{step + 1} / {stage.steps.length}</small>
        </div>
      )
    }
    case 'makas':
      return (
        <div className="stage makas" role="img" aria-label={`Vagonda ${stage.shape} içinde ${stage.number}`}>
          <svg viewBox="0 0 100 100">{SHAPES[stage.shape]}<text x="50" y={stage.shape === 'üçgen' ? 76 : 66} textAnchor="middle">{stage.number}</text></svg>
        </div>
      )
    case 'tabela':
      return (
        <div className={`stage tabela at-${stage.place}`} role="img"
          aria-label={`${stage.flipped ? 'Baş aşağı asılı' : 'Düz asılı'} tabelada ${upper(stage.word)} yazıyor`}>
          <span className={stage.flipped ? 'flipped' : ''}>{upper(stage.word)}</span>
        </div>
      )
    case 'plan':
      return <div className="stage" role="img" aria-label="Döndürülecek plan"><Plan cells={stage.cells} size={stage.size} /></div>
    case 'terazi':
      return (
        <ul className="stage scales">
          {stage.pairs.map((p, i) => (
            <li key={i} aria-label={`${p.heavy === 'left' ? p.left : p.right}, ${p.heavy === 'left' ? p.right : p.left} ürününden ağır`}>
              <svg viewBox="0 0 120 74" aria-hidden="true">
                <path d="M60 14V68M44 70H76" />
                <g transform={`rotate(${p.heavy === 'left' ? -13 : 13} 60 16)`}><path d="M16 16H104" /></g>
                {([['left', 17, p.left], ['right', 103, p.right]] as const).map(([side, x, item]) => {
                  const y = p.heavy === side ? 27 : 7
                  return <g key={side}><path d={`M${x} ${y}V${y + 12}M${x - 16} ${y + 34}H${x + 16}`} /><text x={x} y={y + 31} textAnchor="middle">{ITEMS[item]}</text></g>
                })}
              </svg>
            </li>
          ))}
        </ul>
      )
    case 'hece':
      return (
        <div className="stage hece">
          <p>{stage.clue}</p>
          <div>{Array.from({ length: stage.slots }, (_, i) => <span key={i}>{picked[i] ?? ''}</span>)}</div>
        </div>
      )
  }
}
