'use client'

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { resolveTheme, THEME_STORAGE_KEY, type Theme } from '@/lib/theme'

const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'light', toggle: () => {} })

export function useTheme() {
  return useContext(ThemeContext)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [mounted, setMounted] = useState(false)

  useLayoutEffect(() => {
    const root = document.documentElement
    const early = root.getAttribute('data-theme')
    let saved: string | null = null
    try { saved = localStorage.getItem(THEME_STORAGE_KEY) } catch {}
    setTheme(resolveTheme(saved ?? early, window.matchMedia('(prefers-color-scheme: dark)').matches))
    setMounted(true)
  }, [])

  useLayoutEffect(() => {
    if (!mounted) return
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme
    try { localStorage.setItem(THEME_STORAGE_KEY, theme) } catch {}
  }, [theme, mounted])

  const toggle = () => setTheme(t => t === 'light' ? 'dark' : 'light')

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}