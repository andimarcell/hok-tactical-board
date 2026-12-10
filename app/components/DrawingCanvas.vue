<script setup lang="ts">
import type { DrawStroke, NormalizedPoint } from '~/types/tactical'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const { strokes, activeTool, activeColor, strokeWidth, zoomLevel, addStroke, removeStrokeById } =
  useTacticalBoard()

const activeStroke = ref<DrawStroke | null>(null)
const isPointerActive = ref(false)
let resizeObserver: ResizeObserver | null = null

const isDrawingMode = computed(
  () => activeTool.value === 'pen' || activeTool.value === 'arrow' || activeTool.value === 'eraser',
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

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  headLength: number,
) {
  const angle = Math.atan2(toY - fromY, toX - fromX)
  ctx.beginPath()
  ctx.moveTo(toX, toY)
  ctx.lineTo(
    toX - headLength * Math.cos(angle - Math.PI / 6),
    toY - headLength * Math.sin(angle - Math.PI / 6),
  )
  ctx.lineTo(
    toX - headLength * Math.cos(angle + Math.PI / 6),
    toY - headLength * Math.sin(angle + Math.PI / 6),
  )
  ctx.closePath()
  ctx.fill()
}

function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: DrawStroke,
  width: number,
  height: number,
) {
  if (stroke.points.length === 0) return

  const scale = Math.max(0.75, width / 900)
  ctx.strokeStyle = stroke.color
  ctx.fillStyle = stroke.color
  ctx.lineWidth = stroke.width * scale
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 4 * scale

  if (stroke.tool === 'pen') {
    const pts = stroke.points
    ctx.beginPath()
    const first = pts[0]!
    ctx.moveTo(first.x * width, first.y * height)

    if (pts.length === 1) {
      ctx.lineTo(first.x * width + 0.5, first.y * height + 0.5)
    } else {
      for (let i = 1; i < pts.length - 1; i += 1) {
        const curr = pts[i]!
        const next = pts[i + 1]!
        const midX = ((curr.x + next.x) / 2) * width
        const midY = ((curr.y + next.y) / 2) * height
        ctx.quadraticCurveTo(curr.x * width, curr.y * height, midX, midY)
      }
      const last = pts[pts.length - 1]!
      ctx.lineTo(last.x * width, last.y * height)
    }
    ctx.stroke()
  } else if (stroke.tool === 'arrow' && stroke.points.length >= 2) {
    const start = stroke.points[0]!
    const end = stroke.points[stroke.points.length - 1]!
    const x1 = start.x * width
    const y1 = start.y * height
    const x2 = end.x * width
    const y2 = end.y * height

    const distance = Math.hypot(x2 - x1, y2 - y1)
    if (distance < 4) return

    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    const headLen = Math.min(22 * scale, Math.max(11 * scale, distance * 0.22))
    drawArrowHead(ctx, x1, y1, x2, y2, headLen)
  }

  ctx.shadowBlur = 0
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
    renderStroke(ctx, stroke, cssWidth, cssHeight)
  }
  if (activeStroke.value) {
    renderStroke(ctx, activeStroke.value, cssWidth, cssHeight)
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
    tool: activeTool.value === 'arrow' ? 'arrow' : 'pen',
    color: activeColor.value,
    width: strokeWidth.value,
    points: activeTool.value === 'arrow' ? [pt, pt] : [pt],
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
  if (activeStroke.value.tool === 'arrow') {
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
