// Something that comes and goes, kept on screen while it leaves. Once `show` turns false, what it
// showed last stays, marked data-leaving (the leaving: variant plays its exit) and inert, until its
// animations end. With none to wait for (motion turned off, or no Web Animations, as in the unit
// tests), it goes at once.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function Presence({ show, children }: { show: boolean; children: ReactNode }) {
  const [present, setPresent] = useState(show)
  // By the time it leaves, the caller may have nothing left to show.
  const [kept, setKept] = useState(children)
  const box = useRef<HTMLDivElement>(null)
  if (show && !present) setPresent(true)
  if (show && kept !== children) setKept(children)

  useLayoutEffect(() => {
    if (show || !present) return
    // Endless animations, like a spinner inside, would never let it go.
    const exits = (box.current?.getAnimations?.({ subtree: true }) ?? []).filter((animation) =>
      Number.isFinite(animation.effect?.getComputedTiming().endTime),
    )
    if (exits.length === 0) {
      setPresent(false)
      return
    }
    let leaving = true
    void Promise.allSettled(exits.map((animation) => animation.finished)).then(() => leaving && setPresent(false))
    return () => {
      leaving = false
    }
  }, [show, present])

  if (!present) return null
  return (
    <div ref={box} className="contents" data-leaving={show ? undefined : ''} inert={!show}>
      {show ? children : kept}
    </div>
  )
}
