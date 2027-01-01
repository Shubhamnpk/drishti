'use client'

import Image, { type ImageProps } from 'next/image'
import type { ComponentPropsWithoutRef } from 'react'
import type { Message } from '@/lib/i18n'
import { useLanguage } from '@/components/language-provider'

type ListProps = ComponentPropsWithoutRef<'ol'> & { label: Message }
type SectionProps = ComponentPropsWithoutRef<'section'> & { label: Message }

export function InstitutionList({ label, ...props }: ListProps) {
  const { t } = useLanguage()
  return <ol {...props} aria-label={t(label)} />
}
export function InstitutionSection({ label, ...props }: SectionProps) {
  const { t } = useLanguage()
  return <section {...props} aria-label={t(label)} />
}
export function InstitutionImage({ altMessage, ...props }: Omit<ImageProps,'alt'> & { altMessage: Message }) {
  const { t } = useLanguage()
  return <Image {...props} alt={t(altMessage)} />
}
