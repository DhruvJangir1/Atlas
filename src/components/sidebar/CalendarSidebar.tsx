import type { CalendarView } from '../../types';
import { MiniCalendar } from './MiniCalendar';

type CalendarSidebarProps = {
  selectedDate: Date;
  miniMonth: Date;
  onChangeMiniMonth: (date: Date) => void;
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
  onChangeView: (view: CalendarView) => void;
};

type CalendarToggle = {
  id: string;
  color: string;
  name: string;
};

const CALENDAR_TOGGLES: CalendarToggle[] = [
  { id: 'assignments', color: '#e69072', name: 'Assignments' },
  { id: 'classes', color: '#6caa91', name: 'Classes' },
  { id: 'exams', color: '#8a83d2', name: 'Exams' },
];

export function CalendarSidebar({
  selectedDate,
  miniMonth,
  onChangeMiniMonth,
  onSelectDate,
  onCreateEvent,
  onChangeView,
}: CalendarSidebarProps) {
  return (
    <aside className="sidebar">
      <button
        type="button"
        className="create-btn"
        onClick={() => {
          onCreateEvent(selectedDate);
        }}
      >
        <b>+</b>
        <span>Create</span>
      </button>

      <MiniCalendar
        miniMonth={miniMonth}
        selectedDate={selectedDate}
        onChangeMiniMonth={onChangeMiniMonth}
        onSelectDate={(date) => {
          onSelectDate(date);
          onChangeView('Day');
        }}
      />

      <div className="side-label">MY CALENDARS</div>

      {CALENDAR_TOGGLES.map((calendar) => (
        <label className="calendar-toggle" key={calendar.id}>
          <input type="checkbox" defaultChecked style={{ accentColor: calendar.color }} />
          <span>{calendar.name}</span>
        </label>
      ))}

      <div className="side-note">A little planning goes a long way.</div>
    </aside>
  );
}
