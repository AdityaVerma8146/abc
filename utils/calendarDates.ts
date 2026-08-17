export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** Formats a Date as a local YYYY-MM-DD key (never UTC — avoids timezone day-shift bugs). */
export const toDateKey = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const todayKey = (): string => toDateKey(new Date())

export interface CalendarCell {
  date: Date
  dateKey: string
  isCurrentMonth: boolean
  isToday: boolean
}

/**
 * Builds the full set of grid cells (including the leading/trailing days from
 * adjacent months needed to fill complete weeks) for a given month.
 * Pure function of (year, month) — safe to wrap in useMemo keyed on those two
 * primitives so the grid isn't rebuilt unless the visible month changes.
 */
export const buildMonthGrid = (year: number, month: number): CalendarCell[] => {
  const firstOfMonth = new Date(year, month, 1)
  const startWeekday = firstOfMonth.getDay() // 0 = Sunday
  const gridStart = new Date(year, month, 1 - startWeekday)

  const todayStr = todayKey()
  const cells: CalendarCell[] = []

  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    const dateKey = toDateKey(cellDate)
    cells.push({
      date: cellDate,
      dateKey,
      isCurrentMonth: cellDate.getMonth() === month,
      isToday: dateKey === todayStr,
    })
  }

  return cells
}
