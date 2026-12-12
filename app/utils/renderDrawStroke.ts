import type { DrawStroke } from '~/types/tactical'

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

export function renderDrawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: DrawStroke,
  width: number,
  height: number,
) {
  if (stroke.points.length === 0) return

  const scale = Math.max(0.75, width / 900)
  ctx.save()
  ctx.strokeStyle = stroke.color
  ctx.fillStyle = stroke.color
  ctx.lineWidth = stroke.width * scale
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 4 * scale

  if (stroke.tool === 'pen') {
    const points = stroke.points
    const first = points[0]!
    ctx.beginPath()
    ctx.moveTo(first.x * width, first.y * height)

    if (points.length === 1) {
      ctx.lineTo(first.x * width + 0.5, first.y * height + 0.5)
    } else {
      for (let i = 1; i < points.length - 1; i += 1) {
        const current = points[i]!
        const next = points[i + 1]!
        ctx.quadraticCurveTo(
          current.x * width,
          current.y * height,
          ((current.x + next.x) / 2) * width,
          ((current.y + next.y) / 2) * height,
        )
      }
      const last = points[points.length - 1]!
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
    if (distance >= 4) {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      drawArrowHead(ctx, x1, y1, x2, y2, Math.min(22 * scale, Math.max(11 * scale, distance * 0.22)))
    }
  } else if (stroke.tool === 'circle' && stroke.points.length >= 2) {
    const center = stroke.points[0]!
    const edge = stroke.points[1]!
    const cx = center.x * width
    const cy = center.y * height
    const radius = Math.hypot(edge.x * width - cx, edge.y * height - cy)
    if (radius >= 4) {
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 0.15
      ctx.fill()
    }
  }

  ctx.restore()
}
