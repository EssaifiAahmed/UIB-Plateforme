import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface AnimatedRevealProps {
  children: ReactNode;
  /** Stagger delay in seconds (default: 0) */
  delay?: number;
  /** Y-axis translate distance in pixels (default: 40) */
  translateY?: number;
  /** Animation duration in seconds (default: 0.7) */
  duration?: number;
  /** Optional className for the wrapper */
  className?: string;
  /** Trigger animation once vs. every time (default: true) */
  once?: boolean;
  /** Viewport detection margin (default: "-80px") */
  viewportMargin?: string;
}

/**
 * Reusable scroll-reveal wrapper.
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
        ease: [0.22, 1, 0.36, 1], // custom cubic-bezier for that premium feel
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
