/**
 * Builds a publication-ready SVG (and 2x raster PNG) wrapper around a rendered
 * Recharts `<svg.recharts-surface>` element with header, stats strip, and citation.
 */

const SVG_NS = 'http://www.w3.org/2000/svg'
const SANS_FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"

export type ChartExportStat = {
  label: string
  value: string
  sublabel?: string
  color?: string
}

export type ChartExportOptions = {
  sourceSvg: SVGSVGElement
  format: 'svg' | 'png'
  filenameBase: string
  title: string
  subtitle: string
  headlineValue: string
  deltaText?: string
  deltaColor?: string
  accentColor: string
  observationsLabel: string
  hasActualLegend?: boolean
  hasForecastLegend?: boolean
  stats: ChartExportStat[]
  sourceName: string
  footerRight: string
}

function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function resolveColorToken(color: string, fallback: string): string {
  if (!color.startsWith('var(')) return color
  const name = color.slice(4, -1).trim()
  return cssVar(name, fallback)
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  text?: string,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [key, val] of Object.entries(attrs)) {
    node.setAttribute(key, String(val))
  }
  if (text !== undefined) node.textContent = text
  return node
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportChartCard(opts: ChartExportOptions): Promise<void> {
  const clone = opts.sourceSvg.cloneNode(true) as SVGSVGElement
  const rawBox = (clone.getAttribute('viewBox') ?? `0 0 ${opts.sourceSvg.clientWidth} ${opts.sourceSvg.clientHeight}`)
    .split(/\s+/)
    .map(Number)
  const chartW = rawBox[2] || opts.sourceSvg.clientWidth || 720
  const chartH = rawBox[3] || opts.sourceSvg.clientHeight || 340

  const bg = cssVar('--bg', '#ffffff')
  const elevated = cssVar('--bg-elevated', '#ffffff')
  const sunken = cssVar('--bg-sunken', '#f4f5f7')
  const textPrimary = cssVar('--text', '#111827')
  const textSecondary = cssVar('--text-secondary', '#4b5563')
  const textTertiary = cssVar('--text-tertiary', '#6b7280')
  const borderLight = cssVar('--border-light', '#e5e7eb')
  const accent = resolveColorToken(opts.accentColor, '#0d7c5f')
  const deltaColor = opts.deltaColor ? resolveColorToken(opts.deltaColor, textSecondary) : textSecondary

  const padX = 32
  const contentW = Math.max(chartW, 680)
  const totalW = contentW + padX * 2

  const headerBottom = 104
  const framePadTop = 32
  const framePadBottom = 14
  const frameH = framePadTop + chartH + framePadBottom
  const frameY = headerBottom

  const stripGap = 12
  const stripY = frameY + frameH + 14
  const stripH = opts.stats.length ? 68 : 0
  const footerLineY = stripY + stripH + (opts.stats.length ? 18 : 14)
  const totalH = footerLineY + 38

  const root = el('svg', {
    xmlns: SVG_NS,
    width: totalW * 2,
    height: totalH * 2,
    viewBox: `0 0 ${totalW} ${totalH}`,
    'font-family': SANS_FONT,
  })
  root.style.width = `${totalW * 2}px`
  root.style.height = `${totalH * 2}px`

  root.appendChild(el('title', {}, `${opts.title} · ${opts.subtitle}`))
  root.appendChild(el('rect', { width: totalW, height: totalH, fill: bg }))
  root.appendChild(el('rect', { x: 0, y: 0, width: totalW, height: 4, fill: accent }))

  // Header
  root.appendChild(
    el('text', {
      x: padX,
      y: 36,
      fill: accent,
      'font-size': 10,
      'font-weight': 700,
      'letter-spacing': 1.4,
    }, 'DRISHTI · NEPAL ECONOMY'),
  )
  root.appendChild(
    el('text', {
      x: padX,
      y: 64,
      fill: textPrimary,
      'font-size': 22,
      'font-weight': 650,
      'letter-spacing': -0.4,
    }, opts.title),
  )
  root.appendChild(
    el('text', {
      x: padX,
      y: 85,
      fill: textSecondary,
      'font-size': 11.5,
      'font-weight': 500,
    }, opts.subtitle),
  )

  root.appendChild(
    el('text', {
      x: totalW - padX,
      y: 62,
      'text-anchor': 'end',
      fill: textPrimary,
      'font-size': 24,
      'font-weight': 700,
      'letter-spacing': -0.6,
    }, opts.headlineValue),
  )
  if (opts.deltaText) {
    root.appendChild(
      el('text', {
        x: totalW - padX,
        y: 85,
        'text-anchor': 'end',
        fill: deltaColor,
        'font-size': 11.5,
        'font-weight': 650,
      }, opts.deltaText),
    )
  }

  // Framed chart box
  root.appendChild(
    el('rect', {
      x: padX,
      y: frameY,
      width: contentW,
      height: frameH,
      rx: 14,
      fill: elevated,
      stroke: borderLight,
      'stroke-width': 1,
    }),
  )
  root.appendChild(
    el('text', {
      x: padX + 16,
      y: frameY + 21,
      fill: textTertiary,
      'font-size': 10.5,
      'font-weight': 500,
    }, opts.observationsLabel),
  )

  if (opts.hasActualLegend || opts.hasForecastLegend) {
    let cursorX = totalW - padX - 16
    const legendY = frameY + 18
    if (opts.hasForecastLegend) {
      const label = el('text', {
        x: cursorX,
        y: legendY + 3,
        'text-anchor': 'end',
        fill: textSecondary,
        'font-size': 10,
      }, 'forecast')
      root.appendChild(label)
      cursorX -= 46
      root.appendChild(
        el('line', {
          x1: cursorX - 18,
          y1: legendY,
          x2: cursorX,
          y2: legendY,
          stroke: accent,
          'stroke-width': 2,
          'stroke-dasharray': '5 3',
        }),
      )
      cursorX -= 32
    }
    if (opts.hasActualLegend) {
      root.appendChild(
        el('text', {
          x: cursorX,
          y: legendY + 3,
          'text-anchor': 'end',
          fill: textSecondary,
          'font-size': 10,
        }, 'actual'),
      )
      cursorX -= 36
      root.appendChild(
        el('line', {
          x1: cursorX - 18,
          y1: legendY,
          x2: cursorX,
          y2: legendY,
          stroke: accent,
          'stroke-width': 2,
        }),
      )
    }
  }

  // Nested Recharts SVG centered inside the chart frame
  clone.removeAttribute('style')
  clone.removeAttribute('class')
  clone.setAttribute('x', String(padX + (contentW - chartW) / 2))
  clone.setAttribute('y', String(frameY + framePadTop))
  clone.setAttribute('width', String(chartW))
  clone.setAttribute('height', String(chartH))
  clone.setAttribute('viewBox', `${rawBox[0] || 0} ${rawBox[1] || 0} ${chartW} ${chartH}`)
  clone.setAttribute('font-family', SANS_FONT)
  root.appendChild(clone)

  // Summary strip
  if (opts.stats.length) {
    const count = opts.stats.length
    const tileW = (contentW - stripGap * (count - 1)) / count
    opts.stats.forEach((stat, index) => {
      const tileX = padX + index * (tileW + stripGap)
      root.appendChild(
        el('rect', {
          x: tileX,
          y: stripY,
          width: tileW,
          height: stripH,
          rx: 10,
          fill: sunken,
          stroke: borderLight,
          'stroke-width': 1,
        }),
      )
      root.appendChild(
        el('text', {
          x: tileX + 14,
          y: stripY + 20,
          fill: textTertiary,
          'font-size': 9.5,
          'font-weight': 700,
          'letter-spacing': 0.8,
        }, stat.label.toUpperCase()),
      )
      root.appendChild(
        el('text', {
          x: tileX + 14,
          y: stripY + 41,
          fill: stat.color ? resolveColorToken(stat.color, textPrimary) : textPrimary,
          'font-size': 15,
          'font-weight': 700,
        }, stat.value),
      )
      if (stat.sublabel) {
        root.appendChild(
          el('text', {
            x: tileX + 14,
            y: stripY + 57,
            fill: textTertiary,
            'font-size': 10,
          }, stat.sublabel),
        )
      }
    })
  }

  // Footer
  root.appendChild(
    el('line', {
      x1: padX,
      y1: footerLineY,
      x2: totalW - padX,
      y2: footerLineY,
      stroke: borderLight,
      'stroke-width': 1,
    }),
  )
  root.appendChild(
    el('text', {
      x: padX,
      y: footerLineY + 21,
      fill: textSecondary,
      'font-size': 10.5,
      'font-weight': 500,
    }, `Source: ${opts.sourceName}`),
  )
  root.appendChild(
    el('text', {
      x: totalW - padX,
      y: footerLineY + 21,
      'text-anchor': 'end',
      fill: textTertiary,
      'font-size': 10.5,
    }, opts.footerRight),
  )

  const svgBlob = new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml;charset=utf-8' })
  if (opts.format === 'svg') {
    downloadBlob(svgBlob, `${opts.filenameBase}.svg`)
    return
  }

  const objectUrl = URL.createObjectURL(svgBlob)
  try {
    const image = new window.Image()
    image.src = objectUrl
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = totalW * 2
    canvas.height = totalH * 2
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (png) downloadBlob(png, `${opts.filenameBase}.png`)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
