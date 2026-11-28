import { describe, expect, it } from 'vitest'
import { formatMonth, monthOf, monthStarts, yearStarts } from './months.ts'

const days = [
  '2023-11-30T09:00:00',
  undefined,
  undefined,
  '2023-12-01T08:00:00',
  undefined,
  '2023-12-02T10:00:00',
  undefined,
  '2024-01-05T07:00:00',
  undefined,
]

describe('monthStarts', () => {
  it('marks the row where each month starts, once per month', () => {
    expect(monthStarts(days)).toEqual([
      { month: '2023-11', row: 0 },
      { month: '2023-12', row: 3 },
      { month: '2024-01', row: 7 },
    ])
  })

  it('finds no month in an empty list', () => {
    expect(monthStarts([])).toEqual([])
  })
})

describe('monthOf', () => {
  const starts = monthStarts(days)

  it('finds the month that holds each row', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 8].map((row) => monthOf(starts, row))).toEqual([0, 0, 0, 1, 1, 1, 2, 2])
  })

  it('keeps rows past the end in the last month', () => {
    expect(monthOf(starts, 50)).toBe(2)
  })
})

describe('yearStarts', () => {
  it('keeps the first month and the first one of each new year', () => {
    expect(yearStarts(monthStarts(days)).map((start) => start.month)).toEqual(['2023-11', '2024-01'])
  })
})

describe('formatMonth', () => {
  it('writes the month and the year in Portuguese', () => {
    expect(formatMonth('2023-10')).toBe('outubro de 2023')
  })
})
