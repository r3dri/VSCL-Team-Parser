import { motion } from 'framer-motion';
import { Download, Users, FileSpreadsheet, Terminal } from 'lucide-react';
import { useStore, type Screen } from '../store';

const NAV: { id: Screen; label: string; Icon: any }[] = [
  { id: 'parse', label: 'Парсинг', Icon: Download },
  { id: 'teams', label: 'Команды', Icon: Users },
  { id: 'export', label: 'Экспорт', Icon: FileSpreadsheet },
  { id: 'log', label: 'Журнал', Icon: Terminal }
];

export default function Sidebar() {
  const screen = useStore((s) => s.screen);
  const setScreen = useStore((s) => s.setScreen);
  const teams = useStore((s) => s.teams);
  const logs = useStore((s) => s.logs);
  const running = useStore((s) => s.running);

  const ready = teams.filter((t) => t.status === 'ok').length;
  const errors = logs.filter((l) => l.level === 'error').length;

  const badgeFor = (id: Screen, active: boolean) => {
    if (id === 'teams' && teams.length > 0)
      return (
        <span
          className={`relative z-10 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors ${
            active ? 'bg-white/15 text-text' : 'bg-white/[0.07] text-mute group-hover:text-soft'
          }`}
        >
          {teams.length}
        </span>
      );
    if (id === 'log' && errors > 0)
      return (
        <span className="relative z-10 rounded-md bg-bad/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-bad">
          {errors}
        </span>
      );
    if (id === 'parse' && running)
      return <span className="relative z-10 h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />;
    return null;
  };

  return (
    <aside className="relative flex w-[216px] shrink-0 flex-col border-r border-line">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(150px_90px_at_18%_0%,rgba(0,123,255,0.13),transparent_72%)]"
      />

      <div className="relative px-4 pb-2 pt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/30">
        Разделы
      </div>

      <nav className="relative flex flex-col gap-1 px-3">
        {NAV.map(({ id, label, Icon }) => {
          const active = screen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              aria-current={active ? 'page' : undefined}
              className="nodrag group relative flex w-full items-center gap-3 rounded-xl2 px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            >
              {active && (
                <motion.span
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36, mass: 0.7 }}
                  className="absolute inset-0 rounded-xl2 border border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                />
              )}
              {!active && (
                <span className="absolute inset-0 rounded-xl2 bg-white/0 transition-colors duration-200 group-hover:bg-white/[0.035]" />
              )}

              <span className="relative z-10 grid h-5 w-5 shrink-0 place-items-center">
                <Icon
                  size={17}
                  strokeWidth={active ? 2.2 : 1.9}
                  className={`transition-all duration-200 ${
                    active
                      ? 'text-text'
                      : 'text-mute group-hover:text-soft group-hover:drop-shadow-[0_0_6px_rgba(0,123,255,0.5)]'
                  }`}
                />
              </span>

              <span
                className={`relative z-10 flex-1 truncate text-[13px] font-semibold transition-colors duration-200 ${
                  active ? 'text-text' : 'text-mute group-hover:text-soft'
                }`}
              >
                {label}
              </span>

              {badgeFor(id, active)}
            </button>
          );
        })}
      </nav>

      <div className="relative mt-auto border-t border-line px-4 py-4">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/30">Логотипов в кэше</span>
          <span className="font-bold tabular-nums text-soft">{ready}</span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-white/25">
          <span className={`h-1.5 w-1.5 rounded-full ${running ? 'animate-pulse bg-accent' : 'bg-ok'}`} />
          {running ? 'Идёт загрузка' : 'Готов к работе'}
          <span className="ml-auto tabular-nums">v2.0.2</span>
        </div>
      </div>
    </aside>
  );
}
