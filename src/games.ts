import { createRng, type Rng } from './rng'
import { WORDS } from './words'

export const MAX_LEVEL = 10
export const ROUND = 10

export type Cells = readonly number[] // satır * boyut + sütun, artan sırada
export type Shape = 'üçgen' | 'kare' | 'beşgen' | 'daire' | 'elips' | 'damla'
export type Direction = 'sol' | 'sağ' | 'yukarı' | 'aşağı'

export type Stage =
  | { type: 'file'; steps: { add: boolean; item: string }[]; stepMs: number }
  | { type: 'makas'; rule: 'sayı' | 'şekil'; shape: Shape; number: number }
  | { type: 'tabela'; word: Direction; place: Direction; flipped: boolean }
  | { type: 'plan'; cells: Cells; size: number }
  | { type: 'terazi'; pairs: { left: string; right: string; heavy: 'left' | 'right' }[] }
  | { type: 'hece'; clue: string; slots: number }

export interface Option { id: string; label: string; cells?: Cells }
export interface Question {
  /** single: tek seçim, set: sırası önemsiz çoklu seçim, order: sıralı seçim */
  kind: 'single' | 'set' | 'order'
  prompt: string
  stage: Stage
  options: Option[]
  answer: string[]
  why: string
  limitMs: number
}

export type GameId = 'file' | 'makas' | 'tabela' | 'plan' | 'terazi' | 'hece'
export interface Game { id: GameId; name: string; skill: string; how: string[]; make: (r: Rng, level: number) => Question }

export const ITEMS: Record<string, string> = {
  limon: '🍋', ekmek: '🍞', peynir: '🧀', elma: '🍎', havuç: '🥕', yumurta: '🥚',
  üzüm: '🍇', biber: '🌶️', mısır: '🌽', balık: '🐟', kiraz: '🍒', bal: '🍯',
}
const NAMES = Object.keys(ITEMS)
const cap = (s: string) => s[0].toLocaleUpperCase('tr-TR') + s.slice(1)

function makeFile(r: Rng, level: number): Question {
  const pool = r.shuffle(NAMES)
  const inside = new Set<string>()
  const steps: { add: boolean; item: string }[] = []
  let used = 0
  const total = 3 + Math.ceil(level * 0.8)
  while (steps.length < total) {
    // Çıkarma ilk iki adımdan sonra başlar ve file hiç boşalmaz.
    if (inside.size >= 2 && r.chance(0.25 + level * 0.02)) {
      const item = r.pick([...inside])
      inside.delete(item)
      steps.push({ add: false, item })
    } else {
      const item = pool[used++]
      inside.add(item)
      steps.push({ add: true, item })
    }
  }
  const seen = pool.slice(0, used)
  const extra = pool.slice(used, used + Math.max(2, 6 - seen.length))
  return {
    kind: 'set',
    prompt: 'Filede şimdi neler var?',
    stage: { type: 'file', steps, stepMs: 1500 - level * 70 },
    options: r.shuffle([...seen, ...extra]).map((id) => ({ id, label: cap(id) })),
    answer: [...inside],
    why: `Filede kalanlar: ${[...inside].join(', ')}.`,
    limitMs: 16_000,
  }
}

const ANGULAR: Shape[] = ['üçgen', 'kare', 'beşgen']
const ROUNDED: Shape[] = ['daire', 'elips', 'damla']

function makeMakas(r: Rng, level: number): Question {
  const rule = r.pick(['sayı', 'şekil'] as const)
  const number = r.int(1, 9)
  const angular = r.chance(0.5)
  const shape = r.pick(angular ? ANGULAR : ROUNDED)
  const left = rule === 'sayı' ? number % 2 === 1 : angular
  return {
    kind: 'single',
    prompt: rule === 'sayı' ? 'Sayıya bak: tek mi, çift mi?' : 'Şekle bak: köşeli mi, yuvarlak mı?',
    stage: { type: 'makas', rule, shape, number },
    options: [
      { id: 'sol', label: rule === 'sayı' ? 'Tek' : 'Köşeli' },
      { id: 'sağ', label: rule === 'sayı' ? 'Çift' : 'Yuvarlak' },
    ],
    answer: [left ? 'sol' : 'sağ'],
    why: rule === 'sayı' ? `${number} ${left ? 'tek' : 'çift'} sayıdır.` : `${cap(shape)} ${left ? 'köşelidir' : 'yuvarlaktır'}.`,
    limitMs: 5200 - level * 370,
  }
}

const OPPOSITE: Record<Direction, Direction> = { sol: 'sağ', sağ: 'sol', yukarı: 'aşağı', aşağı: 'yukarı' }

function makeTabela(r: Rng, level: number): Question {
  const dirs: Direction[] = level < 4 ? ['sol', 'sağ'] : ['sol', 'yukarı', 'aşağı', 'sağ']
  const word = r.pick(dirs)
  const place = r.chance(0.3 + level * 0.05) ? r.pick(dirs.filter((d) => d !== word)) : word
  const flipped = level > 1 && r.chance(0.35)
  const answer = flipped ? OPPOSITE[word] : word
  return {
    kind: 'single',
    prompt: 'Tabela seni nereye gönderiyor?',
    stage: { type: 'tabela', word, place, flipped },
    options: dirs.map((id) => ({ id, label: cap(id) })),
    answer: [answer],
    why: flipped ? `Tabela ters asılı, “${word}” yazıyorsa ${answer} demektir.` : `Yazı “${word}” diyor, durduğu yer önemsiz.`,
    limitMs: 5000 - level * 320,
  }
}

export const rotate = (cells: Cells, size: number): Cells =>
  cells.map((c) => (c % size) * size + (size - 1 - Math.floor(c / size))).sort((a, b) => a - b)
const mirror = (cells: Cells, size: number): Cells =>
  cells.map((c) => Math.floor(c / size) * size + (size - 1 - (c % size))).sort((a, b) => a - b)
const spins = (cells: Cells, size: number) => {
  const out = [cells]
  for (let i = 0; i < 3; i++) out.push(rotate(out[i], size))
  return out
}
/** Dört dönüşün en küçüğü: iki şekil yalnızca döndürülerek eşleşiyorsa anahtarları aynıdır. */
export const spinKey = (cells: Cells, size: number) => spins(cells, size).map((s) => s.join()).sort()[0]

function makePlan(r: Rng, level: number): Question {
  const size = level < 5 ? 3 : 4
  const count = size === 3 ? 3 + Math.floor(level / 2) : 4 + Math.floor((level - 4) / 2)
  const all = Array.from({ length: size * size }, (_, i) => i)
  const random = () => r.shuffle(all).slice(0, count).sort((a, b) => a - b)
  for (;;) {
    const cells = random()
    const turned = spins(cells, size).slice(1).filter((s) => s.join() !== cells.join())
    if (!turned.length) continue // dönünce değişmeyen simetrik plan
    const right = r.pick(turned)
    const keys = new Set([spinKey(cells, size)])
    const wrong: Cells[] = []
    const consider = (c: Cells) => {
      const key = spinKey(c, size)
      if (keys.has(key) || wrong.length >= (level < 3 ? 2 : 3)) return
      keys.add(key)
      wrong.push(r.pick(spins(c, size)))
    }
    if (level >= 3) consider(mirror(cells, size))
    for (let i = 0; i < 60; i++) {
      const removed = r.pick(cells)
      const added = r.pick(all.filter((c) => !cells.includes(c)))
      consider([...cells.filter((c) => c !== removed), added].sort((a, b) => a - b))
    }
    if (wrong.length < (level < 3 ? 2 : 3)) continue
    const options = r.shuffle([right, ...wrong]).map((c, i) => ({ id: String(i), label: `Plan ${i + 1}`, cells: c }))
    const answer = options.find((o) => o.cells === right)!
    return {
      kind: 'single',
      prompt: 'Hangisi bu planın yalnızca döndürülmüş hali?',
      stage: { type: 'plan', cells, size },
      options,
      answer: [answer.id],
      why: `Doğrusu ${answer.label}. Diğerlerinde bir kare yer değiştirmiş ya da plan aynadan yansımış.`,
      limitMs: 22_000 - level * 900,
    }
  }
}

function makeTerazi(r: Rng, level: number): Question {
  const count = Math.min(6, 3 + Math.floor(level / 3))
  const order = r.shuffle(NAMES).slice(0, count) // ağırdan hafife
  const pairs = r.shuffle(
    order.slice(1).map((light, i) =>
      r.chance(0.5)
        ? { left: order[i], right: light, heavy: 'left' as const }
        : { left: light, right: order[i], heavy: 'right' as const },
    ),
  )
  const asks: [string, number][] = [['En ağır hangisi?', 0], ['En hafif hangisi?', count - 1]]
  if (level >= 5) asks.push(['İkinci en ağır hangisi?', 1])
  if (level >= 7) asks.push(['İkinci en hafif hangisi?', count - 2])
  const [prompt, index] = r.pick(asks)
  return {
    kind: 'single',
    prompt,
    stage: { type: 'terazi', pairs },
    options: r.shuffle(order).map((id) => ({ id, label: cap(id) })),
    answer: [order[index]],
    why: `Ağırdan hafife: ${order.join(', ')}.`,
    limitMs: 24_000 - level * 800,
  }
}

function makeHece(r: Rng, level: number): Question {
  const length = level < 3 ? 2 : level < 6 ? 3 : level < 9 ? 4 : 5
  const [word, clue] = r.pick(WORDS.filter(([w]) => w.split('-').length === length))
  const syllables = word.split('-')
  const others = WORDS.flatMap(([w]) => w.split('-')).filter((s) => !syllables.includes(s))
  const extra = level < 2 ? [] : r.shuffle([...new Set(others)]).slice(0, level < 5 ? 1 : 2)
  const options = r.shuffle([...syllables, ...extra].map((label, i) => ({ id: String(i), label })))
  return {
    kind: 'order',
    prompt: 'Heceleri sırayla diz.',
    stage: { type: 'hece', clue, slots: length },
    options,
    answer: syllables.map((_, i) => String(i)),
    why: `Kelime: ${syllables.join('')}.`,
    limitMs: 20_000 - level * 500,
  }
}

export const GAMES: Game[] = [
  { id: 'file', name: 'Pazar Filesi', skill: 'Çalışma belleği', make: makeFile,
    how: ['Fileye tek tek ürün girer ve çıkar.', 'Hepsi bitince filede kalanları işaretle.', 'Çıkarılan ürünü işaretlemek de yanlış sayılır.'] },
  { id: 'makas', name: 'Makas Değiştir', skill: 'Kural değiştirme', make: makeMakas,
    how: ['Her vagonda bir şekil ve bir sayı var.', 'Tabela hangisine bakacağını söyler; kural sürekli değişir.', 'Sol ve sağ ok tuşlarını da kullanabilirsin.'] },
  { id: 'tabela', name: 'Ters Tabela', skill: 'Dikkat ve kendini tutma', make: makeTabela,
    how: ['Tabelanın durduğu yere değil, yazdığı yöne git.', 'Tabela baş aşağı asılıysa yazanın tersine git.', 'Ok tuşlarını da kullanabilirsin.'] },
  { id: 'plan', name: 'Kat Planı', skill: 'Uzamsal düşünme', make: makePlan,
    how: ['Üstteki planı zihninde döndür.', 'Seçeneklerden biri aynı planın dönmüş hali.', 'Aynadan yansımış olanlar yanıltır.'] },
  { id: 'terazi', name: 'Terazi', skill: 'Mantık yürütme', make: makeTerazi,
    how: ['Her terazide aşağıda kalan kefe daha ağırdır.', 'Tartıları birleştirip sıralamayı bul.', 'Soruyu oku: en ağır mı, en hafif mi?'] },
  { id: 'hece', name: 'Hece Treni', skill: 'Türkçe ve dil', make: makeHece,
    how: ['İpucuna uyan kelimeyi hecelerden kur.', 'Hecelere doğru sırayla dokun.', 'Fazladan hece olabilir, hepsini kullanman gerekmez.'] },
]
export const gameById = (id: string) => GAMES.find((g) => g.id === id)

/** Soru yalnızca oyun, tohum, sıra ve düzeyden türer. */
export const questionFor = (game: Game, seed: string, index: number, level: number) =>
  game.make(createRng(`${game.id}:${seed}:${index}:${level}`), level)

export function isCorrect(q: Question, given: string[]): boolean {
  if (q.kind === 'order') {
    const text = (ids: string[]) => ids.map((id) => q.options.find((o) => o.id === id)?.label).join('')
    return given.length === q.answer.length && text(given) === text(q.answer)
  }
  return given.length === q.answer.length && q.answer.every((a) => given.includes(a))
}
