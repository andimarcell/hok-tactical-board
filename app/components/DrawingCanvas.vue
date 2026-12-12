<script setup lang="ts">
import type { DrawStroke, NormalizedPoint } from '~/types/tactical'
import { renderDrawStroke } from '~/utils/renderDrawStroke'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const { strokes, activeTool, activeColor, strokeWidth, zoomLevel, addStroke, removeStrokeById } =
  useTacticalBoard()

const activeStroke = ref<DrawStroke | null>(null)
const isPointerActive = ref(false)
let resizeObserver: ResizeObserver | null = null

const isDrawingMode = computed(
  () => activeTool.value === 'pen' || activeTool.value === 'arrow' || activeTool.value === 'circle' || activeTool.value === 'eraser',
)

function getNormalizedPoint(event: PointerEvent): NormalizedPoint | null {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  return {
    x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
  }
}

function redrawCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const cssWidth = canvas.clientWidth
  const cssHeight = canvas.clientHeight
  if (cssWidth === 0 || cssHeight === 0) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const renderScale = dpr * zoomLevel.value
  const targetWidth = Math.round(cssWidth * renderScale)
  const targetHeight = Math.round(cssHeight * renderScale)

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth
    canvas.height = targetHeight
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.save()
  ctx.scale(renderScale, renderScale)
  ctx.clearRect(0, 0, cssWidth, cssHeight)

  for (const stroke of strokes.value) {
    renderDrawStroke(ctx, stroke, cssWidth, cssHeight)
  }
  if (activeStroke.value) {
    renderDrawStroke(ctx, activeStroke.value, cssWidth, cssHeight)
  }
  ctx.restore()
}

function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax
  const dy = by - ay
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - ax, py - ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function eraseAtPoint(pt: NormalizedPoint) {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return

  const px = pt.x * rect.width
  const py = pt.y * rect.height
  const threshold = 16

  for (const stroke of strokes.value) {
    // Circle eraser: check distance from pointer to circle circumference
    if (stroke.tool === 'circle' && stroke.points.length >= 2) {
      const center = stroke.points[0]!
      const edge = stroke.points[1]!
      const cx = center.x * rect.width
      const cy = center.y * rect.height
      const ex = edge.x * rect.width
      const ey = edge.y * rect.height
      const radius = Math.hypot(ex - cx, ey - cy)
      const distToCenter = Math.hypot(px - cx, py - cy)
      if (Math.abs(distToCenter - radius) <= threshold) {
        removeStrokeById(stroke.id)
        return
      }
      continue
    }

    const pts = stroke.points
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i]!
      const b = pts[i + 1] ?? a
      const dist = pointToSegmentDistance(
        px,
        py,
        a.x * rect.width,
        a.y * rect.height,
        b.x * rect.width,
        b.y * rect.height,
      )
      if (dist <= threshold) {
        removeStrokeById(stroke.id)
        return
      }
    }
  }
}

function onPointerDown(event: PointerEvent) {
  if (!isDrawingMode.value || event.button !== 0) return
  const canvas = canvasRef.value
  if (!canvas) return
  const pt = getNormalizedPoint(event)
  if (!pt) return

  canvas.setPointerCapture(event.pointerId)
  isPointerActive.value = true

  if (activeTool.value === 'eraser') {
    eraseAtPoint(pt)
    return
  }

  activeStroke.value = {
    id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tool: activeTool.value === 'arrow' ? 'arrow' : activeTool.value === 'circle' ? 'circle' : 'pen',
    color: activeColor.value,
    width: strokeWidth.value,
    points: activeTool.value === 'arrow' || activeTool.value === 'circle' ? [pt, pt] : [pt],
  }
  redrawCanvas()
}

function onPointerMove(event: PointerEvent) {
  if (!isPointerActive.value) return
  const canvas = canvasRef.value
  if (!canvas || !canvas.hasPointerCapture(event.pointerId)) return
  const pt = getNormalizedPoint(event)
  if (!pt) return

  if (activeTool.value === 'eraser') {
    eraseAtPoint(pt)
    return
  }

  if (!activeStroke.value) return
  if (activeStroke.value.tool === 'arrow' || activeStroke.value.tool === 'circle') {
    activeStroke.value.points = [activeStroke.value.points[0]!, pt]
  } else {
    const last = activeStroke.value.points[activeStroke.value.points.length - 1]
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.0025) {
      activeStroke.value.points.push(pt)
    }
  }
  redrawCanvas()
}

function finishStroke() {
  if (!isPointerActive.value) return
  isPointerActive.value = false

  if (activeStroke.value) {
    const finished = activeStroke.value
    activeStroke.value = null
    const isTinyArrow =
      finished.tool === 'arrow' &&
      finished.points.length >= 2 &&
      Math.hypot(
        finished.points[1]!.x - finished.points[0]!.x,
        finished.points[1]!.y - finished.points[0]!.y,
      ) < 0.015

    if (!isTinyArrow) {
      addStroke(finished)
    }
  }
  redrawCanvas()
}

watch([strokes, zoomLevel], () => {
  redrawCanvas()
}, { deep: true })

onMounted(() => {
  redrawCanvas()
  if (canvasRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => redrawCanvas())
    resizeObserver.observe(canvasRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <canvas
    ref="canvasRef"
    aria-label="Tactical drawing overlay"
    class="drawing-surface absolute inset-0 z-10 h-full w-full"
    :class="[
      isDrawingMode ? 'pointer-events-auto' : 'pointer-events-none',
      activeTool === 'eraser' ? 'cursor-cell' : isDrawingMode ? 'cursor-crosshair' : '',
    ]"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="finishStroke"
    @pointercancel="finishStroke"
    @lostpointercapture="finishStroke"
  />
</template>
