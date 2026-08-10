export const SPECIES = [
  {
    id: 'minnow', name: 'minnow', rarity: 'common', pool: 'near',
    sizeRange: [4, 9], pullStrength: 0.25,
    art: String.raw`
    ,-._
  <)  o \'_,
    '-.-'`
  },
  {
    id: 'bluegill', name: 'bluegill', rarity: 'common', pool: 'near',
    sizeRange: [8, 18], pullStrength: 0.35,
    art: String.raw`
     ,--=-.
  >=(   o  (_
     '-'--'-'`
  },
  {
    id: 'perch', name: 'striped perch', rarity: 'common', pool: 'any',
    sizeRange: [12, 25], pullStrength: 0.45,
    art: String.raw`
      ,-=|=-,_
  >==( | | o  \_
      '-=|=--'-'`
  },
  {
    id: 'carp', name: 'mud carp', rarity: 'uncommon', pool: 'near',
    sizeRange: [30, 60], pullStrength: 0.6,
    art: String.raw`
      _,====,_
  >==( ~ ~  o  \_
   >=(  ~ ~   ,-'
      '==,,=='`
  },
  {
    id: 'catfish', name: 'whiskered catfish', rarity: 'uncommon', pool: 'far',
    sizeRange: [35, 75], pullStrength: 0.75,
    art: String.raw`
       _.----._        __
  >===(  o     '-.,--~~
       '--.,__,-~~==
            ~~`
  },
  {
    id: 'eel', name: 'night eel', rarity: 'rare', pool: 'far',
    sizeRange: [45, 90], pullStrength: 0.65, runsOften: true,
    art: String.raw`
    _,-._    _,-._
   /     '--'     '--=< o
   \_.-._    _.-._
          '--'`
  },
  {
    id: 'koi', name: 'moonlight koi', rarity: 'rare', pool: 'near',
    sizeRange: [25, 50], pullStrength: 0.55,
    art: String.raw`
      _,.....,_
  }|{( * o  .  \'_,
      '::....:-'`
  },
  {
    id: 'oldone', name: 'the old one', rarity: 'legendary', pool: 'far',
    sizeRange: [80, 140], pullStrength: 0.95,
    art: String.raw`
        __,=======,__
   >>==(    ______  0  \==,_
    >>=(   /      '--,   ,-'
        '==\,========='-'`
  }
]

const WEIGHTS = { common: 55, uncommon: 28, rare: 14, legendary: 3 }

export function rollFish(pool) {
  const eligible = SPECIES.filter(s =>
    s.pool === 'any' || s.pool === pool
  )
  const total = eligible.reduce((sum, s) => sum + WEIGHTS[s.rarity], 0)
  let roll = Math.random() * total
  for (const s of eligible) {
    roll -= WEIGHTS[s.rarity]
    if (roll <= 0) return s
  }
  return eligible[eligible.length - 1]
}

export function rollSize(species) {
  const [min, max] = species.sizeRange
  // bias toward small; big ones should feel earned
  return Math.round(min + (max - min) * Math.pow(Math.random(), 1.8))
}

const LOG_KEY = 'ascii-lake-log'

export function loadLog() {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY)) || {}
  } catch {
    return {}
  }
}

export function recordCatch(species, size) {
  const log = loadLog()
  const entry = log[species.id] || { count: 0, best: 0 }
  const isNew = entry.count === 0
  entry.count += 1
  entry.best = Math.max(entry.best, size)
  log[species.id] = entry
  localStorage.setItem(LOG_KEY, JSON.stringify(log))
  return isNew
}
