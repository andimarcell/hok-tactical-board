import type { MatchPhase } from '~/types/tactical'

export interface PhaseObjectiveDetail {
  id: string
  title: string
  phase: Exclude<MatchPhase, 'off'>
  spawnTime: string
  respawnInterval?: string
  effect: string
  tacticalNote?: string
  badgeColor: 'purple' | 'cyan' | 'amber' | 'gold' | 'blue'
  videoSrc: string
}

export const PHASE_OBJECTIVE_DETAILS: Record<string, PhaseObjectiveDetail> = {
  'overlord-4': {
    id: 'overlord-4',
    title: 'Overlord (Spawn Pertama)',
    phase: '4:00',
    spawnTime: 'Menit 04:00',
    respawnInterval: '4 Menit',
    effect:
      'Setelah mengalahkan Overlord, 2 gelombang Minion berikutnya di 3 Lane digantikan oleh Overlord Vanguard.',
    tacticalNote:
      'Prioritaskan jika tim ingin menekan lane dan mengambil kontrol vision jungle musuh.',
    badgeColor: 'purple',
    videoSrc: '/videos/menit-4.mp4',
  },
  'tyrant-4': {
    id: 'tyrant-4',
    title: 'Tyrant (Spawn Pertama)',
    phase: '4:00',
    spawnTime: 'Menit 04:00',
    respawnInterval: '4 Menit',
    effect:
      "Last hit pada Tyrant memberikan buff Tyrant's Arrival bagi seluruh tim (tambahan damage & exp/gold).",
    tacticalNote: 'Objektif terbaik untuk memperkuat teamfight dan snowball early-mid game.',
    badgeColor: 'cyan',
    videoSrc: '/videos/menit-4.mp4',
  },
  'overlord-10': {
    id: 'overlord-10',
    title: 'Shadow Overlord (Diperkuat)',
    phase: '10:00',
    spawnTime: 'Menit 10:00',
    respawnInterval: '3 Menit 30 Detik',
    effect:
      'Setelah melepaskan serangan terakhir pada Shadow Overlord, 2 gelombang Minion di 3 Lane digantikan oleh Overlord Vanguard. Hero yang mengeliminasi juga mendapatkan Skill Aktif: Panggil Shadow Vanguard.',
    tacticalNote: 'Gunakan skill aktif Shadow Vanguard pada lane terjauh untuk split-push mematikan.',
    badgeColor: 'purple',
    videoSrc: '/videos/menit-10.mp4',
  },
  'tyrant-10': {
    id: 'tyrant-10',
    title: 'Shadow Tyrant (Diperkuat)',
    phase: '10:00',
    spawnTime: 'Menit 10:00',
    respawnInterval: '3 Menit 30 Detik',
    effect:
      "Memberikan buff Shadow Tyrant's Arrival bagi seluruh tim (tambahan damage serangan & movement speed signifikan).",
    tacticalNote: 'Wajib diamankan sebelum melakukan final push ke high ground musuh.',
    badgeColor: 'cyan',
    videoSrc: '/videos/menit-10.mp4',
  },
  'tempest-20': {
    id: 'tempest-20',
    title: 'Tempest Dragon',
    phase: '20:00',
    spawnTime: 'Menit 20:00',
    effect:
      'Guntur dan kilat menghadirkan badai dahsyat di seluruh Gorge. Mengeliminasi Tempest Dragon memberikan efek Storm Awakening (true damage aura & shield tebal untuk semua tim) dan 3 gelombang Minion digantikan oleh Tempest Vanguard.',
    tacticalNote: 'Penentu kemenangan game (Decisive Fight). Satu tim wajib kontes!',
    badgeColor: 'gold',
    videoSrc: '/videos/menit-20.mp4',
  },
}
