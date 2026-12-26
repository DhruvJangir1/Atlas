import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/react';
import type { CalendarView, EventDraft, EventItem } from '../../types';
import { createEventDraft, getVisibleDates, moveSelectedDate, toDateKey } from '../../dateUtils';
import { startSessionKeepAlive, stopSessionKeepAlive } from '../../lib/sessionKeepAlive';
import { createBackendSession, createEvent, fetchOwnEvents } from '../../lib/atlasApi';
import { setSessionTokenProvider } from '../../lib/api';
import { CalendarGrid } from '../grid/CalendarGrid';
import { CalendarHeader } from '../header/CalendarHeader';
import { CalendarSidebar } from '../sidebar/CalendarSidebar';
import { EventModal } from '../modal/EventModal';

type ModalState =
  | { kind: 'closed' }
  | { kind: 'create'; dateKey: string }
  | { kind: 'edit'; event: EventItem };

function getInitialDraft(modalState: ModalState): EventDraft | null {
  if (modalState.kind === 'closed') {
    return null;
  }
  if (modalState.kind === 'create') {
    return createEventDraft(modalState.dateKey);
  }
  return {
    id: modalState.event.id,
    title: modalState.event.title,
    subject: modalState.event.subject,
    date: modalState.event.date,
    time: modalState.event.time,
    color: modalState.event.color,
    reminders: modalState.event.reminders.map((reminder) => ({ ...reminder })),
  };
}

export function CalendarPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<CalendarView>('Month');
  const [miniMonth, setMiniMonth] = useState<Date>(new Date());
  const [modalState, setModalState] = useState<ModalState>({ kind: 'closed' });
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const submissionInFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function syncSession() {
      if (!isLoaded) {
        return;
      }

      if (!isSignedIn) {
        setSessionTokenProvider(null);
        stopSessionKeepAlive();
        setEvents([]);
        setSyncError(null);
        setIsSyncing(false);
        return;
      }

      setIsSyncing(true);
      setSyncError(null);

      try {
        setSessionTokenProvider(() => getToken({ skipCache: true }));
        const token = await getToken({ skipCache: true });

        if (!token) {
          throw new Error('Clerk session token was not available');
        }

        await createBackendSession(token);
        if (cancelled) return;
        startSessionKeepAlive();
        const ownEvents = await fetchOwnEvents();

        if (!cancelled) {
          setEvents(ownEvents);
        }
      } catch (error) {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Unable to sync Atlas session';
          setSyncError(message);
          setEvents([]);
        }
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
        }
      }
    }

    void syncSession();

    const handleSessionExpired = () => {
      setSyncError('Your session expired. Sign in again to continue.');
    };
    window.addEventListener('atlas:session-expired', handleSessionExpired);

    return () => {
      cancelled = true;
      setSessionTokenProvider(null);
      stopSessionKeepAlive();
      window.removeEventListener('atlas:session-expired', handleSessionExpired);
    };
  }, [getToken, isLoaded, isSignedIn]);

  const visibleDates = useMemo(() => {
    return getVisibleDates(selectedDate, view);
  }, [selectedDate, view]);

  const handleMove = (amount: number) => {
    setSelectedDate((currentDate) => {
      const nextDate = moveSelectedDate(currentDate, view, amount);
      setMiniMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
      return nextDate;
    });
  };

  const handleToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setMiniMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    setMiniMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const handleChangeView = (nextView: CalendarView) => {
    setView(nextView);
  };

  const handleCreateEvent = (date: Date) => {
    setModalState({ kind: 'create', dateKey: toDateKey(date) });
  };

  const handleEditEvent = (event: EventItem) => {
    setModalState({ kind: 'edit', event });
  };

  const handleCloseModal = () => {
    setModalState({ kind: 'closed' });
  };

  const handleSaveEvent = async (draft: EventDraft) => {
    if (submissionInFlight.current) return;
    if (!isSignedIn) {
      setSyncError('Sign in to save events.');
      return;
    }

    submissionInFlight.current = true;
    setIsSubmitting(true);

    try {
      // Existing events are edited locally until an update endpoint exists.
      if (draft.id.length > 0) {
        setEvents((currentEvents) =>
          currentEvents.map((event) => {
            if (event.id !== draft.id) return event;
            return {
              id: draft.id,
              title: draft.title,
              subject: draft.subject,
              date: draft.date,
              time: draft.time,
              color: draft.color,
              reminders: draft.reminders.map((reminder) => ({ ...reminder })),
            };
          }),
        );
        setModalState({ kind: 'closed' });
        return;
      }

      setIsSyncing(true);
      setSyncError(null);
      const created = await createEvent(draft);
      setEvents((currentEvents) => [...currentEvents, created]);
      setModalState({ kind: 'closed' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create event';
      setSyncError(message);
    } finally {
      setIsSyncing(false);
      submissionInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDeleteEvent = (eventId: string) => {
    // No delete endpoint in the backend guide yet; delete locally.
    setEvents((currentEvents) => currentEvents.filter((event) => event.id !== eventId));
    setModalState({ kind: 'closed' });
  };

  const handleToggleDarkMode = () => {
    setIsDarkMode((currentValue) => !currentValue);
  };

  const initialDraft = getInitialDraft(modalState);
  const modalKey =
    modalState.kind === 'edit'
      ? `edit-${modalState.event.id}`
      : modalState.kind === 'create'
        ? `create-${modalState.dateKey}`
        : 'closed';

  return (
    <main className={isDarkMode ? 'app-shell dark' : 'app-shell'}>
      <CalendarHeader
        view={view}
        selectedDate={selectedDate}
        visibleDates={visibleDates}
        isDarkMode={isDarkMode}
        syncStatus={isSyncing ? 'Syncing...' : syncError}
        onPrevious={() => {
          handleMove(-1);
        }}
        onNext={() => {
          handleMove(1);
        }}
        onToday={handleToday}
        onChangeView={handleChangeView}
        onToggleDarkMode={handleToggleDarkMode}
      />

      <div className="workspace">
        <CalendarSidebar
          selectedDate={selectedDate}
          miniMonth={miniMonth}
          onChangeMiniMonth={(date) => {
            setMiniMonth(date);
          }}
          onSelectDate={handleSelectDate}
          onCreateEvent={handleCreateEvent}
          onChangeView={handleChangeView}
        />

        <CalendarGrid
          view={view}
          selectedDate={selectedDate}
          visibleDates={visibleDates}
          events={events}
          onSelectDate={handleSelectDate}
          onChangeView={handleChangeView}
          onCreateEvent={handleCreateEvent}
          onEditEvent={handleEditEvent}
        />
      </div>

      {initialDraft ? (
        <EventModal
          key={modalKey}
          initialDraft={initialDraft}
          isEditing={modalState.kind === 'edit'}
          isSubmitting={isSubmitting}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onCancel={handleCloseModal}
        />
      ) : null}
    </main>
  );
}
