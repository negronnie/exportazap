import { useState } from 'react'
import type { ListRange } from 'react-virtuoso'

interface ListPosition {
  first: number
  last: number
  scrolling: boolean
}

export type ListFollower = ReturnType<typeof useListFollower>

/** Follows the list for the scrubber, without re-rendering the screen as it scrolls: hand
 *  `rangeChanged` and `isScrolling` to Virtuoso and the follower to the scrubber. */
export function useListFollower() {
  const [follower] = useState(() => {
    let position: ListPosition = { first: 0, last: 0, scrolling: false }
    const listeners = new Set<() => void>()
    const set = (change: Partial<ListPosition>) => {
      position = { ...position, ...change }
      listeners.forEach((listener) => listener())
    }
    return {
      rangeChanged: (range: ListRange) => set({ first: range.startIndex, last: range.endIndex }),
      isScrolling: (scrolling: boolean) => set({ scrolling }),
      subscribe: (listener: () => void) => {
        listeners.add(listener)
        return () => void listeners.delete(listener)
      },
      position: () => position,
    }
  })
  return follower
}
