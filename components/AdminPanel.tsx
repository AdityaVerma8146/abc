import { useSelector } from 'react-redux'

import { selectAllDrafts, selectCurrentRole, selectCurrentUser, selectStatus } from '../redux/selectors'
import type { RootState } from '../redux/store'

export function AdminPanel() {
  const currentUser = useSelector((state: RootState) => selectCurrentUser(state))
  const role = useSelector((state: RootState) => selectCurrentRole(state))
  const drafts = useSelector((state: RootState) => selectAllDrafts(state))
  const status = useSelector((state: RootState) => selectStatus(state))

  return (
    <section className="panel admin-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Admin controls</p>
          <h2>Role and policy summary</h2>
        </div>
        <span className="pill">{role.toUpperCase()}</span>
      </div>

      <div className="stats-grid admin-stats">
        <div className="stat-card">
          <strong>{currentUser?.fullName}</strong>
          <span>Current operator</span>
        </div>
        <div className="stat-card">
          <strong>{drafts.length}</strong>
          <span>Saved drafts</span>
        </div>
        <div className="stat-card">
          <strong>{status}</strong>
          <span>Redux status</span>
        </div>
        <div className="stat-card">
          <strong>{currentUser?.permissions?.length ?? 0}</strong>
          <span>Assigned permissions</span>
        </div>
      </div>

      <div className="admin-policy-list">
        <p>JWT claims exposed to the app:</p>
        <ul>
          <li>Subject: {currentUser?.id}</li>
          <li>Username: {currentUser?.username}</li>
          <li>Role: {role}</li>
          <li>Permissions: {currentUser?.permissions?.join(', ')}</li>
        </ul>
      </div>
    </section>
  )
}
