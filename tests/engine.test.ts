import { describe, expect, it } from 'vitest'
import { GAMES, isCorrect, MAX_LEVEL, questionFor, spinKey, type Question } from '../src/games'
import { challengeHash, median, nextProgress, parseChallenge, points } from '../src/session'
import { dailyThree, parseData } from '../src/store'
import { WORDS } from '../src/words'

const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1)
const each = (id: string, check: (q: Question, level: number) => void) => {
  const game = GAMES.find((g) => g.id === id)!
  for (const level of levels) for (let i = 0; i < 150; i++) check(questionFor(game, 'test', i, level), level)
}

describe.each(GAMES.map((g) => g.id))('%s: 1500 soruda', (id) => {
  it('soru tutarlı, cevabı kabul edilir, süre pozitiftir', () => {
    each(id, (q) => {
      const ids = q.options.map((o) => o.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(q.answer.length).toBeGreaterThan(0)
      expect(q.answer.every((a) => ids.includes(a))).toBe(true)
      expect(isCorrect(q, q.answer)).toBe(true)
      expect(isCorrect(q, [])).toBe(false)
      expect(q.limitMs).toBeGreaterThan(1000)
      if (q.kind === 'single') expect(ids.filter((o) => isCorrect(q, [o]))).toHaveLength(1)
    })
  })
  it('aynı tohum aynı soruyu üretir, farklı tohum farklı', () => {
    const game = GAMES.find((g) => g.id === id)!
    const run = (seed: string) => JSON.stringify(levels.map((l) => questionFor(game, seed, 0, l)))
    expect(run('abc')).toBe(run('abc'))
    expect(run('abc')).not.toBe(run('abd'))
  })
})

describe('oyunların doğru cevabı bağımsız çözücüyle aynıdır', () => {
  it('Pazar Filesi: adımlar oynatılınca kalanlar', () => each('file', (q) => {
    if (q.stage.type !== 'file') throw 0
    const bag: string[] = []
    for (const s of q.stage.steps) {
      if (s.add) { expect(bag).not.toContain(s.item); bag.push(s.item) }
      else { expect(bag).toContain(s.item); bag.splice(bag.indexOf(s.item), 1) }
    }
    expect([...q.answer].sort()).toEqual(bag.sort())
    expect(q.options.length).toBeGreaterThan(bag.length)
  }))
  it('Kat Planı: yalnızca tek seçenek döndürülerek eşleşir', () => each('plan', (q) => {
    if (q.stage.type !== 'plan') throw 0
    const { size, cells } = q.stage
    const same = q.options.filter((o) => spinKey(o.cells!, size) === spinKey(cells, size))
    expect(same.map((o) => o.id)).toEqual(q.answer)
    expect(same[0].cells!.join()).not.toBe(cells.join())
  }))
  it('Terazi: tartılar tek bir sıralama verir', () => each('terazi', (q) => {
    if (q.stage.type !== 'terazi') throw 0
    const heavier = new Map(q.stage.pairs.map((p) => (p.heavy === 'left' ? [p.left, p.right] : [p.right, p.left]) as [string, string]))
    const lights = new Set(heavier.values())
    let at = q.options.map((o) => o.id).find((o) => !lights.has(o))
    const order: string[] = []
    while (at) { order.push(at); at = heavier.get(at) }
    expect(order).toHaveLength(q.options.length)
    const n = order.length
    const index = { 'En ağır hangisi?': 0, 'En hafif hangisi?': n - 1, 'İkinci en ağır hangisi?': 1, 'İkinci en hafif hangisi?': n - 2 }[q.prompt]!
    expect(q.answer).toEqual([order[index]])
  }))
  it('Hece Treni: sıra önemlidir', () => each('hece', (q) => {
    const reversed = [...q.answer].reverse()
    expect(isCorrect(q, reversed)).toBe(false)
  }))
  it('sözlükte tekrar eden kelime yok ve her uzunlukta en az 4 kelime var', () => {
    const plain = WORDS.map(([w]) => w.replaceAll('-', ''))
    expect(new Set(plain).size).toBe(plain.length)
    for (const n of [2, 3, 4, 5]) expect(WORDS.filter(([w]) => w.split('-').length === n).length).toBeGreaterThanOrEqual(4)
  })
})

describe('oturum kuralları', () => {
  it('iki doğruda zorlaşır, yanlışta kolaylaşır, sınırları aşmaz', () => {
    expect(nextProgress({ level: 3, streak: 0 }, true)).toEqual({ level: 3, streak: 1 })
    expect(nextProgress({ level: 3, streak: 1 }, true)).toEqual({ level: 4, streak: 0 })
    expect(nextProgress({ level: 3, streak: 1 }, false)).toEqual({ level: 2, streak: 0 })
    expect(nextProgress({ level: 1, streak: 0 }, false).level).toBe(1)
    expect(nextProgress({ level: 10, streak: 1 }, true).level).toBe(10)
  })
  it('puan: yanlış 0, sakin modda hız etkisiz', () => {
    expect(points({ correct: false, level: 5, ms: 1 }, 1000, false)).toBe(0)
    expect(points({ correct: true, level: 5, ms: 500 }, 1000, false)).toBe(525)
    expect(points({ correct: true, level: 5, ms: 10 }, 1000, true)).toBe(500)
  })
  it('ortanca', () => {
    expect(median([])).toBe(0)
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
  it('meydan okuma bağlantısı gidiş dönüş aynı kalır, bozuk bağlantı reddedilir', () => {
    const c = { game: 'plan', seed: 'ab12cd', calm: true, score: 1200 }
    expect(parseChallenge(challengeHash(c))).toEqual(c)
    for (const bad of ['', '#/meydan/plan', '#/meydan/plan/<b>/sakin/1', '#/meydan/plan/ab/sakin/-1']) expect(parseChallenge(bad)).toBeNull()
  })
})

describe('günün üçlüsü ve kayıtlar', () => {
  it('aynı gün aynıdır, gizlenen gelmez, değiştirilen sona gider', () => {
    const day = dailyThree('2026-12-23', [])
    expect(dailyThree('2026-12-23', [])).toEqual(day)
    expect(new Set(day).size).toBe(3)
    expect(dailyThree('2026-12-23', [day[0]])).not.toContain(day[0])
    expect(dailyThree('2026-12-23', [], [day[1]])).not.toContain(day[1])
    expect(dailyThree('2026-12-23', ['file', 'makas', 'tabela', 'plan', 'terazi'])).toEqual(['hece'])
  })
  it('bozuk veri çökertmez, sağlam kayıt korunur', () => {
    const ok = { game: 'plan', at: '2026-12-23T10:00:00Z', score: 10, correct: 1, total: 10, ms: 900, level: 2, last: 1, calm: false }
    expect(parseData(null)).toBeNull()
    expect(parseData('{bozuk')).toBeNull()
    expect(parseData('{"sessions":5}')).toBeNull()
    expect(parseData(JSON.stringify({ sessions: [ok, { ...ok, score: 'x' }, null], hidden: ['yok', 'plan'] }))).toEqual({ sessions: [ok], calm: false, hidden: ['plan'] })
  })
})
