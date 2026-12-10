<script setup lang="ts">
const { activeTool, hydrateFromStorage, undoLastStroke } = useTacticalBoard()
const showLabels = ref(true)

const modeBanner = computed(() => {
  if (activeTool.value === 'move') return 'Move Mode: Drag heroes or tap a token to switch/inspect'
  if (activeTool.value === 'pen') return 'Pen Mode: Draw freehand paths directly on the Gorge'
  if (activeTool.value === 'arrow') return 'Arrow Mode: Drag from start to target for rotation lines'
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
  else if (key === 'p') activeTool.value = 'pen'
  else if (key === 'a') activeTool.value = 'arrow'
  else if (key === 'e') activeTool.value = 'eraser'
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
  <div class="min-h-screen bg-[#0b101b] text-slate-100">
    <NuxtRouteAnnouncer />

    <header class="border-b border-slate-800/80 bg-slate-950/75 backdrop-blur">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-5">
        <div class="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-xs font-black text-slate-950 shadow"
          >
            HOK
          </div>
          <div>
            <h1 class="text-base font-bold tracking-tight text-white sm:text-lg">
              HOK Tactical Board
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

    <main class="mx-auto max-w-7xl px-3 py-4 sm:px-5">
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <!-- Left/Top: Toolbar + Map Canvas -->
        <div class="flex flex-col gap-3">
          <TacticalToolbar v-model:show-labels="showLabels" />
          <TacticalMapBoard :show-labels="showLabels" />
          <p class="text-xs text-slate-400">
            Tip: Shortcuts <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">V</kbd> Move,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">P</kbd> Pen,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">A</kbd> Arrow,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">E</kbd> Eraser,
            <kbd class="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200">Ctrl+Z</kbd> Undo. Positions &amp; ink auto-save locally.
          </p>
        </div>

        <!-- Right/Bottom: Hero Switcher & Details -->
        <HeroInspectorPanel />
      </div>
    </main>
  </div>
</template>
