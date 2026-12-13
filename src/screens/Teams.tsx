import { motion } from 'framer-motion';
import { Upload, AlertCircle } from 'lucide-react';
import { useStore } from '../store';
import { Btn, Card, Badge } from '../components/ui';

export default function Teams() {
  const { teams, patch, toggleAll, toast } = useStore();

  const replace = async (id: string) => {
    const r = await window.api.setLogoFromFile(id);
    if (r) { patch(id, r as any); toast('Логотип заменён'); }
  };
  const drop = async (id: string, file?: File) => {
    if (!file) return;
    const dataUrl = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(file); });
    const r = await window.api.setLogoData(id, dataUrl);
    if (r) { patch(id, r as any); toast('Логотип обновлён'); }
  };

  if (!teams.length) return <Card className="text-sm text-mute">Команд пока нет — сначала выполните парсинг.</Card>;

  const cols = 'grid-cols-[44px_72px_1fr_180px_120px_120px]';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Команды <span className="text-mute">({teams.length})</span></h1>
        <div className="flex gap-2">
          <Btn onClick={() => toggleAll(true)}>Выбрать все</Btn>
          <Btn onClick={() => toggleAll(false)}>Снять выбор</Btn>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className={`grid ${cols} gap-3 border-b border-line px-4 py-3 text-[11px] font-bold uppercase text-mute`}>
          <span /><span>Логотип</span><span>Name</span><span>ShortName</span><span>Country</span><span>Разрешение</span>
        </div>
        {teams.map((t, i) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); drop(t.id, e.dataTransfer.files[0]); }}
            className={`grid ${cols} items-center gap-3 border-b border-line px-4 py-2.5 hover:bg-white/5`}>
            <input type="checkbox" checked={t.selected} onChange={(e) => patch(t.id, { selected: e.target.checked })} className="accent-accent" />
            <button onClick={() => replace(t.id)} title="Заменить логотип (или перетащите файл)"
              className="checker grid h-14 w-14 place-items-center overflow-hidden rounded-lg border border-line hover:border-accent">
              {t.preview ? <img src={t.preview} className="max-h-12 max-w-[48px] object-contain" /> : <Upload size={16} className="text-mute" />}
            </button>
            <input value={t.name} onChange={(e) => patch(t.id, { name: e.target.value })}
              className="rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-line focus:border-accent" />
            <input value={t.shortName} onChange={(e) => patch(t.id, { shortName: e.target.value })}
              className="rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-line focus:border-accent" />
            <input value={t.country} placeholder="—" onChange={(e) => patch(t.id, { country: e.target.value })}
              className="rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-line focus:border-accent" />
            <div>
              {t.status === 'ok'
                ? <Badge tone="ok">{t.logoW}×{t.logoH}</Badge>
                : <span className="flex items-center gap-1 text-[11px] text-bad" title={t.error}><AlertCircle size={13} />ошибка</span>}
            </div>
          </motion.div>
        ))}
      </Card>
      <p className="text-xs text-mute">Логотип можно заменить кликом по превью или перетаскиванием файла в строку.</p>
    </div>
  );
}