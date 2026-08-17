import { memo, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { deleteDraft } from '../redux/postsSlice'
import { selectAllDrafts, selectCanDeleteDrafts, selectMultiPlatformDrafts } from '../redux/selectors'
import type { AppDispatch, RootState } from '../redux/store'
import type { DraftRecord } from '../types'

interface DraftCardProps {
  draft: DraftRecord
  canDelete: boolean
  onDelete: (id: string) => void
}

// Memoized so that deleting/adding one draft (or toggling canDelete)
// doesn't force every *other* draft card in the list to re-render.
const DraftCard = memo(function DraftCard({ draft, canDelete, onDelete }: DraftCardProps) {
  return (
    <article className="draft-card">
      <div className="draft-card-top">
        <span className="draft-platforms">{draft.platforms.join(' • ')}</span>
        <button
          type="button"
          className="danger-button"
          disabled={!canDelete}
          onClick={() => onDelete(draft.id)}
        >
          Delete
        </button>
      </div>

      <p>{draft.content}</p>

      <div className="draft-meta">
        <span>
          Media: {draft.mediaFiles?.length ? `${draft.mediaFiles.length} asset(s)` : 'Not attached'}
        </span>
        <span>{new Date(draft.updatedAt || draft.createdAt).toLocaleString()}</span>
      </div>
    </article>
  )
})

export function DraftList() {
  const dispatch = useDispatch<AppDispatch>()
  const drafts = useSelector((state: RootState) => selectAllDrafts(state))
  const multiPlatformDrafts = useSelector((state: RootState) => selectMultiPlatformDrafts(state))
  const canDeleteDrafts = useSelector((state: RootState) => selectCanDeleteDrafts(state))

  // useCallback keeps this reference stable across renders so the
  // memoized DraftCard below can actually skip re-rendering — passing
  // a fresh inline function on every render would defeat memo().
  const handleDelete = useCallback(
    (draftId: string) => {
      dispatch(deleteDraft(draftId))
    },
    [dispatch],
  )

  return (
    <section className="panel draft-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Draft Queue</p>
          <h2>Saved drafts</h2>
        </div>
        <span className="pill">{drafts.length} total</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <strong>{drafts.length}</strong>
          <span>Drafts</span>
        </div>
        <div className="stat-card">
          <strong>{multiPlatformDrafts.length}</strong>
          <span>Multi-platform</span>
        </div>
      </div>

      {drafts.length === 0 ? (
        <div className="empty-state">
          <p>No drafts yet. Compose a post and save it to preview the workflow.</p>
        </div>
      ) : (
        <div className="draft-list">
          {drafts.map((draft) => (
            <DraftCard key={draft.id} draft={draft} canDelete={canDeleteDrafts} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </section>
  )
}
