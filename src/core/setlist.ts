// Regras do setlist: qual vale "esta semana", qual é "a próxima" e a ordem dos itens no culto.

import { fimDaSemana } from './calendario';

export interface PeriodoSetlist {
  id: string;
  inicio: string; // AAAA-MM-DD
  fim: string;
  publicado: boolean;
}

function publicadosEmOrdem<T extends PeriodoSetlist>(setlists: T[]): T[] {
  return setlists.filter((s) => s.publicado).sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/**
 * "Esta semana": o primeiro setlist publicado que ainda não terminou, desde que
 * comece até o domingo desta semana. Assim, na segunda-feira o setlist da próxima
 * semana já assume, sem depender de ninguém abrir o app.
 */
export function setlistDaSemana<T extends PeriodoSetlist>(setlists: T[], hoje: string): T | null {
  const candidato = publicadosEmOrdem(setlists).find((s) => s.fim >= hoje);
  if (!candidato) return null;
  return candidato.inicio <= fimDaSemana(hoje) ? candidato : null;
}

/** "Próxima semana": o próximo setlist publicado depois do desta semana (ou o próximo futuro). */
export function proximoSetlist<T extends PeriodoSetlist>(setlists: T[], hoje: string): T | null {
  const atual = setlistDaSemana(setlists, hoje);
  const ordem = publicadosEmOrdem(setlists);
  if (atual) return ordem.find((s) => s.inicio > atual.inicio) ?? null;
  return ordem.find((s) => s.inicio > hoje) ?? null;
}

/** O setlist mais recente que já terminou (para "Ver a semana passada"). */
export function setlistAnterior<T extends PeriodoSetlist>(setlists: T[], hoje: string): T | null {
  const ordem = publicadosEmOrdem(setlists).filter((s) => s.fim < hoje);
  return ordem[ordem.length - 1] ?? null;
}

export interface EventoComItens<I> {
  id: string;
  nome: string;
  itens: I[];
}

export interface PosicaoNoCulto<I> {
  item: I;
  evento: EventoComItens<I>;
  /** 1-based, contando todos os eventos do setlist. */
  posicao: number;
  total: number;
  anterior: { item: I; evento: EventoComItens<I> } | null;
  proximo: { item: I; evento: EventoComItens<I> } | null;
}

/** Onde um item está no setlist ("5 de 6 · Culto da noite") e quem vem antes/depois. */
export function posicaoNoSetlist<I>(
  eventos: EventoComItens<I>[],
  igual: (item: I) => boolean,
  eventoPreferido?: string,
): PosicaoNoCulto<I> | null {
  const todos = eventos.flatMap((evento) => evento.itens.map((item) => ({ item, evento })));
  let i = eventoPreferido ? todos.findIndex((x) => x.evento.id === eventoPreferido && igual(x.item)) : -1;
  if (i < 0) i = todos.findIndex((x) => igual(x.item));
  if (i < 0) return null;
  const atual = todos[i]!;
  return {
    item: atual.item,
    evento: atual.evento,
    posicao: i + 1,
    total: todos.length,
    anterior: todos[i - 1] ?? null,
    proximo: todos[i + 1] ?? null,
  };
}
