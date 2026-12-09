import type { Api } from '@shared/types';
declare global { interface Window { api: Api } }
declare module '*.png' { const src: string; export default src; }
export {};