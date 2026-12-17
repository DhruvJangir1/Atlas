import { db } from '../prisma/db';
import { HttpError } from '../lib/httpError';
import type {
  AtlasEvent,
  AtlasEventWithReminders,
  AtlasReminder,
  AtlasUser,
  OwnData,
} from '../lib/types';

export interface CreateReminderInput {
  reminderDue: string;
}

export interface CreateEventInput {
  subject: string;
  eventTitle: string;
  activeTime: string;
  color?: string;
  reminders: CreateReminderInput[];
}

type EventRow = {
  id: string;
  createdBy: string;
  subject: string;
  color: string;
  createdAt: Date;
  activeTime: Date;
  eventTitle: string;
};

type ReminderRow = {
  id: string;
  eventId: string;
  createdBy: string;
  reminderDue: Date;
  createdAt: Date;
  subject: string;
  eventTitle: string;
};

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, `${label} must be an object`);
  }

  return value as Record<string, unknown>;
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, `${field} is required`);
  }

  return value.trim();
}

function requireTimestamp(value: unknown, field: string): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `${field} must be a valid ISO timestamp`);
  }

  return new Date(value).toISOString();
}

export function parseCreateEventInput(body: unknown): CreateEventInput {
  const input = asRecord(body, 'Request body');
  const remindersValue = input.reminders ?? [];

  if (!Array.isArray(remindersValue)) {
    throw new HttpError(400, 'reminders must be an array');
  }

  return {
    subject: requireText(input.subject, 'subject'),
    eventTitle: requireText(input.eventTitle ?? input.event_title, 'eventTitle'),
    activeTime: requireTimestamp(input.activeTime ?? input.active_time, 'activeTime'),
    ...(typeof input.color === 'string' && input.color.trim().length > 0
      ? { color: input.color.trim() }
      : {}),
    reminders: remindersValue.map((reminder, index) => {
      const reminderInput = asRecord(reminder, `reminders[${index}]`);

      return {
        reminderDue: requireTimestamp(
          reminderInput.reminderDue ?? reminderInput.reminder_due,
          `reminders[${index}].reminderDue`,
        ),
      };
    }),
  };
}

function toAtlasEvent(row: EventRow): AtlasEvent {
  return {
    id: row.id,
    created_by: row.createdBy,
    subject: row.subject,
    color: row.color,
    created_at: row.createdAt.toISOString(),
    active_time: row.activeTime.toISOString(),
    event_title: row.eventTitle,
  };
}

function toAtlasReminder(row: ReminderRow): AtlasReminder {
  return {
    id: row.id,
    event_id: row.eventId,
    created_by: row.createdBy,
    reminder_due: row.reminderDue.toISOString(),
    created_at: row.createdAt.toISOString(),
    subject: row.subject,
    event_title: row.eventTitle,
  };
}

export async function createEventForUser(
  userId: string,
  input: CreateEventInput,
): Promise<AtlasEventWithReminders> {
  try {
    return await db.transaction(async (tx) => {
      const event = await tx.orm.public.Events.create({
        createdBy: userId,
        subject: input.subject,
        eventTitle: input.eventTitle,
        activeTime: new Date(input.activeTime),
        ...(input.color ? { color: input.color } : {}),
      });

      const reminders: AtlasReminder[] = [];

      for (const reminder of input.reminders) {
        const created = await tx.orm.public.Reminders.create({
          eventId: event.id,
          createdBy: userId,
          reminderDue: new Date(reminder.reminderDue),
          // DB trigger also syncs these from the event; provided to satisfy contract fields.
          subject: event.subject,
          eventTitle: event.eventTitle,
          createdAt: event.createdAt,
        });
        reminders.push(toAtlasReminder(created as ReminderRow));
      }

      return {
        ...toAtlasEvent(event as EventRow),
        reminders,
      };
    });
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, 'Unable to create event', message);
  }
}

export async function viewOwnData(user: AtlasUser): Promise<OwnData> {
  try {
    const [events, reminders] = await Promise.all([
      db.orm.public.Events
        .where({ createdBy: user.id })
        .orderBy((e) => e.activeTime.asc())
        .all(),
      db.orm.public.Reminders
        .where({ createdBy: user.id })
        .orderBy((r) => r.reminderDue.asc())
        .all(),
    ]);

    const remindersByEvent = new Map<string, AtlasReminder[]>();

    for (const reminder of reminders as ReminderRow[]) {
      const mapped = toAtlasReminder(reminder);
      const eventReminders = remindersByEvent.get(mapped.event_id) ?? [];
      eventReminders.push(mapped);
      remindersByEvent.set(mapped.event_id, eventReminders);
    }

    return {
      user,
      events: (events as EventRow[]).map((event) => ({
        ...toAtlasEvent(event),
        reminders: remindersByEvent.get(event.id) ?? [],
      })),
      reminders: (reminders as ReminderRow[]).map(toAtlasReminder),
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, 'Unable to load events', message);
  }
}

export async function viewOwnEvent(
  userId: string,
  eventId: string,
): Promise<AtlasEventWithReminders> {
  try {
    const event = await db.orm.public.Events
      .where({ id: eventId, createdBy: userId })
      .first();

    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    const reminders = await db.orm.public.Reminders
      .where({ eventId, createdBy: userId })
      .orderBy((r) => r.reminderDue.asc())
      .all();

    return {
      ...toAtlasEvent(event as EventRow),
      reminders: (reminders as ReminderRow[]).map(toAtlasReminder),
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, 'Unable to load event', message);
  }
}
