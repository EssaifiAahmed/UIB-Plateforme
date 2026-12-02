import { ReactLenis } from 'lenis/react';
import type { ReactNode } from 'react';

interface SmoothScrollProps {
  children: ReactNode;
}

/**
 * Global smooth-scroll wrapper powered by Lenis.
 */
export default function SmoothScroll({ children }: SmoothScrollProps) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.07,            // lower = smoother & heavier
        duration: 1.6,         // longer duration for institutional weight
        smoothWheel: true,
        wheelMultiplier: 0.85, // slower wheel for more gravitas
      }}
    >
      {children}
    </ReactLenis>
  );
}
