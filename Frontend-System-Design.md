# Atlas Frontend System Design (Current)

## 1. Overview

Atlas is a React + TypeScript calendar UI for students. The frontend includes:
- a public landing page with an interactive local-preview calendar,
- Clerk-based sign-in/sign-up screens,
- an authenticated calendar workspace that syncs with the Atlas backend.

The landing preview is local-only. The authenticated workspace reads/creates data through the backend API.

## 2. Tech stack

- React 19 + TypeScript
- Vite
- `@clerk/react` for authentication UI/session state
- Plain CSS (`src/index.css`, `src/App.css`)
- Local React state (`useState`, `useMemo`, `useEffect`)

## 3. App structure / routes-by-state

There is no client-side router library. `src/App.tsx` switches views by auth/state:
- signed out + landing: `LandingPage`
- signed out + sign in/up: `SignInPage` (Clerk components)
- signed in: `AuthGuard` wraps `CalendarPage`

`src/main.tsx` mounts the app inside `ClerkProvider` using `VITE_CLERK_PUBLISHABLE_KEY`.

## 4. Main component structure

```text
App
├── LandingPage (signed out)
│   └── EventModal (local preview create/edit/delete)
├── SignInPage (signed out)
└── AuthGuard (signed in)
    └── CalendarPage
        ├── CalendarHeader
        │   ├── DateNavigation
        │   └── ViewSelector (Day | Week | Month | Year)
        ├── CalendarSidebar
        │   └── MiniCalendar
        ├── CalendarGrid
        │   └── CalendarCell
        │       └── EventChip
        └── EventModal
            ├── EventFields
            └── ReminderList
                └── ReminderRow
```

## 5. Responsibilities

- `App.tsx`: top-level auth-gated view selection.
- `LandingPage.tsx`: marketing content + interactive sample calendar preview. Preview changes are local only and not saved.
- `SignInPage.tsx`: Clerk `<SignIn />` / `<SignUp />` screens and Atlas-branded auth layout.
- `AuthGuard.tsx`: blocks calendar UI until Clerk auth is loaded/signed in.
- `CalendarPage.tsx`: owns calendar state and backend sync (session bootstrap, fetch events, create event).
- `CalendarHeader.tsx`: branding, date navigation, view selection, dark mode toggle, sync status, Clerk user controls.
- `DateNavigation.tsx` / `ViewSelector.tsx`: move by active view unit and switch Day/Week/Month/Year.
- `CalendarSidebar.tsx` / `MiniCalendar.tsx`: date jumping and create-event entry point.
- `CalendarGrid.tsx` / `CalendarCell.tsx` / `EventChip.tsx`: render visible dates and events.
- `EventModal.tsx` + `EventFields` + `ReminderList/Row`: event draft editing UI (title/subject/date/time/color/reminders).

## 6. Data model (frontend)

Defined in `src/types.ts`:

```ts
type Reminder = { id: string; date: string; time: string }
type EventItem = {
  id: string; title: string; subject: string;
  date: string; time: string; color: string; reminders: Reminder[]
}
type CalendarView = 'Day' | 'Week' | 'Month' | 'Year'
```

`src/lib/atlasApi.ts` maps backend records to this UI shape:
- backend `event_title` -> `title`
- backend `active_time` (ISO) -> local `date` + `time`
- backend `reminder_due` (ISO) -> local `date` + `time`

## 7. State and backend sync flow

`CalendarPage` owns main state: `events`, `selectedDate`, `view`, `miniMonth`, `modalState`, `isDarkMode`, `syncError`, `isSyncing`.

On signed-in load:
1. Get Clerk token via `useAuth().getToken({ skipCache: true })` and register the token provider with `setSessionTokenProvider` (`src/lib/api.ts`).
2. `POST /api/auth/session` (`src/lib/atlasApi.ts`) to establish backend access and refresh cookies; store `accessExpiresAt` via `setAccessExpiresAt`.
3. Start `sessionKeepAlive` (`src/lib/sessionKeepAlive.ts`), which refreshes pre-emptively before access expiry and on visible-tab wake, calling `refreshBackendSession()` -> `POST /api/auth/refresh` with `{ sessionToken }` from the provider, and falling back to refresh once on session-related 401s.
4. `GET /api/events` to load the user's events/reminders.
5. Store mapped events in local state. On sign-out or unmount, clear the provider and stop keep-alive.

On create:
1. Modal builds an `EventDraft`.
2. `createEvent()` POSTs to `/api/events` (ISO timestamps).
3. Returned event is mapped and appended to state.

On edit/delete:
- Current UI supports editing/deleting in the modal, but **only local state is updated**.
- Backend update/delete endpoints are not implemented yet (see comments in `CalendarPage.tsx`).

## 8. View behavior

- **Day:** 1 day; prev/next moves 1 day.
- **Week:** Monday–Sunday; prev/next moves 7 days.
- **Month:** month grid including adjacent-month days; prev/next moves 1 month.
- **Year:** 12 month tiles; prev/next moves 1 year.
- **Today:** jumps to current date.
- Mini calendar selects a date and keeps month context.

Date math/utilities live in `src/dateUtils.ts`.

## 9. Styling / UX notes

- `src/App.css` contains most component styling (calendar, landing, auth, modal, dark mode, responsive rules).
- Dark mode is toggled in the calendar workspace (`dark` class on app shell).
- The layout is responsive for smaller screens (header/sidebar/grid/modal adaptations).

## 10. Current limitations (frontend)

- No frontend router; navigation is state-driven.
- Authenticated event edit/delete is not persisted to backend.
- Reminders are captured/displayed but no notification delivery exists.
- `sampleData.ts` exists but the authenticated calendar currently loads from backend (landing page uses its own local preview data).
- Search/profile-adjacent controls are limited/prototype-level except real Clerk account button.
- No automated frontend tests.