import type { EventItem } from './types';
import { toDateKey } from './dateUtils';

function dateKeyOffsetFromToday(dayOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  return toDateKey(date);
}

export const sampleEvents: EventItem[] = [
  {
    id: 'event-1',
    title: 'Physics lab report',
    subject: 'Physics',
    date: dateKeyOffsetFromToday(0),
    time: '15:30',
    color: '#e69072',
    reminders: [
      {
        id: 'reminder-1',
        date: dateKeyOffsetFromToday(0),
        time: '09:00',
      },
    ],
  },
  {
    id: 'event-2',
    title: 'Review chapter 8',
    subject: 'Biology',
    date: dateKeyOffsetFromToday(1),
    time: '10:00',
    color: '#6caa91',
    reminders: [],
  },
  {
    id: 'event-3',
    title: 'Algebra quiz',
    subject: 'Math',
    date: dateKeyOffsetFromToday(3),
    time: '08:30',
    color: '#8a83d2',
    reminders: [],
  },
];
