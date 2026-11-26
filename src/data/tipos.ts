import type { ParteFonte } from '../core/cifra/cifra';

export type HinarioId = 'cc' | 'harpa';

/** Referência a um item de repertório: hino ("cc:417") ou música do ministério ("m:<id>"). */
export type Ref = string;

export const NOMES_HINARIO: Record<HinarioId, string> = { cc: 'Cantor Cristão', harpa: 'Harpa Cristã' };

export function refDeHino(hinario: HinarioId, numero: number): Ref {
  return `${hinario}:${numero}`;
}

export function lerRef(ref: Ref): { tipo: 'hino'; hinario: HinarioId; numero: number } | { tipo: 'musica'; id: string } | null {
  const h = /^(cc|harpa):(\d+)$/.exec(ref);
  if (h) return { tipo: 'hino', hinario: h[1] as HinarioId, numero: Number(h[2]) };
  const m = /^m:(.+)$/.exec(ref);
  if (m) return { tipo: 'musica', id: m[1]! };
  return null;
}

export interface Hino {
  hinario: HinarioId;
  numero: number;
  titulo: string;
  tom: string;
  ritmo: string;
  creditos: string[];
  partes: ParteFonte[];
}

export type OrigemMusica = 'culto' | 'telegram' | 'importada';

export interface Musica {
  id: string;
  titulo: string;
  artista: string;
  tom: string;
  partes: ParteFonte[];
  youtube: string | null;
  colecoes: string[];
  origem: OrigemMusica;
  temAudio: boolean;
}

/** O que o leitor e as listas precisam saber de qualquer item do repertório. */
export interface Peca {
  ref: Ref;
  tipo: 'hino' | 'musica';
  titulo: string;
  /** "Cantor Cristão 417 · Canção/Jovem" ou "Min. Cristo Vivo" */
  subtitulo: string;
  /** Nome curto da origem para listas: "Cantor Cristão" ou o artista. */
  origem: string;
  numero: number | null;
  tom: string;
  partes: ParteFonte[];
  creditos: string[];
  youtube: string | null;
  temAudio: boolean;
  partituraUrl: string | null;
}

export interface ItemSetlist {
  id: string;
  ref: Ref;
  /** Tom do culto; '' quando o líder não definiu. */
  tom: string;
}

export interface EventoSetlist {
  id: string;
  nome: string;
  data: string;
  concluido: boolean;
  itens: ItemSetlist[];
}

export interface Setlist {
  id: string;
  inicio: string;
  fim: string;
  nome: string;
  tema: string;
  textoBase: string;
  youtube: string | null;
  publicado: boolean;
  eventos: EventoSetlist[];
}

export type Papel = 'membro' | 'adm' | 'principal';

export type Secao =
  | 'playlist' | 'musicas' | 'hinos' | 'importar' | 'escala' | 'avisos'
  | 'academia' | 'ensaios' | 'membros' | 'financeiro' | 'inventario';

export interface Membro {
  id: string;
  nome: string;
  fotoUrl: string | null;
  nascimento: string | null;
  vocais: string[];
  instrumentos: string[];
  papel: Papel;
  aprovado: boolean;
  secoes: Secao[];
}

export function temSecao(m: Membro | null | undefined, s: Secao): boolean {
  if (!m || !m.aprovado) return false;
  return m.papel === 'principal' || (m.papel === 'adm' && m.secoes.includes(s));
}

export interface Atribuicao {
  funcao: string;
  membroId: string | null;
  nome: string;
}

export interface Culto {
  id: string;
  data: string;
  nome: string;
  atribuicoes: Atribuicao[];
}

export type StatusPresenca = 'vou' | 'nao_vou';

export interface Presenca {
  membroId: string;
  cultoId: string;
  status: StatusPresenca;
  observacao: string;
}

export interface AoVivo {
  ativo: boolean;
  ref: Ref | null;
  setlistId: string | null;
  eventoId: string | null;
  conduzidoPor: { id: string; nome: string } | null;
  desde: string | null;
}

export const AO_VIVO_DESLIGADO: AoVivo = {
  ativo: false,
  ref: null,
  setlistId: null,
  eventoId: null,
  conduzidoPor: null,
  desde: null,
};
