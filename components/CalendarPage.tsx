import { memo, useCallback, useMemo, useState, type DragEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink } from 'react-router-dom'

import { scheduleDraft, unscheduleDraft } from '../redux/postsSlice'
import { selectCanWritePosts, selectCurrentRole, selectDraftsByDate, selectUnscheduledDrafts } from '../redux/selectors'
import type { AppDispatch, RootState } from '../redux/store'
import type { DraftRecord } from '../types'
import { MONTH_LABELS, WEEKDAY_LABELS, buildMonthGrid, type CalendarCell } from '../utils/calendarDates'

// Custom MIME type for the drag payload so the calendar never accidentally
// reacts to unrelated drags (e.g. a file drag from the OS, or the media
// dropzone in PostComposer).
const DRAG_MIME = 'application/x-draft-id'

interface EventChipProps {
  draft: DraftRecord
  canDrag: boolean
}

// Memoized so that dragging one event around the grid (which only changes
// that one draft's scheduledDate) doesn't force every other chip already
// rendered on the grid to re-render.
const EventChip = memo(function EventChip({ draft, canDrag }: EventChipProps) {
  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData(DRAG_MIME, draft.id)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div
      className="calendar-event-chip"
      draggable={canDrag}
      onDragStart={canDrag ? handleDragStart : undefined}
      title={draft.content}
    >
      <span className="calendar-event-platforms">{draft.platforms.join(', ') || 'No platform'}</span>
      <span className="calendar-event-content">{draft.content || '(empty draft)'}</span>
    </div>
  )
})

interface DayCellProps {
  cell: CalendarCell
  drafts: DraftRecord[]
  canDrag: boolean
  isDropTarget: boolean
}

// Memoized per-cell: a month grid has up to 42 cells, but a drag/drop or
// schedule change usually only touches one or two days' worth of drafts.
// Without this, moving a single event would re-render the entire 42-cell
// grid on every dragover/drop.
const DayCell = memo(function DayCell({ cell, drafts, canDrag, isDropTarget }: DayCellProps) {
  const classNames = [
    'calendar-cell',
    cell.isCurrentMonth ? '' : 'calendar-cell-outside',
    cell.isToday ? 'calendar-cell-today' : '',
    isDropTarget ? 'calendar-cell-drop-active' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classNames} data-date-key={cell.dateKey}>
      <div className="calendar-cell-header">
        <span className="calendar-cell-daynum">{cell.date.getDate()}</span>
        {drafts.length > 0 ? <span className="pill calendar-cell-count">{drafts.length}</span> : null}
      </div>
      <div className="calendar-cell-events">
        {drafts.map((draft) => (
          <EventChip key={draft.id} draft={draft} canDrag={canDrag} />
        ))}
      </div>
    </div>
  )
})

export function CalendarPage() {
  const dispatch = useDispatch<AppDispatch>()
  const unscheduledDrafts = useSelector((state: RootState) => selectUnscheduledDrafts(state))
  const draftsByDate = useSelector((state: RootState) => selectDraftsByDate(state))
  const canWritePosts = useSelector((state: RootState) => selectCanWritePosts(state))
  const role = useSelector((state: RootState) => selectCurrentRole(state))

  const today = new Date()
  const [visibleYear, setVisibleYear] = useState(today.getFullYear())
  const [visibleMonth, setVisibleMonth] = useState(today.getMonth())
  const [activeDropDateKey, setActiveDropDateKey] = useState<string | null>(null)
  const [isQueueDropActive, setIsQueueDropActive] = useState(false)

  // Rebuilding the 42-cell grid involves 42 `Date` allocations — only worth
  // doing when the visible month actually changes, not on every store update
  // (e.g. someone typing in the composer on another tab of the app).
  const gridCells = useMemo(() => buildMonthGrid(visibleYear, visibleMonth), [visibleYear, visibleMonth])

  const goToPreviousMonth = useCallback(() => {
    setVisibleMonth((prevMonth) => {
      if (prevMonth === 0) {
        setVisibleYear((prevYear) => prevYear - 1)
        return 11
      }
      return prevMonth - 1
    })
  }, [])

  const goToNextMonth = useCallback(() => {
    setVisibleMonth((prevMonth) => {
      if (prevMonth === 11) {
        setVisibleYear((prevYear) => prevYear + 1)
        return 0
      }
      return prevMonth + 1
    })
  }, [])

  const goToToday = useCallback(() => {
    const now = new Date()
    setVisibleYear(now.getFullYear())
    setVisibleMonth(now.getMonth())
  }, [])

  // A single delegated dragover/drop handler on the grid container, rather
  // than one closure per cell (42 of them, recreated every render). The
  // target day is read from the `data-date-key` attribute set on the cell
  // that was actually hovered/dropped on.
  const handleGridDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    const cellElement = (event.target as HTMLElement).closest<HTMLElement>('[data-date-key]')
    if (!cellElement) {
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setActiveDropDateKey(cellElement.dataset.dateKey ?? null)
  }, [])

  const handleGridDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    const cellElement = (event.target as HTMLElement).closest<HTMLElement>('[data-date-key]')
    if (cellElement && cellElement.dataset.dateKey === activeDropDateKey) {
      setActiveDropDateKey(null)
    }
  }, [activeDropDateKey])

  const handleGridDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      const cellElement = (event.target as HTMLElement).closest<HTMLElement>('[data-date-key]')
      setActiveDropDateKey(null)
      if (!cellElement) {
        return
      }
      event.preventDefault()
      const draftId = event.dataTransfer.getData(DRAG_MIME)
      const dateKey = cellElement.dataset.dateKey
      if (draftId && dateKey) {
        dispatch(scheduleDraft({ draftId, date: dateKey }))
      }
    },
    [dispatch],
  )

  const handleQueueDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setIsQueueDropActive(true)
  }, [])

  const handleQueueDragLeave = useCallback(() => {
    setIsQueueDropActive(false)
  }, [])

  const handleQueueDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setIsQueueDropActive(false)
      const draftId = event.dataTransfer.getData(DRAG_MIME)
      if (draftId) {
        dispatch(unscheduleDraft(draftId))
      }
    },
    [dispatch],
  )

  const monthLabel = `${MONTH_LABELS[visibleMonth]} ${visibleYear}`

  return (
    <div className="dashboard-content">
      <nav className="role-nav">
        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
          Dashboard
        </NavLink>
        <NavLink to="/calendar" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
          Calendar
        </NavLink>
        {role === 'admin' ? (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Admin area
          </NavLink>
        ) : null}
      </nav>

      <div className="dashboard-grid calendar-layout">
      <section className="panel calendar-panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Scheduling</p>
            <h2>Content calendar</h2>
          </div>
          <div className="calendar-nav">
            <button type="button" className="ghost-button" onClick={goToPreviousMonth} aria-label="Previous month">
              ‹
            </button>
            <span className="calendar-month-label">{monthLabel}</span>
            <button type="button" className="ghost-button" onClick={goToNextMonth} aria-label="Next month">
              ›
            </button>
            <button type="button" className="ghost-button" onClick={goToToday}>
              Today
            </button>
          </div>
        </div>

        {!canWritePosts ? (
          <div className="feedback error calendar-readonly-notice">
            <p>
              Your role is read-only, so you can view the calendar but can&apos;t drag drafts onto days. Ask an{' '}
              <strong>admin</strong> or <strong>editor</strong> to schedule posts.
            </p>
          </div>
        ) : null}

        <div className="calendar-weekday-row">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="calendar-weekday">
              {label}
            </div>
          ))}
        </div>

        <div
          className="calendar-grid"
          onDragOver={canWritePosts ? handleGridDragOver : undefined}
          onDragLeave={canWritePosts ? handleGridDragLeave : undefined}
          onDrop={canWritePosts ? handleGridDrop : undefined}
        >
          {gridCells.map((cell) => (
            <DayCell
              key={cell.dateKey}
              cell={cell}
              drafts={draftsByDate[cell.dateKey] ?? []}
              canDrag={canWritePosts}
              isDropTarget={activeDropDateKey === cell.dateKey}
            />
          ))}
        </div>
      </section>

      <section className="panel calendar-queue-panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Draft queue</p>
            <h2>Unscheduled</h2>
          </div>
          <span className="pill">{unscheduledDrafts.length} waiting</span>
        </div>

        <p className="calendar-queue-hint">
          {canWritePosts
            ? 'Drag a draft onto a day to schedule it. Drag a scheduled event back here to unschedule it.'
            : 'These drafts have not been scheduled yet.'}
        </p>

        <div
          className={`calendar-queue-list ${isQueueDropActive ? 'calendar-queue-list-drop-active' : ''}`}
          onDragOver={canWritePosts ? handleQueueDragOver : undefined}
          onDragLeave={canWritePosts ? handleQueueDragLeave : undefined}
          onDrop={canWritePosts ? handleQueueDrop : undefined}
        >
          {unscheduledDrafts.length === 0 ? (
            <div className="empty-state">
              <p>Nothing waiting — every draft is scheduled, or you haven&apos;t saved one yet.</p>
            </div>
          ) : (
            unscheduledDrafts.map((draft) => (
              <EventChip key={draft.id} draft={draft} canDrag={canWritePosts} />
            ))
          )}
        </div>
      </section>
      </div>
    </div>
  )
}
