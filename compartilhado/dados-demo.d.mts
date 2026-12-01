import type { Categoria, Disposicao, Etapa, RoteiroBase, Setor, SituacaoConsulta, SituacaoCobertura, SituacaoResgate } from '../src/app/dados/contratos';

export const places: ReadonlyArray<{
  day: string; short: string; long: string; hour: string; title: string; duration: string; place: string; window: string;
}>;
export const presets: Readonly<Record<RoteiroBase, { name: string; steps: Etapa[]; cards: [string, string][] }>>;
export const lessons: ReadonlyArray<[string, string]>;
export const questions: ReadonlyArray<{ title: string; choices: string[]; correct: number; reason: string }>;
export const labels: Readonly<Record<Disposicao, string>>;
export const sectorNames: readonly Setor[];
export const categories: readonly Categoria[];
export const visitLabels: Readonly<Record<SituacaoConsulta, string>>;
export const covers: Readonly<Record<SituacaoCobertura, string>>;
export const requestLabels: Readonly<Record<SituacaoResgate, string>>;
