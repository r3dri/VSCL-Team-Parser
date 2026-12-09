import AdmZip from 'adm-zip';
import { XMLParser } from 'fast-xml-parser';
import type { Check } from '../../shared/types';

const parser = new XMLParser({
  ignoreAttributes: false, attributeNamePrefix: '@_', removeNSPrefix: true,
  isArray: (n) => ['row', 'c', 'si', 'sheet', 'col', 'oneCellAnchor', 'twoCellAnchor'].includes(n)
});
const text = (t: any) => (t == null ? '' : typeof t === 'object' ? String(t['#text'] ?? '') : String(t));

export function verifyShudFile(filePath: string): Check[] {
  const out: Check[] = [];
  const add = (ok: boolean, label: string, info = false) => out.push({ ok, label, info });
  try {
    const zip = new AdmZip(filePath);
    const read = (n: string) => zip.getEntry(n)?.getData().toString('utf8') ?? '';
    const xml = (n: string) => parser.parse(read(n));

    const sheets = xml('xl/workbook.xml').workbook.sheets.sheet as any[];
    add(sheets[0]?.['@_name'] === 'Teams', 'Лист 1 — «Teams»');
    add(sheets.some((s) => s['@_name'] === '_assets_teams' && s['@_state'] === 'hidden'),
      'Лист 2 — «_assets_teams» (скрытый)');

    const sst = (xml('xl/sharedStrings.xml').sst.si as any[]).map((si) => text(si.t));
    const s1 = xml('xl/worksheets/sheet1.xml').worksheet;
    const rows = s1.sheetData.row as any[];
    const hdr = (rows[0].c as any[]).map((c) => sst[Number(c.v)]);
    add(JSON.stringify(hdr) === JSON.stringify(['Name', 'ShortName', 'Country', 'Logo', 'LogoBase64']),
      'Заголовок Teams совпадает с эталоном');
    add(rows.slice(1).every((r) => String(r['@_ht']) === '75'), 'Высота строк данных = 75 pt (100 px)');

    const cols = s1.cols?.col as any[] | undefined;
    add(!!cols && cols.length === 1 && cols[0]['@_min'] === '5' && cols[0]['@_hidden'] === '1',
      'Скрыта только колонка LogoBase64 (width 9)');

    const a = xml('xl/worksheets/sheet2.xml').worksheet.sheetData.row as any[];
    const cellVal = (c: any) => (c['@_t'] === 's' ? sst[Number(c.v)] : String(c.v));
    const aHdr = (a[0].c as any[]).map(cellVal);
    add(JSON.stringify(aHdr) === JSON.stringify(['row', 'field', 'part', 'base64']), 'Заголовок _assets_teams');

    const buf = new Map<number, Map<number, string>>();
    let maxLen = 0;
    for (const r of a.slice(1)) {
      const [row, field, part, b64] = (r.c as any[]).map(cellVal);
      maxLen = Math.max(maxLen, b64.length);
      if (!buf.has(+row)) buf.set(+row, new Map());
      buf.get(+row)!.set(+part, b64);
      if (field !== 'logo') add(false, `field должен быть «logo», найдено «${field}»`);
    }
    add(maxLen <= 32000, `Куски base64 ≤ 32 000 символов (макс. ${maxLen})`);

    const media = zip.getEntries().filter((e) => e.entryName.startsWith('xl/media/') && !e.isDirectory)
      .map((e) => e.entryName);
    add(media.length === buf.size, `Картинок ${media.length} = команд ${buf.size}`);

    [...buf.entries()].sort((x, y) => x[0] - y[0]).forEach(([row, parts], i) => {
      const keys = [...parts.keys()].sort((x, y) => x - y);
      add(JSON.stringify(keys) === JSON.stringify([...Array(keys.length).keys()]), `Строка ${row}: part непрерывен с 0`);
      const b64 = keys.map((k) => parts.get(k)!).join('');
      const same = media[i] && Buffer.from(b64, 'base64').equals(zip.getEntry(media[i])!.getData());
      add(!!same, `Строка ${row}: base64 совпадает с ${media[i] ?? '—'}`);
    });

    const dr = xml('xl/drawings/drawing1.xml').wsDr;
    const anchors = [...(dr.oneCellAnchor ?? []), ...(dr.twoCellAnchor ?? [])];
    add(anchors.length === buf.size, `Якорей ${anchors.length} = команд ${buf.size}`);
    anchors.forEach((an: any, i: number) => {
      const f = an.from, e = an.ext;
      add(an['@_editAs'] === 'oneCell' && !!e, `Якорь ${i + 1}: oneCellAnchor editAs="oneCell"`);
      add(String(f.col) === '3' && String(f.colOff) === '0', `Якорь ${i + 1}: col=3, colOff=0`);
      add(String(f.row) === String(i + 1) && String(f.rowOff) === '0', `Якорь ${i + 1}: row=${i + 1} → D${i + 2}`);
      add(String(e?.['@_cx']) === '952500' && String(e?.['@_cy']) === '952500', `Якорь ${i + 1}: 100×100 px`);
    });
  } catch (e) {
    add(false, `Файл не читается: ${(e as Error).message}`);
  }
  return out;
}