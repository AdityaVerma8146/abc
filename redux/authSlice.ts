import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

import {
  clearAuthSession,
  createMockJwt,
  getStoredAuthSession,
  persistAuthSession,
  USERS,
} from '../auth/mockAuth'
import type { AuthState, AuthUser } from '../types'

interface LoginPayload {
  username: string
  password: string
}

const initialState: AuthState = {
  token: null,
  user: null,
  error: null,
}

const loadStoredAuth = (): AuthState => {
  const { token, user } = getStoredAuthSession()
  return {
    token,
    user,
    error: null,
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: loadStoredAuth(),
  reducers: {
    login(state, action: PayloadAction<LoginPayload>) {
      const { username, password } = action.payload
      const matchedUser = USERS.find(
        (candidate) =>
          candidate.username.toLowerCase() === username.toLowerCase() &&
          candidate.password === password,
      )

      if (!matchedUser) {
        state.error = 'Invalid credentials. Use the demo account values shown on the screen.'
        state.token = null
        state.user = null
        return
      }

      const token = createMockJwt(matchedUser)
      const user: AuthUser = {
        id: matchedUser.id,
        username: matchedUser.username,
        fullName: matchedUser.fullName,
        role: matchedUser.role,
        permissions: matchedUser.permissions,
      }

      state.token = token
      state.user = user
      state.error = null
      persistAuthSession(token, user)
    },
    logout(state) {
      state.token = null
      state.user = null
      state.error = null
      clearAuthSession()
    },
    clearAuthError(state) {
      state.error = null
    },
  },
})

export const { login, logout, clearAuthError } = authSlice.actions
export default authSlice.reducer
