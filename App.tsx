import { Suspense, lazy } from 'react'
import { Provider, useDispatch, useSelector } from 'react-redux'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { ProtectedRoute, RoleProtectedRoute } from './components/ProtectedRoute'
import { logout } from './redux/authSlice'
import { selectCurrentRole, selectCurrentUser, selectStatus } from './redux/selectors'
import { store, type AppDispatch, type RootState } from './redux/store'
import './App.css'

// Route-level code splitting: each page ships in its own chunk and is
// only fetched when the user actually navigates to it, instead of all
// three being bundled into the initial page load.
const LoginPage = lazy(() => import('./components/LoginPage').then((m) => ({ default: m.LoginPage })))
const DashboardPage = lazy(() =>
  import('./components/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })))
const CalendarPage = lazy(() =>
  import('./components/CalendarPage').then((m) => ({ default: m.CalendarPage })),
)

function RouteFallback() {
  return (
    <div className="panel" aria-busy="true">
      <p>Loading…</p>
    </div>
  )
}

function AppContent() {
  const dispatch = useDispatch<AppDispatch>()
  const status = useSelector((state: RootState) => selectStatus(state))
  const currentUser = useSelector((state: RootState) => selectCurrentUser(state))
  const role = useSelector((state: RootState) => selectCurrentRole(state))

  return (
    <div className="app-shell">
      <header className="hero-banner">
        <div>
          <p className="eyebrow">Social media operations</p>
          <h1>Post Management System</h1>
          <p className="subtitle">
            Compose, validate, and manage social publishing drafts with normalized Redux state,
            stateless JWT-style session handling, and role-aware route protection.
          </p>
        </div>

        <div className="hero-actions">
          <div className="status-badge">State: {status}</div>
          {currentUser ? (
            <div className="user-auth-strip">
              <span className="pill role-pill">{role}</span>
              <button type="button" className="ghost-button" onClick={() => dispatch(logout())}>
                Log out
              </button>
            </div>
          ) : (
            <a href="/login" className="ghost-button nav-anchor">
              Sign in
            </a>
          )}
        </div>
      </header>

      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to={currentUser ? '/dashboard' : '/login'} replace />} />
          <Route path="/login" element={currentUser ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleProtectedRoute allowedRoles={['admin'] as const}>
                <AdminPanel />
              </RoleProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute>
                <CalendarPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to={currentUser ? '/dashboard' : '/login'} replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </Provider>
  )
}
