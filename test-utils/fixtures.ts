import type { AuthUser, DraftRecord } from '../types'

export const makeDraft = (overrides: Partial<DraftRecord> = {}): DraftRecord => ({
  id: overrides.id ?? 'draft-1',
  content: 'Hello world',
  platforms: ['twitter'],
  hasMedia: false,
  mediaFiles: [],
  createdAt: '2026-08-01T10:00:00.000Z',
  updatedAt: '2026-08-01T10:00:00.000Z',
  scheduledDate: null,
  ...overrides,
})

export const makeUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'u-editor',
  username: 'editor',
  fullName: 'Ethan Editor',
  role: 'editor',
  permissions: ['read', 'write', 'delete'],
  ...overrides,
})

export const draftsState = (drafts: DraftRecord[]) => ({
  ids: drafts.map((d) => d.id),
  entities: Object.fromEntries(drafts.map((d) => [d.id, d])),
})
