import { NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'

import { DraftList } from './DraftList'
import { PostComposer } from './PostComposer'
import { selectCurrentRole, selectCurrentUser } from '../redux/selectors'
import type { RootState } from '../redux/store'

export function DashboardPage() {
  const currentUser = useSelector((state: RootState) => selectCurrentUser(state))
  const role = useSelector((state: RootState) => selectCurrentRole(state))

  return (
    <div className="dashboard-content">
      <nav className="role-nav">
        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
          Dashboard
        </NavLink>
        <NavLink to="/calendar" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
          Calendar
        </NavLink>
        {role === 'admin' ? (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Admin area
          </NavLink>
        ) : null}
      </nav>

      <div className="dashboard-grid">
        <div className="panel profile-summary">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Session</p>
              <h2>{currentUser?.fullName}</h2>
            </div>
            <span className="pill role-pill">{role}</span>
          </div>

          <p className="session-copy">
            Logged in as <strong>{currentUser?.username}</strong> with the <strong>{role}</strong>{' '}
            role. The JWT payload is decoded in the app to drive navigation and authorized UI.
          </p>
        </div>

        <PostComposer />
        <DraftList />
      </div>
    </div>
  )
}
