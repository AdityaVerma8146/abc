import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'

import { draftsState, makeDraft, makeUser } from '../../test-utils/fixtures'
import { renderWithProviders, screen } from '../../test-utils/renderWithProviders'
import type { AppState } from '../../types'
import { DraftList } from '../DraftList'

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

describe('DraftList', () => {
  it('shows the empty state when there are no drafts', () => {
    renderWithProviders(<DraftList />, { preloadedState: baseState([], makeUser()) })
    expect(screen.getByText(/no drafts yet/i)).toBeInTheDocument()
  })

  it('renders one card per draft with its content and platform list', () => {
    const drafts = [
      makeDraft({ id: 'a', content: 'First post', platforms: ['twitter'] }),
      makeDraft({ id: 'b', content: 'Second post', platforms: ['linkedin', 'instagram'] }),
    ]
    renderWithProviders(<DraftList />, { preloadedState: baseState(drafts, makeUser()) })

    expect(screen.getByText('First post')).toBeInTheDocument()
    expect(screen.getByText('Second post')).toBeInTheDocument()
    expect(screen.getByText('2 total')).toBeInTheDocument()
  })

  it('counts multi-platform drafts correctly', () => {
    const drafts = [
      makeDraft({ id: 'a', platforms: ['twitter'] }),
      makeDraft({ id: 'b', platforms: ['linkedin', 'instagram'] }),
    ]
    renderWithProviders(<DraftList />, { preloadedState: baseState(drafts, makeUser()) })
    // 1 multi-platform draft out of 2 total
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('disables delete for a viewer role', () => {
    const drafts = [makeDraft({ id: 'a' })]
    renderWithProviders(<DraftList />, { preloadedState: baseState(drafts, makeUser({ role: 'viewer' })) })
    expect(screen.getByRole('button', { name: /delete/i })).toBeDisabled()
  })

  it('lets an editor delete a draft, removing it from the store and the DOM', async () => {
    const user = userEvent.setup()
    const drafts = [makeDraft({ id: 'a', content: 'Delete me', platforms: ['twitter'] })]
    const { store } = renderWithProviders(<DraftList />, {
      preloadedState: baseState(drafts, makeUser({ role: 'editor' })),
    })

    expect(screen.getByText('Delete me')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /delete/i }))

    expect(screen.queryByText('Delete me')).not.toBeInTheDocument()
    expect(store.getState().posts.drafts.ids).toEqual([])
  })
})
