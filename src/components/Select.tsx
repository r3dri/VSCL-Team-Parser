import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  value: string | number;
  options: SelectOption[];
  onChange: (value: any) => void;
  minWidth?: number;
  className?: string;
  ariaLabel?: string;
}

const ROW = 36;
const PAD = 8;
const GAP = 6;
const EDGE = 8;
const MAX_H = 280;

export default function Select({
  value,
  options,
  onChange,
  minWidth = 150,
  className = '',
  ariaLabel
}: SelectProps) {
  const uid = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typeBuf = useRef({ text: '', at: 0 });
  const reduce = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState({ left: 0, top: 0, width: minWidth, maxH: MAX_H });

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const current = options[selectedIndex];

  const place = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const width = Math.max(r.width, minWidth);
    const content = Math.min(options.length * ROW + PAD, MAX_H);
    const below = vh - r.bottom - GAP - EDGE;
    const above = r.top - GAP - EDGE;
    const up = below < content && above > below;

    const maxH = Math.max(96, Math.min(MAX_H, up ? above : below));
    const height = Math.min(content, maxH);
    const left = Math.min(Math.max(EDGE, r.left), Math.max(EDGE, vw - width - EDGE));
    const top = up
      ? Math.max(EDGE, r.top - height - GAP)
      : Math.min(r.bottom + GAP, Math.max(EDGE, vh - height - EDGE));

    setPos({ left, top, width, maxH });
  }, [minWidth, options.length]);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  }, []);

  const openMenu = useCallback(() => {
    place();
    setActive(selectedIndex);
    setOpen(true);
  }, [place, selectedIndex]);

  const commit = useCallback(
    (index: number) => {
      const opt = options[index];
      if (opt) onChange(opt.value);
      close(true);
    },
    [options, onChange, close]
  );

  useLayoutEffect(() => {
    if (!open) return;
    place();
    menuRef.current?.focus();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close(false);
    };
    const onReposition = () => place();
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, place, close]);

  useEffect(() => {
    if (!open) return;
    menuRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        close(true);
        return;
      case 'Tab':
        close(false);
        return;
      case 'ArrowDown':
        e.preventDefault();
        setActive((a) => (a + 1) % options.length);
        return;
      case 'ArrowUp':
        e.preventDefault();
        setActive((a) => (a - 1 + options.length) % options.length);
        return;
      case 'Home':
        e.preventDefault();
        setActive(0);
        return;
      case 'End':
        e.preventDefault();
        setActive(options.length - 1);
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        commit(active);
        return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      typeBuf.current.text = now - typeBuf.current.at > 700 ? e.key : typeBuf.current.text + e.key;
      typeBuf.current.at = now;
      const q = typeBuf.current.text.toLowerCase();
      const found = options.findIndex((o) => o.label.toLowerCase().startsWith(q));
      if (found >= 0) setActive(found);
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-label={ariaLabel}
        onClick={() => (open ? close(true) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMenu();
          }
        }}
        style={{ minWidth }}
        className={`nodrag inline-flex items-center justify-between gap-2 rounded-xl2 border px-3 py-1.5 text-sm text-text outline-none transition-colors duration-150 ${
          open
            ? 'border-accent bg-white/[0.08]'
            : 'border-line bg-white/5 hover:border-white/20 hover:bg-white/[0.08]'
        } ${className}`}
      >
        <span className="truncate">{current?.label ?? '—'}</span>
        <ChevronDown
          size={15}
          className={`shrink-0 transition-all duration-200 ${open ? 'rotate-180 text-accent' : 'text-mute'}`}
        />
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              id={`${uid}-list`}
              role="listbox"
              tabIndex={-1}
              aria-activedescendant={`${uid}-opt-${active}`}
              aria-label={ariaLabel}
              onKeyDown={onMenuKeyDown}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
              transition={{ duration: 0.14, ease: [0.2, 0.8, 0.2, 1] }}
              style={{
                position: 'fixed',
                left: pos.left,
                top: pos.top,
                width: pos.width,
                maxHeight: pos.maxH,
                transformOrigin: 'top center'
              }}
              className="vs-scroll nodrag z-[999] overflow-y-auto overscroll-contain rounded-xl2 border border-line bg-[#0A0A0A] p-1 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.95)] outline-none"
            >
              {options.map((o, i) => {
                const selected = o.value === value;
                const highlighted = i === active;
                return (
                  <div
                    key={o.value}
                    id={`${uid}-opt-${i}`}
                    data-idx={i}
                    role="option"
                    aria-selected={selected}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => commit(i)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-sm transition-colors duration-100 ${
                      selected
                        ? 'bg-accent text-white'
                        : highlighted
                          ? 'bg-white/10 text-text'
                          : 'text-soft'
                    }`}
                  >
                    <span className="truncate">{o.label}</span>
                    {selected && <Check size={14} className="shrink-0" />}
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}