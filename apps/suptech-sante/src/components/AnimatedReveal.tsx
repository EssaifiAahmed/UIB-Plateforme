import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface AnimatedRevealProps {
  children: ReactNode
  /** Stagger delay in seconds (default: 0) */
  delay?: number
  /** Y-axis translate distance in pixels (default: 40) */
  translateY?: number
  /** Animation duration in seconds (default: 0.7) */
  duration?: number
  /** Optional className for the wrapper div */
  className?: string
  /** Trigger animation once vs. every time in view (default: true) */
  once?: boolean
  /** Viewport detection margin (default: "-80px") */
  viewportMargin?: string
}

/**
 * Reusable scroll-reveal wrapper.
 *
 * Uses Framer Motion's `whileInView` to fade-in + slide-up elements
 * as they enter the viewport. Supports staggering via `delay`.
 */
export default function AnimatedReveal({
  children,
  delay = 0,
  translateY = 40,
  duration = 0.7,
  className = '',
  once = true,
  viewportMargin = '-80px',
}: AnimatedRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: translateY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: viewportMargin }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1], // custom cubic-bezier for premium feel
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
