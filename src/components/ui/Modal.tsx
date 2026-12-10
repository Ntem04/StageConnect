import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
  /** Largeur maximale du panneau (classe Tailwind). */
  size?: string;
}

// Fenêtres ouvertes : seule la dernière réagit à Échap
const openModals: symbol[] = [];

/** Feuille ancrée en bas sur mobile, fenêtre centrée à partir de la tablette. */
export function Modal({ label, onClose, children, size = 'sm:max-w-lg' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const id = Symbol(label);
    openModals.push(id);
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openModals.at(-1) === id) closeRef.current();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      openModals.splice(openModals.indexOf(id), 1);
      if (openModals.length === 0) document.body.style.overflow = '';
      previousFocus?.focus();
    };
  }, [label]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`max-h-[90dvh] w-full overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] focus:outline-none ${size}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
