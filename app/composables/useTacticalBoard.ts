import type {
  BoardToken,
  DrawStroke,
  FormationPresetId,
  HeroProfile,
  LaneRole,
  ToolMode,
} from '~/types/tactical'
import { HOK_ROSTER, HOK_ROSTER_MAP } from '~/data/hokRoster'

const STORAGE_KEY = 'hok-tactical-board:v1'

interface PersistedBoardState {
  tokens: BoardToken[]
  strokes: DrawStroke[]
}

const PRESET_POSITIONS: Record<FormationPresetId, Record<string, { x: number; y: number }>> = {
  lanes: {
    'blue-Clash': { x: 25, y: 17 },
    'blue-Jungle': { x: 37, y: 44 },
    'blue-Mid': { x: 46, y: 48 },
    'blue-Farm': { x: 75, y: 80 },
    'blue-Roam': { x: 42, y: 53 },
    'red-Clash': { x: 32, y: 11 },
    'red-Jungle': { x: 68, y: 45 },
    'red-Mid': { x: 54, y: 40 },
    'red-Farm': { x: 85, y: 72 },
    'red-Roam': { x: 58, y: 36 },
  },
  tyrant: {
    'blue-Clash': { x: 46, y: 45 },
    'blue-Jungle': { x: 58, y: 63 },
    'blue-Mid': { x: 53, y: 56 },
    'blue-Farm': { x: 63, y: 73 },
    'blue-Roam': { x: 65, y: 60 },
    'red-Clash': { x: 61, y: 52 },
    'red-Jungle': { x: 66, y: 61 },
    'red-Mid': { x: 67, y: 53 },
    'red-Farm': { x: 74, y: 64 },
    'red-Roam': { x: 58, y: 53 },
  },
  overlord: {
    'blue-Clash': { x: 37, y: 27 },
    'blue-Jungle': { x: 42, y: 32 },
    'blue-Mid': { x: 39, y: 39 },
    'blue-Farm': { x: 33, y: 43 },
    'blue-Roam': { x: 46, y: 29 },
    'red-Clash': { x: 42, y: 20 },
    'red-Jungle': { x: 48, y: 28 },
    'red-Mid': { x: 50, y: 34 },
    'red-Farm': { x: 54, y: 25 },
    'red-Roam': { x: 45, y: 25 },
  },
  bases: {
    'blue-Clash': { x: 15, y: 73 },
    'blue-Jungle': { x: 18, y: 77 },
    'blue-Mid': { x: 21, y: 80 },
    'blue-Farm': { x: 24, y: 83 },
    'blue-Roam': { x: 18, y: 83 },
    'red-Clash': { x: 73, y: 10 },
    'red-Jungle': { x: 76, y: 13 },
    'red-Mid': { x: 79, y: 16 },
    'red-Farm': { x: 82, y: 19 },
    'red-Roam': { x: 76, y: 18 },
  },
}

function createInitialTokens(): BoardToken[] {
  const defaultDraft: { team: 'blue' | 'red'; lane: LaneRole; heroId: string }[] = [
    { team: 'blue', lane: 'Clash', heroId: 'sun-ce' },
    { team: 'blue', lane: 'Jungle', heroId: 'lam' },
    { team: 'blue', lane: 'Mid', heroId: 'angela' },
    { team: 'blue', lane: 'Farm', heroId: 'marco-polo' },
    { team: 'blue', lane: 'Roam', heroId: 'zhang-fei' },
    { team: 'red', lane: 'Clash', heroId: 'biron' },
    { team: 'red', lane: 'Jungle', heroId: 'jing' },
    { team: 'red', lane: 'Mid', heroId: 'princess-frost' },
    { team: 'red', lane: 'Farm', heroId: 'lady-sun' },
    { team: 'red', lane: 'Roam', heroId: 'lian-po' },
  ]

  return defaultDraft.map((slot) => {
    const id = `${slot.team}-${slot.lane}`
    const pos = PRESET_POSITIONS.lanes[id] ?? { x: 50, y: 50 }
    return {
      id,
      team: slot.team,
      lane: slot.lane,
      heroId: slot.heroId,
      x: pos.x,
      y: pos.y,
      customNote: '',
    }
  })
}

export const DRAW_COLORS = [
  { id: 'gold', label: 'Gold (Callout)', hex: '#fbbf24' },
  { id: 'blue', label: 'Blue Team', hex: '#38bdf8' },
  { id: 'red', label: 'Red Team', hex: '#fb7185' },
  { id: 'white', label: 'White (Path)', hex: '#f8fafc' },
] as const

export function useTacticalBoard() {
  const tokens = useState<BoardToken[]>('tactical:tokens', createInitialTokens)
  const strokes = useState<DrawStroke[]>('tactical:strokes', () => [])
  const activeTool = useState<ToolMode>('tactical:tool', () => 'move')
  const activeColor = useState<string>('tactical:color', () => DRAW_COLORS[0].hex)
  const strokeWidth = useState<number>('tactical:stroke-width', () => 3)
  const selectedTokenId = useState<string | null>('tactical:selected-token', () => 'blue-Jungle')
  const liveAnnouncement = useState<string>('tactical:announcement', () => '')
  const hydrated = useState<boolean>('tactical:hydrated', () => false)

  const selectedToken = computed<BoardToken | null>(() => {
    if (!selectedTokenId.value) return null
    return tokens.value.find((token) => token.id === selectedTokenId.value) ?? null
  })

  const selectedHero = computed<HeroProfile | null>(() => {
    const token = selectedToken.value
    if (!token) return null
    return HOK_ROSTER_MAP[token.heroId] ?? HOK_ROSTER[0] ?? null
  })

  function announce(message: string) {
    liveAnnouncement.value = message
  }

  function persistState() {
    if (!import.meta.client) return
    try {
      const payload: PersistedBoardState = {
        tokens: tokens.value,
        strokes: strokes.value,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  function hydrateFromStorage() {
    if (!import.meta.client || hydrated.value) return
    hydrated.value = true
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<PersistedBoardState>
      if (Array.isArray(parsed.tokens) && parsed.tokens.length === 10) {
        tokens.value = parsed.tokens
      }
      if (Array.isArray(parsed.strokes)) {
        strokes.value = parsed.strokes
      }
    } catch {
      // Fall back to clean defaults if stored JSON is malformed
    }
  }

  function clampCoord(value: number): number {
    return Math.max(3, Math.min(97, Math.round(value * 10) / 10))
  }

  function moveToken(tokenId: string, x: number, y: number, save = true) {
    const target = tokens.value.find((token) => token.id === tokenId)
    if (!target) return
    target.x = clampCoord(x)
    target.y = clampCoord(y)
    if (save) persistState()
  }

  function selectToken(tokenId: string | null) {
    selectedTokenId.value = tokenId
    if (tokenId) {
      const token = tokens.value.find((item) => item.id === tokenId)
      const hero = token ? HOK_ROSTER_MAP[token.heroId] : null
      if (token && hero) {
        announce(`Selected ${token.team === 'blue' ? 'Blue' : 'Red'} ${token.lane}: ${hero.name}.`)
      }
    }
  }

  function assignHeroToToken(tokenId: string, heroId: string) {
    const target = tokens.value.find((token) => token.id === tokenId)
    const hero = HOK_ROSTER_MAP[heroId]
    if (!target || !hero) return
    target.heroId = heroId
    persistState()
    announce(`Switched ${target.team === 'blue' ? 'Blue' : 'Red'} ${target.lane} to ${hero.name}.`)
  }

  function updateTokenNote(tokenId: string, note: string) {
    const target = tokens.value.find((token) => token.id === tokenId)
    if (!target) return
    target.customNote = note
    persistState()
  }

  function applyFormation(presetId: FormationPresetId) {
    const preset = PRESET_POSITIONS[presetId]
    for (const token of tokens.value) {
      const next = preset[token.id]
      if (next) {
        token.x = next.x
        token.y = next.y
      }
    }
    persistState()
    announce(`Applied ${presetId} formation preset.`)
  }

  function addStroke(stroke: DrawStroke) {
    strokes.value = [...strokes.value, stroke]
    persistState()
  }

  function removeStrokeById(strokeId: string) {
    const next = strokes.value.filter((item) => item.id !== strokeId)
    if (next.length !== strokes.value.length) {
      strokes.value = next
      persistState()
    }
  }

  function undoLastStroke() {
    if (strokes.value.length === 0) return
    strokes.value = strokes.value.slice(0, -1)
    persistState()
    announce('Undid last drawing stroke.')
  }

  function clearAllStrokes() {
    if (strokes.value.length === 0) return
    strokes.value = []
    persistState()
    announce('Cleared all drawings from the map.')
  }

  function resetAll() {
    tokens.value = createInitialTokens()
    strokes.value = []
    selectedTokenId.value = 'blue-Jungle'
    persistState()
    announce('Reset board tokens and drawings to default lane setup.')
  }

  return {
    tokens,
    strokes,
    activeTool,
    activeColor,
    strokeWidth,
    selectedTokenId,
    selectedToken,
    selectedHero,
    liveAnnouncement,
    hydrateFromStorage,
    moveToken,
    selectToken,
    assignHeroToToken,
    updateTokenNote,
    applyFormation,
    addStroke,
    removeStrokeById,
    undoLastStroke,
    clearAllStrokes,
    resetAll,
    announce,
  }
}
