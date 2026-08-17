# Post Management App

A social media post management dashboard built with React 19, Redux Toolkit, and React Router.
Users can compose posts with platform-specific validation, save them as drafts, and manage
role-based access (admin vs. regular user) across protected routes. A full-screen marketing hero
landing page sits in front of the authenticated app.

## Tech stack

- React 19 + TypeScript
- Redux Toolkit + Reselect (normalized state, memoized selectors)
- React Router v7 (route-level code splitting via `React.lazy`)
- Tailwind CSS (hero landing page only)
- Vite

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build
npm run preview  # preview the production build locally
npm run lint      # run eslint
```

## Project structure
src/
components/ # UI components (composer, draft list, dashboard, admin, hero, etc.)
components/ui/ # Small shared UI primitives (Button, etc.)
redux/ # Store, slices, memoized selectors
utils/ # Cross-cutting helpers (e.g. persistState)
auth/ # Mock auth/session handling
assets/ # Static assets (logo, etc.)

## Routes

| Route        | Access                  | Notes                                   |
|--------------|--------------------------|------------------------------------------|
| `/`          | Public                   | Full-screen hero landing page            |
| `/login`     | Public (redirects if signed in) | Sign in                          |
| `/dashboard` | Authenticated            | Post composer + draft list               |
| `/calendar`  | Authenticated            | Drag-and-drop content calendar           |
| `/admin`     | Authenticated + `admin` role | Admin panel                         |

## Content calendar

**File:** `src/components/CalendarPage.tsx`, `src/utils/calendarDates.ts`

A month-grid view (always 6 full weeks / 42 cells, including the leading/trailing days
from adjacent months) for scheduling drafts:

- **Scheduling data**: `DraftRecord.scheduledDate` (`YYYY-MM-DD | null`) drives which day, if
  any, a draft appears on. `scheduleDraft` / `unscheduleDraft` actions in `postsSlice.ts` set
  and clear it.
- **Drag-and-drop**: drafts are draggable `EventChip`s. Dragging a chip onto a day cell
  schedules (or reschedules) it there; dragging a scheduled chip back onto the "Unscheduled"
  queue panel clears its date. A custom `application/x-draft-id` drag MIME type keeps the
  calendar from reacting to unrelated drags (e.g. the media dropzone in the composer, or a
  file dragged in from the OS).
- **Permissions**: viewers can see the calendar but can't drag — `canWritePosts` (from
  `selectCanWritePosts`) gates whether chips are draggable and whether the grid/queue panels
  even attach drag handlers.
- **Rendering performance**: `EventChip` and `DayCell` are both wrapped in `React.memo`, and
  the grid uses one delegated `dragover`/`drop` handler on the container (reading the target
  day off a `data-date-key` attribute) instead of 42 per-cell closures. `selectDraftsByDate`
  (a memoized Reselect selector) groups scheduled drafts by date once per drafts-array change,
  turning what would otherwise be an O(cells × drafts) re-scan on every render into a single
  O(drafts) pass. The grid itself (`buildMonthGrid`) is recomputed via `useMemo` only when the
  visible month actually changes.

---

## Optimizations

This section documents where and why the codebase is optimized, so future changes don't
accidentally undo them.

### 1. Debounced, scoped localStorage persistence
**Files:** `src/utils/persistState.ts`, `src/redux/store.ts`, `src/redux/postsSlice.ts`

`store.subscribe` no longer serializes the entire Redux state tree on every dispatch (which
previously included in-flight composer text and base64 media on every keystroke). Instead:
- `schedulePersist()` debounces writes by 500ms and skips the write entirely if the
  serialized payload hasn't changed (`persistState.ts`).
- Only `posts.drafts` and `posts.selectedPlatforms` are persisted — composer state and
  volatile status/error flags are intentionally excluded and always start fresh on load
  (`postsSlice.ts` → `loadStateFromStorage`).
- Auth session persistence is handled separately by `src/auth/mockAuth.ts` under its own
  storage key, so it isn't duplicated here.

### 2. Memoized selectors
**File:** `src/redux/selectors.ts`

Derived state (draft lists, validation snapshots, role-based permission checks) is computed
with `createSelector` from Reselect, so components re-render only when the underlying inputs
actually change — not on every store update.

### 3. Normalized entity state
**File:** `src/redux/postsSlice.ts`

Drafts are stored as `{ ids: string[], entities: Record<id, DraftRecord> }` instead of a flat
array, giving O(1) add/delete instead of array scans, and avoiding duplicate draft objects
across the tree.

### 4. Component-level memoization
**Files:** `src/components/PostComposer.tsx`, `src/components/DraftList.tsx`

- `PostComposer` is wrapped in `React.memo` so it doesn't re-render just because a parent
  (e.g. `DashboardPage`) re-rendered for unrelated reasons.
- `DraftList` extracts a memoized `DraftCard` subcomponent plus a `useCallback`'d delete
  handler, so deleting or adding one draft doesn't force every other card to re-render.

### 5. Route-level code splitting
**File:** `src/App.tsx`

`LoginPage`, `DashboardPage`, and `AdminPanel` are loaded via `React.lazy` + `Suspense`
instead of being eagerly bundled into the initial JS payload. Confirmed in the Vite build
output as separate chunks (`AdminPanel-*.js`, `LoginPage-*.js`, `DashboardPage-*.js`).

### 6. Async draft saves
**File:** `src/redux/postsSlice.ts`

`saveDraftToApi` is a `createAsyncThunk`, so the save UX (loading/succeeded/failed) doesn't
block the UI thread on the simulated network delay.

### 7. Test coverage
**Files:** `src/**/__tests__/*`, `src/test-utils/`

44 tests across 6 files using Vitest + React Testing Library:

- `utils/__tests__/calendarDates.test.ts` — grid math (always 42 cells, starts on Sunday,
  local-timezone date-key formatting, "today" detection) across month lengths and boundaries.
- `redux/__tests__/postsSlice.test.ts` / `selectors.test.ts` — reducer behavior for
  schedule/unschedule/add/delete, and memoized-selector output (unscheduled queue, drafts
  grouped by date, permission checks).
- `components/__tests__/CalendarPage.test.tsx` — grid rendering, and drag-and-drop itself:
  jsdom doesn't implement `DataTransfer`, so tests back `dragStart`/`drop` events with a
  minimal get/setData stand-in and assert the resulting schedule change end-to-end (drag onto
  a day → draft appears there; drag back to the queue → draft is unscheduled again), including
  the read-only/viewer-role case where dragging is disabled.
- `components/__tests__/PostComposer.test.tsx` / `DraftList.test.tsx` — validation rules
  (character limits, required media) and draft list interactions (delete, permission gating).

Run with `npm test` (single run), `npm run test:watch`, or `npm run coverage`.
`src/test-utils/renderWithProviders.tsx` wraps components in a fresh, non-persisting Redux
store + `MemoryRouter` per test so tests can't leak state into each other via the real store's
`localStorage` side effect.

### Known trade-offs / not yet optimized

- Media files are still stored as base64 data URLs in Redux state during composition
  (`PostComposer.tsx` → `convertFilesToMediaModels`). This is fine for small images but will
  bloat memory and localStorage with larger or multiple files — worth moving to object URLs
  or a blob store if that becomes a real use case.
- The hero landing page (`HeroSection.tsx`) is not code-split from the root bundle since it's
  the first thing users see at `/`; splitting it further isn't worth it unless it grows.
