import type { ReactNode } from 'react'
import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

import type { Role } from '../types'
import { selectCurrentRole, selectCurrentUser } from '../redux/selectors'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const user = useSelector(selectCurrentUser)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

interface RoleProtectedRouteProps extends ProtectedRouteProps {
  allowedRoles: Role[]
}

export function RoleProtectedRoute({ children, allowedRoles }: RoleProtectedRouteProps) {
  const user = useSelector(selectCurrentUser)
  const role = useSelector(selectCurrentRole)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(role)) {
    return (
      <section className="panel access-denied">
        <p className="eyebrow">Access denied</p>
        <h2>You do not have permission to open this route.</h2>
        <p>
          Your active role is <strong>{role}</strong>, but this area requires one of the following
          roles: {allowedRoles.join(', ')}.
        </p>
      </section>
    )
  }

  return children
}
