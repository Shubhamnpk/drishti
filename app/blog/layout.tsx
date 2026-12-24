import { Newsreader } from 'next/font/google'

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-editorial-serif',
})

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${newsreader.variable} min-h-screen`}>
      {children}
    </div>
  )
}
