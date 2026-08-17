import { createAsyncThunk, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'

import type { ComposerState, DraftRecord, MediaFileModel, PlatformKey, PlatformRule, PostsState } from '../types'
import { readPersistedState } from '../utils/persistState'

export const PLATFORM_RULES: Record<PlatformKey, PlatformRule> = {
  twitter: { name: 'Twitter / X', maxChar: 280, mediaRequired: false },
  linkedin: { name: 'LinkedIn', maxChar: 3000, mediaRequired: false },
  instagram: { name: 'Instagram', maxChar: 2200, mediaRequired: true },
}

const defaultState: PostsState = {
  drafts: {
    ids: [],
    entities: {},
  },
  selectedPlatforms: ['twitter'],
  composer: {
    content: '',
    hasMedia: false,
    mediaFiles: [],
  },
  status: 'idle',
  error: null,
}

interface SaveDraftPayload {
  content: string
  platforms: PlatformKey[]
  hasMedia: boolean
  mediaFiles: MediaFileModel[]
  id?: string
  createdAt?: string
}

interface UpdateComposerPayload {
  field: keyof ComposerState
  value: ComposerState[keyof ComposerState]
}

const loadStateFromStorage = (): PostsState => {
  const persisted = readPersistedState()
  const persistedPosts = persisted?.posts

  // Composer is intentionally never persisted (no in-flight drafts,
  // no stale base64 media surviving a refresh) — it always starts fresh.
  return {
    ...defaultState,
    drafts: {
      ids: persistedPosts?.drafts?.ids ?? [],
      entities: persistedPosts?.drafts?.entities ?? {},
    },
    selectedPlatforms: persistedPosts?.selectedPlatforms ?? ['twitter'],
  }
}

export const saveDraftToApi = createAsyncThunk<DraftRecord, SaveDraftPayload, { rejectValue: string }>(
  'posts/saveDraftToApi',
  async (draftData, { rejectWithValue }) => {
    try {
      await new Promise<void>((resolve) => setTimeout(resolve, 450))

      const sanitized: DraftRecord = {
        id: draftData.id ?? nanoid(),
        content: draftData.content,
        platforms: draftData.platforms,
        hasMedia: draftData.hasMedia,
        mediaFiles: draftData.mediaFiles,
        createdAt: draftData.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        scheduledDate: null,
      }

      return sanitized
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to save draft')
    }
  },
)

const postsSlice = createSlice({
  name: 'posts',
  initialState: loadStateFromStorage(),
  reducers: {
    setPlatforms(state, action: PayloadAction<PlatformKey[]>) {
      state.selectedPlatforms = action.payload
    },
    updateComposer(state, action: PayloadAction<UpdateComposerPayload>) {
      const { field, value } = action.payload

      if (field === 'content') {
        state.composer.content = value as string
      } else if (field === 'hasMedia') {
        state.composer.hasMedia = value as boolean
      } else if (field === 'mediaFiles') {
        state.composer.mediaFiles = value as MediaFileModel[]
        state.composer.hasMedia = state.composer.mediaFiles.length > 0
      }
    },
    resetComposer(state) {
      state.composer = { content: '', hasMedia: false, mediaFiles: [] }
    },
    addDraft(state, action: PayloadAction<DraftRecord>) {
      const draft = action.payload
      if (!state.drafts.entities[draft.id]) {
        state.drafts.ids.push(draft.id)
      }
      state.drafts.entities[draft.id] = draft
    },
    deleteDraft(state, action: PayloadAction<string>) {
      const id = action.payload
      state.drafts.ids = state.drafts.ids.filter((draftId) => draftId !== id)
      delete state.drafts.entities[id]
    },
    // Sets (or moves) a draft's scheduled calendar date. Used by the calendar's
    // drag-and-drop: dropping a draft on a day cell dispatches this with that
    // day's date key; dropping an already-scheduled event on a *different* cell
    // re-dispatches it with the new date, which is how rescheduling works.
    scheduleDraft(state, action: PayloadAction<{ draftId: string; date: string }>) {
      const { draftId, date } = action.payload
      const draft = state.drafts.entities[draftId]
      if (draft) {
        draft.scheduledDate = date
        draft.updatedAt = new Date().toISOString()
      }
    },
    // Clears a draft's scheduled date, returning it to the unscheduled queue.
    unscheduleDraft(state, action: PayloadAction<string>) {
      const draft = state.drafts.entities[action.payload]
      if (draft) {
        draft.scheduledDate = null
        draft.updatedAt = new Date().toISOString()
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(saveDraftToApi.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(saveDraftToApi.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const draft = action.payload
        if (!state.drafts.entities[draft.id]) {
          state.drafts.ids.push(draft.id)
        }
        state.drafts.entities[draft.id] = draft
      })
      .addCase(saveDraftToApi.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Unable to save draft'
      })
  },
})

export const {
  setPlatforms,
  updateComposer,
  resetComposer,
  addDraft,
  deleteDraft,
  scheduleDraft,
  unscheduleDraft,
} = postsSlice.actions

export default postsSlice.reducer
