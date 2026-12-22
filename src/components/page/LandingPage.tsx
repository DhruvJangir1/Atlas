import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  addDays,
  createEventDraft,
  fromDateKey,
  getHeaderLabel,
  getMiniCalendarDays,
  getMonthGridDates,
  getMonthLabel,
  getVisibleDates,
  moveSelectedDate,
  startOfWeekMonday,
  toDateKey,
} from '../../dateUtils';
import type { CalendarView, EventDraft, EventItem, ModalState } from '../../types';
import { EventModal } from '../modal/EventModal';

type LandingPageProps = {
  onSignIn: () => void;
  onSignUp: () => void;
};

const PREVIEW_VIEWS: CalendarView[] = ['Day', 'Week', 'Month', 'Year'];
const MINI_WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function createPreviewEvents(): EventItem[] {
  const weekStart = startOfWeekMonday(new Date());
  return [
    {
      id: 'preview-physics',
      title: 'Lab report',
      subject: 'Physics',
      date: toDateKey(addDays(weekStart, 0)),
      time: '16:00',
      color: '#bd7359',
      reminders: [],
    },
    {
      id: 'preview-math',
      title: 'Quiz',
      subject: 'Algebra',
      date: toDateKey(addDays(weekStart, 2)),
      time: '09:30',
      color: '#527b91',
      reminders: [],
    },
    {
      id: 'preview-english',
      title: 'Essay',
      subject: 'English',
      date: toDateKey(addDays(weekStart, 4)),
      time: '13:00',
      color: '#80668e',
      reminders: [],
    },
  ];
}

function getInitialDraft(modalState: ModalState): EventDraft | null {
  if (modalState.kind === 'closed') {
    return null;
  }
  if (modalState.kind === 'create') {
    return createEventDraft(modalState.date);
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

function getPreviewId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preview-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatExampleDate(date: Date): string {
  return date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
}

export function LandingPage({ onSignIn, onSignUp }: LandingPageProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [miniMonth, setMiniMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [view, setView] = useState<CalendarView>('Week');
  const [events, setEvents] = useState<EventItem[]>(createPreviewEvents);
  const [modalState, setModalState] = useState<ModalState>({ kind: 'closed' });
  const [customCursorVisible, setCustomCursorVisible] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);

  const exampleDates = useMemo(() => {
    const today = new Date();
    return {
      exam: addDays(today, 9),
      firstReminder: addDays(today, 7),
      secondReminder: addDays(today, 8),
    };
  }, []);

  const visibleDates = useMemo(() => getVisibleDates(selectedDate, view), [selectedDate, view]);
  const miniCalendarDates = useMemo(() => getMiniCalendarDays(miniMonth), [miniMonth]);
  const eventsByDate = useMemo(() => {
    const result = new Map<string, EventItem[]>();
    for (const event of events) {
      const dateEvents = result.get(event.date) ?? [];
      dateEvents.push(event);
      result.set(event.date, dateEvents);
    }
    return result;
  }, [events]);
  const weekDateKeys = useMemo(
    () => new Set(getVisibleDates(selectedDate, 'Week').map((date) => toDateKey(date))),
    [selectedDate],
  );
  const visibleEvents = useMemo(
    () =>
      visibleDates
        .flatMap((date) => eventsByDate.get(toDateKey(date)) ?? [])
        .sort((left, right) => left.time.localeCompare(right.time)),
    [eventsByDate, visibleDates],
  );

  const selectDate = (date: Date) => {
    setSelectedDate(date);
    setMiniMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const moveCalendar = (amount: number) => {
    selectDate(moveSelectedDate(selectedDate, view, amount));
  };

  const handleToday = () => {
    selectDate(new Date());
  };

  const handleMiniMonthMove = (amount: number) => {
    setMiniMonth((currentMonth) => new Date(currentMonth.getFullYear(), currentMonth.getMonth() + amount, 1));
  };

  const openCreateEvent = (date: Date = selectedDate) => {
    setModalState({ kind: 'create', date: toDateKey(date) });
  };

  const handleSaveEvent = (draft: EventDraft) => {
    const savedEvent = {
      ...draft,
      id: draft.id || getPreviewId(),
      reminders: draft.reminders.map((reminder) => ({ ...reminder })),
    };
    setEvents((currentEvents) =>
      draft.id
        ? currentEvents.map((event) => (event.id === draft.id ? savedEvent : event))
        : [...currentEvents, savedEvent],
    );
    setModalState({ kind: 'closed' });
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents((currentEvents) => currentEvents.filter((event) => event.id !== eventId));
    setModalState({ kind: 'closed' });
  };

  const updateCustomCursor = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    cursorRef.current?.style.setProperty('--cursor-x', `${event.clientX - bounds.left}px`);
    cursorRef.current?.style.setProperty('--cursor-y', `${event.clientY - bounds.top}px`);
  };

  const renderEventButton = (event: EventItem) => (
    <button
      type="button"
      className="landing-event-chip"
      key={event.id}
      style={{
        borderColor: event.color,
        backgroundColor: `color-mix(in srgb, ${event.color} 14%, white)`,
      }}
      aria-label={`Edit ${event.title}, ${event.subject}, ${formatLongDate(fromDateKey(event.date))}`}
      onClick={() => {
        setModalState({ kind: 'edit', event });
      }}
    >
      <span className="landing-event-subject">{event.subject || 'Schoolwork'}</span>
      <span className="landing-event-title">{event.title}</span>
    </button>
  );

  const initialDraft = getInitialDraft(modalState);
  const modalKey =
    modalState.kind === 'edit'
      ? `edit-${modalState.event.id}`
      : modalState.kind === 'create'
        ? `create-${modalState.date}`
        : 'closed';

  return (
    <main className="landing-page">
      <header className="landing-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            *
          </span>
          <span>Atlas</span>
        </div>
        <button type="button" className="auth-btn landing-header-signin" onClick={onSignIn}>
          Sign in
        </button>
      </header>

      <section className="landing-hero">
        <div className="landing-intro">
          <h1>Plan your school week before it plans you.</h1>
          <p className="landing-copy">
            Keep assignments and tests in one familiar calendar. Organize events by subject and
            color, then save one or more reminder times beside each event.
          </p>

          <div className="landing-actions">
            <button type="button" className="auth-btn auth-btn-primary landing-cta" onClick={onSignUp}>
              Create account
            </button>
            <button type="button" className="auth-btn landing-cta" onClick={onSignIn}>
              Sign in
            </button>
          </div>
          <p className="landing-hero-facts">
            <span>Four familiar views</span>
            <span>Color by subject</span>
            <span>Multiple reminders per event</span>
          </p>
          <p className="landing-privacy-note">Your schoolwork calendar is private to your account.</p>
        </div>

        <figure
          className={`landing-calendar-preview${customCursorVisible ? ' has-custom-cursor' : ''}`}
          aria-labelledby="landing-preview-heading"
          onPointerEnter={(event) => {
            updateCustomCursor(event);
            if (event.pointerType === 'mouse') {
              setCustomCursorVisible(true);
            }
          }}
          onPointerMove={updateCustomCursor}
          onPointerLeave={() => {
            setCustomCursorVisible(false);
          }}
        >
          <div className="landing-preview-header">
            <div>
              <h2 id="landing-preview-heading">Try the calendar</h2>
              <p>Explore a sample week; changes stay in this preview.</p>
            </div>
          </div>

          <div className="landing-preview-toolbar">
            <h3 aria-live="polite">{getHeaderLabel(selectedDate, view, visibleDates)}</h3>
            <div className="landing-preview-toolbar-actions">
              <button type="button" className="landing-preview-today" onClick={handleToday}>
                Today
              </button>
              <button
                type="button"
                className="landing-preview-nav"
                aria-label={`Previous ${view.toLowerCase()}`}
                onClick={() => moveCalendar(-1)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m10 3-5 5 5 5" />
                </svg>
              </button>
              <button
                type="button"
                className="landing-preview-nav"
                aria-label={`Next ${view.toLowerCase()}`}
                onClick={() => moveCalendar(1)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m6 3 5 5-5 5" />
                </svg>
              </button>
              <button type="button" className="landing-preview-add" onClick={() => openCreateEvent()}>
                Add event
              </button>
            </div>
          </div>

          <div className="landing-preview-views" role="group" aria-label="Calendar views">
            {PREVIEW_VIEWS.map((calendarView) => (
              <button
                key={calendarView}
                type="button"
                className={`landing-preview-view${calendarView === view ? ' is-current' : ''}`}
                aria-pressed={calendarView === view}
                onClick={() => setView(calendarView)}
              >
                {calendarView}
              </button>
            ))}
          </div>

          <div className="landing-preview-canvas">
            <div className={`landing-preview-layout is-${view.toLowerCase()}`}>
              <div className="landing-mini-calendar" role="group" aria-label="Choose a date">
                <div className="landing-mini-calendar-header">
                  <h3>{getMonthLabel(miniMonth)}</h3>
                  <div>
                    <button
                      type="button"
                      className="landing-mini-month-nav"
                      aria-label="Previous month"
                      onClick={() => handleMiniMonthMove(-1)}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m10 3-5 5 5 5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="landing-mini-month-nav"
                      aria-label="Next month"
                      onClick={() => handleMiniMonthMove(1)}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m6 3 5 5-5 5" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="landing-mini-weekdays" aria-hidden="true">
                  {MINI_WEEKDAYS.map((weekday, index) => (
                    <span key={`${weekday}-${index}`}>{weekday}</span>
                  ))}
                </div>
                <div className="landing-mini-month-grid">
                  {miniCalendarDates.map((date) => {
                    const dateKey = toDateKey(date);
                    const isSelected = dateKey === toDateKey(selectedDate);
                    const isInDisplayedMonth = date.getMonth() === miniMonth.getMonth();
                    const hasEvent = (eventsByDate.get(dateKey)?.length ?? 0) > 0;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        className={[
                          isSelected ? 'is-selected' : '',
                          weekDateKeys.has(dateKey) ? 'is-active-week' : '',
                          !isInDisplayedMonth ? 'is-muted' : '',
                          hasEvent ? 'has-event' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-label={formatLongDate(date)}
                        aria-pressed={isSelected}
                        onClick={() => selectDate(date)}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`landing-calendar-body is-${view.toLowerCase()}`}>
                {view === 'Week' ? (
                  <ul className="landing-week-grid" aria-label="Sample school week">
                    {visibleDates.map((date) => {
                      const dateKey = toDateKey(date);
                      const dateEvents = eventsByDate.get(dateKey) ?? [];
                      const isSelected = dateKey === toDateKey(selectedDate);
                      return (
                        <li
                          className={`landing-week-day${isSelected ? ' is-selected' : ''}`}
                          key={dateKey}
                        >
                          <button
                            type="button"
                            className="landing-week-day-header"
                            aria-label={formatLongDate(date)}
                            aria-pressed={isSelected}
                            onClick={() => selectDate(date)}
                          >
                            <span>
                              {date.toLocaleDateString('en', { weekday: 'short' }).toUpperCase()}
                            </span>
                            <strong>{date.getDate()}</strong>
                          </button>
                          <ul className="landing-week-events" aria-label={`Events on ${formatLongDate(date)}`}>
                            {dateEvents.map(renderEventButton)}
                          </ul>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {view === 'Day' ? (
                  <div className="landing-day-view">
                    <h4>{formatLongDate(selectedDate)}</h4>
                    {visibleEvents.length > 0 ? (
                      <ul className="landing-day-events">
                        {visibleEvents.map(renderEventButton)}
                      </ul>
                    ) : (
                      <p className="landing-empty-state">Nothing planned for this day yet.</p>
                    )}
                  </div>
                ) : null}

                {view === 'Month' ? (
                  <div className="landing-month-view">
                    <div className="landing-month-weekdays" aria-hidden="true">
                      {MINI_WEEKDAYS.map((weekday, index) => (
                        <span key={`${weekday}-${index}`}>{weekday}</span>
                      ))}
                    </div>
                    <ul className="landing-month-grid" aria-label="Sample month">
                      {getMonthGridDates(selectedDate).map((date) => {
                        const dateKey = toDateKey(date);
                        const isSelected = dateKey === toDateKey(selectedDate);
                        const isInCurrentMonth = date.getMonth() === selectedDate.getMonth();
                        const dateEvents = eventsByDate.get(dateKey) ?? [];
                        return (
                          <li
                            className={[
                              'landing-month-day',
                              isSelected ? 'is-selected' : '',
                              !isInCurrentMonth ? 'is-muted' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            key={dateKey}
                          >
                            <button
                              type="button"
                              className="landing-month-date"
                              aria-label={formatLongDate(date)}
                              aria-pressed={isSelected}
                              onClick={() => selectDate(date)}
                            >
                              {date.getDate()}
                            </button>
                            <div className="landing-month-events">
                              {dateEvents.slice(0, 2).map(renderEventButton)}
                              {dateEvents.length > 2 ? (
                                <span className="landing-more-events">+{dateEvents.length - 2} more</span>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {view === 'Year' ? (
                  <div className="landing-year-grid" aria-label={`${selectedDate.getFullYear()} calendar`}>
                    {Array.from({ length: 12 }, (_, monthIndex) => {
                      const month = new Date(selectedDate.getFullYear(), monthIndex, 1);
                      const monthDates = getMonthGridDates(month);
                      return (
                        <section className="landing-year-month" key={monthIndex}>
                          <button
                            type="button"
                            className="landing-year-month-title"
                            onClick={() => {
                              selectDate(month);
                              setView('Month');
                            }}
                          >
                            {month.toLocaleDateString('en', { month: 'long' })}
                          </button>
                          <div className="landing-year-month-days">
                            {monthDates.map((date) => {
                              const dateKey = toDateKey(date);
                              const isInMonth = date.getMonth() === monthIndex;
                              const hasEvent = (eventsByDate.get(dateKey)?.length ?? 0) > 0;
                              return (
                                <button
                                  key={dateKey}
                                  type="button"
                                  className={[
                                    'landing-year-day',
                                    isInMonth ? '' : 'is-muted',
                                    hasEvent ? 'has-event' : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                  aria-label={formatLongDate(date)}
                                  onClick={() => {
                                    selectDate(date);
                                    setView('Month');
                                  }}
                                >
                                  {date.getDate()}
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                ) : null}

                {view === 'Week' || view === 'Day' ? (
                  visibleEvents.length > 0 ? (
                    <ul className="landing-preview-agenda" aria-label="Sample event agenda">
                      {visibleEvents.map((event) => (
                        <li className="landing-preview-agenda-item" key={event.id}>
                          <span
                            className="landing-agenda-dot"
                            style={{ backgroundColor: event.color }}
                            aria-hidden="true"
                          />
                          <span className="landing-agenda-day">
                            {fromDateKey(event.date).toLocaleDateString('en', { weekday: 'short' })}
                          </span>
                          <span className="landing-agenda-subject">{event.subject || 'Schoolwork'}</span>
                          <span className="landing-agenda-title">{event.title}</span>
                          <button
                            type="button"
                            className="landing-agenda-edit"
                            aria-label={`Edit ${event.title}`}
                            onClick={() => {
                              setModalState({ kind: 'edit', event });
                            }}
                          >
                            Edit
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="landing-preview-agenda-empty">No sample events in this view yet.</p>
                  )
                ) : null}
              </div>
            </div>
          </div>

          <figcaption className="landing-preview-caption">
            Add, edit, or remove sample events. Nothing here is saved to your account.
          </figcaption>
          <div className="landing-preview-cursor" ref={cursorRef} aria-hidden="true">
            <svg className="landing-cursor-pointer" viewBox="0 0 24 24">
              <path d="M5.5 3.5v15l4.2-3.5 2.8 5.2 2.6-1.4-2.8-5.2 6.1-.4-12.9-9.7Z" />
            </svg>
          </div>
        </figure>
      </section>

      <section className="landing-how" aria-labelledby="landing-how-heading">
        <div className="landing-how-intro">
          <h2 id="landing-how-heading">Schoolwork, with room to see the whole picture.</h2>
          <p>
            Start with the next assignment, then zoom out to understand how the rest of the term is
            shaping up.
          </p>
        </div>

        <ol className="landing-steps">
          <li className="landing-step">
            <span className="landing-step-index" aria-hidden="true">
              1
            </span>
            <div>
              <h3>Bring each deadline into view</h3>
              <p>
                Add a title, subject, color, date, and time so assignments and tests are easy to
                recognize.
              </p>
            </div>
          </li>
          <li className="landing-step">
            <span className="landing-step-index" aria-hidden="true">
              2
            </span>
            <div>
              <h3>Choose how far ahead to look</h3>
              <p>
                Switch between Day, Week, Month, and Year. Today and the mini calendar help you jump
                to a date.
              </p>
            </div>
          </li>
          <li className="landing-step">
            <span className="landing-step-index" aria-hidden="true">
              3
            </span>
            <div>
              <h3>Save the reminder times you choose</h3>
              <p>
                Attach multiple date-and-time reminders to an event. Atlas saves and displays those
                times; it does not send notifications yet.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="landing-scenarios" aria-labelledby="landing-scenarios-heading">
        <div className="landing-section-copy">
          <h2 id="landing-scenarios-heading">When a test moves, your week moves with it.</h2>
          <p>
            Open an event, change its date or time, and see it appear in the new slot beside the
            rest of your schoolwork. The four views and mini calendar stay familiar, so a shifted
            quiz is easy to place.
          </p>
        </div>

        <div
          className="landing-change-card"
          aria-label="Example of moving a quiz from Wednesday to Friday"
        >
          <div className="landing-change-row is-before">
            <span className="landing-change-day">WED</span>
            <div>
              <strong>Algebra quiz</strong>
              <span>9:30 AM · original slot</span>
            </div>
          </div>
          <div className="landing-change-move" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M2 8h11m-4-4 4 4-4 4" />
            </svg>
            <span>Moved to Friday</span>
          </div>
          <div className="landing-change-row is-after">
            <span className="landing-change-day">FRI</span>
            <div>
              <strong>Algebra quiz</strong>
              <span>9:30 AM · new slot</span>
            </div>
          </div>
          <p>Its subject color and reminder times stay attached to the event.</p>
        </div>
      </section>

      <section className="landing-reminders" aria-labelledby="landing-reminders-heading">
        <div className="landing-section-copy">
          <h2 id="landing-reminders-heading">Set the times you want to see before a deadline.</h2>
          <p>
            Every event can carry more than one reminder. Choose a date and time for each one, and
            Atlas lists them beside the event so you can see how much runway you have.
          </p>
        </div>

        <div className="landing-reminder-example" aria-label="Example event with two saved reminders">
          <div className="landing-reminder-event">
            <span className="landing-reminder-swatch" aria-hidden="true" />
            <div>
              <strong>Chemistry final</strong>
              <span>{formatExampleDate(exampleDates.exam)} · 10:00 AM · Chemistry</span>
            </div>
          </div>
          <ul className="landing-reminder-rows" aria-label="Saved reminders">
            <li>
              <span className="landing-reminder-label">First look</span>
              <span className="landing-reminder-time">
                {formatExampleDate(exampleDates.firstReminder)} · 18:00
              </span>
            </li>
            <li>
              <span className="landing-reminder-label">Day before</span>
              <span className="landing-reminder-time">
                {formatExampleDate(exampleDates.secondReminder)} · 08:30
              </span>
            </li>
          </ul>
          <p>Reminders are stored and displayed. Atlas does not send notifications yet.</p>
        </div>
      </section>

      <section className="landing-faq" aria-labelledby="landing-faq-heading">
        <div className="landing-faq-inner">
          <div className="landing-faq-intro">
            <h2 id="landing-faq-heading">Good to know</h2>
            <p>Plain answers about how Atlas handles your schedule and your data.</p>
          </div>
          <div className="landing-faq-list">
            <details className="landing-faq-item">
              <summary>
                <span>Will Atlas notify me before a test?</span>
                <svg className="landing-faq-icon" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </summary>
              <p className="landing-faq-answer">
                Not yet. Reminder times are stored and shown beside the event. Notification
                delivery is not part of this version.
              </p>
            </details>
            <details className="landing-faq-item">
              <summary>
                <span>Do I need to learn a new calendar?</span>
                <svg className="landing-faq-icon" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </summary>
              <p className="landing-faq-answer">
                No. Atlas uses Day, Week, Month, and Year views, a mini calendar for jumping to a
                date, and arrows that step by the view you are in.
              </p>
            </details>
            <details className="landing-faq-item">
              <summary>
                <span>Who can see my events?</span>
                <svg className="landing-faq-icon" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </summary>
              <p className="landing-faq-answer">
                Events and reminders are tied to your account and protected by Supabase row-level
                access. Supabase does not store your password.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="landing-closing" aria-labelledby="landing-closing-heading">
        <div>
          <h2 id="landing-closing-heading">Make space for what’s next.</h2>
          <p>Bring your upcoming schoolwork into one clear view.</p>
        </div>
        <div className="landing-actions">
          <button type="button" className="auth-btn auth-btn-primary landing-cta" onClick={onSignUp}>
            Create account
          </button>
          <button type="button" className="auth-btn landing-cta" onClick={onSignIn}>
            Sign in
          </button>
        </div>
      </section>

      {initialDraft ? (
        <EventModal
          key={modalKey}
          initialDraft={initialDraft}
          isEditing={modalState.kind === 'edit'}
          isSubmitting={false}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onCancel={() => {
            setModalState({ kind: 'closed' });
          }}
        />
      ) : null}
    </main>
  );
}
