// The screens swap with a cross-fade, by the View Transitions API: the browser keeps a picture of the
// old screen and fades it into the new one. Where the API is missing, or the person asked the system
// for less motion, the screen just changes.

import { flushSync } from 'react-dom'

/** Runs an update that changes the screen. */
export function swapScreen(update: () => void) {
  if (typeof document === 'undefined' || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
