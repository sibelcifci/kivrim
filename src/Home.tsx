import { useRef, useState } from 'react'
import { FoldLine } from './FoldLine'
import { gameById, GAMES, type Game, type GameId } from './games'
import { dailyThree, dayKey, lastLevel, parseData, type Data } from './store'

export function Home({ data, onData, onPlay }: { data: Data; onData: (d: Data) => void; onPlay: (g: Game) => void }) {
  const [skip, setSkip] = useState<GameId[]>([])
  const [message, setMessage] = useState('')
  const [confirming, setConfirming] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const today = dayKey(new Date())
  const three = dailyThree(today, data.hidden, skip)
  const playedToday = new Set(data.sessions.filter((s) => dayKey(new Date(s.at)) === today).map((s) => s.game))
  const visible = GAMES.length - data.hidden.length

  function toggle(id: GameId) {
    onData({ ...data, hidden: data.hidden.includes(id) ? data.hidden.filter((h) => h !== id) : [...data.hidden, id] })
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `kivrim-${today}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function upload(f: File | undefined) {
    if (!f) return
    const next = f.size < 2_000_000 ? parseData(await f.text().catch(() => '')) : null
    if (next) onData(next)
    setMessage(next ? `${next.sessions.length} oyun geri yüklendi.` : 'Bu dosya bir Kıvrım yedeği değil.')
  }

  return (
    <main className="home">
      <header className="hero">
        <h1>Kıvrım</h1>
        <p>{data.sessions.length
          ? `${data.sessions.length} oyun, ${data.sessions.length} kıvrım. Boyu doğru oranını gösterir.`
          : 'Her oyun bu çizgiye bir kıvrım ekler. İlkini sen at.'}</p>
        <FoldLine sessions={data.sessions} />
      </header>

      <section aria-labelledby="today">
        <h2 id="today">Bugünün üçlüsü</h2>
        <ul className="three">
          {three.map((id) => {
            const game = gameById(id)!
            return (
              <li key={id}>
                <button type="button" className="tile" onClick={() => onPlay(game)}>
                  <strong>{game.name}</strong>
                  <span>{game.skill}</span>
                  <em>{playedToday.has(id) ? 'Oynandı, yine oyna' : 'Oyna'}</em>
                </button>
                {visible > 3 && (
                  <button type="button" className="text" aria-label={`${game.name} yerine başka oyun`}
                    onClick={() => setSkip([...skip.filter((s) => s !== id), id])}>
                    Değiştir
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="all">
        <h2 id="all">Bütün oyunlar</h2>
        <p className="lead">Hepsi açık, istediğin kadar oyna. İlgilenmediğini üçlüden çıkar.</p>
        <ul className="list">
          {GAMES.map((game) => {
            const mine = data.sessions.filter((s) => s.game === game.id)
            const hidden = data.hidden.includes(game.id)
            return (
              <li key={game.id} className={hidden ? 'off' : ''}>
                <div>
                  <strong>{game.name}</strong>
                  <span>{game.skill}</span>
                </div>
                <Trend values={mine.slice(-12).map((s) => s.level)} />
                <span className="level">{mine.length ? `Düzey ${lastLevel(data, game.id)}` : 'Yeni'}</span>
                <label className="check">
                  <input type="checkbox" checked={!hidden} disabled={!hidden && visible === 1} onChange={() => toggle(game.id)}
                    aria-label={`${game.name} üçlüde çıksın`} />
                  Üçlüde
                </label>
                <button type="button" className="secondary" onClick={() => onPlay(game)} aria-label={`${game.name} oyna`}>Oyna</button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="settings" aria-labelledby="settings">
        <h2 id="settings">Ayarlar</h2>
        <label className="check">
          <input type="checkbox" checked={data.calm} onChange={(e) => onData({ ...data, calm: e.target.checked })} />
          Sakin mod: süre sınırı ve hız puanı yok
        </label>
        <p className="lead">Kayıtların yalnızca bu tarayıcıda durur. Başka cihaza taşımak için yedek al.</p>
        <div className="row">
          <button type="button" className="secondary" onClick={download}>Yedek al</button>
          <button type="button" className="secondary" onClick={() => file.current?.click()}>Yedekten yükle</button>
          <input ref={file} type="file" accept="application/json" hidden aria-label="Yedek dosyası"
            onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} />
          {confirming ? (
            <>
              <button type="button" className="secondary danger" onClick={() => {
                onData({ ...data, sessions: [] }); setConfirming(false); setMessage('Bütün oyun kayıtların silindi.')
              }}>Evet, hepsini sil</button>
              <button type="button" className="text" onClick={() => setConfirming(false)}>Vazgeç</button>
            </>
          ) : (
            <button type="button" className="text" disabled={!data.sessions.length} onClick={() => setConfirming(true)}>Kayıtları sil</button>
          )}
        </div>
        {message && <p role="status">{message}</p>}
      </section>
      <footer>Kıvrım bir oyun ve ders projesidir. Zekâ ya da sağlık ölçmez.</footer>
    </main>
  )
}

function Trend({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="trend" />
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 80 + 4},${30 - v * 2.6}`)
  return (
    <svg className="trend" viewBox="0 0 88 32" role="img" aria-label={`Son oyunlarda ulaşılan düzeyler: ${values.join(', ')}`}>
      <polyline points={pts.join(' ')} />
    </svg>
  )
}
