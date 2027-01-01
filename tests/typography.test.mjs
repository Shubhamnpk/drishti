import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const css = readFileSync('app/typography.css', 'utf8')
const globals = readFileSync('app/globals.css', 'utf8')

function files(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap(e => {
    const file = path.join(root, e.name)
    if (e.isDirectory()) return file === path.join('app', 'api') ? [] : files(file)
    return /\.(tsx?|jsx?|css)$/.test(file) ? [file] : []
  })
}

describe('shared accessible typography', () => {
  test('ordinary UI uses shared relative roles, not local absolute font sizes', () => {
    const offenders = []
    const literals = /text-\[\d*\.?\d+(?:rem|px)\]|\bfontSize\s*:\s*(['"])\d*\.?\d+(?:rem|px)\1|font-size:\s*\d*\.?\d+(?:rem|px)(?=\s*[;!}])/g
    for (const file of [...files('app'), ...files('components')]) {
      const text = readFileSync(file, 'utf8')
      if (literals.test(text)) offenders.push(file)
      literals.lastIndex = 0
    }
    expect(offenders).toEqual([])
  })
  test('Nepali roles enlarge supporting prose and the body uses one accessible base', () => {
    for (const role of ['micro', 'caption', 'label', 'support', 'copy', 'body']) {
      const matches = [...css.matchAll(new RegExp('--type-' + role + ':\\s*([.0-9]+)rem;', 'g'))]
      expect(matches.length).toBe(2)
      expect(Number(matches[1][1])).toBeGreaterThan(Number(matches[0][1]))
    }
    expect(globals).toContain("@import './typography.css'")
    expect(globals).toContain('font-size: var(--type-body-default)')
    expect(globals).not.toMatch(/html\[data-a11y-scale\] body\s*\{[^}]*font-size:/)
    for (const scale of ['112','125','140']) expect(globals).toContain('data-a11y-scale="' + scale + '"')
  })
  test('nested variants and reported company-source metadata use shared roles', () => {
    const about = readFileSync('app/about/page.tsx','utf8')
    const company = readFileSync('components/companies/list.tsx','utf8')
    expect(about).toContain('[&_>_span]:text-type-')
    expect(about).toContain('about-badge')
    expect(company).toMatch(/text-type-micro[\s\S]{0,130}originLabel\(summary\.revenue\.origin/)
    expect(company).toMatch(/text-type-micro[\s\S]{0,130}originLabel\(summary\.result\.origin/)
    expect(company).toContain('overflow-x-auto')
  })
})
