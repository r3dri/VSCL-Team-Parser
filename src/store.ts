import { create } from 'zustand';
import type { Team, Progress, LogItem } from '@shared/types';

export type Screen = 'parse' | 'teams' | 'export' | 'log';

interface S {
  screen: Screen; setScreen: (s: Screen) => void;
  url: string; setUrl: (v: string) => void;
  fast: boolean; setFast: (v: boolean) => void;
  teams: Team[]; upsert: (t: Team) => void; patch: (id: string, p: Partial<Team>) => void;
  toggleAll: (v: boolean) => void; reset: () => void;
  running: boolean; setRunning: (v: boolean) => void;
  progress: Progress; setProgress: (p: Progress) => void;
  logs: LogItem[]; addLog: (l: LogItem) => void; clearLog: () => void;
  toasts: { id: number; text: string; kind: 'ok' | 'err' }[];
  toast: (text: string, kind?: 'ok' | 'err') => void; dropToast: (id: number) => void;
}

export const useStore = create<S>()((set, get) => ({
  screen: 'parse', setScreen: (screen) => set({ screen }),
  url: '', setUrl: (url) => set({ url }),
  fast: true, setFast: (fast) => set({ fast }),
  teams: [],
  upsert: (t) => set({ teams: [...get().teams.filter((x) => x.id !== t.id), t].sort((a, b) => a.name.localeCompare(b.name, 'ru')) }),
  patch: (id, p) => set({ teams: get().teams.map((t) => (t.id === id ? { ...t, ...p } : t)) }),
  toggleAll: (v) => set({ teams: get().teams.map((t) => ({ ...t, selected: v })) }),
  reset: () => set({ teams: [], progress: { total: 0, done: 0, ok: 0, errors: 0, phase: '' } }),
  running: false, setRunning: (running) => set({ running }),
  progress: { total: 0, done: 0, ok: 0, errors: 0, phase: '' }, setProgress: (progress) => set({ progress }),
  logs: [], addLog: (l) => set({ logs: [...get().logs.slice(-999), l] }), clearLog: () => set({ logs: [] }),
  toasts: [],
  toast: (text, kind = 'ok') => {
    const id = Date.now() + Math.random();
    set({ toasts: [...get().toasts, { id, text, kind }] });
    setTimeout(() => get().dropToast(id), 4200);
  },
  dropToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) })
}));