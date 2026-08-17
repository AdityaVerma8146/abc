import { useEffect, useState, type FormEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, useNavigate } from 'react-router-dom'

import { clearAuthError, login } from '../redux/authSlice'
import { selectAuthError, selectCurrentUser } from '../redux/selectors'
import type { AppDispatch, RootState } from '../redux/store'

const DEMO_CREDENTIALS = [
  { username: 'admin', password: 'admin123', role: 'Admin' },
  { username: 'editor', password: 'editor123', role: 'Editor' },
  { username: 'viewer', password: 'viewer123', role: 'Viewer' },
]

export function LoginPage() {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const currentUser = useSelector((state: RootState) => selectCurrentUser(state))
  const authError = useSelector((state: RootState) => selectAuthError(state))
  const [form, setForm] = useState({ username: 'admin', password: 'admin123' })

  useEffect(() => {
    if (currentUser) {
      navigate('/dashboard', { replace: true })
    }
  }, [currentUser, navigate])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    dispatch(login(form))
  }

  if (currentUser) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <section className="auth-layout">
      <div className="panel auth-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Authentication</p>
            <h2>Sign in with a demo JWT account</h2>
          </div>
        </div>

        <p className="auth-description">
          The app uses a mock JWT issued on login. The token is stored in localStorage and decoded
          on every route change to determine the active role and permissions.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="auth-input"
            value={form.username}
            onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
          />

          <label className="field-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="auth-input"
            value={form.password}
            onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
          />

          {authError ? <div className="feedback error">{authError}</div> : null}

          <button type="submit" className="primary-button auth-submit-button">
            Sign in securely
          </button>
        </form>

        <div className="credential-list">
          <p>Demo accounts:</p>
          <ul>
            {DEMO_CREDENTIALS.map((credential) => (
              <li key={credential.username}>
                <strong>{credential.role}</strong> — {credential.username}/{credential.password}
              </li>
            ))}
          </ul>
        </div>

        <button type="button" className="ghost-button" onClick={() => dispatch(clearAuthError())}>
          Clear message
        </button>
      </div>
    </section>
  )
}
