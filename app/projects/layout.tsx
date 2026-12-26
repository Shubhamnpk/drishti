import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal public infrastructure projects tracker',
  description: 'Track budgets, reported progress, targets, contractors and evidence for Nepal’s national priority infrastructure, hydropower, road, airport and irrigation projects.',
  path: '/projects',
  keywords: [
    'Nepal infrastructure projects',
    'national pride projects Nepal',
    'Nepal hydropower projects',
    'Nepal road projects',
    'Nepal development projects',
    'World Bank projects Nepal',
    'राष्ट्रिय गौरवका आयोजना',
  ],
})

export default function ProjectsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
