<script setup lang="ts">
const props = defineProps<{
  showLabels: boolean
}>()

const {
  tokens,
  activeTool,
  liveAnnouncement,
  zoomLevel,
  panX,
  panY,
  setViewportSize,
  setPan,
} = useTacticalBoard()

const viewportRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const isPanning = ref(false)
let resizeObserver: ResizeObserver | null = null
let panStartClientX = 0
let panStartClientY = 0
let panOriginX = 0
let panOriginY = 0

const isMoveMode = computed(() => activeTool.value === 'move')
const isPanMode = computed(() => activeTool.value === 'pan')

const stageStyle = computed(() => ({
  transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoomLevel.value})`,
}))

const mapCallouts = [
  { id: 'clash', label: 'Clash Lane', x: 23, y: 12, tone: 'text-amber-200 border-amber-400/40' },
  { id: 'overlord', label: 'Overlord', x: 42, y: 27, tone: 'text-purple-200 border-purple-400/40' },
  { id: 'mid', label: 'Mid Lane', x: 50, y: 45, tone: 'text-slate-100 border-slate-400/40' },
  { id: 'tyrant', label: 'Tyrant', x: 63, y: 65, tone: 'text-amber-200 border-amber-400/40' },
  { id: 'farm', label: 'Farm Lane', x: 83, y: 80, tone: 'text-emerald-200 border-emerald-400/40' },
]

function syncViewportSize() {
  const el = viewportRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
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
          v-if="props.showLabels"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 z-0"
        >
          <span
            v-for="tag in mapCallouts"
            :key="tag.id"
            class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs sm:text-[11px]"
            :class="tag.tone"
            :style="{
              left: `${tag.x}%`,
              top: `${tag.y}%`,
              transform: `translate(-50%, -50%) scale(${1 / zoomLevel})`,
            }"
          >
            {{ tag.label }}
          </span>
        </div>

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
      </div>
    </div>

    <!-- Polite Screen Reader Live Region for Token Moves & Actions -->
    <div class="visually-hidden" aria-live="polite" aria-atomic="true">
      {{ liveAnnouncement }}
    </div>
  </div>
</template>
