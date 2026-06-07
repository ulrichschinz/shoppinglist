interface FabProps {
  onClick: () => void;
  label: string;
}

/** Großer, daumenerreichbarer Button unten rechts. */
export function Fab({ onClick, label }: FabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed bottom-6 right-5 z-20 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-4xl font-light text-slate-900 shadow-lg active:scale-95"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      +
    </button>
  );
}
