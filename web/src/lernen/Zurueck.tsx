import { ChevronLeft } from 'lucide-react';

export function Zurueck({ onClick, label = 'Serbisch' }: { onClick: () => void; label?: string }) {
  return (
    <button className="back" onClick={onClick}>
      <ChevronLeft size={24} strokeWidth={2} aria-hidden />
      {label}
    </button>
  );
}
