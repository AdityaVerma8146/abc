import { createSelector } from 'reselect'

import type { AppState, DraftRecord, PlatformKey, Role } from '../types'
import { PLATFORM_RULES } from './postsSlice'

const selectDraftsEntities = (state: AppState) => state.posts.drafts.entities
const selectDraftsIds = (state: AppState) => state.posts.drafts.ids
const selectSelectedPlatforms = (state: AppState) => state.posts.selectedPlatforms
const selectComposerContent = (state: AppState) => state.posts.composer.content
const selectComposerHasMedia = (state: AppState) =>
  state.posts.composer.mediaFiles.length > 0 || state.posts.composer.hasMedia
const selectComposerMediaFiles = (state: AppState) => state.posts.composer.mediaFiles
const selectStatus = (state: AppState) => state.posts.status
const selectCurrentUser = (state: AppState) => state.auth.user
const selectCurrentRole = (state: AppState): Role => state.auth.user?.role ?? 'viewer'
const selectAuthError = (state: AppState) => state.auth.error

export const selectAllDrafts = createSelector(
  [selectDraftsIds, selectDraftsEntities],
  (ids, entities) =>
    ids.map((id) => entities[id]).filter((draft): draft is DraftRecord => Boolean(draft)),
)

export const selectMultiPlatformDrafts = createSelector([selectAllDrafts], (drafts) =>
  drafts.filter((draft) => draft.platforms.length > 1),
)

// Drafts that haven't been placed on the calendar yet — the "unscheduled queue"
// a user drags from onto a day cell.
export const selectUnscheduledDrafts = createSelector([selectAllDrafts], (drafts) =>
  drafts.filter((draft) => !draft.scheduledDate),
)

// Drafts that have been dropped onto a calendar day.
export const selectScheduledDrafts = createSelector([selectAllDrafts], (drafts) =>
  drafts.filter((draft): draft is DraftRecord & { scheduledDate: string } => Boolean(draft.scheduledDate)),
)

// Groups scheduled drafts by their date key (YYYY-MM-DD) once per drafts-array
// change, instead of every calendar cell re-scanning/filtering the full drafts
// list on every render — the calendar grid can have 35-42 cells, so this turns
// an O(cells * drafts) re-render into a single O(drafts) pass.
export const selectDraftsByDate = createSelector([selectScheduledDrafts], (scheduledDrafts) => {
  const byDate: Record<string, DraftRecord[]> = {}
  for (const draft of scheduledDrafts) {
    const key = draft.scheduledDate as string
    if (!byDate[key]) {
      byDate[key] = []
    }
    byDate[key].push(draft)
  }
  return byDate
})

export const selectValidationSnapshot = createSelector(
  [selectSelectedPlatforms, selectComposerContent, selectComposerHasMedia, selectComposerMediaFiles],
  (platforms, content, hasMedia, mediaFiles) => {
    const errors: string[] = []

    if (platforms.length === 0) {
      errors.push('Select at least one platform before saving your post.')
    }

    if (!content.trim()) {
      errors.push('Add a short caption or message to continue.')
    }

    platforms.forEach((platformKey: PlatformKey) => {
      const rule = PLATFORM_RULES[platformKey]
      if (!rule) {
        return
      }

      if (content.length > rule.maxChar) {
        errors.push(`${rule.name} exceeded its limit (${content.length}/${rule.maxChar}).`)
      }

      if (rule.mediaRequired && mediaFiles.length === 0) {
        errors.push(`${rule.name} requires at least one media item.`)
      }
    })

    return {
      errors,
      isValid: errors.length === 0,
      contentLength: content.length,
      activePlatformCount: platforms.length,
      mediaFileCount: mediaFiles.length,
      hasMedia,
    }
  },
)

export const selectCanWritePosts = createSelector([selectCurrentRole], (role) => role !== 'viewer')
export const selectCanDeleteDrafts = createSelector(
  [selectCurrentRole],
  (role) => role === 'admin' || role === 'editor',
)

export {
  selectSelectedPlatforms,
  selectComposerContent,
  selectComposerHasMedia,
  selectComposerMediaFiles,
  selectStatus,
  selectCurrentUser,
  selectCurrentRole,
  selectAuthError,
}
