import type { EventDraft, EventItem, Reminder } from '../types';
import { apiRequest, clearAccessExpiresAt, setAccessExpiresAt } from './api';

interface ApiReminder {
  id: string;
  event_id: string;
  created_by: string;
  reminder_due: string;
  created_at: string;
  subject: string;
  event_title: string;
}

interface ApiEvent {
  id: string;
  created_by: string;
  subject: string;
  color: string;
  created_at: string;
  active_time: string;
  event_title: string;
  reminders?: ApiReminder[];
}

interface OwnDataResponse {
  user: {
    id: string;
    clerk_id: string;
    email: string;
  };
  events: ApiEvent[];
  reminders: ApiReminder[];
}

interface SessionResponse {
  user: {
    id: string;
    clerk_id: string;
    email: string;
  };
  accessExpiresAt: string | null;
  refreshExpiresAt: string;
}

interface CreateEventResponse {
  event: ApiEvent;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toLocalDateKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toLocalTime(value: string): string {
  const date = new Date(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoString(dateKey: string, time: string): string {
  return new Date(`${dateKey}T${time}`).toISOString();
}

function mapReminder(reminder: ApiReminder): Reminder {
  return {
    id: reminder.id,
    date: toLocalDateKey(reminder.reminder_due),
    time: toLocalTime(reminder.reminder_due),
  };
}

function mapEvent(event: ApiEvent): EventItem {
  return {
    id: event.id,
    title: event.event_title,
    subject: event.subject,
    date: toLocalDateKey(event.active_time),
    time: toLocalTime(event.active_time),
    color: event.color,
    reminders: (event.reminders ?? []).map(mapReminder),
  };
}

export async function createBackendSession(sessionToken: string): Promise<void> {
  const response = await apiRequest<SessionResponse>('/api/auth/session', {
    method: 'POST',
    body: JSON.stringify({ sessionToken }),
  });
  setAccessExpiresAt(response.accessExpiresAt);
}

export async function fetchOwnEvents(): Promise<EventItem[]> {
  const data = await apiRequest<OwnDataResponse>('/api/events');
  return data.events.map(mapEvent);
}

export async function createEvent(draft: EventDraft): Promise<EventItem> {
  const data = await apiRequest<CreateEventResponse>('/api/events', {
    method: 'POST',
    body: JSON.stringify({
      subject: draft.subject,
      eventTitle: draft.title,
      activeTime: toIsoString(draft.date, draft.time),
      color: draft.color,
      reminders: draft.reminders.map((reminder) => ({
        reminderDue: toIsoString(reminder.date, reminder.time),
      })),
    }),
  });

  return mapEvent(data.event);
}

export async function logoutBackendSession(): Promise<void> {
  try {
    await apiRequest<{ signedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  } finally {
    clearAccessExpiresAt();
  }
}
