import type { CalendarView } from './types';

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
}

export function fromDateKey(dateKey: string): Date {
  const [yearText, monthText, dayText] = dateKey.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  return new Date(year, month - 1, day);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isSameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function startOfWeekMonday(date: Date): Date {
  const result = startOfDay(date);
  const dayOfWeek = result.getDay();
  const mondayOffset = (dayOfWeek + 6) % 7;
  result.setDate(result.getDate() - mondayOffset);
  return result;
}

export function addDays(date: Date, amount: number): Date {
  const result = startOfDay(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function addYears(date: Date, amount: number): Date {
  return new Date(date.getFullYear() + amount, date.getMonth(), 1);
}

export function getMonthGridDates(selectedDate: Date): Date[] {
  const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
  const leadingDays = (monthStart.getDay() + 6) % 7;
  const totalCells = Math.ceil((leadingDays + monthEnd.getDate()) / 7) * 7;

  const dates: Date[] = [];
  for (let cellIndex = 0; cellIndex < totalCells; cellIndex += 1) {
    const dayNumber = cellIndex - leadingDays + 1;
    dates.push(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), dayNumber));
  }
  return dates;
}

export function getWeekDates(selectedDate: Date): Date[] {
  const monday = startOfWeekMonday(selectedDate);
  const dates: Date[] = [];
  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    dates.push(addDays(monday, dayIndex));
  }
  return dates;
}

export function getYearMonthDates(selectedDate: Date): Date[] {
  const dates: Date[] = [];
  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    dates.push(new Date(selectedDate.getFullYear(), monthIndex, 1));
  }
  return dates;
}

export function getVisibleDates(selectedDate: Date, view: CalendarView): Date[] {
  if (view === 'Day') {
    return [startOfDay(selectedDate)];
  }
  if (view === 'Week') {
    return getWeekDates(selectedDate);
  }
  if (view === 'Year') {
    return getYearMonthDates(selectedDate);
  }
  return getMonthGridDates(selectedDate);
}

export function moveSelectedDate(selectedDate: Date, view: CalendarView, amount: number): Date {
  if (view === 'Day') {
    return addDays(selectedDate, amount);
  }
  if (view === 'Week') {
    return addDays(selectedDate, amount * 7);
  }
  if (view === 'Year') {
    return new Date(selectedDate.getFullYear() + amount, selectedDate.getMonth(), selectedDate.getDate());
  }
  return new Date(selectedDate.getFullYear(), selectedDate.getMonth() + amount, selectedDate.getDate());
}

export function getMonthLabel(date: Date): string {
  return date.toLocaleDateString('en', { month: 'long', year: 'numeric' });
}

export function getHeaderLabel(selectedDate: Date, view: CalendarView, visibleDates: Date[]): string {
  if (view === 'Year') {
    return String(selectedDate.getFullYear());
  }

  if (view === 'Day') {
    return selectedDate.toLocaleDateString('en', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  if (view === 'Week') {
    const firstDate = visibleDates[0];
    const lastDate = visibleDates[6];
    if (!firstDate || !lastDate) {
      return getMonthLabel(selectedDate);
    }
    const startLabel = firstDate.toLocaleDateString('en', { month: 'short', day: 'numeric' });
    const endLabel = lastDate.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${startLabel} - ${endLabel}`;
  }

  return getMonthLabel(selectedDate);
}

export function getWeekdayNames(): string[] {
  return DAY_NAMES;
}

export function getMiniCalendarDays(miniMonth: Date): Date[] {
  const monthStart = new Date(miniMonth.getFullYear(), miniMonth.getMonth(), 1);
  const monthEnd = new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 0);
  const leadingDays = (monthStart.getDay() + 6) % 7;
  const totalCells = Math.ceil((leadingDays + monthEnd.getDate()) / 7) * 7;

  const days: Date[] = [];
  for (let cellIndex = 0; cellIndex < totalCells; cellIndex += 1) {
    const dayNumber = cellIndex - leadingDays + 1;
    days.push(new Date(miniMonth.getFullYear(), miniMonth.getMonth(), dayNumber));
  }
  return days;
}

export function createEventDraft(dateKey: string): import('./types').EventDraft {
  return {
    id: '',
    title: '',
    subject: '',
    date: dateKey,
    time: '09:00',
    color: '#8a83d2',
    reminders: [],
  };
}
