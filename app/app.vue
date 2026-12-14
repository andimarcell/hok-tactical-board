<script setup lang="ts">
import { MIN_ZOOM } from '~/composables/useTacticalBoard'

const {
  activeTool,
  zoomLevel,
  showOverlordToken,
  hydrateFromStorage,
  undoLastStroke,
  zoomIn,
  zoomOut,
  resetZoom,
} = useTacticalBoard()

const showLabels = ref(true)

const modeBanner = computed(() => {
  if (activeTool.value === 'move') return 'Move Mode: Drag heroes or tap a token to switch/inspect'
  if (activeTool.value === 'pan') return 'Pan Mode: Drag to explore the zoomed Gorge without moving tokens'
  if (activeTool.value === 'pen') return 'Pen Mode: Draw freehand paths directly on the Gorge'
  if (activeTool.value === 'arrow') return 'Arrow Mode: Drag from start to target for rotation lines'
  if (activeTool.value === 'circle') return 'Circle Mode: Drag from center to edge for zone marking'
  return 'Eraser Mode: Click or swipe across ink strokes to remove'
})

function onGlobalKeyDown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  ) {
    return
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    undoLastStroke()
    return
  }

  const key = event.key.toLowerCase()
  if (key === 'v') activeTool.value = 'move'
  else if (key === 'h' && zoomLevel.value > MIN_ZOOM) activeTool.value = 'pan'
  else if (key === 'p') activeTool.value = 'pen'
  else if (key === 'a') activeTool.value = 'arrow'
  else if (key === 'c') activeTool.value = 'circle'
  else if (key === 'e') activeTool.value = 'eraser'
  else if (key === '+' || key === '=') zoomIn()
  else if (key === '-') zoomOut()
  else if (key === '0') resetZoom()
}

onMounted(() => {
  hydrateFromStorage()
  window.addEventListener('keydown', onGlobalKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeyDown)
})
</script>

<template>
  <div class="flex min-h-screen flex-col bg-board-bg text-slate-100">
    <NuxtRouteAnnouncer />

    <header class="border-b border-slate-800/80 bg-slate-950/75 backdrop-blur">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-5">
        <div class="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-amber-400 to-amber-600 text-xs font-black text-slate-950 shadow"
          >
              <source srcset="" type="image/webp" />
              <img src="/logo-hok.jpg" alt="HOK Board Logo" class="h-full w-full object-contain" />
          </div>
          <div>
            <h1 class="text-base font-bold tracking-tight text-white sm:text-lg">
              HOK Board
            </h1>
            <p class="text-[11px] text-slate-400">
              Hero's Gorge 5v5 Positioning &amp; Rotation Planner
            </p>
          </div>
        </div>

        <p class="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs font-medium text-amber-200">
          {{ modeBanner }}
        </p>
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-5">
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <!-- Left/Top: Toolbar + Map Canvas -->
        <div class="flex flex-col gap-3">
          <TacticalToolbar
            v-model:show-labels="showLabels"
          />
          <TacticalMapBoard
            :show-labels="showLabels"
            :show-overlord-token="showOverlordToken"
          />
          <p class="text-xs text-slate-400">
            Tip: Shortcuts <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">V</kbd> Move,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">H</kbd> Pan,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">P</kbd> Pen,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">A</kbd> Arrow,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">C</kbd> Circle,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">E</kbd> Eraser,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">+/-</kbd> Zoom,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">Ctrl+Z</kbd> Undo.
          </p>
        </div>

        <!-- Right/Bottom: Hero Switcher & Details -->
        <HeroInspectorPanel />
      </div>
    </main>

    <footer class="border-t border-slate-800/70 bg-slate-950/60">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs text-slate-400 sm:px-5">
        <p>
          HOK Board &bull; Built by
          <a
            href="https://nuxt4-tailwind-portfolio.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-amber-300 underline decoration-amber-400/40 underline-offset-2 transition hover:text-amber-200"
          >
            Andi Marsituru Pakke
          </a>
        </p>
        <p class="text-[11px] text-slate-500">v1.1 &bull; Local auto-save enabled</p>
      </div>
    </footer>
  </div>
</template>
