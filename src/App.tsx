import { useEffect, useState } from 'react'
import { gameById, type Game } from './games'
import { Home } from './Home'
import { Play } from './Play'
import { newSeed } from './rng'
import { parseChallenge, type Challenge } from './session'
import { load, save, type Data } from './store'

type View = { game: Game; seed: string; challenge: Challenge | null } | null

function fromHash(): View {
  const challenge = parseChallenge(location.hash)
  const game = challenge && gameById(challenge.game)
  return game ? { game, seed: challenge.seed, challenge } : null
}

export function App() {
  const [data, setData] = useState<Data>(load)
  const [view, setView] = useState<View>(fromHash)
  const [notice, setNotice] = useState(
    location.hash.startsWith('#/meydan') && !fromHash() ? 'Meydan okuma bağlantısı bozuk. Arkadaşından yeniden iste.' : '',
  )

  useEffect(() => {
    const go = () => setView(fromHash())
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])
  useEffect(() => { scrollTo(0, 0) }, [view])

  function update(next: Data) {
    setData(next)
    setNotice(save(next) ? '' : 'Tarayıcının deposu dolu, son değişiklik kaydedilemedi.')
  }
  function home() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    setView(null)
  }

  return (
    <>
      {notice && <p className="notice" role="alert">{notice}</p>}
      {view ? (
        <Play
          key={view.game.id + view.seed}
          {...view}
          data={data}
          onFinish={(session) => update({ ...data, sessions: [...data.sessions, session] })}
          onCalm={(calm) => update({ ...data, calm })}
          onAgain={() => { home(); setView({ game: view.game, seed: newSeed(), challenge: null }) }}
          onHome={home}
        />
      ) : (
        <Home data={data} onData={update} onPlay={(game) => setView({ game, seed: newSeed(), challenge: null })} />
      )}
    </>
  )
}
