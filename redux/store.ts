import { configureStore } from '@reduxjs/toolkit'

import authReducer from './authSlice'
import postsReducer from './postsSlice'
import { schedulePersist } from '../utils/persistState'

export const store = configureStore({
  reducer: {
    posts: postsReducer,
    auth: authReducer,
  },
})

// Debounced + change-aware persistence (see utils/persistState.ts).
// Avoids writing the full state — including base64 media previews —
// to localStorage on every single keystroke/dispatch.
store.subscribe(() => {
  schedulePersist(store.getState())
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
