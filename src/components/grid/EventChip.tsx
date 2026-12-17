import type { CSSProperties } from 'react';
import type { EventItem } from '../../types';

type EventChipProps = {
  event: EventItem;
  onClick: () => void;
};

export function EventChip({ event, onClick }: EventChipProps) {
  const style = { '--event-color': event.color } as CSSProperties;

  return (
    <button
      type="button"
      className="event-chip"
      style={style}
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        onClick();
      }}
    >
      <b>{event.time}</b>
      <span>{event.title}</span>
    </button>
  );
}
