import { HOK_ROSTER_MAP } from '~/data/hokRoster'
import { MAP_CALLOUTS } from '~/data/mapCallouts'
import { renderDrawStroke } from '~/utils/renderDrawStroke'
import type { BoardToken, HeroProfile } from '~/types/tactical'

const EXPORT_WIDTH = 1920
const EXPORT_HEIGHT = 1080
const REFERENCE_WIDTH = 900

function loadImage(src: string, crossOrigin = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (crossOrigin) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Unable to load image: ${src}`))
    image.src = src
  })
}

function drawObjectCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  const sourceX = (image.naturalWidth - sourceWidth) / 2
  const sourceY = (image.naturalHeight - sourceHeight) / 2
  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  )
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawMapCallouts(ctx: CanvasRenderingContext2D) {
  const scale = EXPORT_WIDTH / REFERENCE_WIDTH

  for (const callout of MAP_CALLOUTS) {
    const x = (callout.x / 100) * EXPORT_WIDTH
    const y = (callout.y / 100) * EXPORT_HEIGHT

    if (callout.small) {
      ctx.beginPath()
      ctx.arc(x, y, 3 * scale, 0, Math.PI * 2)
      ctx.fillStyle = callout.color
      ctx.globalAlpha = 0.85
      ctx.fill()
      ctx.globalAlpha = 1
      continue
    }

    const fontSize = 10 * scale
    const paddingX = 7 * scale
    const paddingY = 3 * scale
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`
    const textWidth = ctx.measureText(callout.label).width
    const boxWidth = textWidth + paddingX * 2
    const boxHeight = fontSize + paddingY * 2
    const boxX = x - boxWidth / 2
    const boxY = y - boxHeight / 2

    drawRoundedRect(ctx, boxX, boxY, boxWidth, boxHeight, boxHeight / 2)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)'
    ctx.fill()
    ctx.strokeStyle = `${callout.color}80`
    ctx.lineWidth = scale
    ctx.stroke()
    ctx.fillStyle = callout.color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(callout.label.toUpperCase(), x, y + 0.5 * scale)
  }
}

async function loadAvatar(hero: HeroProfile | undefined): Promise<HTMLImageElement | null> {
  if (!hero?.avatar) return null
  try {
    return await loadImage(hero.avatar, true)
  } catch {
    return null
  }
}

function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  diameter: number,
) {
  const size = Math.min(image.naturalWidth, image.naturalHeight)
  const sourceX = (image.naturalWidth - size) / 2
  const sourceY = (image.naturalHeight - size) / 2
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, diameter / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    size,
    size,
    x - diameter / 2,
    y - diameter / 2,
    diameter,
    diameter,
  )
  ctx.restore()
}

function drawHeroToken(
  ctx: CanvasRenderingContext2D,
  token: BoardToken,
  hero: HeroProfile | undefined,
  avatar: HTMLImageElement | null,
) {
  const scale = EXPORT_WIDTH / REFERENCE_WIDTH
  const x = (token.x / 100) * EXPORT_WIDTH
  const y = (token.y / 100) * EXPORT_HEIGHT
  const diameter = 36 * scale
  const radius = diameter / 2
  const teamColor = token.team === 'blue' ? '#38bdf8' : '#fb7185'

  ctx.save()
  ctx.shadowColor = 'rgba(2, 6, 23, 0.8)'
  ctx.shadowBlur = 7 * scale
  ctx.beginPath()
  ctx.arc(x, y, radius + scale, 0, Math.PI * 2)
  ctx.fillStyle = teamColor
  ctx.fill()
  ctx.shadowBlur = 0

  if (avatar) {
    drawCircularAvatar(ctx, avatar, x, y, diameter)
  } else {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = hero?.color ?? '#334155'
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = `800 ${11 * scale}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(hero?.initials ?? token.lane.slice(0, 2).toUpperCase(), x, y)
  }

  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = teamColor
  ctx.lineWidth = 2 * scale
  ctx.stroke()

  const label = hero?.name ?? token.lane
  const fontSize = 10 * scale
  const paddingX = 5 * scale
  const pillHeight = 16 * scale
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`
  const pillWidth = ctx.measureText(label).width + paddingX * 2
  const pillX = Math.max(
    pillWidth / 2 + 2 * scale,
    Math.min(EXPORT_WIDTH - pillWidth / 2 - 2 * scale, x),
  )
  const labelBelow = y + radius + pillHeight + 2 * scale < EXPORT_HEIGHT
  const pillY = labelBelow ? y + radius + pillHeight / 2 : y - radius - pillHeight / 2

  drawRoundedRect(
    ctx,
    pillX - pillWidth / 2,
    pillY - pillHeight / 2,
    pillWidth,
    pillHeight,
    3 * scale,
  )
  ctx.fillStyle = 'rgba(2, 6, 23, 0.9)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)'
  ctx.lineWidth = scale
  ctx.stroke()
  ctx.fillStyle = '#f1f5f9'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, pillX, pillY)
  ctx.restore()
}

function drawOverlordToken(ctx: CanvasRenderingContext2D, xPercent: number, yPercent: number) {
  const scale = EXPORT_WIDTH / REFERENCE_WIDTH
  const x = (xPercent / 100) * EXPORT_WIDTH
  const y = (yPercent / 100) * EXPORT_HEIGHT
  const radius = 20 * scale

  ctx.save()
  ctx.shadowColor = 'rgba(2, 6, 23, 0.8)'
  ctx.shadowBlur = 8 * scale
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(88, 28, 135, 0.96)'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#c084fc'
  ctx.lineWidth = 2 * scale
  ctx.stroke()
  ctx.fillStyle = '#f3e8ff'
  ctx.font = `700 ${10 * scale}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('OVLD', x, y)
  ctx.restore()
}

export function useTacticalBoardExport() {
  const { tokens, strokes, overlordToken } = useTacticalBoard()

  async function exportBoard(showLabels: boolean) {
    const mapImage = await loadImage('/hok-gorge-hd.png')
    const canvas = document.createElement('canvas')
    canvas.width = EXPORT_WIDTH
    canvas.height = EXPORT_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Unable to create the PNG export canvas.')

    drawObjectCover(ctx, mapImage, EXPORT_WIDTH, EXPORT_HEIGHT)
    const vignette = ctx.createLinearGradient(0, 0, 0, EXPORT_HEIGHT)
    vignette.addColorStop(0, 'rgba(2, 6, 23, 0.24)')
    vignette.addColorStop(0.5, 'rgba(2, 6, 23, 0)')
    vignette.addColorStop(1, 'rgba(2, 6, 23, 0.32)')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT)

    if (showLabels) drawMapCallouts(ctx)
    for (const stroke of strokes.value) {
      renderDrawStroke(ctx, stroke, EXPORT_WIDTH, EXPORT_HEIGHT)
    }

    const tokenAvatars = await Promise.all(
      tokens.value.map(async (token) => ({
        token,
        hero: HOK_ROSTER_MAP[token.heroId],
        avatar: await loadAvatar(HOK_ROSTER_MAP[token.heroId]),
      })),
    )
    for (const { token, hero, avatar } of tokenAvatars) {
      drawHeroToken(ctx, token, hero, avatar)
    }

    if (overlordToken.value.active) {
      drawOverlordToken(ctx, overlordToken.value.x, overlordToken.value.y)
    }

    const scale = EXPORT_WIDTH / REFERENCE_WIDTH
    ctx.fillStyle = 'rgba(251, 191, 36, 0.48)'
    ctx.font = `600 ${10 * scale}px system-ui, sans-serif`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(
      'HOK Tactical Board • Built by Andi Marsituru Pakke',
      EXPORT_WIDTH - 12 * scale,
      EXPORT_HEIGHT - 10 * scale,
    )

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('The board could not be encoded as a PNG.')

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = `hok-tactical-board-${new Date().toISOString().slice(0, 10)}.png`
    link.href = url
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return { exportBoard }
}
