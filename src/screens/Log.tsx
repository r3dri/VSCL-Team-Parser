import { useStore } from '../store';
import { Btn, Card } from '../components/ui';

export default function Log() {
  const { logs, clearLog } = useStore();
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Журнал</h1>
        <div className="flex gap-2">
          <Btn onClick={() => navigator.clipboard.writeText(logs.map((l) => l.text).join('\n'))}>Скопировать</Btn>
          <Btn onClick={clearLog}>Очистить</Btn>
        </div>
      </div>
      <Card className="min-h-0 flex-1 overflow-auto font-mono text-[12px] leading-relaxed">
        {logs.length === 0 && <span className="text-mute">Пока пусто.</span>}
        {logs.map((l, i) => (
          <div key={i} className="flex gap-3">
            <span className="shrink-0 text-mute">{new Date(l.ts).toLocaleTimeString('ru')}</span>
            <span className={l.level === 'error' ? 'text-bad' : l.level === 'warn' ? 'text-accent' : 'text-soft'}>{l.text}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}