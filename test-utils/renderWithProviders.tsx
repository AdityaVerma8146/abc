import type { PropsWithChildren, ReactElement } from 'react'
import { configureStore } from '@reduxjs/toolkit'
import { render, type RenderOptions } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'

import authReducer from '../redux/authSlice'
import postsReducer from '../redux/postsSlice'
import type { AppState } from '../types'

// RTK 2 no longer exports a standalone `PreloadedState` type (it's derived
// generically from the reducer map instead), so tests supply a partial
// `AppState` and let `configureStore` widen it per-slice.
type TestPreloadedState = Partial<AppState>

/**
 * A fresh, unconnected-to-localStorage store per test (unlike the singleton
 * `store` in redux/store.ts, this never calls `schedulePersist`), so tests
 * can't leak state into each other via the real store.subscribe() side effect.
 */
export const createTestStore = (preloadedState?: TestPreloadedState) =>
  configureStore({
    reducer: {
      posts: postsReducer,
      auth: authReducer,
    },
    // Cast here rather than typing the `preloadedState` config field itself as
    // `Partial<AppState>`: doing that inline makes TS infer each slice's
    // preloaded type as `SliceState | undefined`, which then conflicts with
    // that slice's reducer signature (which only accepts `SliceState`).
    preloadedState: preloadedState as AppState | undefined,
  })

export type TestStore = ReturnType<typeof createTestStore>

interface ExtendedRenderOptions extends Omit<RenderOptions, 'queries'> {
  preloadedState?: TestPreloadedState
  store?: TestStore
  route?: string
}

export function renderWithProviders(
  ui: ReactElement,
  { preloadedState, store = createTestStore(preloadedState), route = '/', ...renderOptions }: ExtendedRenderOptions = {},
) {
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </Provider>
    )
  }

  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) }
}

export * from '@testing-library/react'
