import type { EventItem } from '../../types';
import { isSameDay, toDateKey } from '../../dateUtils';
import { EventChip } from './EventChip';

type CalendarCellProps = {
  date: Date;
  selectedDate: Date;
  today: Date;
  view: 'Day' | 'Week' | 'Month';
  events: EventItem[];
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
  onEditEvent: (event: EventItem) => void;
};

export function CalendarCell({
  date,
  selectedDate,
  today,
  view,
  events,
  onSelectDate,
  onCreateEvent,
  onEditEvent,
}: CalendarCellProps) {
  const isCurrentMonth = date.getMonth() === selectedDate.getMonth();
  const isToday = isSameDay(date, today);
  const isSelected = isSameDay(date, selectedDate);
  const dayKey = toDateKey(date);

  const classNames = ['day-cell'];
  if (view === 'Month' && !isCurrentMonth) {
    classNames.push('outside');
  }
  if (isToday) {
    classNames.push('is-today');
  }
  if (isSelected) {
    classNames.push('is-selected');
  }

  return (
    <div
      className={classNames.join(' ')}
      onClick={() => {
        onSelectDate(date);
        onCreateEvent(date);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(keyEvent) => {
        if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
          keyEvent.preventDefault();
          onSelectDate(date);
          onCreateEvent(date);
        }
      }}
    >
      <div className="cell-date">
        <span className={isToday ? 'today-number' : ''}>{date.getDate()}</span>
        {view === 'Day' ? <small>{date.toLocaleDateString('en', { weekday: 'long' })}</small> : null}
      </div>

      {events
        .filter((event) => event.date === dayKey)
        .map((event) => (
          <EventChip
            key={event.id}
            event={event}
            onClick={() => {
              onEditEvent(event);
            }}
          />
        ))}
    </div>
  );
}
