import type { EventDraft } from '../../types';

type EventFieldsProps = {
  draft: EventDraft;
  onChange: (nextDraft: EventDraft) => void;
};

export function EventFields({ draft, onChange }: EventFieldsProps) {
  return (
    <>
      <input
        className="title-input"
        placeholder="Add a title"
        aria-label="Event title"
        value={draft.title}
        onChange={(changeEvent) => {
          onChange({ ...draft, title: changeEvent.target.value });
        }}
      />

      <div className="form-row">
        <span className="field-label">Date &amp; time</span>
        <input
          type="date"
          aria-label="Event date"
          value={draft.date}
          onChange={(changeEvent) => {
            onChange({ ...draft, date: changeEvent.target.value });
          }}
        />
        <input
          type="time"
          aria-label="Event time"
          value={draft.time}
          onChange={(changeEvent) => {
            onChange({ ...draft, time: changeEvent.target.value });
          }}
        />
      </div>

      <div className="form-row">
        <span className="field-label">Subject</span>
        <input
          placeholder="Subject / class"
          aria-label="Subject"
          value={draft.subject}
          onChange={(changeEvent) => {
            onChange({ ...draft, subject: changeEvent.target.value });
          }}
        />
        <input
          type="color"
          aria-label="Event color"
          value={draft.color}
          onChange={(changeEvent) => {
            onChange({ ...draft, color: changeEvent.target.value });
          }}
        />
      </div>
    </>
  );
}
