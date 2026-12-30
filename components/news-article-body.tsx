'use client'

import { useContentLanguage } from '@/components/content-language'
import { useEffect, useState } from 'react'
import { NepalFlag, UkFlag } from '@/components/language-flags'
import { OriginalArticle } from '@/components/original-article'
import { TranslatedArticle } from '@/components/translated-article'
import { translateWithMyMemory, type TranslationLanguage } from '@/lib/translation'
import styles from './news-article-body.module.css'

type Props = { text: string; lang: TranslationLanguage; bare?: boolean }

const TEXT_SIZE_KEY = 'drishti-news-text-size'
const MAX_TEXT_SIZE = 3

export function NewsArticleBody({ text, lang, bare }: Props) {
  const { contentT, display } = useContentLanguage()
  const target: TranslationLanguage = lang === 'ne' ? 'en' : 'ne'
  const [view, setView] = useState<'original' | 'translated'>('original')
  const [translated, setTranslated] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [textSize, setTextSize] = useState(0)

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(TEXT_SIZE_KEY))
      if (Number.isInteger(saved) && saved >= 0 && saved <= MAX_TEXT_SIZE) setTextSize(saved)
    } catch {
      // The controls still work when browser storage is unavailable.
    }
  }, [])

  function changeTextSize(step: number) {
    const next = Math.max(0, Math.min(MAX_TEXT_SIZE, textSize + step))
    setTextSize(next)
    try {
      window.localStorage.setItem(TEXT_SIZE_KEY, String(next))
    } catch {
      // Keep the selected size for this visit.
    }
  }

  async function showTranslated() {
    setView('translated')
    if (translated || busy) return
    setBusy(true)
    setError('')
    try {
      setTranslated(await translateWithMyMemory(text, lang, target))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.story} data-text-size={textSize}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="gov-lang-switch" role="tablist" aria-label={contentT("Article language")}>
          <button type="button" role="tab" aria-selected={view === 'original'} className={view === 'original' ? 'active' : ''} onClick={() => setView('original')} title={lang === 'ne' ? contentT("Original: Nepali") : contentT("Original: English")}>
            {lang === 'ne' ? <NepalFlag size={17} /> : <UkFlag size={17} />} {lang === 'ne' ? 'NP' : 'EN'}
          </button>
          <button type="button" role="tab" aria-selected={view === 'translated'} className={view === 'translated' ? 'active' : ''} disabled={busy} onClick={() => void showTranslated()} title={target === 'en' ? contentT("Translate to English") : contentT("Translate to Nepali")}>
            {target === 'en' ? <UkFlag size={17} /> : <NepalFlag size={17} />} {target === 'en' ? 'EN' : 'NP'}
          </button>
        </div>
        <div className={`gov-lang-switch ${styles.sizeControls}`} role="group" aria-label={contentT("Article text size")}>
          <button type="button" className="min-h-8 min-w-8 justify-center hover:text-text focus-visible:outline-2 focus-visible:outline-accent" onClick={() => changeTextSize(-1)} disabled={textSize === 0} aria-label={contentT("Decrease article text size")} title={contentT("Decrease article text size")}>
            A−
          </button>
          <button type="button" className="min-h-8 min-w-8 justify-center hover:text-text focus-visible:outline-2 focus-visible:outline-accent" onClick={() => changeTextSize(1)} disabled={textSize === MAX_TEXT_SIZE} aria-label={contentT("Increase article text size")} title={contentT("Increase article text size")}>
            A+
          </button>
          <span className="sr-only" role="status">{contentT("Text size")} {textSize + 1} {contentT("of")} {MAX_TEXT_SIZE + 1}</span>
        </div>
      </div>
      {view === 'original' && <OriginalArticle text={text} target={lang} bare={bare} />}
      {view === 'translated' && (
        <div aria-live="polite">
          {busy && <div className="gov-translation-skeleton"><span /><span /><span /><span /></div>}
          {!busy && error && <div className="gov-translation-error" role="status">{display(error)}<button type="button" onClick={() => void showTranslated()}>{contentT("Retry")}</button></div>}
          {!busy && !error && translated && <TranslatedArticle text={translated} target={target} bare={bare} />}
        </div>
      )}
      <p className="mt-4 text-type-caption leading-relaxed text-text-tertiary">{contentT("Article text and the project contact email are sent to MyMemory. Machine translations may be inaccurate.")}</p>
    </div>
  )
}
