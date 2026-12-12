export interface MapCallout {
  id: string
  label: string
  x: number
  y: number
  tone: string
  color: string
  small?: boolean
}

export const MAP_CALLOUTS: MapCallout[] = [
  { id: 'clash', label: 'Clash Lane', x: 23, y: 12, tone: 'text-amber-200 border-amber-400/40', color: '#fde68a' },
  { id: 'overlord', label: 'Overlord', x: 42, y: 27, tone: 'text-purple-200 border-purple-400/40', color: '#e9d5ff' },
  { id: 'mid', label: 'Mid Lane', x: 50, y: 45, tone: 'text-slate-100 border-slate-400/40', color: '#f1f5f9' },
  { id: 'tyrant', label: 'Tyrant', x: 63, y: 65, tone: 'text-amber-200 border-amber-400/40', color: '#fde68a' },
  { id: 'farm', label: 'Farm Lane', x: 83, y: 80, tone: 'text-emerald-200 border-emerald-400/40', color: '#a7f3d0' },
  { id: 'buff-blue', label: 'Blue Buff', x: 28, y: 42, tone: 'text-blue-300 border-blue-500/40', color: '#93c5fd', small: true },
  { id: 'buff-red', label: 'Red Buff', x: 72, y: 58, tone: 'text-red-300 border-red-500/40', color: '#fca5a5', small: true },
  { id: 'camp-jungle-top', label: 'Jungle Camp', x: 45, y: 30, tone: 'text-green-300 border-green-500/40', color: '#86efac', small: true },
  { id: 'camp-jungle-bottom', label: 'Jungle Camp', x: 55, y: 70, tone: 'text-green-300 border-green-500/40', color: '#86efac', small: true },
  { id: 'pit-tyrant', label: 'Tyrant Pit', x: 63, y: 65, tone: 'text-amber-300 border-amber-500/40', color: '#fcd34d', small: true },
  { id: 'pit-overlord', label: 'Overlord Pit', x: 42, y: 27, tone: 'text-purple-300 border-purple-500/40', color: '#d8b4fe', small: true },
]
