import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Square, X, Check, AlertTriangle } from 'lucide-react';
import { useStore } from '../store';
import iconUrl from '../assets/icon.png';

export const Btn = ({ variant = 'ghost', className = '', ...p }: any) => {
  const base =
    'nodrag inline-flex items-center gap-2 rounded-xl2 px-4 py-2 text-sm font-semibold outline-none transition active:scale-[.98] focus-visible:ring-2 focus-visible:ring-accent/70 disabled:opacity-40 disabled:pointer-events-none';
  const v: any = {
    accent: 'bg-accent text-white hover:brightness-115 glow',
    ghost: 'bg-white/5 text-text border border-line hover:bg-white/10 hover:border-white/20',
    danger: 'bg-bad/15 text-bad border border-bad/40 hover:bg-bad/25'
  };
  return <button type="button" className={`${base} ${v[variant]} ${className}`} {...p} />;
};

export const Card = ({ className = '', ...p }: any) => (
  <div className={`rounded-2xl border border-line bg-surface p-5 ${className}`} {...p} />
);

export const Badge = ({ tone = 'mute', children }: any) => {
  const t: any = {
    ok: 'bg-ok/15 text-ok',
    err: 'bg-bad/15 text-bad',
    mute: 'bg-white/5 text-mute',
    accent: 'bg-accent/20 text-accent'
  };
  return (
    <span className={`rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wide ${t[tone]}`}>
      {children}
    </span>
  );
};

export const Ring = ({ value, total }: { value: number; total: number }) => {
  const p = total ? value / total : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" className="shrink-0">
      <circle cx="44" cy="44" r={r} stroke="rgba(255,255,255,.1)" strokeWidth="8" fill="none" />
      <circle
        cx="44" cy="44" r={r} stroke="#007bff" strokeWidth="8" fill="none" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 44 44)"
        style={{ transition: 'stroke-dashoffset .35s ease', filter: 'drop-shadow(0 0 6px rgba(0,123,255,.45))' }}
      />
      <text x="44" y="49" textAnchor="middle" fill="#fff" className="text-[17px] font-bold">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
};

export const TitleBar = () => (
  <div className="drag flex h-11 items-center justify-between border-b border-line bg-bg px-4">
    <div className="flex items-center gap-2.5 text-[13px] font-bold">
      <img src={iconUrl} alt="" className="h-[18px] w-[18px] rounded-[5px]" />
      VSCL Team Parser
      <span className="font-medium text-mute">· Экспорт команд турниров VSCL</span>
    </div>
    <div className="nodrag flex gap-1 text-mute">
      {([['min', Minus], ['max', Square], ['close', X]] as const).map(([a, I]) => (
        <button
          key={a}
          type="button"
          aria-label={a === 'min' ? 'Свернуть' : a === 'max' ? 'Развернуть' : 'Закрыть'}
          onClick={() => window.api.windowControl(a)}
          className={`grid h-7 w-9 place-items-center rounded-lg outline-none transition-colors hover:bg-white/10 hover:text-text focus-visible:ring-2 focus-visible:ring-accent/70 ${
            a === 'close' ? 'hover:bg-bad/25 hover:text-bad' : ''
          }`}
        >
          <I size={14} />
        </button>
      ))}
    </div>
  </div>
);

export const Toasts = () => {
  const toasts = useStore((s) => s.toasts);
  const dropToast = useStore((s) => s.dropToast);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[900] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={() => dropToast(t.id)}
            style={{ background: 'var(--background-toast)' }}
            className="pointer-events-auto flex cursor-pointer items-center gap-3 rounded-xl2 border border-line px-4 py-3 text-sm shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95)]"
          >
            {t.kind === 'ok' ? <Check size={16} className="text-ok" /> : <AlertTriangle size={16} className="text-bad" />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};