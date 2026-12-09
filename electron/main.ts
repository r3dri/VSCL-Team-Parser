import { app, BrowserWindow, ipcMain, dialog, shell, nativeImage } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { normalizeUrl, collectCards, parseTeam } from './core/parser';
import { fetchBuffer, createLimiter } from './core/fetcher';
import { preview, meta, toPng } from './core/images';
import { exportShudXlsx } from './core/export-shud';
import { exportLogos } from './core/export-logos';
import { verifyShudFile } from './core/verify';
import { getSettings, setSettings } from './core/settings';
import type { MainEvent, Team, ExportTeam } from '../shared/types';

let win: BrowserWindow | null = null;
let job: AbortController | null = null;
const logos = new Map<string, Buffer>();

const send = (e: MainEvent) => win?.webContents.send('event', e);
const log = (level: 'info' | 'warn' | 'error', text: string) => send({ type: 'log', item: { ts: Date.now(), level, text } });

const iconPath = () => app.isPackaged
  ? path.join(process.resourcesPath, 'icon.ico')
  : path.join(__dirname, '../../resources/icon.ico');

function createWindow() {
  const icon = nativeImage.createFromPath(iconPath());
  win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 1040, minHeight: 680,
    frame: false, backgroundColor: '#000000', show: false,
    title: 'VSCL Team Parser — Экспорт команд турниров VSCL',
    icon: icon.isEmpty() ? undefined : icon,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: false
    }
  });
  if (process.platform === 'win32' && !icon.isEmpty()) win.setIcon(icon);
  win.once('ready-to-show', () => win!.show());
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else win.loadFile(path.join(__dirname, '../renderer/index.html'));
}

async function runJob(rawUrl: string, fast: boolean, signal: AbortSignal) {
  const url = normalizeUrl(rawUrl);
  setSettings({ lastUrl: url, fast });
  send({ type: 'progress', progress: { total: 0, done: 0, ok: 0, errors: 0, phase: 'Список участников' } });

  const cards = await collectCards(url, signal, (t) => log('info', t));
  let done = 0, ok = 0, errors = 0;
  const push = (phase: string) => send({ type: 'progress', progress: { total: cards.length, done, ok, errors, phase } });
  push('Загрузка команд');

  const run = createLimiter(5);
  await Promise.all(cards.map((card) => run(async () => {
    if (signal.aborted) return;
    const team: Team = {
      id: card.id, url: card.url, name: card.name ?? '', shortName: card.shortName ?? '',
      country: card.country ?? '', status: 'pending', selected: true
    };
    try {
      const needPage = !fast || !card.name || !card.logoUrl;
      const data = needPage ? await parseTeam(card.url, signal) : card;
      Object.assign(team, {
        name: data.name ?? team.name, shortName: data.shortName ?? team.shortName,
        country: data.country ?? team.country, logoUrl: data.logoUrl
      });
      if (!team.shortName) team.shortName = team.name;
      if (!data.logoUrl) throw new Error('Логотип не найден на странице команды');

      const buf = await fetchBuffer(data.logoUrl, { signal });
      await toPng(buf);
      logos.set(team.id, buf);
      const m = await meta(buf);
      Object.assign(team, { preview: await preview(buf), logoW: m.w, logoH: m.h, logoBytes: m.bytes, status: 'ok' });
      ok++;
      log('info', `${team.name}: логотип ${m.w}×${m.h}, ${(m.bytes / 1024).toFixed(0)} КБ`);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'Отменено' || signal.aborted) return;
      team.status = 'error'; team.error = msg; errors++;
      log('error', `${team.name || card.url}: ${msg}`);
    } finally { done++; push('Загрузка команд'); }
    send({ type: 'team', team });
  })));

  send({ type: 'done', summary: { total: cards.length, ok, errors, canceled: signal.aborted } });
  log(errors ? 'warn' : 'info', `Готово: ${ok} успешно, ${errors} с ошибками${signal.aborted ? ' (отменено)' : ''}`);
}

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('ru.vscl.teamparser');
  createWindow();

  ipcMain.handle('parse:start', async (_e, { url, fast }) => {
    if (job) return { ok: false, error: 'Задача уже выполняется' };
    job = new AbortController();
    const signal = job.signal;
    runJob(url, fast, signal)
      .catch((e) => { log('error', e.message); send({ type: 'done', summary: { total: 0, ok: 0, errors: 1, canceled: false } }); })
      .finally(() => { job = null; });
    return { ok: true };
  });
  ipcMain.handle('parse:cancel', () => { job?.abort(); job = null; });

  ipcMain.handle('logo:file', async (_e, teamId: string) => {
    const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'Изображения', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'] }] });
    if (r.canceled) return null;
    const buf = fs.readFileSync(r.filePaths[0]);
    logos.set(teamId, buf);
    const m = await meta(buf);
    return { preview: await preview(buf), logoW: m.w, logoH: m.h, logoBytes: m.bytes, status: 'ok', error: undefined };
  });
  ipcMain.handle('logo:data', async (_e, teamId: string, dataUrl: string) => {
    const buf = Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
    logos.set(teamId, buf);
    const m = await meta(buf);
    return { preview: await preview(buf), logoW: m.w, logoH: m.h, logoBytes: m.bytes, status: 'ok', error: undefined };
  });

  ipcMain.handle('dialog:save', async (_e, defaultName: string) => {
    const s = getSettings();
    const r = await dialog.showSaveDialog(win!, {
      defaultPath: path.join(s.lastDir || app.getPath('documents'), defaultName),
      filters: [{ name: 'Книга Excel', extensions: ['xlsx'] }]
    });
    if (r.canceled || !r.filePath) return null;
    setSettings({ lastDir: path.dirname(r.filePath) });
    return r.filePath;
  });

  ipcMain.handle('dialog:folder', async () => {
    const s = getSettings();
    const r = await dialog.showOpenDialog(win!, {
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: s.lastDir || app.getPath('pictures')
    });
    if (r.canceled || !r.filePaths[0]) return null;
    setSettings({ lastDir: r.filePaths[0] });
    return r.filePaths[0];
  });

  ipcMain.handle('export:shud', async (_e, { teams, filePath, maxSide }: { teams: ExportTeam[]; filePath: string; maxSide: number }) => {
    const payload = teams.map((t) => {
      const logo = logos.get(t.id);
      if (!logo) throw new Error(`Нет логотипа в кэше: ${t.name}`);
      return { ...t, logo };
    });
    const r = await exportShudXlsx(payload, filePath, maxSide);
    setSettings({ maxSide });
    const checks = verifyShudFile(filePath);
    checks.filter((c) => !c.ok).forEach((c) => log('error', `Проверка файла: ${c.label}`));
    log('info', `Экспорт для SHUD: ${filePath} — ${r.teams} команд, проверок пройдено ${checks.filter((c) => c.ok).length}/${checks.length}`);
    return { file: filePath, ...r, checks };
  });

  ipcMain.handle('export:logos', async (_e, { teams, dir, size, naming }) => {
    const payload = teams.map((t) => {
      const logo = logos.get(t.id);
      if (!logo) throw new Error(`Нет логотипа в кэше: ${t.name}`);
      return { ...t, logo };
    });
    const r = await exportLogos(payload, dir, size, naming);
    r.errors.forEach((e) => log('error', `Логотип: ${e}`));
    log('info', `Логотипы: ${r.saved} файлов сохранено в ${r.dir}`);
    return r;
  });

  ipcMain.handle('verify:file', (_e, p: string) => verifyShudFile(p));
  ipcMain.handle('shell:open', (_e, p: string) => shell.openPath(p));
  ipcMain.handle('settings:get', () => getSettings());
  ipcMain.handle('settings:set', (_e, s) => setSettings(s));
  ipcMain.handle('win:control', (_e, a: 'min' | 'max' | 'close') => {
    if (a === 'min') win?.minimize();
    if (a === 'max') win?.isMaximized() ? win.unmaximize() : win?.maximize();
    if (a === 'close') win?.close();
  });

  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { job?.abort(); if (process.platform !== 'darwin') app.quit(); });