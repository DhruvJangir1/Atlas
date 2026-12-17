import type { Reminder } from '../../types';

type ReminderRowProps = {
  reminder: Reminder;
  index: number;
  onChange: (reminderId: string, field: 'date' | 'time', value: string) => void;
  onRemove: (reminderId: string) => void;
};

export function ReminderRow({ reminder, index, onChange, onRemove }: ReminderRowProps) {
  return (
    <div className="reminder-row">
      <span className="reminder-index">{index + 1}</span>
      <input
        type="date"
        aria-label={`Reminder ${index + 1} date`}
        value={reminder.date}
        onChange={(changeEvent) => {
          onChange(reminder.id, 'date', changeEvent.target.value);
        }}
      />
      <input
        type="time"
        aria-label={`Reminder ${index + 1} time`}
        value={reminder.time}
        onChange={(changeEvent) => {
          onChange(reminder.id, 'time', changeEvent.target.value);
        }}
      />
      <button
        type="button"
        aria-label={`Remove reminder ${index + 1}`}
        onClick={() => {
          onRemove(reminder.id);
        }}
      >
        Remove
      </button>
    </div>
  );
}
