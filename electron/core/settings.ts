// settings.ts
import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { Settings } from '../../shared/types';

const file = () => path.join(app.getPath('userData'), 'settings.json');
const def: Settings = { lastUrl: 'https://www.vscl.ru/tournaments/868/participants', lastDir: '', fast: true, maxSide: 1280 };

export function getSettings(): Settings {
  try { return { ...def, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch { return { ...def }; }
}
export function setSettings(patch: Partial<Settings>): Settings {
  const next = { ...getSettings(), ...patch };
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(next, null, 2));
  return next;
}