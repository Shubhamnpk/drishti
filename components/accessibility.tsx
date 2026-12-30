'use client'

import Link from 'next/link'
import { useLanguage } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { shellMessages as m } from '@/lib/i18n-shell'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Accessibility, BookOpen, Contrast, RotateCcw, X } from 'lucide-react'
import {
  A11Y_STORAGE_KEY, COMFORTABLE_READING_PRESET, DEFAULT_A11Y_PREFS, HIGH_CONTRAST_PRESET,
  applyA11yPrefs, isDefaultA11yPrefs, parseA11yPrefs, type A11yPrefs,
} from '@/lib/accessibility'

type AccessibilityContextValue = {
  prefs: A11yPrefs
  update: (patch: Partial<A11yPrefs>) => void
  reset: () => void
  applyPreset: (preset: Partial<A11yPrefs>) => void
  open: boolean
  setOpen: (open: boolean) => void
  isCustom: boolean
}

const AccessibilityContext = createContext<AccessibilityContextValue>({
  prefs: DEFAULT_A11Y_PREFS,
  update: () => {},
  reset: () => {},
  applyPreset: () => {},
  open: false,
  setOpen: () => {},
  isCustom: false,
})

export function useAccessibility() {
  return useContext(AccessibilityContext)
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_A11Y_PREFS)
  const [open, setOpen] = useState(false)
  const mounted = useRef(false)

  useEffect(() => {
    const stored = parseA11yPrefs(localStorage.getItem(A11Y_STORAGE_KEY))
    const initial = stored ?? {
      ...DEFAULT_A11Y_PREFS,
      reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
    setPrefs(initial)
    applyA11yPrefs(initial)
    mounted.current = true
  }, [])

  useEffect(() => {
    if (!mounted.current) return
    applyA11yPrefs(prefs)
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs))
  }, [prefs])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.key.toLowerCase() !== 'a') return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      event.preventDefault()
      setOpen(current => !current)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const update = useCallback((patch: Partial<A11yPrefs>) => setPrefs(current => ({ ...current, ...patch })), [])
  const reset = useCallback(() => setPrefs(DEFAULT_A11Y_PREFS), [])
  // Presets toggle: click again while every preset value is in effect and
  // those settings fall back to defaults, leaving other preferences untouched.
  const applyPreset = useCallback((preset: Partial<A11yPrefs>) => setPrefs(current => {
    const active = (Object.entries(preset) as [keyof A11yPrefs, A11yPrefs[keyof A11yPrefs]][])
      .every(([key, value]) => current[key] === value)
    if (!active) return { ...current, ...preset }
    const next = { ...current }
    for (const key of Object.keys(preset) as (keyof A11yPrefs)[]) {
      ;(next as Record<keyof A11yPrefs, unknown>)[key] = DEFAULT_A11Y_PREFS[key]
    }
    return next
  }), [])

  return (
    <AccessibilityContext.Provider value={{ prefs, update, reset, applyPreset, open, setOpen, isCustom: !isDefaultA11yPrefs(prefs) }}>
      {children}
      <AccessibilityPanel />
    </AccessibilityContext.Provider>
  )
}

function SwitchRow({ label, hint, checked, onChange }: {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <span className="block text-type-support font-semibold">{label}</span>
        {hint && <span className="block text-type-caption text-secondary mt-0.5">{hint}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="relative shrink-0 w-11 h-6 rounded-full border transition-colors"
        style={{
          background: checked ? 'var(--accent)' : 'var(--bg-sunken)',
          borderColor: checked ? 'var(--accent)' : 'var(--border)',
        }}
      >
        <span
          className="absolute top-1/2 -translate-y-1/2 w-[18px] h-[18px] rounded-full bg-white shadow transition-all"
          style={{ left: checked ? 'calc(100% - 21px)' : '3px' }}
        />
      </button>
    </div>
  )
}

function SegmentedRow<T extends string | number>({ label, options, value, onChange }: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="py-2">
      <span className="block text-type-support font-semibold mb-1.5">{label}</span>
      <div className="flex gap-1 bg-sunken border border-line-light rounded-lg p-1" role="group" aria-label={label}>
        {options.map(option => {
          const active = option.value === value
          return (
            <button
              key={String(option.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className="flex-1 min-h-9 rounded-md text-type-label font-bold transition-colors"
              style={active
                ? { background: 'var(--bg-elevated)', color: 'var(--accent)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--accent)' }
                : { color: 'var(--text-secondary)', border: '1px solid transparent' }}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-type-caption font-bold uppercase tracking-[0.14em] text-tertiary mt-5 mb-1">{children}</h3>
}

function AccessibilityPanel() {
  const { locale, t } = useLanguage()
  const { prefs, update, reset, applyPreset, open, setOpen, isCustom } = useAccessibility()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const restoreFocusTo = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    restoreFocusTo.current = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusables?.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      restoreFocusTo.current?.focus?.()
    }
  }, [open, setOpen])

  const presetActive = (preset: Partial<A11yPrefs>) =>
    (Object.entries(preset) as [keyof A11yPrefs, A11yPrefs[keyof A11yPrefs]][]).every(([key, value]) => prefs[key] === value)
  const comfortableActive = presetActive(COMFORTABLE_READING_PRESET)
  const contrastActive = presetActive(HIGH_CONTRAST_PRESET)
  const toggleComfortableReading = () => {
    applyPreset(COMFORTABLE_READING_PRESET)
    update({ underlineLinks: false })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90]">
      <button
        type="button"
        aria-label={t(m['Close accessibility settings'])}
        className="absolute inset-0 w-full h-full cursor-default"
        style={{ background: 'rgba(10,14,18,0.48)' }}
        onClick={() => setOpen(false)}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-panel-title"
        className="absolute inset-y-0 right-0 w-full max-w-[390px] bg-elevated border-l border-line flex flex-col shadow-lg"
      >
        <div className="flex items-start gap-3 px-5 pt-5 pb-3 border-b border-line-light">
          <span className="bg-accent-light text-accent grid place-items-center rounded-[9px] shrink-0" style={{ width: 36, height: 36 }}>
            <Accessibility size={19} aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <h2 id="a11y-panel-title" className="text-base font-bold leading-tight">{t(m.Accessibility)}</h2>
            <p className="text-type-label text-secondary mt-0.5 leading-relaxed">
              {t(m['Make Drishti easier to read and use. Your choices save on this device.'])}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t(m['Close accessibility settings'])}
            className="theme-toggle shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5">
          <SectionTitle>{t(m["Quick profiles"])}</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={comfortableActive}
              onClick={toggleComfortableReading}
              className="flex items-center justify-center gap-1.5 min-h-10 rounded-lg border border-line bg-sunken hover:border-accent hover:text-accent text-type-label font-bold transition-colors"
              style={comfortableActive
                ? { borderColor: 'var(--accent)', background: 'var(--accent-light)', color: 'var(--accent)' }
                : undefined}
            >
              <BookOpen size={14} aria-hidden="true" /> {t(m["Comfortable reading"])}
            </button>
            <button
              type="button"
              aria-pressed={contrastActive}
              onClick={() => applyPreset(HIGH_CONTRAST_PRESET)}
              className="flex items-center justify-center gap-1.5 min-h-10 rounded-lg border border-line bg-sunken hover:border-accent hover:text-accent text-type-label font-bold transition-colors"
              style={contrastActive
                ? { borderColor: 'var(--accent)', background: 'var(--accent-light)', color: 'var(--accent)' }
                : undefined}
            >
              <Contrast size={14} aria-hidden="true" /> {t(m["High contrast"])}
            </button>
          </div>

          <SectionTitle>{t(m["Text and reading"])}</SectionTitle>
          <SegmentedRow
            label={t(m["Text size"])}
            value={prefs.textScale}
            onChange={value => update({ textScale: value })}
            options={[
              { value: 100, label: localizeDigits('100%', locale) },
              { value: 112, label: localizeDigits('112%', locale) },
              { value: 125, label: localizeDigits('125%', locale) },
              { value: 140, label: localizeDigits('140%', locale) },
            ]}
          />
          <SegmentedRow
            label={t(m["Line spacing"])}
            value={prefs.lineSpacing}
            onChange={value => update({ lineSpacing: value })}
            options={[
              { value: 'normal', label: t(m["Normal"]) },
              { value: 'relaxed', label: t(m["Relaxed"]) },
              { value: 'loose', label: t(m["Loose"]) },
            ]}
          />
          <SwitchRow
            label={t(m["Wide letter spacing"])}
            hint={t(m["More space between letters can help some readers."])}
            checked={prefs.letterSpacingWide}
            onChange={value => update({ letterSpacingWide: value })}
          />

          <SectionTitle>{t(m["Colour and links"])}</SectionTitle>
          <SwitchRow
            label={t(m["High contrast"])}
            hint={t(m["Stronger text and border colours in light and dark mode."])}
            checked={prefs.highContrast}
            onChange={value => update({ highContrast: value })}
          />
          <SwitchRow
            label={t(m["Underline all links"])}
            hint={t(m["Links stay recognisable without relying on colour alone."])}
            checked={prefs.underlineLinks}
            onChange={value => update({ underlineLinks: value })}
          />

          <SectionTitle>{t(m["Motion and focus"])}</SectionTitle>
          <SwitchRow
            label={t(m["Reduce motion"])}
            hint={t(m["Calms animations and transitions across the site."])}
            checked={prefs.reduceMotion}
            onChange={value => update({ reduceMotion: value })}
          />
          <SwitchRow
            label={t(m["Stronger focus outline"])}
            hint={t(m["Thick, clear outlines for keyboard navigation."])}
            checked={prefs.enhancedFocus}
            onChange={value => update({ enhancedFocus: value })}
          />
        </div>

        <div className="border-t border-line-light px-5 py-4">
          <button
            type="button"
            onClick={reset}
            disabled={!isCustom}
            className="w-full inline-flex items-center justify-center gap-1.5 min-h-10 rounded-lg border border-line text-type-label font-bold disabled:opacity-45 hover:border-accent hover:text-accent transition-colors"
          >
            <RotateCcw size={13} aria-hidden="true" /> {t(m["Reset all settings"])}
          </button>
          <p className="text-type-caption text-tertiary leading-relaxed mt-3">
            {t(m['Browser zoom'])} (<strong>Ctrl +</strong> / <strong>Ctrl −</strong>) {t(m['works alongside these settings.'])}
            {t(m.Press)} <strong>Alt + A</strong> {t(m['anywhere to open this panel.'])}
          </p>
          <Link href="/blog/accessibility-settings-on-drishti" onClick={() => setOpen(false)} className="inline-block text-type-label font-bold text-accent hover:underline mt-1.5">
            {t(m['Read the accessibility guide on our blog'])}
          </Link>
        </div>
      </div>
    </div>
  )
}

export function AccessibilityHeaderButton() {
  const { t } = useLanguage()
  const { setOpen, isCustom } = useAccessibility()
  return (
    <button
      type="button"
      className="theme-toggle relative"
      onClick={() => setOpen(true)}
      aria-label={t(isCustom ? m['Accessibility settings, custom settings on'] : m['Accessibility settings'])}
      title={t(m['Accessibility settings (Alt+A)'])}
    >
      <Accessibility size={16} aria-hidden="true" />
      {isCustom && (
        <span aria-hidden="true" className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
      )}
    </button>
  )
}

export function AccessibilityFooterButton() {
  const { t } = useLanguage()
  const { setOpen } = useAccessibility()
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer text-type-caption font-bold text-accent p-0 hover:underline"
      aria-label={t(m['Accessibility settings'])}
    >
      <Accessibility size={12} aria-hidden="true" /> {t(m.Accessibility)}
    </button>
  )
}

export function AccessibilityWideButton({ onDone }: { onDone?: () => void }) {
  const { t } = useLanguage()
  const { setOpen } = useAccessibility()
  return (
    <button
      type="button"
      className="theme-toggle wide"
      onClick={() => { onDone?.(); setOpen(true) }}
    >
      <Accessibility size={16} aria-hidden="true" />
      <span>{t(m.Accessibility)}</span>
    </button>
  )
}
