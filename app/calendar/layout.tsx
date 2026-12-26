import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepali calendar, public holidays and NEPSE market dates',
  description: 'Browse Nepal public holidays, Bikram Sambat (BS) and Gregorian dates, fiscal year events and upcoming IPO dates.',
  path: '/calendar',
  keywords: [
    'Nepali calendar',
    'Bikram Sambat calendar',
    'Nepal public holidays',
    'Nepal fiscal year dates',
    'NEPSE holiday list',
    'नेपाली पात्रो',
    'सार्वजनिक बिदा',
  ],
})

export default function CalendarLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
