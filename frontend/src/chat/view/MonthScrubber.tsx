// The month scrubber of the photo apps: a handle on the chat's right edge that, dragged, runs through
// the months and shows each one by the handle, with the years along the way.

import { ChevronsUpDown } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { formatMonth, monthOf, yearStarts, type MonthStart } from '../months.ts'
import type { ListFollower } from './follower.ts'

/** The handle's height, in px. */
const HANDLE = 40
/** The least room between two years along the track, in px. */
const YEAR_GAP = 28

interface Props {
  /** Where each month starts in the list, in order. */
  months: MonthStart[]
  /** How many rows the list has. */
  total: number
  follower: ListFollower
  /** Brings a row to the top of the list. */
  onScrub(row: number): void
}

/** Hidden while the list rests; it shows while the list scrolls or under the mouse. Needs two months at least. */
export function MonthScrubber({ months, total, follower, onScrub }: Props) {
  const position = useSyncExternalStore(follower.subscribe, follower.position)
  const track = useRef<HTMLDivElement>(null)
  // While dragging: where the handle is, from 0 to 1, and where the pointer took it.
  const [drag, setDrag] = useState<number | null>(null)
  const grab = useRef(0)
  const [height, setHeight] = useState(0)

  // The handle lingers a moment after the list stops.
  const busy = position.scrolling || drag !== null
  const [idle, setIdle] = useState(true)
  if (busy && idle) setIdle(false)
  useEffect(() => {
    if (busy) return
    const timer = setTimeout(() => setIdle(true), 1500)
    return () => clearTimeout(timer)
  }, [busy])

  if (months.length < 2) return null

  // The rows that can reach the top: past them the list is at its end.
  const span = Math.max(1, total - (position.last - position.first + 1))
  const fraction = drag ?? Math.min(1, position.first / span)
  const shown = monthOf(months, drag === null ? position.first : Math.round(drag * span))
  const at = (part: number) => `calc((100% - ${HANDLE}px) * ${part} + ${HANDLE / 2}px)`

  const scrubTo = (clientY: number) => {
    const box = track.current!.getBoundingClientRect()
    const part = Math.min(1, Math.max(0, (clientY - grab.current - box.top - HANDLE / 2) / (box.height - HANDLE)))
    setDrag(part)
    onScrub(Math.round(part * span))
  }

  const start = (event: PointerEvent<HTMLDivElement>) => {
    const box = track.current!.getBoundingClientRect()
    event.currentTarget.setPointerCapture(event.pointerId)
    grab.current = event.clientY - (box.top + HANDLE / 2 + (box.height - HANDLE) * fraction)
    setHeight(box.height)
    setDrag(fraction)
  }

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = { ArrowUp: shown - 1, PageUp: shown - 1, ArrowDown: shown + 1, PageDown: shown + 1, Home: 0, End: months.length - 1 }[event.key]
    if (target === undefined) return
    event.preventDefault()
    onScrub(months[Math.min(months.length - 1, Math.max(0, target))].row)
  }

  // The years along the track while dragging, apart enough to read.
  const years: MonthStart[] = []
  for (const year of yearStarts(months)) {
    const previous = years[years.length - 1]
    if (!previous || ((year.row - previous.row) / span) * (height - HANDLE) >= YEAR_GAP) years.push(year)
  }

  const visible = busy || !idle
  return (
    <div ref={track} className="pointer-events-none absolute inset-y-2 right-0 w-12">
      {drag !== null &&
        years.map((year) => (
          <span
            key={year.month}
            className="absolute right-11 -translate-y-1/2 rounded-full bg-panel/90 px-2 py-0.5 text-xs text-muted shadow-sm"
            style={{ top: at(Math.min(1, year.row / span)) }}
          >
            {year.month.slice(0, 4)}
          </span>
        ))}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Ir para um mês"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={months.length - 1}
        aria-valuenow={shown}
        aria-valuetext={formatMonth(months[shown].month)}
        onPointerDown={start}
        onPointerMove={(event) => drag !== null && scrubTo(event.clientY)}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={step}
        className={`peer absolute right-1.5 flex w-7 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border border-line bg-panel text-muted shadow-md transition-opacity duration-300 group-hover/list:pointer-events-auto group-hover/list:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 active:cursor-grabbing ${
          visible ? 'pointer-events-auto opacity-100' : 'opacity-0'
        }`}
        style={{ top: at(fraction), height: HANDLE }}
      >
        <ChevronsUpDown size={16} />
      </div>
      <span
        className={`absolute right-11 -translate-y-1/2 rounded-full bg-accent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-on-accent shadow-md peer-focus-visible:opacity-100 ${
          drag !== null ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ top: at(fraction) }}
      >
        {formatMonth(months[shown].month)}
      </span>
    </div>
  )
}
