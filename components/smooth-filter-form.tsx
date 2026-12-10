'use client'

import type { FormEvent, ReactNode } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Filter form that applies in place instead of reloading the whole page.
 * The native GET submit stays as the no-JS fallback; with JS, submits and
 * select changes go through router.replace with scroll preserved, so only
 * the results re-render and the page never blanks or jumps to the top.
 * Selects without a name (the instant subtype dropdowns) are left alone.
 */
export function SmoothFilterForm({
  action,
  className,
  omitValues = ['', 'all', 'default'],
  children,
}: {
  action: string
  className?: string
  /** Values left out of the URL, i.e. each field's default option. */
  omitValues?: string[]
  children: ReactNode
}) {
  const router = useRouter()

  const submit = (form: HTMLFormElement) => {
    const params = new URLSearchParams()
    for (const [key, value] of new FormData(form).entries()) {
      const text = String(value)
      if (text && !omitValues.includes(text)) params.set(key, text)
    }
    const qs = params.toString()
    router.replace(qs ? `${action}?${qs}` : action, { scroll: false })
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submit(event.currentTarget)
  }

  const onChange = (event: FormEvent<HTMLFormElement>) => {
    const target = event.target as HTMLSelectElement
    if (target.tagName === 'SELECT' && target.name) submit(event.currentTarget)
  }

  return (
    <form className={className} action={action} method="get" onSubmit={onSubmit} onChange={onChange}>
      {children}
    </form>
  )
}
