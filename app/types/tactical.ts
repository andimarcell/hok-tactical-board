export type TeamSide = 'blue' | 'red'

export type LaneRole = 'Clash' | 'Jungle' | 'Mid' | 'Farm' | 'Roam'

export type ToolMode = 'move' | 'pan' | 'pen' | 'arrow' | 'circle' | 'eraser'

export type MatchPhase = 'off' | '0:00' | '4:00' | '10:00' | '20:00'

export type FormationPresetId = 'lanes' | 'tyrant' | 'overlord' | 'bases'

export interface HeroProfile {
  id: string
  name: string
  lane: LaneRole
  classRole: string
  specialty: string
  powerSpike: 'Early' | 'Mid' | 'Late' | 'All-Game'
  difficulty: 'Low' | 'Medium' | 'High'
  coachingTip: string
  abilitiesSummary: string
  color: string
  initials: string
  avatar?: string
}

export interface BoardToken {
  id: string
  team: TeamSide
  lane: LaneRole
  heroId: string
  /** Normalized horizontal coordinate (0 to 100%) on the 16:9 map */
  x: number
  /** Normalized vertical coordinate (0 to 100%) on the 16:9 map */
  y: number
  /** Optional coach note for this specific player/slot */
  customNote: string
}

export interface NormalizedPoint {
  x: number
  y: number
}

export interface DrawStroke {
  id: string
  tool: 'pen' | 'arrow' | 'circle'
  color: string
  width: number
  points: NormalizedPoint[]
}
