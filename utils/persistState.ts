import type { RootState } from '../redux/store'

const STORAGE_KEY = 'post-management-state'
const DEBOUNCE_MS = 500

/**
 * Only persist the slices that actually need to survive a refresh.
 * The in-flight composer text/media (and volatile status/error flags)
 * are excluded so we don't serialize large base64 media blobs or
 * write to localStorage on every keystroke.
 *
 * Note: auth is intentionally NOT duplicated here — mockAuth.ts already
 * persists the token/user under its own 'post-management-auth' key via
 * persistAuthSession()/clearAuthSession(), so mirroring it here would
 * just be a redundant write on every dispatch.
 */
const selectPersistableState = (state: RootState) => ({
  posts: {
    drafts: state.posts.drafts,
    selectedPlatforms: state.posts.selectedPlatforms,
  },
})

let debounceHandle: ReturnType<typeof setTimeout> | null = null
let lastSerialized = ''

const writeNow = (state: RootState) => {
  try {
    const serialized = JSON.stringify(selectPersistableState(state))
    if (serialized === lastSerialized) {
      return
    }
    lastSerialized = serialized
    window.localStorage.setItem(STORAGE_KEY, serialized)
  } catch (error) {
    console.warn('Unable to persist Redux state to localStorage:', error)
  }
}

/**
 * Debounced, change-aware persistence. Call this from store.subscribe.
 * - Debounces rapid-fire dispatches (typing, etc.) into a single write.
 * - Skips the write entirely if the persistable slice didn't change.
 */
export const schedulePersist = (state: RootState) => {
  if (typeof window === 'undefined') {
    return
  }

  if (debounceHandle) {
    clearTimeout(debounceHandle)
  }

  debounceHandle = setTimeout(() => {
    debounceHandle = null
    writeNow(state)
  }, DEBOUNCE_MS)
}

export const readPersistedState = (): Partial<ReturnType<typeof selectPersistableState>> | null => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (error) {
    console.warn('Unable to read persisted Redux state:', error)
    return null
  }
}
