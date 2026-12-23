import { MAX_LEVEL } from './games'

export interface Progress { level: number; streak: number }
/** İki doğru üst üste gelince zorlaşır, yanlışta bir düzey kolaylaşır. */
export function nextProgress({ level, streak }: Progress, correct: boolean): Progress {
  if (!correct) return { level: Math.max(1, level - 1), streak: 0 }
  return streak + 1 >= 2 ? { level: Math.min(MAX_LEVEL, level + 1), streak: 0 } : { level, streak: streak + 1 }
}

export interface Answer { correct: boolean; level: number; ms: number }

/** Sakin modda hız puanı yoktur. */
export function points(a: Answer, limitMs: number, calm: boolean): number {
  if (!a.correct) return 0
  const speed = calm ? 0 : Math.round(50 * Math.max(0, 1 - a.ms / limitMs))
  return a.level * 100 + speed
}

export function median(values: number[]): number {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export interface Challenge { game: string; seed: string; calm: boolean; score: number }
export const CHALLENGE_LEVEL = 3
export const challengeHash = (c: Challenge) => `#/meydan/${c.game}/${c.seed}/${c.calm ? 'sakin' : 'sureli'}/${c.score}`
export function parseChallenge(hash: string): Challenge | null {
  const m = /^#\/meydan\/([a-z]+)\/([a-z0-9]{1,12})\/(sakin|sureli)\/(\d{1,6})$/.exec(hash)
  return m && { game: m[1], seed: m[2], calm: m[3] === 'sakin', score: Number(m[4]) }
}
