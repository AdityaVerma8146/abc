import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'

import { makeUser } from '../../test-utils/fixtures'
import { renderWithProviders, screen, waitFor } from '../../test-utils/renderWithProviders'
import type { AppState } from '../../types'
import { PostComposer } from '../PostComposer'

const baseState = (role: AppState['auth']['user']): AppState => ({
  posts: {
    drafts: { ids: [], entities: {} },
    selectedPlatforms: ['twitter'],
    composer: { content: '', hasMedia: false, mediaFiles: [] },
    status: 'idle',
    error: null,
  },
  auth: { token: 'tok', user: role, error: null },
})

describe('PostComposer', () => {
  it('shows a validation error and disables saving when content is empty', () => {
    renderWithProviders(<PostComposer />, { preloadedState: baseState(makeUser()) })
    expect(screen.getByText(/add a short caption/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save draft/i })).toBeDisabled()
  })

  it('flags instagram as requiring media when selected without an attachment', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PostComposer />, { preloadedState: baseState(makeUser()) })

    await user.click(screen.getByRole('button', { name: /instagram/i }))
    expect(screen.getByText(/instagram requires at least one media item/i)).toBeInTheDocument()
  })

  it('enables saving once content is present and constraints are satisfied', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PostComposer />, { preloadedState: baseState(makeUser()) })

    await user.type(screen.getByLabelText(/caption/i), 'A valid post')
    await waitFor(() => expect(screen.getByRole('button', { name: /save draft/i })).toBeEnabled())
  })

  it('dispatches a save and resets the composer for a valid draft', async () => {
    const user = userEvent.setup()
    const { store } = renderWithProviders(<PostComposer />, { preloadedState: baseState(makeUser()) })

    await user.type(screen.getByLabelText(/caption/i), 'Shipping the calendar feature')
    await user.click(screen.getByRole('button', { name: /save draft/i }))

    // saveDraftToApi has a simulated ~450ms network delay before the
    // fulfilled action lands, so give the async thunk real time to resolve.
    await waitFor(() => expect(store.getState().posts.drafts.ids).toHaveLength(1), { timeout: 2000 })
    expect(store.getState().posts.composer.content).toBe('')
  })

  it('disables composing entirely for a viewer role', () => {
    renderWithProviders(<PostComposer />, { preloadedState: baseState(makeUser({ role: 'viewer' })) })
    expect(screen.getByLabelText(/caption/i)).toBeDisabled()
    expect(screen.getByText(/role is read-only/i)).toBeInTheDocument()
  })
})
