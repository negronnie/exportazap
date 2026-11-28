// The chat takes up to 812 px, as wide as a phone and the info panel beside it. When the screen fits
// the chat and the info panel side by side (812 + 400 px), the contact or group info stays docked
// outside the chat, at its right; on a narrower screen it opens over the chat.

import { useSyncExternalStore } from 'react'

const WIDE = '(min-width: 76rem)'

const media = () => (typeof window !== 'undefined' ? window.matchMedia?.(WIDE) : undefined)

function subscribe(onChange: () => void) {
  const query = media()
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

/** Whether the screen fits the chat with the info panel beside it. */
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false)
}
