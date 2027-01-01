import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

describe('missing data and status code display', () => {
  test('404 remains opaque white, with the Nepali digits retained', () => {
    const source = readFileSync(new URL('../app/not-found.tsx', import.meta.url), 'utf8')
    const classes = source.match(/<span className="([^"]+)">404<\/span>/)?.[1]
    expect(classes?.split(' ')).toContain('text-white')
    expect(classes).not.toContain('text-fill-color:transparent')
    expect(classes).not.toContain('background-clip:text')
    expect(source).toContain('>४०४</span>')
  })

  test('both CPI trend values distinguish missing from real zero', () => {
    const source = readFileSync(new URL('../app/economy/page.tsx', import.meta.url), 'utf8')
    const card = source.split('\n').find(line => line.includes('label="Inflation rate"'))
    expect(card).toBeDefined()
    const expression = "inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A'"
    expect(card?.split(expression)).toHaveLength(3)
    expect(card).not.toContain('?? 0')
  })
})
