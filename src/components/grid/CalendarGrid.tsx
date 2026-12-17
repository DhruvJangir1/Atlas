import type { CalendarView, EventItem } from '../../types';
import { fromDateKey, toDateKey } from '../../dateUtils';
import { CalendarCell } from './CalendarCell';

type CalendarGridProps = {
  view: CalendarView;
  selectedDate: Date;
  visibleDates: Date[];
  events: EventItem[];
  onSelectDate: (date: Date) => void;
  onChangeView: (view: CalendarView) => void;
  onCreateEvent: (date: Date) => void;
  onEditEvent: (event: EventItem) => void;
};

type WeekdayHeader = {
  id: string;
  label: string;
};

const WEEKDAY_HEADERS: WeekdayHeader[] = [
  { id: 'mon', label: 'MON' },
  { id: 'tue', label: 'TUE' },
  { id: 'wed', label: 'WED' },
  { id: 'thu', label: 'THU' },
  { id: 'fri', label: 'FRI' },
  { id: 'sat', label: 'SAT' },
  { id: 'sun', label: 'SUN' },
];

function getEventsForMonth(events: EventItem[], monthDate: Date): EventItem[] {
  return events.filter((event) => {
    const eventDate = fromDateKey(event.date);
    return (
      eventDate.getMonth() === monthDate.getMonth() &&
      eventDate.getFullYear() === monthDate.getFullYear()
    );
  });
}

export function CalendarGrid({
  view,
  selectedDate,
  visibleDates,
  events,
  onSelectDate,
  onChangeView,
  onCreateEvent,
  onEditEvent,
}: CalendarGridProps) {
  const today = new Date();
  const hasWeekdayHeader = view === 'Week' || view === 'Month';

  if (view === 'Year') {
    return (
      <section className="calendar-area">
        <div className="calendar-grid year-grid">
          {visibleDates.map((monthDate) => {
            const monthEvents = getEventsForMonth(events, monthDate);
            const isCurrentMonth =
              monthDate.getMonth() === today.getMonth() && monthDate.getFullYear() === today.getFullYear();

            return (
              <button
                key={toDateKey(monthDate)}
                type="button"
                className={`year-month-cell ${isCurrentMonth ? 'is-today-month' : ''}`}
                onClick={() => {
                  onSelectDate(monthDate);
                  onChangeView('Month');
                }}
              >
                <div className="year-month-title">
                  <span>{monthDate.toLocaleDateString('en', { month: 'long' })}</span>
                  <small>{monthEvents.length > 0 ? `${monthEvents.length} events` : 'No events'}</small>
                </div>
                <div className="year-dots">
                  {monthEvents.slice(0, 4).map((event) => (
                    <i key={event.id} style={{ background: event.color }} title={event.title} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="calendar-area">
      <div className={`calendar-grid ${view.toLowerCase()}`}>
        {hasWeekdayHeader
          ? WEEKDAY_HEADERS.map((weekday) => (
              <div className="weekday" key={weekday.id}>
                {weekday.label}
              </div>
            ))
          : null}

        {visibleDates.map((date) => (
          <CalendarCell
            key={toDateKey(date)}
            date={date}
            selectedDate={selectedDate}
            today={today}
            view={view}
            events={events}
            onSelectDate={onSelectDate}
            onCreateEvent={onCreateEvent}
            onEditEvent={onEditEvent}
          />
        ))}
      </div>
    </section>
  );
}
