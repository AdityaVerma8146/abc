export type Role = 'admin' | 'editor' | 'viewer'

export type PlatformKey = 'twitter' | 'linkedin' | 'instagram'

export interface PlatformRule {
  name: string
  maxChar: number
  mediaRequired: boolean
}

export interface MediaFileModel {
  id: string
  name: string
  size: number
  type: string
  lastModified: number
  previewUrl: string | null
}

export interface DraftRecord {
  id: string
  content: string
  platforms: PlatformKey[]
  hasMedia: boolean
  mediaFiles: MediaFileModel[]
  createdAt: string
  updatedAt: string
  /**
   * Date (YYYY-MM-DD, local calendar day) this draft is scheduled to publish on.
   * `null`/`undefined` means the draft is unscheduled and only shows in the draft queue.
   */
  scheduledDate?: string | null
}

export interface ComposerState {
  content: string
  hasMedia: boolean
  mediaFiles: MediaFileModel[]
}

export interface PostsState {
  drafts: {
    ids: string[]
    entities: Record<string, DraftRecord>
  }
  selectedPlatforms: PlatformKey[]
  composer: ComposerState
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}

export interface AuthUser {
  id: string
  username: string
  fullName: string
  role: Role
  permissions: string[]
}

export interface AuthState {
  token: string | null
  user: AuthUser | null
  error: string | null
}

export interface AppState {
  posts: PostsState
  auth: AuthState
}
