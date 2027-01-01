export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'drishti-theme'

export function resolveTheme(saved: string | null, prefersDark: boolean): Theme {
  return saved === 'light' || saved === 'dark' ? saved : prefersDark ? 'dark' : 'light'
}

export const THEME_BOOTSTRAP_SCRIPT =
  `(function(){var s=null;try{s=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}var t=s==='light'||s==='dark'?s:window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var d=document.documentElement;d.setAttribute('data-theme',t);d.style.colorScheme=t})()`