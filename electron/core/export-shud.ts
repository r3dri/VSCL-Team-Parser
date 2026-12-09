import ExcelJS from 'exceljs';
import AdmZip from 'adm-zip';
import { toPng } from './images';

const CHUNK = 32_000;   // размер куска base64 — как в эталоне SHUD
const CELL_PX = 100;    // ext = 952 500 EMU
const ROW_HT = 75;      // 75 pt = 100 px

export interface ShudTeam { id: string; name: string; shortName: string; country: string; logo: Buffer }

export async function exportShudXlsx(teams: ShudTeam[], filePath: string, maxSide = 1280) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'VSCL Team Parser';

  const ws = wb.addWorksheet('Teams');
  const assets = wb.addWorksheet('_assets_teams', { state: 'hidden' }); // скрытый служебный лист

  ['Name', 'ShortName', 'Country', 'Logo', 'LogoBase64']
    .forEach((h, i) => { ws.getRow(1).getCell(i + 1).value = h; });
  ws.getColumn(5).width = 9;
  ws.getColumn(5).hidden = true;      // ширины A–D намеренно не задаём — как в эталоне

  ['row', 'field', 'part', 'base64']
    .forEach((h, i) => { assets.getRow(1).getCell(i + 1).value = h; });

  const warnings: string[] = [];
  let chunks = 0, images = 0;

  for (const [i, t] of teams.entries()) {
    const excelRow = i + 2;
    const png = await toPng(t.logo, maxSide);

    const row = ws.getRow(excelRow);
    row.getCell(1).value = t.name.trim();
    row.getCell(2).value = (t.shortName ?? '').trim();
    row.getCell(3).value = (t.country ?? '').trim();
    row.getCell(4).value = '';        // Logo — пустая строка, сверху рисунок
    row.getCell(5).value = '';        // LogoBase64 — пусто, как у SHUD
    row.height = ROW_HT;

    // Превью-рисунок: D{excelRow}, нулевые отступы, 100×100 px
    const id = wb.addImage({ buffer: png as any, extension: 'png' });
    ws.addImage(id, {
      tl: { col: 3, row: excelRow - 1 },
      ext: { width: CELL_PX, height: CELL_PX }
    });
    images++;

    // Данные для SHUD: чистый base64 без префикса, кусками по 32 000
    const b64 = png.toString('base64');
    for (let part = 0; part * CHUNK < b64.length; part++) {
      assets.addRow([excelRow, 'logo', part, b64.slice(part * CHUNK, (part + 1) * CHUNK)]);
      chunks++;
    }
    if (!t.name.trim()) warnings.push(`Строка ${excelRow}: пустое Name`);
    if (!t.shortName.trim()) warnings.push(`${t.name}: пустое ShortName`);
  }

  await wb.xlsx.writeFile(filePath);

  // ExcelJS не пишет editAs на oneCellAnchor — дописываем для совпадения с эталоном
  const zip = new AdmZip(filePath);
  const entry = zip.getEntry('xl/drawings/drawing1.xml');
  if (entry) {
    const xml = entry.getData().toString('utf8').replace(
      /<xdr:oneCellAnchor(?![^>]*editAs)([^>]*)>/g,
      '<xdr:oneCellAnchor editAs="oneCell"$1>'
    );
    zip.updateFile(entry, Buffer.from(xml, 'utf8'));
    zip.writeZip(filePath);
  }

  return { teams: teams.length, images, chunks, warnings };
}