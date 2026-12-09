import { contextBridge, ipcRenderer } from 'electron';
import type { Api, MainEvent } from '../shared/types';

const api: Api = {
  parseStart: (i) => ipcRenderer.invoke('parse:start', i),
  parseCancel: () => ipcRenderer.invoke('parse:cancel'),
  onEvent: (cb) => {
    const h = (_: unknown, e: MainEvent) => cb(e);
    ipcRenderer.on('event', h);
    return () => ipcRenderer.removeListener('event', h);
  },
  setLogoFromFile: (id) => ipcRenderer.invoke('logo:file', id),
  setLogoData: (id, d) => ipcRenderer.invoke('logo:data', id, d),
  saveDialog: (n) => ipcRenderer.invoke('dialog:save', n),
  pickFolder: () => ipcRenderer.invoke('dialog:folder'),
  exportShud: (p) => ipcRenderer.invoke('export:shud', p),
  exportLogos: (p) => ipcRenderer.invoke('export:logos', p),
  verifyFile: (p) => ipcRenderer.invoke('verify:file', p),
  openPath: (p) => ipcRenderer.invoke('shell:open', p),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (s) => ipcRenderer.invoke('settings:set', s),
  windowControl: (a) => ipcRenderer.invoke('win:control', a)
};
contextBridge.exposeInMainWorld('api', api);