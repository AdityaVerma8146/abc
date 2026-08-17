import { describe, expect, it } from 'vitest'

import { makeDraft, draftsState } from '../../test-utils/fixtures'
import type { PostsState } from '../../types'
import postsReducer, {
  addDraft,
  deleteDraft,
  resetComposer,
  scheduleDraft,
  setPlatforms,
  unscheduleDraft,
  updateComposer,
} from '../postsSlice'

const buildState = (overrides: Partial<PostsState> = {}): PostsState => ({
  drafts: { ids: [], entities: {} },
  selectedPlatforms: ['twitter'],
  composer: { content: '', hasMedia: false, mediaFiles: [] },
  status: 'idle',
  error: null,
  ...overrides,
})

describe('postsSlice', () => {
  it('setPlatforms replaces the selected platforms list', () => {
    const state = buildState()
    const next = postsReducer(state, setPlatforms(['linkedin', 'instagram']))
    expect(next.selectedPlatforms).toEqual(['linkedin', 'instagram'])
  })

  it('updateComposer updates content and derives hasMedia from mediaFiles', () => {
    const state = buildState()
    const withContent = postsReducer(state, updateComposer({ field: 'content', value: 'Hi there' }))
    expect(withContent.composer.content).toBe('Hi there')

    const withMedia = postsReducer(
      withContent,
      updateComposer({
        field: 'mediaFiles',
        value: [{ id: 'm1', name: 'a.png', size: 10, type: 'image/png', lastModified: 1, previewUrl: null }],
      }),
    )
    expect(withMedia.composer.hasMedia).toBe(true)
    expect(withMedia.composer.mediaFiles).toHaveLength(1)
  })

  it('resetComposer clears content, media, and hasMedia', () => {
    const state = buildState({
      composer: {
        content: 'draft text',
        hasMedia: true,
        mediaFiles: [{ id: 'm1', name: 'a.png', size: 1, type: 'image/png', lastModified: 1, previewUrl: null }],
      },
    })
    const next = postsReducer(state, resetComposer())
    expect(next.composer).toEqual({ content: '', hasMedia: false, mediaFiles: [] })
  })

  it('addDraft inserts a new draft into ids and entities', () => {
    const state = buildState()
    const draft = makeDraft({ id: 'd1' })
    const next = postsReducer(state, addDraft(draft))
    expect(next.drafts.ids).toEqual(['d1'])
    expect(next.drafts.entities.d1).toEqual(draft)
  })

  it('addDraft does not duplicate the id if the draft already exists', () => {
    const draft = makeDraft({ id: 'd1' })
    const state = buildState({ drafts: draftsState([draft]) })
    const updated = { ...draft, content: 'edited' }
    const next = postsReducer(state, addDraft(updated))
    expect(next.drafts.ids).toEqual(['d1'])
    expect(next.drafts.entities.d1.content).toBe('edited')
  })

  it('deleteDraft removes the draft from both ids and entities', () => {
    const draftA = makeDraft({ id: 'a' })
    const draftB = makeDraft({ id: 'b' })
    const state = buildState({ drafts: draftsState([draftA, draftB]) })

    const next = postsReducer(state, deleteDraft('a'))
    expect(next.drafts.ids).toEqual(['b'])
    expect(next.drafts.entities.a).toBeUndefined()
    expect(next.drafts.entities.b).toBeDefined()
  })

  describe('scheduleDraft', () => {
    it('sets scheduledDate on the target draft only', () => {
      const draftA = makeDraft({ id: 'a', scheduledDate: null })
      const draftB = makeDraft({ id: 'b', scheduledDate: null })
      const state = buildState({ drafts: draftsState([draftA, draftB]) })

      const next = postsReducer(state, scheduleDraft({ draftId: 'a', date: '2026-08-20' }))
      expect(next.drafts.entities.a.scheduledDate).toBe('2026-08-20')
      expect(next.drafts.entities.b.scheduledDate).toBeNull()
    })

    it('moving a draft to a new date overwrites the previous date (reschedule)', () => {
      const draft = makeDraft({ id: 'a', scheduledDate: '2026-08-20' })
      const state = buildState({ drafts: draftsState([draft]) })

      const next = postsReducer(state, scheduleDraft({ draftId: 'a', date: '2026-08-25' }))
      expect(next.drafts.entities.a.scheduledDate).toBe('2026-08-25')
    })

    it('bumps updatedAt when scheduling', () => {
      const draft = makeDraft({ id: 'a', updatedAt: '2020-01-01T00:00:00.000Z' })
      const state = buildState({ drafts: draftsState([draft]) })

      const next = postsReducer(state, scheduleDraft({ draftId: 'a', date: '2026-08-20' }))
      expect(next.drafts.entities.a.updatedAt).not.toBe('2020-01-01T00:00:00.000Z')
    })

    it('is a no-op for an unknown draft id', () => {
      const state = buildState()
      const next = postsReducer(state, scheduleDraft({ draftId: 'missing', date: '2026-08-20' }))
      expect(next).toEqual(state)
    })
  })

  describe('unscheduleDraft', () => {
    it('clears scheduledDate, returning the draft to the queue', () => {
      const draft = makeDraft({ id: 'a', scheduledDate: '2026-08-20' })
      const state = buildState({ drafts: draftsState([draft]) })

      const next = postsReducer(state, unscheduleDraft('a'))
      expect(next.drafts.entities.a.scheduledDate).toBeNull()
    })
  })
})
