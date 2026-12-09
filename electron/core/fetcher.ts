const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VSCLTeamParser/1.0';
const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const t = setTimeout(res, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('Отменено')); }, { once: true });
  });
const backoff = (n: number) => Math.min(8000, 500 * 2 ** n) + Math.random() * 250;

export interface FetchOpts { signal?: AbortSignal; retries?: number; timeout?: number }

async function request(url: string, o: FetchOpts = {}): Promise<Response> {
  const retries = o.retries ?? 3;
  let last: unknown;
  for (let a = 0; a <= retries; a++) {
    if (o.signal?.aborted) throw new Error('Отменено');
    const ac = new AbortController();
    const onAbort = () => ac.abort();
    o.signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => ac.abort(), o.timeout ?? 15000);
    try {
      const res = await fetch(url, {
        signal: ac.signal,
        headers: { 'User-Agent': UA, 'Accept-Language': 'ru,en;q=0.8' },
        redirect: 'follow'
      });
      if (res.status === 429 || res.status >= 500) {
        if (a === retries) throw new Error(`HTTP ${res.status}`);
        const ra = Number(res.headers.get('retry-after')) * 1000;
        await sleep(ra || backoff(a), o.signal);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      last = e;
      if (o.signal?.aborted) throw new Error('Отменено');
      if (a === retries) break;
      await sleep(backoff(a), o.signal);
    } finally {
      clearTimeout(timer);
      o.signal?.removeEventListener('abort', onAbort);
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}

export const fetchText = async (url: string, o?: FetchOpts) => (await request(url, o)).text();
export const fetchBuffer = async (url: string, o?: FetchOpts) =>
  Buffer.from(await (await request(url, o)).arrayBuffer());

/** Ограничитель параллелизма без внешних зависимостей. */
export function createLimiter(concurrency: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return async function run<T>(fn: () => Promise<T>): Promise<T> {
    if (active >= concurrency) await new Promise<void>((r) => queue.push(r));
    active++;
    try { return await fn(); }
    finally { active--; queue.shift()?.(); }
  };
}