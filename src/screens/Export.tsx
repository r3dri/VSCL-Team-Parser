import { useMemo, useState } from 'react';
import { Images, FileSpreadsheet, FolderOpen } from 'lucide-react';
import { useStore } from '../store';
import { Btn, Card } from '../components/ui';
import Select from '../components/Select';

const SIZE_OPTIONS = [
  { value: 256, label: '256 px' },
  { value: 512, label: '512 px' },
  { value: 1024, label: '1024 px' },
  { value: 1280, label: '1280 px' },
  { value: 2048, label: '2048 px' }
];

const LOGO_SIZE_OPTIONS = [...SIZE_OPTIONS, { value: 0, label: 'Оригинал' }];

const NAMING_OPTIONS = [
  { value: 'short', label: 'Короткое название' },
  { value: 'full', label: 'Полное название' }
];

export default function Export() {
  const teams = useStore((s) => s.teams);
  const toast = useStore((s) => s.toast);

  const selected = teams.filter((t) => t.selected);
  const payload = useMemo(
    () => selected.map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, country: t.country })),
    [selected]
  );

  const [size, setSize] = useState(512);
  const [naming, setNaming] = useState<'short' | 'full'>('short');
  const [maxSide, setMaxSide] = useState(1280);
  const [busy, setBusy] = useState<'' | 'logos' | 'shud'>('');
  const [logosDir, setLogosDir] = useState('');
  const [shudFile, setShudFile] = useState('');

  const missing = selected.filter((t) => t.status !== 'ok');

  const runLogos = async () => {
    if (!payload.length) return toast('Нет выбранных команд', 'err');
    const dir = await window.api.pickFolder();
    if (!dir) return;
    setBusy('logos');
    try {
      const r = await window.api.exportLogos({ teams: payload, dir, size, naming });
      setLogosDir(r.dir);
      toast(`Сохранено логотипов: ${r.saved}`, r.errors.length ? 'err' : 'ok');
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setBusy('');
    }
  };

  const runShud = async () => {
    if (!payload.length) return toast('Нет выбранных команд', 'err');
    const filePath = await window.api.saveDialog('teams.xlsx');
    if (!filePath) return;
    setBusy('shud');
    try {
      const r = await window.api.exportShud({ teams: payload, filePath, maxSide });
      setShudFile(r.file);
      const bad = r.checks.filter((c) => !c.ok).length;
      toast(
        bad ? `Файл сохранён, но проверок не пройдено: ${bad}` : `teams.xlsx сохранён · ${r.teams} команд`,
        bad ? 'err' : 'ok'
      );
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-2xl font-extrabold">Экспорт</h1>
        <span className="text-sm text-mute">Выбрано команд: {selected.length}</span>
      </div>

      {missing.length > 0 && (
        <div className="rounded-xl2 border border-bad/40 bg-bad/10 px-4 py-3 text-[13px] text-bad">
          Без логотипа: {missing.map((t) => t.name || t.id).join(', ')}. Замените логотип во вкладке «Команды» или снимите выбор.
        </div>
      )}

      <Card>
        <div className="flex items-center gap-2">
          <Images size={18} className="text-accent" />
          <h2 className="text-base font-bold">Логотипы в папку</h2>
        </div>
        <p className="mt-1 text-sm text-mute">Каждый логотип — отдельный PNG с прозрачным фоном.</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm">
            Разрешение:
            <Select
              value={size}
              options={LOGO_SIZE_OPTIONS}
              onChange={(v) => setSize(Number(v))}
              minWidth={140}
              ariaLabel="Разрешение логотипов"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            Имена файлов:
            <Select
              value={naming}
              options={NAMING_OPTIONS}
              onChange={(v) => setNaming(v as 'short' | 'full')}
              minWidth={190}
              ariaLabel="Имена файлов"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Btn variant="accent" onClick={runLogos} disabled={busy !== '' || !selected.length}>
            <FolderOpen size={15} />
            {busy === 'logos' ? 'Сохраняю…' : 'Выбрать папку и сохранить'}
          </Btn>
          {logosDir && <Btn onClick={() => window.api.openPath(logosDir)}>Открыть папку</Btn>}
        </div>
        {logosDir && <p className="mt-3 truncate text-xs text-mute">{logosDir}</p>}
      </Card>

      <Card>
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={18} className="text-accent" />
          <h2 className="text-base font-bold">Файл для SHUD</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-soft">
          Сохраняет <span className="font-semibold text-text">teams.xlsx</span> со всеми выбранными командами и логотипами.
          Этот файл нужно вставить в <span className="font-semibold text-text">Импорт в SHUD</span>.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            Разрешение логотипов:
            <Select
              value={maxSide}
              options={SIZE_OPTIONS}
              onChange={(v) => setMaxSide(Number(v))}
              minWidth={140}
              ariaLabel="Качество логотипов в файле"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Btn variant="accent" onClick={runShud} disabled={busy !== '' || !selected.length}>
            <FileSpreadsheet size={15} />
            {busy === 'shud' ? 'Сохраняю…' : `Сохранить teams.xlsx (${selected.length})`}
          </Btn>
          {shudFile && (
            <Btn onClick={() => window.api.openPath(shudFile.replace(/[\\/][^\\/]+$/, ''))}>Открыть папку</Btn>
          )}
        </div>
        {shudFile && <p className="mt-3 truncate text-xs text-mute">{shudFile}</p>}
      </Card>
    </div>
  );
}