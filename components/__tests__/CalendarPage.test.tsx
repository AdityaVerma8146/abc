import { describe, expect, it } from 'vitest'
import { fireEvent } from '@testing-library/react'

import { draftsState, makeDraft, makeUser } from '../../test-utils/fixtures'
import { renderWithProviders, screen } from '../../test-utils/renderWithProviders'
import type { AppState } from '../../types'
import { todayKey } from '../../utils/calendarDates'
import { CalendarPage } from '../CalendarPage'

const baseState = (drafts: ReturnType<typeof makeDraft>[], role: AppState['auth']['user']): AppState => ({
  posts: {
    drafts: draftsState(drafts),
    selectedPlatforms: ['twitter'],
    composer: { content: '', hasMedia: false, mediaFiles: [] },
    status: 'idle',
    error: null,
  },
  auth: { token: 'tok', user: role, error: null },
})

/** jsdom doesn't implement DataTransfer, so we back it with a plain object
 * that supports the get/setData calls CalendarPage relies on. */
function createDataTransfer() {
  const store: Record<string, string> = {}
  return {
    setData: (key: string, value: string) => {
      store[key] = value
    },
    getData: (key: string) => store[key] ?? '',
    dropEffect: 'move',
    effectAllowed: 'move',
  }
}

describe('CalendarPage', () => {
  it('renders a full 6-week grid with weekday headers', () => {
    renderWithProviders(<CalendarPage />, { preloadedState: baseState([], makeUser()) })
    expect(screen.getByText('Sun')).toBeInTheDocument()
    expect(screen.getByText('Sat')).toBeInTheDocument()
    const cells = document.querySelectorAll('[data-date-key]')
    expect(cells).toHaveLength(42)
  })

  it('lists unscheduled drafts in the queue panel', () => {
    const drafts = [makeDraft({ id: 'a', content: 'Unscheduled post', scheduledDate: null })]
    renderWithProviders(<CalendarPage />, { preloadedState: baseState(drafts, makeUser()) })
    expect(screen.getByText('Unscheduled post')).toBeInTheDocument()
    expect(screen.getByText('1 waiting')).toBeInTheDocument()
  })

  it('renders a scheduled draft as an event chip inside its day cell', () => {
    const drafts = [makeDraft({ id: 'a', content: 'On the calendar', scheduledDate: todayKey() })]
    renderWithProviders(<CalendarPage />, { preloadedState: baseState(drafts, makeUser()) })

    const cell = document.querySelector(`[data-date-key="${todayKey()}"]`) as HTMLElement
    expect(cell).toBeTruthy()
    expect(cell.textContent).toContain('On the calendar')
    // It should NOT also be sitting in the unscheduled queue.
    expect(screen.getByText('0 waiting')).toBeInTheDocument()
  })

  it('dragging an unscheduled draft onto a day cell schedules it for that date', () => {
    const drafts = [makeDraft({ id: 'a', content: 'Drag me', scheduledDate: null })]
    const { store } = renderWithProviders(<CalendarPage />, { preloadedState: baseState(drafts, makeUser()) })

    const dataTransfer = createDataTransfer()
    const chip = screen.getByText('Drag me').closest('.calendar-event-chip') as HTMLElement
    const targetCell = document.querySelector(`[data-date-key="${todayKey()}"]`) as HTMLElement

    fireEvent.dragStart(chip, { dataTransfer })
    fireEvent.dragOver(targetCell, { dataTransfer })
    fireEvent.drop(targetCell, { dataTransfer })

    expect(store.getState().posts.drafts.entities.a.scheduledDate).toBe(todayKey())
  })

  it('dragging a scheduled event back to the queue unschedules it', () => {
    const drafts = [makeDraft({ id: 'a', content: 'Move me back', scheduledDate: todayKey() })]
    const { store } = renderWithProviders(<CalendarPage />, { preloadedState: baseState(drafts, makeUser()) })

    const dataTransfer = createDataTransfer()
    const chip = screen.getByText('Move me back').closest('.calendar-event-chip') as HTMLElement
    const queueList = document.querySelector('.calendar-queue-list') as HTMLElement

    fireEvent.dragStart(chip, { dataTransfer })
    fireEvent.dragOver(queueList, { dataTransfer })
    fireEvent.drop(queueList, { dataTransfer })

    expect(store.getState().posts.drafts.entities.a.scheduledDate).toBeNull()
  })

  it('a viewer cannot drag events (chips are not draggable, read-only notice shown)', () => {
    const drafts = [makeDraft({ id: 'a', content: 'Locked', scheduledDate: todayKey() })]
    renderWithProviders(<CalendarPage />, { preloadedState: baseState(drafts, makeUser({ role: 'viewer' })) })

    expect(screen.getByText(/role is read-only/i)).toBeInTheDocument()
    const chip = screen.getByText('Locked').closest('.calendar-event-chip') as HTMLElement
    expect(chip).toHaveAttribute('draggable', 'false')
  })

  it('month navigation updates the visible month label', () => {
    renderWithProviders(<CalendarPage />, { preloadedState: baseState([], makeUser()) })
    const initialLabel = document.querySelector('.calendar-month-label')?.textContent
    fireEvent.click(screen.getByRole('button', { name: /next month/i }))
    const nextLabel = document.querySelector('.calendar-month-label')?.textContent
    expect(nextLabel).not.toBe(initialLabel)
  })
})
