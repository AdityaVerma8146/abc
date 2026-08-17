import { describe, expect, it } from 'vitest'

import { draftsState, makeDraft, makeUser } from '../../test-utils/fixtures'
import type { AppState } from '../../types'
import {
  selectAllDrafts,
  selectCanDeleteDrafts,
  selectCanWritePosts,
  selectDraftsByDate,
  selectScheduledDrafts,
  selectUnscheduledDrafts,
} from '../selectors'

const buildAppState = (drafts: ReturnType<typeof makeDraft>[], role: AppState['auth']['user']): AppState => ({
  posts: {
    drafts: draftsState(drafts),
    selectedPlatforms: ['twitter'],
    composer: { content: '', hasMedia: false, mediaFiles: [] },
    status: 'idle',
    error: null,
  },
  auth: { token: 'x', user: role, error: null },
})

describe('selectAllDrafts', () => {
  it('maps normalized ids/entities back into an ordered array', () => {
    const a = makeDraft({ id: 'a' })
    const b = makeDraft({ id: 'b' })
    const state = buildAppState([a, b], makeUser())
    expect(selectAllDrafts(state)).toEqual([a, b])
  })
})

describe('selectUnscheduledDrafts / selectScheduledDrafts', () => {
  it('partitions drafts by whether scheduledDate is set', () => {
    const scheduled = makeDraft({ id: 'scheduled', scheduledDate: '2026-08-20' })
    const unscheduled = makeDraft({ id: 'unscheduled', scheduledDate: null })
    const state = buildAppState([scheduled, unscheduled], makeUser())

    expect(selectScheduledDrafts(state).map((d) => d.id)).toEqual(['scheduled'])
    expect(selectUnscheduledDrafts(state).map((d) => d.id)).toEqual(['unscheduled'])
  })
})

describe('selectDraftsByDate', () => {
  it('groups scheduled drafts by their date key', () => {
    const d1 = makeDraft({ id: 'd1', scheduledDate: '2026-08-20' })
    const d2 = makeDraft({ id: 'd2', scheduledDate: '2026-08-20' })
    const d3 = makeDraft({ id: 'd3', scheduledDate: '2026-08-21' })
    const unscheduled = makeDraft({ id: 'd4', scheduledDate: null })
    const state = buildAppState([d1, d2, d3, unscheduled], makeUser())

    const byDate = selectDraftsByDate(state)
    expect(byDate['2026-08-20'].map((d) => d.id)).toEqual(['d1', 'd2'])
    expect(byDate['2026-08-21'].map((d) => d.id)).toEqual(['d3'])
    expect(byDate['2026-08-22']).toBeUndefined()
  })

  it('memoizes: returns the same object reference when inputs are unchanged', () => {
    const d1 = makeDraft({ id: 'd1', scheduledDate: '2026-08-20' })
    const state = buildAppState([d1], makeUser())

    const first = selectDraftsByDate(state)
    const second = selectDraftsByDate(state)
    expect(first).toBe(second)
  })

  it('recomputes when the underlying drafts change', () => {
    const d1 = makeDraft({ id: 'd1', scheduledDate: '2026-08-20' })
    const stateA = buildAppState([d1], makeUser())
    const stateB = buildAppState([d1, makeDraft({ id: 'd2', scheduledDate: '2026-08-21' })], makeUser())

    const first = selectDraftsByDate(stateA)
    const second = selectDraftsByDate(stateB)
    expect(first).not.toBe(second)
    expect(Object.keys(second)).toContain('2026-08-21')
  })
})

describe('role-based permission selectors', () => {
  it('viewer role cannot write posts or delete drafts', () => {
    const state = buildAppState([], makeUser({ role: 'viewer' }))
    expect(selectCanWritePosts(state)).toBe(false)
    expect(selectCanDeleteDrafts(state)).toBe(false)
  })

  it('editor role can write and delete', () => {
    const state = buildAppState([], makeUser({ role: 'editor' }))
    expect(selectCanWritePosts(state)).toBe(true)
    expect(selectCanDeleteDrafts(state)).toBe(true)
  })

  it('admin role can write and delete', () => {
    const state = buildAppState([], makeUser({ role: 'admin' }))
    expect(selectCanWritePosts(state)).toBe(true)
    expect(selectCanDeleteDrafts(state)).toBe(true)
  })
})
