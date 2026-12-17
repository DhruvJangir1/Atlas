import { addMonths, getMiniCalendarDays, getMonthLabel, isSameDay, toDateKey } from '../../dateUtils';

type MiniCalendarProps = {
  miniMonth: Date;
  selectedDate: Date;
  onChangeMiniMonth: (date: Date) => void;
  onSelectDate: (date: Date) => void;
};

type WeekdayLabel = {
  id: string;
  label: string;
};

const WEEKDAY_LABELS: WeekdayLabel[] = [
  { id: 'monday', label: 'M' },
  { id: 'tuesday', label: 'T' },
  { id: 'wednesday', label: 'W' },
  { id: 'thursday', label: 'T' },
  { id: 'friday', label: 'F' },
  { id: 'saturday', label: 'S' },
  { id: 'sunday', label: 'S' },
];

export function MiniCalendar({
  miniMonth,
  selectedDate,
  onChangeMiniMonth,
  onSelectDate,
}: MiniCalendarProps) {
  const days = getMiniCalendarDays(miniMonth);

  return (
    <section className="mini-calendar">
      <div className="mini-head">
        <b>{getMonthLabel(miniMonth)}</b>
        <span>
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => {
              onChangeMiniMonth(addMonths(miniMonth, -1));
            }}
          >
            {'<'}
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => {
              onChangeMiniMonth(addMonths(miniMonth, 1));
            }}
          >
            {'>'}
          </button>
        </span>
      </div>

      <div className="mini-grid">
        {WEEKDAY_LABELS.map((weekday) => (
          <small key={weekday.id}>{weekday.label}</small>
        ))}

        {days.map((day) => {
          const isOutsideMonth = day.getMonth() !== miniMonth.getMonth();
          const isSelected = isSameDay(day, selectedDate);
          const classNames: string[] = [];
          if (isOutsideMonth) {
            classNames.push('muted');
          }
          if (isSelected) {
            classNames.push('picked');
          }

          return (
            <button
              key={toDateKey(day)}
              type="button"
              className={classNames.join(' ')}
              onClick={() => {
                onSelectDate(day);
                if (isOutsideMonth) {
                  onChangeMiniMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                }
              }}
              aria-label={day.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </section>
  );
}
