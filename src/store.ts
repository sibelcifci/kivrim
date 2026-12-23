import { GAMES, MAX_LEVEL, type GameId } from './games'
import { createRng } from './rng'

export interface Session { game: GameId; at: string; score: number; correct: number; total: number; ms: number; level: number; last: number; calm: boolean }
export interface Data { sessions: Session[]; calm: boolean; hidden: GameId[] }
const KEY = 'kivrim'
const MAX_SESSIONS = 2000
export const EMPTY: Data = { sessions: [], calm: false, hidden: [] }

const ids = GAMES.map((g) => g.id) as string[]
const num = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max

function isSession(s: any): s is Session {
  return !!s && ids.includes(s.game) && typeof s.at === 'string' && !Number.isNaN(Date.parse(s.at)) &&
    num(s.score, 1e6) && num(s.correct, 100) && num(s.total, 100) && num(s.ms, 1e7) &&
    num(s.level, MAX_LEVEL) && s.level >= 1 && num(s.last, MAX_LEVEL) && s.last >= 1 && typeof s.calm === 'boolean'
}

/** Geçersiz kayıtları atar. Hiç tanınmayan veride null döner. */
export function parseData(raw: string | null): Data | null {
  try {
    const d = JSON.parse(raw ?? '')
    if (!d || !Array.isArray(d.sessions)) return null
    const hidden = Array.isArray(d.hidden) ? d.hidden.filter((h: unknown) => ids.includes(h as string)) : []
    return {
      sessions: d.sessions.filter(isSession).slice(-MAX_SESSIONS),
      calm: d.calm === true,
      hidden: hidden.length < ids.length ? hidden : [],
    }
  } catch {
    return null
  }
}
export const load = (): Data => parseData(localStorage.getItem(KEY)) ?? EMPTY
export function save(data: Data): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, sessions: data.sessions.slice(-MAX_SESSIONS) }))
    return true
  } catch {
    return false
  }
}

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Günün üç oyunu. Gizlenen oyunlar gelmez; `skip` ile değiştirilenler sona atılır. */
export function dailyThree(day: string, hidden: GameId[], skip: GameId[] = []): GameId[] {
  const order = createRng(`gun:${day}`).shuffle(GAMES.map((g) => g.id)).filter((id) => !hidden.includes(id))
  return [...order.filter((id) => !skip.includes(id)), ...order.filter((id) => skip.includes(id))].slice(0, 3)
}
export const lastLevel = (data: Data, game: GameId) => data.sessions.filter((s) => s.game === game).at(-1)?.last ?? 1
