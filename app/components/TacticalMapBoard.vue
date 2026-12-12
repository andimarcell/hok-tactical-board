<script setup lang="ts">
import { MAP_CALLOUTS } from '~/data/mapCallouts'
import type { MatchPhase } from '~/types/tactical'

const props = defineProps<{
  showLabels: boolean
  showOverlordToken: boolean
}>()

const {
  tokens,
  activeTool,
  liveAnnouncement,
  zoomLevel,
  activePhase,
  overlordToken,
  panX,
  panY,
  setViewportSize,
  setPan,
  moveOverlordToken,
} = useTacticalBoard()

const viewportRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const viewportHeight = ref(0)
const isPanning = ref(false)
let resizeObserver: ResizeObserver | null = null
let panStartClientX = 0
let panStartClientY = 0
let panOriginX = 0
let panOriginY = 0

// Overlord Push Token — special draggable token for push simulation
let isDraggingOverlord = false
let overlordStartClientX = 0
let overlordStartClientY = 0
let overlordStartX = 0
let overlordStartY = 0

const isMoveMode = computed(() => activeTool.value === 'move')
const isPanMode = computed(() => activeTool.value === 'pan')

const stageStyle = computed(() => ({
  transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoomLevel.value})`,
}))

interface MatchPhaseBeacon {
  id: string
  label: string
  x: number
  y: number
  color: string
  effect?: 'intense' | 'tempest'
}

const OVERLORD_PIT = { x: 42, y: 24 }
const TYRANT_PIT = { x: 67, y: 62 }

const MATCH_PHASE_BEACONS: Record<Exclude<MatchPhase, 'off'>, MatchPhaseBeacon[]> = {
  '0:00': [
    { id: 'blue-spawn', label: 'Kamu spawn di sini', x: 18, y: 80, color: '#38bdf8' },
    { id: 'enemy-crystal', label: 'Hancurkan Kristal musuh', x: 80, y: 17, color: '#fb7185' },
  ],
  '4:00': [
    { id: 'jungle-protection-top', label: 'Proteksi jungle berakhir', x: 52, y: 16, color: '#22d3ee' },
    { id: 'jungle-protection-bottom', label: 'Proteksi jungle berakhir', x: 56, y: 74, color: '#22d3ee' },
    { id: 'overlord-spawn', label: 'Overlord spawn', ...OVERLORD_PIT, color: '#c084fc' },
    { id: 'tyrant-spawn', label: 'Tyrant spawn', ...TYRANT_PIT, color: '#a78bfa' },
    { id: 'ballista-advance', label: 'Ballista maju', x: 22, y: 74, color: '#38bdf8' },
    { id: 'tower-shield', label: 'Shield Tower hancur', x: 75, y: 83, color: '#60a5fa' },
  ],
  '10:00': [
    { id: 'overlord-empowered', label: 'Overlord diperkuat', ...OVERLORD_PIT, color: '#c084fc', effect: 'intense' },
    { id: 'tyrant-empowered', label: 'Tyrant diperkuat', ...TYRANT_PIT, color: '#22d3ee', effect: 'intense' },
    { id: 'cannon-advance', label: 'Cannon, Maju!', x: 24, y: 70, color: '#38bdf8' },
  ],
  '20:00': [
    { id: 'tempest-dragon', label: 'Tempest Dragon tiba', ...OVERLORD_PIT, color: '#fbbf24', effect: 'tempest' },
  ],
}

const phaseBeacons = computed(() =>
  activePhase.value === 'off' ? [] : MATCH_PHASE_BEACONS[activePhase.value],
)

function getBeaconPoleHeight(beacon: MatchPhaseBeacon) {
  const pointY = (beacon.y / 100) * viewportHeight.value
  return Math.max(0, Math.min(32, pointY - 30))
}

function syncViewportSize() {
  const el = viewportRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
    viewportHeight.value = rect.height
    setViewportSize(rect.width, rect.height)
  }
}

function onPanPointerDown(event: PointerEvent) {
  if (!isPanMode.value || zoomLevel.value <= 1 || event.button !== 0) return
  const el = viewportRef.value
  if (!el) return
  panStartClientX = event.clientX
  panStartClientY = event.clientY
  panOriginX = panX.value
  panOriginY = panY.value
  isPanning.value = true
  el.setPointerCapture(event.pointerId)
}

function onPanPointerMove(event: PointerEvent) {
  if (!isPanning.value) return
  const el = viewportRef.value
  if (!el || !el.hasPointerCapture(event.pointerId)) return
  const dx = event.clientX - panStartClientX
  const dy = event.clientY - panStartClientY
  setPan(panOriginX + dx, panOriginY + dy)
}

function onPanPointerEnd(event: PointerEvent) {
  const el = viewportRef.value
  if (el && el.hasPointerCapture(event.pointerId)) {
    el.releasePointerCapture(event.pointerId)
  }
  isPanning.value = false
}

// Overlord token drag handlers
function onOverlordPointerDown(event: PointerEvent) {
  if (!props.showOverlordToken || event.button !== 0) return
  overlordStartClientX = event.clientX
  overlordStartClientY = event.clientY
  overlordStartX = overlordToken.value.x
  overlordStartY = overlordToken.value.y
  isDraggingOverlord = true
  const el = event.currentTarget as HTMLElement
  el.setPointerCapture(event.pointerId)
}

function onOverlordPointerMove(event: PointerEvent) {
  if (!isDraggingOverlord) return
  const dx = event.clientX - overlordStartClientX
  const dy = event.clientY - overlordStartClientY
  const rect = viewportRef.value?.getBoundingClientRect()
  if (!rect || rect.width === 0 || rect.height === 0) return
  moveOverlordToken(
    overlordStartX + (dx / rect.width) * 100,
    overlordStartY + (dy / rect.height) * 100,
    false,
  )
}

function onOverlordPointerEnd() {
  if (isDraggingOverlord) {
    moveOverlordToken(overlordToken.value.x, overlordToken.value.y)
  }
  isDraggingOverlord = false
}

onMounted(() => {
  syncViewportSize()
  if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => syncViewportSize())
    resizeObserver.observe(viewportRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <div class="relative">
    <div
      ref="viewportRef"
      class="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl"
      :class="[
        isPanMode ? 'drawing-surface' : '',
        isPanMode ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : '',
      ]"
      @pointerdown="onPanPointerDown"
      @pointermove="onPanPointerMove"
      @pointerup="onPanPointerEnd"
      @pointercancel="onPanPointerEnd"
      @lostpointercapture="isPanning = false"
    >
      <!-- Zoomed & Panned Stage -->
      <div
        ref="stageRef"
        class="relative h-full w-full origin-top-left will-change-transform"
        :style="stageStyle"
      >
        <!-- Hero's Gorge HD Map -->
        <img
          src="/hok-gorge-hd.png"
          alt="Honor of Kings Hero's Gorge tactical map showing Clash, Mid, Farm lanes, Jungle camps, and river objectives"
          draggable="false"
          class="h-full w-full select-none object-cover"
        />

        <!-- Subtle vignette for token & ink readability -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-slate-950/25"
        />

        <!-- Optional Map Objective & Lane Callouts -->
        <div
          v-if="props.showLabels && activePhase === 'off'"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 z-0"
        >
          <span
            v-for="tag in MAP_CALLOUTS"
            :key="tag.id"
            class="absolute -translate-x-1/2 -translate-y-1/2 border bg-slate-950/75 backdrop-blur-xs"
            :class="tag.tone"
            :style="{
              left: `${tag.x}%`,
              top: `${tag.y}%`,
              transform: `translate(-50%, -50%) scale(${1 / zoomLevel})`,
              ...(tag.small
                ? { width: '6px', height: '6px', padding: 0, borderRadius: '50%', fontSize: '0', opacity: 0.8 }
                : { width: 'auto', height: 'auto', padding: '2px 0.5px', fontSize: '10px', borderRadius: '9999px' }),
            }"
          >
            <span v-if="!tag.small" class="font-semibold uppercase tracking-wider sm:text-[11px]">
              {{ tag.label }}
            </span>
          </span>
        </div>

        <!-- Phase labels sit above heroes while remaining transparent to pointer input -->
        <TransitionGroup
          name="phase-beacon"
          tag="div"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 z-[30]"
        >
          <div
            v-for="beacon in phaseBeacons"
            :key="`${activePhase}-${beacon.id}`"
            class="phase-beacon pointer-events-none absolute"
            :style="{ left: `${beacon.x}%`, top: `${beacon.y}%` }"
          >
            <div
              class="phase-beacon__content"
              :style="{ transform: `scale(${1 / zoomLevel})` }"
            >
              <span
                v-if="beacon.effect === 'tempest'"
                class="phase-beacon__aura phase-beacon__aura--tempest"
                :style="{
                  background: `radial-gradient(circle, ${beacon.color}70 0%, ${beacon.color}30 38%, transparent 72%)`,
                }"
              />
              <span
                v-else-if="beacon.effect === 'intense'"
                class="phase-beacon__aura phase-beacon__aura--intense"
                :style="{
                  background: `radial-gradient(circle, ${beacon.color}50 0%, ${beacon.color}18 42%, transparent 72%)`,
                }"
              />
              <span
                class="phase-beacon__line"
                :style="{
                  height: `${getBeaconPoleHeight(beacon)}px`,
                  background: `linear-gradient(to top, ${beacon.color}aa, transparent)`,
                }"
              />
              <span
                class="phase-beacon__label"
                :style="{
                  bottom: `${getBeaconPoleHeight(beacon)}px`,
                  borderColor: `${beacon.color}70`,
                }"
              >
                <span
                  class="phase-beacon__diamond"
                  :style="{ backgroundColor: beacon.color, boxShadow: `0 0 6px ${beacon.color}` }"
                />
                {{ beacon.label }}
              </span>
              <span
                class="phase-beacon__marker"
                :class="{
                  'phase-beacon__marker--intense': beacon.effect === 'intense',
                  'phase-beacon__marker--tempest': beacon.effect === 'tempest',
                }"
                :style="{
                  color: beacon.color,
                  backgroundColor: beacon.color,
                  boxShadow: `0 0 9px ${beacon.color}, 0 0 18px ${beacon.color}90`,
                }"
              />
            </div>
          </div>
        </TransitionGroup>

        <!-- Interactive Drawing Canvas -->
        <DrawingCanvas />

        <!-- 5v5 Draggable Hero Tokens -->
        <div class="pointer-events-none absolute inset-0 z-20">
          <HeroToken
            v-for="token in tokens"
            :key="token.id"
            :token="token"
            :board-ref="stageRef"
            :interactive="isMoveMode"
          />
        </div>

        <!-- Overlord Push Token (toggleable, draggable) -->
        <div
          v-if="props.showOverlordToken"
          class="absolute z-30 cursor-grab active:cursor-grabbing select-none"
          :style="{
            left: `${overlordToken.x}%`,
            top: `${overlordToken.y}%`,
            transform: 'translate(-50%, -50%)',
          }"
          @pointerdown="onOverlordPointerDown"
          @pointermove="onOverlordPointerMove"
          @pointerup="onOverlordPointerEnd"
          @pointercancel="onOverlordPointerEnd"
          @lostpointercapture="onOverlordPointerEnd"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full border-2 border-purple-400 bg-purple-900/90 text-purple-100 text-[10px] font-bold shadow-lg ring-2 ring-purple-400/50"
          >
            OVLD
          </div>
        </div>
      </div>
    </div>

    <!-- Polite Screen Reader Live Region for Token Moves & Actions -->
    <div class="visually-hidden" aria-live="polite" aria-atomic="true">
      {{ liveAnnouncement }}
    </div>
  </div>
</template>

<style scoped>
.phase-beacon {
  transform: translate(-50%, -50%);
  transition:
    opacity 240ms ease,
    transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.phase-beacon-enter-from,
.phase-beacon-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.72);
}

.phase-beacon-enter-to,
.phase-beacon-leave-from {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}

.phase-beacon__content {
  position: relative;
  width: 0;
  height: 0;
  transform-origin: center;
  transition: transform 180ms ease-out;
}

.phase-beacon__line {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 1.5px;
  height: 32px;
  transform: translateX(-50%);
  opacity: 0.85;
}

.phase-beacon__diamond {
  display: block;
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  transform: rotate(45deg);
  border: 1px solid rgba(255, 255, 255, 0.85);
}

.phase-beacon__label {
  position: absolute;
  bottom: 42px;
  left: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  max-width: min(220px, calc(100vw - 32px));
  transform: translateX(-50%);
  text-align: center;
  border: 1px solid;
  border-radius: 9999px;
  background: rgba(2, 6, 23, 0.82);
  color: #f8fafc;
  font-size: 10px;
  font-weight: 650;
  line-height: 1.2;
  white-space: nowrap;
  backdrop-filter: blur(8px);
  box-shadow: 0 5px 14px rgba(2, 6, 23, 0.32);
  padding: 2px 8px;
}

.phase-beacon__marker {
  position: absolute;
  top: -5px;
  left: -5px;
  width: 10px;
  height: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  animation: phase-beacon-pulse 1.8s ease-out infinite;
}

.phase-beacon__marker--intense {
  animation-duration: 1.15s;
}

.phase-beacon__marker--tempest {
  animation-duration: 1s;
}

.phase-beacon__aura {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 76px;
  height: 76px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  pointer-events: none;
}

.phase-beacon__aura--intense {
  animation: phase-beacon-aura 1.7s ease-in-out infinite;
}

.phase-beacon__aura--tempest {
  width: 168px;
  height: 168px;
  animation: phase-beacon-tempest 2s ease-in-out infinite;
}

@keyframes phase-beacon-pulse {
  0% {
    box-shadow: 0 0 0 0 currentColor;
    opacity: 1;
  }
  75% {
    box-shadow: 0 0 0 11px transparent;
    opacity: 0.75;
  }
  100% {
    box-shadow: 0 0 0 14px transparent;
    opacity: 1;
  }
}

@keyframes phase-beacon-aura {
  0%,
  100% {
    opacity: 0.55;
    scale: 0.72;
  }
  50% {
    opacity: 1;
    scale: 1.12;
  }
}

@keyframes phase-beacon-tempest {
  0%,
  100% {
    opacity: 0.42;
    scale: 0.68;
  }
  50% {
    opacity: 0.95;
    scale: 1.15;
  }
}

@media (prefers-reduced-motion: reduce) {
  .phase-beacon,
  .phase-beacon__content {
    transition-duration: 1ms;
  }

  .phase-beacon__marker,
  .phase-beacon__aura {
    animation: none;
  }
}

@media (max-width: 640px) {
  .phase-beacon__label {
    padding: 1px 6px;
  }
}

@media (min-width: 768px) {
  .phase-beacon__label {
    font-size: 12px;
  }
}
</style>
