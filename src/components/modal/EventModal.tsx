import { useEffect, useState } from 'react';
import type { EventDraft, Reminder } from '../../types';
import { EventFields } from './EventFields';
import { ReminderList } from './ReminderList';

type EventModalProps = {
  initialDraft: EventDraft;
  isEditing: boolean;
  isSubmitting: boolean;
  onSave: (draft: EventDraft) => void;
  onDelete: (eventId: string) => void;
  onCancel: () => void;
};

function createReminderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `reminder-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function EventModal({
  initialDraft,
  isEditing,
  isSubmitting,
  onSave,
  onDelete,
  onCancel,
}: EventModalProps) {
  const [draft, setDraft] = useState<EventDraft>(initialDraft);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  const canSave = draft.title.trim().length > 0 && draft.date.length > 0 && draft.time.length > 0;

  const handleReminderChange = (reminderId: string, field: 'date' | 'time', value: string) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      reminders: currentDraft.reminders.map((reminder) => {
        if (reminder.id !== reminderId) {
          return reminder;
        }
        return { ...reminder, [field]: value };
      }),
    }));
  };

  const handleReminderRemove = (reminderId: string) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      reminders: currentDraft.reminders.filter((reminder) => reminder.id !== reminderId),
    }));
  };

  const handleReminderAdd = () => {
    const newReminder: Reminder = {
      id: createReminderId(),
      date: draft.date,
      time: '08:00',
    };

    setDraft((currentDraft) => ({
      ...currentDraft,
      reminders: [...currentDraft.reminders, newReminder],
    }));
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) {
          onCancel();
        }
      }}
    >
      <section className="event-modal" aria-label={isEditing ? 'Edit event' : 'New event'}>
        <div className="modal-top">
          <span>{isEditing ? 'Edit event' : 'New event'}</span>
          <button type="button" className="modal-close" aria-label="Close" onClick={onCancel}>
            X
          </button>
        </div>

        <EventFields draft={draft} onChange={setDraft} />

        <ReminderList
          reminders={draft.reminders}
          onChangeReminder={handleReminderChange}
          onRemoveReminder={handleReminderRemove}
          onAddReminder={handleReminderAdd}
        />

        <footer className="modal-footer">
          {isEditing ? (
            <button
              type="button"
              className="delete-btn"
              onClick={() => {
                onDelete(draft.id);
              }}
            >
              Delete
            </button>
          ) : null}

          <button type="button" className="cancel-btn" onClick={onCancel}>
            Cancel
          </button>

          <button
            type="button"
            className="save-btn"
            disabled={!canSave || isSubmitting}
            onClick={() => {
              if (!canSave || isSubmitting) {
                return;
              }
              onSave({
                ...draft,
                title: draft.title.trim(),
                subject: draft.subject.trim(),
              });
            }}
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
        </footer>
      </section>
    </div>
  );
}
