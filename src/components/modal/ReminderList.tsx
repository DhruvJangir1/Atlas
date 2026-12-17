import type { Reminder } from '../../types';
import { ReminderRow } from './ReminderRow';

type ReminderListProps = {
  reminders: Reminder[];
  onChangeReminder: (reminderId: string, field: 'date' | 'time', value: string) => void;
  onRemoveReminder: (reminderId: string) => void;
  onAddReminder: () => void;
};

export function ReminderList({
  reminders,
  onChangeReminder,
  onRemoveReminder,
  onAddReminder,
}: ReminderListProps) {
  return (
    <div className="reminders">
      <div className="reminder-head">
        <b>Reminders</b>
        <span>Choose when to get ready</span>
      </div>

      {reminders.map((reminder, index) => (
        <ReminderRow
          key={reminder.id}
          reminder={reminder}
          index={index}
          onChange={onChangeReminder}
          onRemove={onRemoveReminder}
        />
      ))}

      <button type="button" className="add-reminder" onClick={onAddReminder}>
        + Add reminder
      </button>
    </div>
  );
}
