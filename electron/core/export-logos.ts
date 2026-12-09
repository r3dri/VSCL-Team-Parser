import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { safeFileName } from './sanitize';

export interface LogoTeam { id: string; name: string; shortName: string; logo: Buffer }

/** size = 0 → исходное разрешение. Пропорции сохраняются, апскейла нет. */
export async function exportLogos(teams: LogoTeam[], dir: string, size: number, naming: 'short' | 'full') {
  fs.mkdirSync(dir, { recursive: true });
  const used = new Set<string>();
  const errors: string[] = [];
  let saved = 0;

  for (const t of teams) {
    const raw = naming === 'short' ? (t.shortName || t.name) : t.name;
    const base = safeFileName(raw, t.id);
    let name = base, n = 2;
    while (used.has(name.toLowerCase())) name = `${base} (${n++})`;
    used.add(name.toLowerCase());
    try {
      let img = sharp(t.logo, { density: 300 });
      if (size > 0) img = img.resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true });
      fs.writeFileSync(path.join(dir, `${name}.png`), await img.png({ compressionLevel: 9 }).toBuffer());
      saved++;
    } catch (e) {
      errors.push(`${t.name}: ${(e as Error).message}`);
    }
  }
  return { dir, saved, errors };
}