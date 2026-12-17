import { useEffect, useRef, useState } from 'react';
import type { CalendarView } from '../../types';

type ViewSelectorProps = {
  view: CalendarView;
  onChangeView: (view: CalendarView) => void;
};

const VIEW_OPTIONS: CalendarView[] = ['Day', 'Week', 'Month', 'Year'];

export function ViewSelector({ view, onChangeView }: ViewSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="view-menu-wrap" ref={containerRef}>
      <button
        type="button"
        className="view-select"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((currentValue) => !currentValue);
        }}
      >
        {view}
        <span aria-hidden="true">v</span>
      </button>

      {isOpen ? (
        <div className="view-menu" role="menu">
          {VIEW_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitemradio"
              aria-checked={option === view}
              onClick={() => {
                onChangeView(option);
                setIsOpen(false);
              }}
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
