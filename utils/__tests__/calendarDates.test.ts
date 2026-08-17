import { describe, expect, it } from 'vitest'

import { buildMonthGrid, toDateKey, todayKey } from '../calendarDates'

describe('toDateKey', () => {
  it('formats a date as local YYYY-MM-DD', () => {
    expect(toDateKey(new Date(2026, 7, 5))).toBe('2026-08-05') // August is month index 7
  })

  it('zero-pads single-digit months and days', () => {
    expect(toDateKey(new Date(2026, 0, 1))).toBe('2026-01-01')
  })
})

describe('todayKey', () => {
  it('matches toDateKey(new Date())', () => {
    expect(todayKey()).toBe(toDateKey(new Date()))
  })
})

describe('buildMonthGrid', () => {
  it('always returns exactly 42 cells (6 full weeks)', () => {
    // August 2026 and February 2026 have very different lengths/starting
    // weekdays — both must still produce a full 6-week grid.
    expect(buildMonthGrid(2026, 7)).toHaveLength(42)
    expect(buildMonthGrid(2026, 1)).toHaveLength(42)
  })

  it('starts the grid on a Sunday', () => {
    const grid = buildMonthGrid(2026, 7)
    expect(grid[0].date.getDay()).toBe(0)
  })

  it('marks every day in the requested month as isCurrentMonth', () => {
    const grid = buildMonthGrid(2026, 7) // August 2026 has 31 days
    const currentMonthCells = grid.filter((cell) => cell.isCurrentMonth)
    expect(currentMonthCells).toHaveLength(31)
    expect(currentMonthCells[0].date.getDate()).toBe(1)
    expect(currentMonthCells[30].date.getDate()).toBe(31)
  })

  it('includes leading/trailing days from adjacent months, marked as outside the month', () => {
    const grid = buildMonthGrid(2026, 7)
    const outsideCells = grid.filter((cell) => !cell.isCurrentMonth)
    expect(outsideCells.length).toBeGreaterThan(0)
    for (const cell of outsideCells) {
      expect(cell.date.getMonth()).not.toBe(7)
    }
  })

  it('produces unique, chronologically ordered date keys with no gaps', () => {
    const grid = buildMonthGrid(2026, 7)
    const keys = grid.map((cell) => cell.dateKey)
    expect(new Set(keys).size).toBe(42)

    for (let i = 1; i < grid.length; i += 1) {
      const prevDay = grid[i - 1].date
      const nextDay = grid[i].date
      const diffMs = nextDay.getTime() - prevDay.getTime()
      expect(diffMs).toBe(24 * 60 * 60 * 1000)
    }
  })
})
