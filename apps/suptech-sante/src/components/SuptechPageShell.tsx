import type { ReactNode } from 'react'
import SmoothScroll from './SmoothScroll'
import SuptechHeader from './SuptechHeader'
import SuptechFooter from './SuptechFooter'
import ScrollToTop from './ScrollToTop'

interface SuptechPageShellProps {
  children: ReactNode
}

/**
 * Root layout wrapper for every Suptech Santé page.
 *
 * Renders:
 *  1. SmoothScroll (Lenis) — wraps everything for global smooth scrolling
 *  2. ScrollToTop          — resets scroll on route change
 *  3. SuptechHeader        — sticky glassmorphism nav
 *  4. <main>               — page content, offset for fixed header height
 *  5. SuptechFooter        — Deep Navy footer
 */
export default function SuptechPageShell({ children }: SuptechPageShellProps) {
  return (
    <SmoothScroll>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col bg-surface-0">
        <SuptechHeader />
        <main className="flex-1 pt-24">{children}</main>
        <SuptechFooter />
      </div>
    </SmoothScroll>
  )
}
