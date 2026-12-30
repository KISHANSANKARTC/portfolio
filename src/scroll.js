// Shared scroll progress (0..1) read by the 3D scene each frame.
export const scroll = { progress: 0, velocity: 0, entered: false } // entered: the splash is fading into the page

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
