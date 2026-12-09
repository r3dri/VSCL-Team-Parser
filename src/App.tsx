import { useEffect } from 'react';
import { useStore } from './store';
import { TitleBar, Toasts } from './components/ui';
import Sidebar from './components/Sidebar';
import Parse from './screens/Parse';
import Teams from './screens/Teams';
import Export from './screens/Export';
import Log from './screens/Log';

export default function App() {
  const screen = useStore((s) => s.screen);
  const setUrl = useStore((s) => s.setUrl);
  const setFast = useStore((s) => s.setFast);
  const upsert = useStore((s) => s.upsert);
  const setProgress = useStore((s) => s.setProgress);
  const addLog = useStore((s) => s.addLog);
  const setRunning = useStore((s) => s.setRunning);
  const toast = useStore((s) => s.toast);

  useEffect(() => {
    window.api.getSettings().then((s) => {
      setUrl(s.lastUrl);
      setFast(s.fast);
    });
    return window.api.onEvent((e) => {
      if (e.type === 'team') upsert(e.team);
      if (e.type === 'progress') setProgress(e.progress);
      if (e.type === 'log') addLog(e.item);
      if (e.type === 'done') {
        setRunning(false);
        toast(
          `Готово: ${e.summary.ok} успешно, ${e.summary.errors} с ошибками`,
          e.summary.errors ? 'err' : 'ok'
        );
      }
    });
  }, [setUrl, setFast, upsert, setProgress, addLog, setRunning, toast]);

  return (
    <div className="flex h-full flex-col bg-bg text-text">
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="vs-scroll min-w-0 flex-1 overflow-auto p-6">
          {screen === 'parse' && <Parse />}
          {screen === 'teams' && <Teams />}
          {screen === 'export' && <Export />}
          {screen === 'log' && <Log />}
        </main>
      </div>
      <Toasts />
    </div>
  );
}