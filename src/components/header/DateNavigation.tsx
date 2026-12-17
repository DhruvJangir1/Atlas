type DateNavigationProps = {
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
};

export function DateNavigation({ onPrevious, onNext, onToday }: DateNavigationProps) {
  return (
    <>
      <button type="button" className="today-btn" onClick={onToday}>
        Today
      </button>
      <div className="arrows">
        <button type="button" onClick={onPrevious} aria-label="Previous">
          {'<'}
        </button>
        <button type="button" onClick={onNext} aria-label="Next">
          {'>'}
        </button>
      </div>
    </>
  );
}
