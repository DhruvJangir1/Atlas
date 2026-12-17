import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/react';
import type { CalendarView } from '../../types';
import { getHeaderLabel } from '../../dateUtils';
import { DateNavigation } from './DateNavigation';
import { ViewSelector } from './ViewSelector';

type CalendarHeaderProps = {
  view: CalendarView;
  selectedDate: Date;
  visibleDates: Date[];
  isDarkMode: boolean;
  syncStatus?: string | null;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  onChangeView: (view: CalendarView) => void;
  onToggleDarkMode: () => void;
};

export function CalendarHeader({
  view,
  selectedDate,
  visibleDates,
  isDarkMode,
  syncStatus,
  onPrevious,
  onNext,
  onToday,
  onChangeView,
  onToggleDarkMode,
}: CalendarHeaderProps) {
  const label = getHeaderLabel(selectedDate, view, visibleDates);
  const darkModeLabel = isDarkMode ? 'Light mode' : 'Dark mode';

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          *
        </span>
        <span>Atlas</span>
      </div>

      <DateNavigation onPrevious={onPrevious} onNext={onNext} onToday={onToday} />

      <h1>{label}</h1>

      <div className="top-actions">
        {syncStatus ? <span className="sync-status" role="status">{syncStatus}</span> : null}
        <button type="button" className="icon-btn" aria-label="Search (not available in prototype)" title="Search (prototype)">
          Search
        </button>
        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleDarkMode}
          aria-pressed={isDarkMode}
          aria-label={darkModeLabel}
        >
          {darkModeLabel}
        </button>
        <ViewSelector view={view} onChangeView={onChangeView} />
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button type="button" className="auth-btn">Sign in</button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button type="button" className="auth-btn auth-btn-primary">Sign up</button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </div>
    </header>
  );
}
