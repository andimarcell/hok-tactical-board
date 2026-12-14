import type {
  BoardToken,
  DrawStroke,
  FormationPresetId,
  HeroProfile,
  LaneRole,
  MatchPhase,
  ToolMode,
} from '~/types/tactical'
import { HOK_ROSTER, HOK_ROSTER_MAP } from '~/data/hokRoster'

const STORAGE_KEY = 'hok-tactical-board:v2'
const LEGACY_STORAGE_KEY = 'hok-tactical-board:v1'
export const MIN_ZOOM = 1
export const MAX_ZOOM = 2.5
export const ZOOM_STEP = 0.25

interface PersistedBoardState {
  tokens: BoardToken[]
  strokes: DrawStroke[]
  overlordToken: OverlordTokenState
  activePhase?: MatchPhase
}

interface OverlordTokenState {
  active: boolean
  x: number
  y: number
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
  const defaultDraft: { id: string; team: 'blue' | 'red'; lane: LaneRole; heroId: string }[] = [
    { id: 'blue-Clash', team: 'blue', lane: 'Clash', heroId: 'sun-ce' },
    { id: 'blue-Jungle', team: 'blue', lane: 'Jungle', heroId: 'lam' },
    { id: 'blue-Mid', team: 'blue', lane: 'Mid', heroId: 'angela' },
    { id: 'blue-Farm', team: 'blue', lane: 'Farm', heroId: 'marco-polo' },
    { id: 'blue-Roam', team: 'blue', lane: 'Roam', heroId: 'zhang-fei' },
    { id: 'red-Clash', team: 'red', lane: 'Clash', heroId: 'biron' },
    { id: 'red-Jungle', team: 'red', lane: 'Jungle', heroId: 'jing' },
    { id: 'red-Mid', team: 'red', lane: 'Mid', heroId: 'princess-frost' },
    { id: 'red-Farm', team: 'red', lane: 'Farm', heroId: 'lady-sun' },
    { id: 'red-Roam', team: 'red', lane: 'Roam', heroId: 'lian-po' },
  ]

  return defaultDraft.map((slot) => {
    const id = slot.id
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
  const zoomLevel = useState<number>('tactical:zoom', () => 1)
  const panX = useState<number>('tactical:pan-x', () => 0)
  const panY = useState<number>('tactical:pan-y', () => 0)
  const overlordToken = useState<OverlordTokenState>('tactical:overlord-token', () => ({
    active: false,
    x: 50,
    y: 50,
  }))
  const showOverlordToken = computed(() => overlordToken.value.active)
  const activePhase = useState<MatchPhase>('tactical:match-phase', () => 'off')
  const phaseVideoMuted = useState<boolean>('tactical:phase-video-muted', () => true)
  const viewportSize = useState<{ width: number; height: number }>('tactical:viewport-size', () => ({
    width: 0,
    height: 0,
  }))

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
        overlordToken: overlordToken.value,
        activePhase: activePhase.value,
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
      const currentRaw = window.localStorage.getItem(STORAGE_KEY)
      const raw = currentRaw ?? window.localStorage.getItem(LEGACY_STORAGE_KEY)
      if (!raw) return
      const parsed: unknown = JSON.parse(raw)
      if (!isRecord(parsed)) throw new Error('Stored tactical board state is not an object.')

      tokens.value = restoreTokens(parsed.tokens)
      strokes.value = restoreStrokes(parsed.strokes)
      overlordToken.value = restoreOverlordToken(parsed.overlordToken)
      activePhase.value = restoreMatchPhase(parsed.activePhase)

      if (!currentRaw) persistState()
    } catch {
      // Fall back to clean defaults if stored JSON is malformed
    }
  }

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  }

  function restoreTokens(value: unknown): BoardToken[] {
    const defaults = createInitialTokens()
    if (!Array.isArray(value)) return defaults

    const validById = new Map<string, BoardToken>()
    for (const candidate of value) {
      if (!isRecord(candidate) || typeof candidate.id !== 'string') continue
      const defaultToken = defaults.find((token) => token.id === candidate.id)
      if (
        !defaultToken ||
        typeof candidate.heroId !== 'string' ||
        !candidate.heroId ||
        typeof candidate.x !== 'number' ||
        !Number.isFinite(candidate.x) ||
        typeof candidate.y !== 'number' ||
        !Number.isFinite(candidate.y) ||
        typeof candidate.customNote !== 'string'
      ) {
        continue
      }
      validById.set(candidate.id, {
        ...defaultToken,
        heroId: candidate.heroId,
        x: clampCoord(candidate.x),
        y: clampCoord(candidate.y),
        customNote: candidate.customNote,
      })
    }

    return defaults.map((token) => validById.get(token.id) ?? token)
  }

  function restoreStrokes(value: unknown): DrawStroke[] {
    if (!Array.isArray(value)) return []
    return value.filter((stroke): stroke is DrawStroke => {
      if (!isRecord(stroke)) return false
      if (
        typeof stroke.id !== 'string' ||
        typeof stroke.color !== 'string' ||
        typeof stroke.width !== 'number' ||
        !Number.isFinite(stroke.width) ||
        stroke.width <= 0 ||
        !['pen', 'arrow', 'circle'].includes(String(stroke.tool)) ||
        !Array.isArray(stroke.points)
      ) {
        return false
      }
      return stroke.points.every((point) =>
        isRecord(point) &&
        typeof point.x === 'number' &&
        Number.isFinite(point.x) &&
        point.x >= 0 &&
        point.x <= 1 &&
        typeof point.y === 'number' &&
        Number.isFinite(point.y) &&
        point.y >= 0 &&
        point.y <= 1,
      )
    })
  }

  function restoreOverlordToken(value: unknown): OverlordTokenState {
    if (
      !isRecord(value) ||
      typeof value.active !== 'boolean' ||
      typeof value.x !== 'number' ||
      !Number.isFinite(value.x) ||
      typeof value.y !== 'number' ||
      !Number.isFinite(value.y)
    ) {
      return { active: false, x: 50, y: 50 }
    }
    return {
      active: value.active,
      x: Math.max(0, Math.min(100, value.x)),
      y: Math.max(0, Math.min(100, value.y)),
    }
  }

  function restoreMatchPhase(value: unknown): MatchPhase {
    if (value === '0:00' || value === '4:00' || value === '10:00' || value === '20:00') {
      return value
    }
    return 'off'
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

  function setOverlordActive(active: boolean) {
    overlordToken.value.active = active
    persistState()
  }

  function moveOverlordToken(x: number, y: number, save = true) {
    overlordToken.value.x = Math.max(0, Math.min(100, x))
    overlordToken.value.y = Math.max(0, Math.min(100, y))
    if (save) persistState()
  }

  function setActivePhase(phase: MatchPhase) {
    activePhase.value = phase
    persistState()
  }

  function setPhaseVideoMuted(muted: boolean) {
    phaseVideoMuted.value = muted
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

  function clampPan(nextX: number, nextY: number, zoom = zoomLevel.value) {
    const { width, height } = viewportSize.value
    if (width <= 0 || height <= 0 || zoom <= 1) {
      return { x: 0, y: 0 }
    }
    const minX = Math.min(0, width * (1 - zoom))
    const minY = Math.min(0, height * (1 - zoom))
    return {
      x: Math.max(minX, Math.min(0, nextX)),
      y: Math.max(minY, Math.min(0, nextY)),
    }
  }

  function setViewportSize(width: number, height: number) {
    viewportSize.value = { width, height }
    const clamped = clampPan(panX.value, panY.value, zoomLevel.value)
    panX.value = clamped.x
    panY.value = clamped.y
  }

  function setZoom(nextZoom: number, anchorX?: number, anchorY?: number) {
    const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100))
    const oldZoom = zoomLevel.value
    const { width, height } = viewportSize.value

    if (clampedZoom <= 1) {
      zoomLevel.value = 1
      panX.value = 0
      panY.value = 0
      if (activeTool.value === 'pan') {
        activeTool.value = 'move'
      }
      announce('Reset map zoom to 100%.')
      return
    }

    if (width > 0 && height > 0 && oldZoom !== clampedZoom) {
      const ax = anchorX ?? width / 2
      const ay = anchorY ?? height / 2
      const mapX = (ax - panX.value) / oldZoom
      const mapY = (ay - panY.value) / oldZoom
      const nextPan = clampPan(ax - mapX * clampedZoom, ay - mapY * clampedZoom, clampedZoom)
      panX.value = nextPan.x
      panY.value = nextPan.y
    }

    zoomLevel.value = clampedZoom
    announce(`Map zoom ${Math.round(clampedZoom * 100)}%.`)
  }

  function zoomIn() {
    setZoom(zoomLevel.value + ZOOM_STEP)
  }

  function zoomOut() {
    setZoom(zoomLevel.value - ZOOM_STEP)
  }

  function resetZoom() {
    setZoom(1)
  }

  function setPan(nextX: number, nextY: number) {
    const clamped = clampPan(nextX, nextY, zoomLevel.value)
    panX.value = clamped.x
    panY.value = clamped.y
  }

  function resetAll() {
    tokens.value = createInitialTokens()
    strokes.value = []
    overlordToken.value = { active: false, x: 50, y: 50 }
    activePhase.value = 'off'
    selectedTokenId.value = 'blue-Jungle'
    resetZoom()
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
    overlordToken,
    showOverlordToken,
    activePhase,
    phaseVideoMuted,
    selectedToken,
    selectedHero,
    liveAnnouncement,
    zoomLevel,
    panX,
    panY,
    setViewportSize,
    setZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    setPan,
    hydrateFromStorage,
    moveToken,
    selectToken,
    assignHeroToToken,
    updateTokenNote,
    setOverlordActive,
    moveOverlordToken,
    setActivePhase,
    setPhaseVideoMuted,
    applyFormation,
    addStroke,
    removeStrokeById,
    undoLastStroke,
    clearAllStrokes,
    resetAll,
    announce,
  }
}
