<script setup lang="ts">
import type { FormationPresetId, MatchPhase, ToolMode } from '~/types/tactical'
import { DRAW_COLORS, MAX_ZOOM, MIN_ZOOM } from '~/composables/useTacticalBoard'

const props = defineProps<{
  showLabels: boolean
}>()

const emit = defineEmits<{
  'update:showLabels': [value: boolean]
}>()

const {
  activeTool,
  activeColor,
  strokes,
  zoomLevel,
  showOverlordToken,
  activePhase,
  phaseVideoMuted,
  setOverlordActive,
  setActivePhase,
  setPhaseVideoMuted,
  zoomIn,
  zoomOut,
  resetZoom,
  applyFormation,
  undoLastStroke,
  clearAllStrokes,
  resetAll,
} = useTacticalBoard()
const { exportBoard } = useTacticalBoardExport()
const exportError = ref('')

const tools: { id: ToolMode; label: string; shortcut: string; hint: string }[] = [
  { id: 'move', label: 'Move', shortcut: 'V', hint: 'Drag heroes or tap to inspect' },
  { id: 'pan', label: 'Pan', shortcut: 'H', hint: 'Drag map when zoomed in' },
  { id: 'pen', label: 'Pen', shortcut: 'P', hint: 'Freehand rotation paths' },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', hint: 'Draw ambush & rotation arrows' },
  { id: 'circle', label: 'Circle', shortcut: 'C', hint: 'Draw zone / danger area' },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', hint: 'Click or swipe strokes to erase' },
]

const presets: { id: FormationPresetId; label: string }[] = [
  { id: 'lanes', label: 'Lanes' },
  { id: 'tyrant', label: 'Tyrant' },
  { id: 'overlord', label: 'Overlord' },
  { id: 'bases', label: 'Bases' },
]

const matchPhases: { id: MatchPhase; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: '0:00', label: '0:00 Early' },
  { id: '4:00', label: '4:00 Mid' },
  { id: '10:00', label: '10:00 Late' },
  { id: '20:00', label: '20:00 Tempest' },
]

const phaseDescriptions: Record<MatchPhase, string> = {
  off: '',
  '0:00': 'Early Game • Para pemain muncul; fokus pada lane dan objektif awal.',
  '4:00': 'Mid Game • Shield Tower Hancur & Overlord/Tyrant Spawn.',
  '10:00': 'Late Game • Overlord dan Tyrant Menguat; Cannon Maju.',
  '20:00': 'Pertempuran Terakhir • Tempest Dragon Tiba.',
}

const activePhaseDescription = computed(() => phaseDescriptions[activePhase.value])
const zoomPercent = computed(() => Math.round(zoomLevel.value * 100))

function selectTool(toolId: ToolMode) {
  if (toolId === 'pan' && zoomLevel.value <= MIN_ZOOM) return
  activeTool.value = toolId
}

function selectColor(hex: string) {
  activeColor.value = hex
  if (activeTool.value === 'move' || activeTool.value === 'pan' || activeTool.value === 'eraser') {
    activeTool.value = 'pen'
  }
}

async function handleExportPNG() {
  exportError.value = ''
  try {
    await exportBoard(props.showLabels)
  } catch (error) {
    console.error('Unable to export the tactical board as PNG.', error)
    exportError.value = 'Export PNG gagal. Periksa pemuatan gambar peta lalu coba lagi.'
  }
}
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/90 p-2.5 shadow-lg backdrop-blur"
    role="toolbar"
    aria-label="Tactical board controls"
  >
    <!-- Interaction Tools & Ink Colors -->
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        v-for="tool in tools"
        :key="tool.id"
        type="button"
        :aria-pressed="activeTool === tool.id"
        :aria-disabled="tool.id === 'pan' && zoomLevel <= MIN_ZOOM"
        :aria-label="`${tool.label} tool (${tool.shortcut}) — ${tool.hint}`"
        class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition aria-disabled:cursor-not-allowed aria-disabled:opacity-45 sm:text-sm"
        :class="
          activeTool === tool.id
            ? 'border-amber-400/70 bg-amber-400/15 text-amber-200 shadow-sm'
            : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800 hover:text-white'
        "
        @click="selectTool(tool.id)"
      >
        <!-- Inline SVG Icons -->
        <svg
          v-if="tool.id === 'move'"
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
        </svg>
        <svg
          v-else-if="tool.id === 'pan'"
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v0M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
        </svg>
        <svg
          v-else-if="tool.id === 'pen'"
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
        <svg
          v-else-if="tool.id === 'arrow'"
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M5 19L19 5M19 5H9M19 5v10" />
        </svg>
        <svg
          v-else-if="tool.id === 'circle'"
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="2" />
        </svg>
        <svg
          v-else
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7M5 11l9 9" />
        </svg>
        <span>{{ tool.label }}</span>
      </button>

      <!-- Divider -->
      <span class="mx-0.5 hidden h-6 w-px bg-slate-700/80 sm:inline-block" aria-hidden="true" />

      <!-- Ink Color Swatches -->
      <div class="flex items-center gap-1.5" role="group" aria-label="Drawing ink color">
        <button
          v-for="swatch in DRAW_COLORS"
          :key="swatch.id"
          type="button"
          :aria-label="`Select ${swatch.label} ink`"
          :aria-pressed="activeColor === swatch.hex"
          class="flex h-8 w-8 items-center justify-center rounded-full border transition"
          :class="
            activeColor === swatch.hex
              ? 'border-white bg-slate-800 ring-2 ring-amber-400/80'
              : 'border-slate-700 bg-slate-900 hover:border-slate-500'
          "
          @click="selectColor(swatch.hex)"
        >
          <span
            class="h-4 w-4 rounded-full shadow-inner"
            :style="{ backgroundColor: swatch.hex }"
          />
        </button>
      </div>
    </div>

    <!-- Zoom Controls, Presets & Canvas Actions -->
    <div class="flex flex-wrap items-center gap-1.5">
      <!-- Zoom Controls -->
      <div
        class="flex items-center gap-0.5 rounded-lg border border-slate-800 bg-slate-950/70 p-1"
        role="group"
        aria-label="Map zoom controls"
      >
        <button
          type="button"
          :aria-disabled="zoomLevel <= MIN_ZOOM"
          aria-label="Zoom out map"
          class="flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-slate-200 transition hover:bg-slate-800 aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
          @click="zoomLevel > MIN_ZOOM && zoomOut()"
        >
          -
        </button>
        <span
          class="min-w-11 text-center text-xs font-semibold tabular-nums text-amber-200"
          aria-label="Current zoom level"
        >
          {{ zoomPercent }}%
        </span>
        <button
          type="button"
          :aria-disabled="zoomLevel >= MAX_ZOOM"
          aria-label="Zoom in map"
          class="flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-slate-200 transition hover:bg-slate-800 aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
          @click="zoomLevel < MAX_ZOOM && zoomIn()"
        >
          +
        </button>
        <button
          v-if="zoomLevel > MIN_ZOOM"
          type="button"
          aria-label="Reset map zoom to 100%"
          class="ml-0.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-slate-800 hover:text-white"
          @click="resetZoom"
        >
          Reset Zoom
        </button>
      </div>

      <!-- Formation Presets -->
      <div
        class="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-1"
        role="group"
        aria-label="Formation presets"
      >
        <span class="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Setup
        </span>
        <button
          v-for="preset in presets"
          :key="preset.id"
          type="button"
          class="min-h-7 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          @click="applyFormation(preset.id)"
        >
          {{ preset.label }}
        </button>
      </div>

      <button
        type="button"
        :aria-pressed="props.showLabels"
        class="min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
        :class="
          props.showLabels
            ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
            : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
        "
        @click="emit('update:showLabels', !props.showLabels)"
      >
        Map Tags
      </button>

      <button
        type="button"
        :aria-pressed="showOverlordToken"
        class="min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
        :class="
          showOverlordToken
            ? 'border-purple-500/50 bg-purple-900/30 text-purple-200'
            : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
        "
        @click="setOverlordActive(!showOverlordToken)"
      >
        Overlord Push
      </button>

      <button
        type="button"
        :aria-disabled="strokes.length === 0"
        class="min-h-9 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 aria-disabled:cursor-not-allowed aria-disabled:opacity-45"
        @click="strokes.length > 0 && undoLastStroke()"
      >
        Undo
      </button>

      <button
        type="button"
        :aria-disabled="strokes.length === 0"
        class="min-h-9 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-950/50 hover:text-rose-200 aria-disabled:cursor-not-allowed aria-disabled:opacity-45"
        @click="strokes.length > 0 && clearAllStrokes()"
      >
        Clear Ink
      </button>

      <button
        type="button"
        class="min-h-9 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-500/50 hover:text-amber-200"
        @click="resetAll"
      >
        Reset
      </button>

      <!-- Export PNG Snapshot -->
      <button
        type="button"
        class="min-h-9 rounded-lg border border-amber-500/50 bg-amber-900/30 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-900/50 hover:text-white"
        @click="handleExportPNG"
        aria-label="Export board snapshot as PNG"
      >
        Export PNG
      </button>
      <span v-if="exportError" role="alert" class="text-xs text-rose-300">
        {{ exportError }}
      </span>
    </div>

    <div class="flex w-full flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-800/80 pt-2">
      <div
        class="flex flex-wrap items-center gap-1"
        role="group"
        aria-label="Match phase timeline"
      >
        <span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Phase
        </span>
        <button
          v-for="phase in matchPhases"
          :key="phase.id"
          type="button"
          :aria-pressed="activePhase === phase.id"
          class="min-h-8 rounded-md border px-2 py-1 text-[11px] font-medium transition sm:px-2.5 sm:text-xs"
          :class="
            activePhase === phase.id
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:text-white'
          "
          @click="setActivePhase(phase.id)"
        >
          {{ phase.label }}
        </button>
        <button
          v-if="activePhase !== 'off'"
          type="button"
          :aria-pressed="!phaseVideoMuted"
          aria-label="Toggle phase video sound"
          class="min-h-8 rounded-md border border-slate-700/80 bg-slate-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          @click="setPhaseVideoMuted(!phaseVideoMuted)"
        >
          Sound {{ phaseVideoMuted ? 'Off' : 'On' }}
        </button>
      </div>
      <p
        v-if="activePhase !== 'off'"
        class="min-w-0 flex-1 text-[11px] leading-relaxed text-slate-300 sm:text-xs"
        aria-live="polite"
      >
        {{ activePhaseDescription }}
      </p>
    </div>
  </div>
</template>
