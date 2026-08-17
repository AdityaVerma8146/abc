import type { AuthUser, Role } from '../types'

const JWT_SECRET = 'jwt-demo-secret'

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  admin: ['read', 'write', 'delete', 'admin'],
  editor: ['read', 'write', 'delete'],
  viewer: ['read'],
}

export interface MockUser {
  id: string
  username: string
  password: string
  role: Role
  fullName: string
  permissions: string[]
}

export const USERS: MockUser[] = [
  {
    id: 'u-admin',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    fullName: 'Ava Admin',
    permissions: ROLE_PERMISSIONS.admin,
  },
  {
    id: 'u-editor',
    username: 'editor',
    password: 'editor123',
    role: 'editor',
    fullName: 'Ethan Editor',
    permissions: ROLE_PERMISSIONS.editor,
  },
  {
    id: 'u-viewer',
    username: 'viewer',
    password: 'viewer123',
    role: 'viewer',
    fullName: 'Ivy Viewer',
    permissions: ROLE_PERMISSIONS.viewer,
  },
]

interface DecodedJwtPayload {
  sub: string
  username: string
  role: Role
  fullName: string
  permissions: string[]
  iat: number
}

const base64UrlEncode = (value: unknown): string =>
  btoa(typeof value === 'string' ? value : JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')

const base64UrlDecode = (value: string): unknown => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  return JSON.parse(atob(padded))
}

export const createMockJwt = (user: MockUser): string => {
  const header = { alg: 'HS256', typ: 'JWT' }
  const payload: DecodedJwtPayload = {
    sub: user.id,
    username: user.username,
    role: user.role,
    fullName: user.fullName,
    permissions: user.permissions,
    iat: Math.floor(Date.now() / 1000),
  }

  const encodedHeader = base64UrlEncode(header)
  const encodedPayload = base64UrlEncode(payload)
  const signature = base64UrlEncode(`${JWT_SECRET}:${payload.sub}:${payload.role}`)

  return `${encodedHeader}.${encodedPayload}.${signature}`
}

export const decodeMockJwt = (token: string | null | undefined): DecodedJwtPayload | null => {
  if (!token || typeof token !== 'string') {
    return null
  }

  const [headerSegment, payloadSegment, signatureSegment] = token.split('.')
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null
  }

  try {
    const header = base64UrlDecode(headerSegment) as { typ?: string; alg?: string }
    const payload = base64UrlDecode(payloadSegment) as DecodedJwtPayload
    const expectedSignature = base64UrlEncode(`${JWT_SECRET}:${payload.sub}:${payload.role}`)

    if (header.typ !== 'JWT' || header.alg !== 'HS256' || signatureSegment !== expectedSignature) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

export const getAuthStorageKey = (): string => 'post-management-auth'

export const getStoredAuthSession = (): { token: string | null; user: AuthUser | null } => {
  if (typeof window === 'undefined') {
    return { token: null, user: null }
  }

  try {
    const raw = window.localStorage.getItem(getAuthStorageKey())
    if (!raw) {
      return { token: null, user: null }
    }

    const parsed = JSON.parse(raw) as { token?: string; user?: AuthUser }
    const decoded = decodeMockJwt(parsed.token)

    if (!decoded || !parsed.user) {
      return { token: null, user: null }
    }

    return {
      token: parsed.token ?? null,
      user: {
        ...parsed.user,
        role: decoded.role,
        permissions: decoded.permissions,
      },
    }
  } catch {
    return { token: null, user: null }
  }
}

export const persistAuthSession = (token: string, user: AuthUser): void => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(
    getAuthStorageKey(),
    JSON.stringify({
      token,
      user,
    }),
  )
}

export const clearAuthSession = (): void => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(getAuthStorageKey())
}
