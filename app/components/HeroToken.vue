<script setup lang="ts">
import type { BoardToken } from '~/types/tactical'
import { HOK_ROSTER_MAP, LANE_META } from '~/data/hokRoster'

const props = defineProps<{
  token: BoardToken
  boardRef: HTMLElement | null
  interactive: boolean
}>()

const { selectedTokenId, zoomLevel, moveToken, selectToken, announce } = useTacticalBoard()

const buttonRef = ref<HTMLButtonElement | null>(null)
const isDragging = ref(false)
const avatarLoadError = ref(false)

const hero = computed(() => HOK_ROSTER_MAP[props.token.heroId])
const isSelected = computed(() => selectedTokenId.value === props.token.id)
const teamLabel = computed(() => (props.token.team === 'blue' ? 'Blue' : 'Red'))
const laneShort = computed(() => LANE_META[props.token.lane].short)

watch(
  () => hero.value?.avatar,
  () => {
    avatarLoadError.value = false
  },
)

let startClientX = 0
let startClientY = 0
let startTokenX = 0
let startTokenY = 0
let hasMovedPastThreshold = false

function onPointerDown(event: PointerEvent) {
  if (!props.interactive || event.button !== 0) return
  const el = buttonRef.value
  if (!el) return

  startClientX = event.clientX
  startClientY = event.clientY
  startTokenX = props.token.x
  startTokenY = props.token.y
  hasMovedPastThreshold = false
  el.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  const el = buttonRef.value
  if (!el || !el.hasPointerCapture(event.pointerId) || !props.boardRef) return

  const dx = event.clientX - startClientX
  const dy = event.clientY - startClientY

  if (!hasMovedPastThreshold && Math.hypot(dx, dy) < 4) {
    return
  }

  hasMovedPastThreshold = true
  isDragging.value = true

  const rect = props.boardRef.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return

  const nextX = startTokenX + (dx / rect.width) * 100
  const nextY = startTokenY + (dy / rect.height) * 100
  moveToken(props.token.id, nextX, nextY, false)
}

function onPointerEnd(event: PointerEvent) {
  const el = buttonRef.value
  if (el && el.hasPointerCapture(event.pointerId)) {
    el.releasePointerCapture(event.pointerId)
  }

  if (hasMovedPastThreshold) {
    isDragging.value = false
    hasMovedPastThreshold = false
    moveToken(props.token.id, props.token.x, props.token.y, true)
    selectToken(props.token.id)
    announce(`Moved ${teamLabel.value} ${props.token.lane} (${hero.value?.name ?? 'Hero'}).`)
  } else {
    isDragging.value = false
    selectToken(props.token.id)
  }
}

function onLostCapture() {
  if (hasMovedPastThreshold) {
    moveToken(props.token.id, props.token.x, props.token.y, true)
  }
  isDragging.value = false
  hasMovedPastThreshold = false
}

function onKeyDown(event: KeyboardEvent) {
  if (!props.interactive) return
  const step = event.shiftKey ? 5 : 2
  let dx = 0
  let dy = 0

  if (event.key === 'ArrowLeft') dx = -step
  else if (event.key === 'ArrowRight') dx = step
  else if (event.key === 'ArrowUp') dy = -step
  else if (event.key === 'ArrowDown') dy = step
  else return

  event.preventDefault()
  moveToken(props.token.id, props.token.x + dx, props.token.y + dy, true)
  announce(`Moved ${teamLabel.value} ${props.token.lane} (${hero.value?.name ?? 'Hero'}).`)
}
</script>

<template>
  <button
    ref="buttonRef"
    type="button"
    :aria-label="`${teamLabel} ${token.lane}: ${hero?.name ?? 'Unassigned'}. Drag or use arrow keys to reposition, click to switch hero.`"
    :aria-pressed="isSelected"
    class="drag-token group absolute flex min-h-10 min-w-10 items-center justify-center rounded-full"
    :class="[
      interactive ? 'pointer-events-auto' : 'pointer-events-none opacity-85',
      isDragging ? 'is-dragging z-30' : isSelected ? 'z-20' : 'z-10',
    ]"
    :style="{
      left: `${token.x}%`,
      top: `${token.y}%`,
      transform: `translate(-50%, -50%) scale(${1 / zoomLevel})`,
    }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onLostCapture"
    @lostpointercapture="onLostCapture"
    @keydown="onKeyDown"
  >
    <!-- Token Circle inside >=40x40px touch hit-box -->
    <span
      class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 text-[10px] font-bold tracking-tight shadow-lg transition-transform duration-100 sm:h-9 sm:w-9 sm:text-xs md:h-10 md:w-10"
      :class="[
        token.team === 'blue'
          ? 'border-sky-400 bg-slate-950/95 text-sky-100 shadow-sky-950/80'
          : 'border-rose-400 bg-slate-950/95 text-rose-100 shadow-rose-950/80',
        isSelected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950' : '',
        isDragging ? 'scale-115' : isSelected ? 'scale-110' : 'group-hover:scale-105',
      ]"
    >
      <img
        v-if="hero?.avatar && !avatarLoadError"
        :src="hero.avatar"
        :alt="hero.name"
        draggable="false"
        class="h-full w-full rounded-full object-cover"
        @error="avatarLoadError = true"
      />
      <span
        v-else
        class="flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-extrabold text-white shadow-inner sm:h-7 sm:w-7 sm:text-[11px]"
        :style="{ backgroundColor: hero?.color ?? '#334155' }"
      >
        {{ hero?.initials ?? laneShort }}
      </span>

      <!-- Lane role micro badge -->
      <span
        class="absolute -bottom-1 -right-1 rounded bg-slate-950 px-1 py-px text-[8px] font-bold uppercase leading-none ring-1"
        :class="
          token.team === 'blue'
            ? 'text-sky-300 ring-sky-500/60'
            : 'text-rose-300 ring-rose-500/60'
        "
      >
        {{ laneShort }}
      </span>
    </span>

    <!-- Hero Name Pill -->
    <span
      class="pointer-events-none absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-slate-100 shadow ring-1 ring-slate-700/80"
      :class="isSelected ? 'block ring-amber-400/80 text-amber-200' : 'hidden sm:block'"
    >
      {{ hero?.name ?? token.lane }}
    </span>
  </button>
</template>
