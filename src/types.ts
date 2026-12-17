export type Reminder = {
  id: string;
  date: string;
  time: string;
};

export type EventItem = {
  id: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  color: string;
  reminders: Reminder[];
};

export type CalendarView = 'Day' | 'Week' | 'Month' | 'Year';

export type ModalState =
  | { kind: 'closed' }
  | { kind: 'create'; date: string }
  | { kind: 'edit'; event: EventItem };

export type EventDraft = {
  id: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  color: string;
  reminders: Reminder[];
};
