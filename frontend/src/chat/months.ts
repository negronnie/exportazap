// The months of a chat along its list rows, for the month scrubber: where each month starts and
// which month holds a row.

import type { LocalDateTime } from './model.ts'

/** A month of the chat, `YYYY-MM`, and the list row where it starts. */
export interface MonthStart {
  month: string
  row: number
}

/** The months in list order, from the day each row starts (undefined for the rows that start none). */
export function monthStarts(days: (LocalDateTime | undefined)[]): MonthStart[] {
  const starts: MonthStart[] = []
  days.forEach((day, row) => {
    const month = day?.slice(0, 7)
    if (month && month !== starts[starts.length - 1]?.month) starts.push({ month, row })
  })
  return starts
}

/** The position in `starts` of the month that holds a row: the last one starting at or before it. */
export function monthOf(starts: MonthStart[], row: number): number {
  let low = 0
  let high = starts.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (starts[middle].row <= row) low = middle
    else high = middle - 1
  }
  return low
}

/** The months where a year begins, the first one included. */
export const yearStarts = (starts: MonthStart[]) =>
  starts.filter((start, i) => i === 0 || start.month.slice(0, 4) !== starts[i - 1].month.slice(0, 4))

const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

/** `2023-10` → `outubro de 2023`. */
export const formatMonth = (month: string) => monthName.format(new Date(`${month}-01T00:00:00`))
