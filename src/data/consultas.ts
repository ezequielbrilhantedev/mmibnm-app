// Hooks de dados das telas. Cada um é um ponto único: a tela não sabe de onde vem o dado.
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dataISO } from '../core/calendario';
import { proximoSetlist, setlistAnterior, setlistDaSemana } from '../core/setlist';
import { fonte } from './index';
import {
  AO_VIVO_DESLIGADO,
  NOMES_HINARIO,
  lerRef,
  refDeHino,
  type AoVivo,
  type Hino,
  type HinarioId,
  type Musica,
  type Peca,
  type Ref,
  type StatusPresenca,
} from './tipos';

export const chaves = {
  sessao: ['sessao'] as const,
  membros: ['membros'] as const,
  setlists: ['setlists'] as const,
  musicas: ['musicas'] as const,
  hinario: (id: HinarioId) => ['hinario', id] as const,
  cultos: ['cultos'] as const,
  presencas: ['presencas'] as const,
  favoritos: ['favoritos'] as const,
};

export function useSessao() {
  const qc = useQueryClient();
  useEffect(() => fonte.aoMudarSessao(() => void qc.invalidateQueries()), [qc]);
  return useQuery({ queryKey: chaves.sessao, queryFn: () => fonte.sessao(), staleTime: Infinity });
}

export function useMembros() {
  return useQuery({ queryKey: chaves.membros, queryFn: () => fonte.membros() });
}

export function useSetlists() {
  return useQuery({ queryKey: chaves.setlists, queryFn: () => fonte.setlists() });
}

/** Esta semana, próxima e a anterior, já calculadas pelas regras do núcleo. */
export function useSemana() {
  const q = useSetlists();
  const hoje = dataISO();
  return useMemo(() => {
    const lista = q.data ?? [];
    return {
      ...q,
      hoje,
      atual: setlistDaSemana(lista, hoje),
      proximo: proximoSetlist(lista, hoje),
      anterior: setlistAnterior(lista, hoje),
    };
  }, [q, hoje]);
}

export function useMusicas() {
  return useQuery({ queryKey: chaves.musicas, queryFn: () => fonte.musicas() });
}

export function useHinario(id: HinarioId, ativo = true) {
  return useQuery({
    queryKey: chaves.hinario(id),
    queryFn: () => fonte.hinario(id),
    staleTime: Infinity,
    gcTime: Infinity,
    enabled: ativo,
  });
}

function partituraDoHino(h: Hino): string | null {
  const base = import.meta.env.VITE_PARTITURAS_CC;
  if (h.hinario !== 'cc' || !base) return null;
  return `${base.replace(/\/?$/, '/')}${String(h.numero).padStart(3, '0')}.pdf`;
}

export function pecaDeHino(h: Hino): Peca {
  const nome = NOMES_HINARIO[h.hinario];
  return {
    ref: refDeHino(h.hinario, h.numero),
    tipo: 'hino',
    titulo: h.titulo,
    subtitulo: `${nome} ${h.numero}${h.ritmo ? ` · ${h.ritmo}` : ''}`,
    origem: nome,
    numero: h.numero,
    tom: h.tom,
    partes: h.partes,
    creditos: h.creditos,
    youtube: null,
    temAudio: false,
    partituraUrl: partituraDoHino(h),
  };
}

export function pecaDeMusica(m: Musica): Peca {
  return {
    ref: `m:${m.id}`,
    tipo: 'musica',
    titulo: m.titulo,
    subtitulo: m.artista,
    origem: m.artista,
    numero: null,
    tom: m.tom,
    partes: m.partes,
    creditos: [],
    youtube: m.youtube,
    temAudio: m.temAudio,
    partituraUrl: null,
  };
}

/**
 * Resolve várias refs de uma vez (setlist, favoritos), carregando só os hinários necessários.
 * A lista pode ser recriada a cada render: a identidade é o conteúdo.
 */
export function usePecas(lista: Ref[]) {
  const chave = lista.join('|');
  const refs = useMemo(() => (chave ? chave.split('|') : []), [chave]);
  const precisa = useMemo(() => {
    const s = new Set<HinarioId>();
    refs.forEach((r) => {
      const p = lerRef(r);
      if (p?.tipo === 'hino') s.add(p.hinario);
    });
    return s;
  }, [refs]);
  const cc = useHinario('cc', precisa.has('cc'));
  const harpa = useHinario('harpa', precisa.has('harpa'));
  const musicas = useMusicas();
  const carregando = musicas.isLoading || (precisa.has('cc') && cc.isLoading) || (precisa.has('harpa') && harpa.isLoading);
  const erro = musicas.error ?? cc.error ?? harpa.error ?? null;
  const mapa = useMemo(() => {
    const out = new Map<Ref, Peca>();
    for (const r of refs) {
      const p = lerRef(r);
      if (!p) continue;
      if (p.tipo === 'musica') {
        const m = musicas.data?.find((x) => x.id === p.id);
        if (m) out.set(r, pecaDeMusica(m));
      } else {
        const lista = p.hinario === 'cc' ? cc.data : harpa.data;
        const h = lista?.find((x) => x.numero === p.numero);
        if (h) out.set(r, pecaDeHino(h));
      }
    }
    return out;
  }, [refs, musicas.data, cc.data, harpa.data]);
  return { pecas: mapa, carregando, erro };
}

export function usePeca(ref: Ref) {
  const refs = useMemo(() => [ref], [ref]);
  const { pecas, carregando, erro } = usePecas(refs);
  return { peca: pecas.get(ref) ?? null, carregando, erro };
}

export function useCultos() {
  return useQuery({ queryKey: chaves.cultos, queryFn: () => fonte.cultos() });
}

export function usePresencas() {
  return useQuery({ queryKey: chaves.presencas, queryFn: () => fonte.presencas() });
}

export function useConfirmarPresenca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { cultoId: string; status: StatusPresenca; observacao: string }) =>
      fonte.confirmarPresenca(v.cultoId, v.status, v.observacao),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaves.presencas }),
  });
}

export function useFavoritos() {
  return useQuery({ queryKey: chaves.favoritos, queryFn: () => fonte.favoritos() });
}

export function useAlternarFavorito() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ref: Ref) => fonte.alternarFavorito(ref),
    onMutate: async (ref) => {
      await qc.cancelQueries({ queryKey: chaves.favoritos });
      const antes = qc.getQueryData<Ref[]>(chaves.favoritos) ?? [];
      qc.setQueryData<Ref[]>(chaves.favoritos, antes.includes(ref) ? antes.filter((r) => r !== ref) : [...antes, ref]);
      return { antes };
    },
    onError: (_e, _ref, ctx) => qc.setQueryData(chaves.favoritos, ctx?.antes),
    onSettled: () => qc.invalidateQueries({ queryKey: chaves.favoritos }),
  });
}

/** Estado do Ao vivo, sempre atualizado em tempo real. */
export function useAoVivo(): AoVivo {
  const [estado, setEstado] = useState<AoVivo>(AO_VIVO_DESLIGADO);
  useEffect(() => {
    let vivo = true;
    void fonte.aoVivo().then((e) => vivo && setEstado(e));
    const sair = fonte.assinarAoVivo((e) => setEstado(e));
    return () => {
      vivo = false;
      sair();
    };
  }, []);
  return estado;
}

export function useAcompanhando(ativo: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => (ativo ? fonte.assinarAcompanhando(setN) : undefined), [ativo]);
  return n;
}
