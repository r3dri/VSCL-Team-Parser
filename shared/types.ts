export type TeamStatus = 'ok' | 'error' | 'pending';

export interface Team {
  id: string;
  url: string;
  name: string;
  shortName: string;
  country: string;
  logoUrl?: string;
  preview?: string;      // data:image/png;base64 — превью 96px для UI
  logoW?: number;
  logoH?: number;
  logoBytes?: number;
  status: TeamStatus;
  error?: string;
  selected: boolean;
}

export interface Progress { total: number; done: number; ok: number; errors: number; phase: string }
export interface LogItem { ts: number; level: 'info' | 'warn' | 'error'; text: string }
export interface Check { ok: boolean; label: string; info?: boolean }
export interface ExportTeam { id: string; name: string; shortName: string; country: string }
export interface ExportResult { file: string; teams: number; images: number; chunks: number; warnings: string[]; checks: Check[] }
export interface Settings { lastUrl: string; lastDir: string; fast: boolean; maxSide: number }

export type MainEvent =
  | { type: 'progress'; progress: Progress }
  | { type: 'team'; team: Team }
  | { type: 'log'; item: LogItem }
  | { type: 'done'; summary: { total: number; ok: number; errors: number; canceled: boolean } };

export interface LogoExportResult { dir: string; saved: number; errors: string[] }

export interface Api {
  parseStart(input: { url: string; fast: boolean }): Promise<{ ok: boolean; error?: string }>;
  parseCancel(): Promise<void>;
  onEvent(cb: (e: MainEvent) => void): () => void;
  setLogoFromFile(teamId: string): Promise<Team | null>;
  setLogoData(teamId: string, dataUrl: string): Promise<Team | null>;
  saveDialog(defaultName: string): Promise<string | null>;
  pickFolder(): Promise<string | null>;
  exportShud(p: { teams: ExportTeam[]; filePath: string; maxSide: number }): Promise<ExportResult>;
  exportLogos(p: { teams: ExportTeam[]; dir: string; size: number; naming: 'short' | 'full' }): Promise<LogoExportResult>;
  verifyFile(filePath: string): Promise<Check[]>;
  openPath(p: string): Promise<void>;
  getSettings(): Promise<Settings>;
  setSettings(s: Partial<Settings>): Promise<Settings>;
  windowControl(a: 'min' | 'max' | 'close'): Promise<void>;
}