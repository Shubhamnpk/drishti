import { Newsreader } from 'next/font/google'
import './blog.css'

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-editorial-serif',
})

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`blog-shell ${newsreader.variable}`}>
      {children}
    </div>
  )
}
