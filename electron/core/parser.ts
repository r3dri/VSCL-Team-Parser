import * as cheerio from 'cheerio';
import { fetchText } from './fetcher';

export interface Card {
  id: string; url: string;
  name?: string; shortName?: string; logoUrl?: string; country?: string;
}

const idFromUrl = (u: string) => new URL(u).pathname.split('/').filter(Boolean).pop() || u;

export function normalizeUrl(input: string): string {
  const s = input.trim();
  if (/^\d+$/.test(s)) return `https://www.vscl.ru/tournaments/${s}/participants`;
  const u = new URL(s);
  if (!/(^|\.)vscl\.ru$/i.test(u.hostname)) throw new Error('Разрешён только домен vscl.ru');
  // Любая ссылка вида /tournaments/<id>/... сокращается до /tournaments/<id>/
  const m = u.pathname.match(/^\/tournaments\/(\d+)(?:\/|$)/i);
  if (m) return `https://www.vscl.ru/tournaments/${m[1]}/participants`;
  if (!/participants/.test(u.pathname)) u.pathname = u.pathname.replace(/\/$/, '') + '/participants';
  return u.toString();
}

/** Список участников + пагинация. Имена/логотипы берём прямо из карточек, если они там есть. */
export async function collectCards(url: string, signal: AbortSignal, log: (t: string) => void): Promise<Card[]> {
  const cards = new Map<string, Card>();

  const parsePage = (html: string, base: string) => {
    const $ = cheerio.load(html);
    const take = (el: any) => {
      const a = $(el).find('a[href]').first();
      const href = a.attr('href');
      if (!href) return;
      const abs = new URL(href, base).toString();
      if (!/\/teams?\//i.test(abs) || cards.has(abs)) return;
      const img = $(el).find('img').first();
      const src = img.attr('src');
      const title = $(el).find('.vcard-nickname, .team-name, .name').first().text().trim();
      cards.set(abs, {
        id: idFromUrl(abs),
        url: abs,
        name: title || a.attr('title')?.trim() || img.attr('alt')?.trim() || undefined,
        logoUrl: src ? new URL(src, base).toString() : undefined
      });
    };
    $('div.col-2.mb-3').each((_, el) => take(el));
    if (!cards.size) $('a[href*="/teams/"]').each((_, el) => {
      const href = $(el).attr('href'); if (!href) return;
      const abs = new URL(href, base).toString();
      if (!cards.has(abs)) cards.set(abs, { id: idFromUrl(abs), url: abs });
    });
  };

  const first = await fetchText(url, { signal });
  parsePage(first, url);
  log(`Страница участников: найдено ${cards.size} команд`);

  const $ = cheerio.load(first);
  const pages = new Set<string>();
  $('a[href]').each((_, el) => {
    const h = $(el).attr('href');
    if (h && /[?&]page=\d+/.test(h)) pages.add(new URL(h, url).toString());
  });
  for (const p of [...pages].slice(0, 30)) {
    if (signal.aborted) break;
    try { parsePage(await fetchText(p, { signal }), p); log(`Пагинация: всего ${cards.size}`); }
    catch (e) { log(`Страница ${p} пропущена: ${(e as Error).message}`); }
  }
  if (!cards.size) throw new Error('Команды не найдены — структура страницы изменилась');
  return [...cards.values()];
}

/** Карточка команды. ВНИМАНИЕ: fullname → Name, nickname → ShortName (в старом скрипте было наоборот). */
export async function parseTeam(url: string, signal: AbortSignal): Promise<Card> {
  const $ = cheerio.load(await fetchText(url, { signal }));
  const full = $('span.vcard-fullname').first().text().trim();
  const nick = $('span.vcard-nickname').first().text().trim();
  const src = $('div.vcard-logo img').first().attr('src') || $('img.w-100').first().attr('src');
  const country = $('.vcard-country').first().text().trim() || $('img.flag').attr('alt')?.trim() || '';
  if (!full && !nick) throw new Error('Имя команды не найдено');
  return {
    id: idFromUrl(url), url,
    name: full || nick,
    shortName: nick || full,
    country,
    logoUrl: src ? new URL(src, url).toString() : undefined
  };
}