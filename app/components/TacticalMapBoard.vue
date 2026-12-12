<script setup lang="ts">
import { MAP_CALLOUTS } from '~/data/mapCallouts'

const props = defineProps<{
  showLabels: boolean
  showOverlordToken: boolean
}>()

const {
  tokens,
  activeTool,
  liveAnnouncement,
  zoomLevel,
  overlordToken,
  panX,
  panY,
  setViewportSize,
  setPan,
  moveOverlordToken,
} = useTacticalBoard()

const viewportRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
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
          v-if="props.showLabels"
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
