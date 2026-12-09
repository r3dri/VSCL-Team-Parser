// sanitize.ts
export function safeFileName(name: string, fallback = 'team'): string {
  const s = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[. ]+$/g, '').trim().slice(0, 120);
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s) || !s ? fallback : s;
}