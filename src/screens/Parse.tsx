import { Play, Square, RotateCcw } from 'lucide-react';
import { useStore } from '../store';
import { Btn, Card, Ring, Badge } from '../components/ui';

export default function Parse() {
  const { url, setUrl, fast, setFast, running, setRunning, progress, reset, toast, setScreen, teams } = useStore();

  const start = async () => {
    reset(); setRunning(true);
    const r = await window.api.parseStart({ url, fast });
    if (!r.ok) { setRunning(false); toast(r.error ?? 'Не удалось запустить', 'err'); }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold">Парсинг команд с турнира VSCL.RU</h1>
        <p className="mt-1 text-sm text-mute">Ссылка на страницу участников или ID турнира</p>
      </div>

      <Card>
        <div className="flex gap-3">
          <input value={url} onChange={(e) => setUrl(e.target.value)} disabled={running}
            placeholder="https://www.vscl.ru/tournaments/868/participants"
            className="nodrag flex-1 rounded-xl2 border border-line bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-accent" />
          {running
            ? <Btn variant="danger" onClick={() => window.api.parseCancel()}><Square size={15} />Отмена</Btn>
            : <Btn variant="accent" onClick={start}><Play size={15} />Загрузить</Btn>}
        </div>
        <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-mute">
          <input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} className="accent-accent" />
          Быстрый режим — брать данные из карточек списка, без захода на страницу каждой команды
        </label>
      </Card>

      {(running || progress.total > 0) && (
        <Card className="flex items-center gap-6">
          <Ring value={progress.done} total={progress.total} />
          <div className="flex-1">
            <div className="text-sm font-semibold">{progress.phase}</div>
            <div className="mt-1 text-sm text-mute">{progress.done} из {progress.total}</div>
            <div className="mt-3 flex gap-2">
              <Badge tone="ok">Успешно {progress.ok}</Badge>
              <Badge tone="err">Ошибки {progress.errors}</Badge>
            </div>
          </div>
        </Card>
      )}

      {!running && teams.length > 0 && (
        <div className="flex gap-3">
          <Btn variant="accent" onClick={() => setScreen('export')}>Перейти к экспорту</Btn>
          <Btn onClick={() => setScreen('teams')}><RotateCcw size={15} />Проверить команды</Btn>
        </div>
      )}

      {!teams.length && !running && (
        <Card className="text-center text-sm text-mute">
          Вставьте ссылку на турнир — приложение соберёт названия, короткие имена и логотипы команд,
          а затем сохранит их в папку или в файл с командами.
        </Card>
      )}
    </div>
  );
}