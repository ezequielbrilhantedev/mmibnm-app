// Implementação real sobre o Supabase (mesmo contrato do modo demonstração).
// Ainda não exercitada contra um projeto Supabase: as regras do banco estão cobertas
// pelos testes em supabase/tests; ligue com VITE_FONTE_DADOS=supabase.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { carregarHinario, type FonteDeDados } from '../fonte';
import {
  AO_VIVO_DESLIGADO,
  type AoVivo,
  type Culto,
  type Membro,
  type Musica,
  type Presenca,
  type Ref,
  type Secao,
  type Setlist,
} from '../tipos';

function refDoItem(r: { musica_id: string | null; hinario: string | null; hino_numero: number | null }): Ref {
  return r.musica_id ? `m:${r.musica_id}` : `${r.hinario}:${r.hino_numero}`;
}

function colunasDaRef(ref: Ref) {
  const m = /^m:(.+)$/.exec(ref);
  if (m) return { musica_id: m[1]!, hinario: null, hino_numero: null };
  const [hinario, numero] = ref.split(':');
  return { musica_id: null, hinario: hinario!, hino_numero: Number(numero) };
}

function falhou(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function criarFonteSupabase(url: string, chavePublica: string): FonteDeDados {
  const sb: SupabaseClient = createClient(url, chavePublica);

  const uid = async () => (await sb.auth.getSession()).data.session?.user.id ?? null;

  async function membrosCompletos(filtroId?: string): Promise<Membro[]> {
    let q = sb.from('membros').select('*, permissoes_secao(secao)');
    if (filtroId) q = q.eq('id', filtroId);
    const { data, error } = await q.order('nome');
    falhou(error);
    return (data ?? []).map((m) => ({
      id: m.id,
      nome: m.nome,
      fotoUrl: m.foto_url,
      nascimento: m.nascimento,
      vocais: m.vocais ?? [],
      instrumentos: m.instrumentos ?? [],
      papel: m.papel,
      aprovado: m.aprovado,
      secoes: (m.permissoes_secao ?? []).map((p: { secao: Secao }) => p.secao),
    }));
  }

  function estadoAoVivo(r: Record<string, unknown> | null, nome: string | null): AoVivo {
    if (!r || !r.ativo) return AO_VIVO_DESLIGADO;
    return {
      ativo: true,
      ref: refDoItem(r as never),
      setlistId: (r.setlist_id as string) ?? null,
      eventoId: (r.evento_id as string) ?? null,
      conduzidoPor: r.conduzido_por ? { id: r.conduzido_por as string, nome: nome ?? 'Líder' } : null,
      desde: (r.desde as string) ?? null,
    };
  }

  async function lerAoVivo(): Promise<AoVivo> {
    const { data, error } = await sb.from('ao_vivo').select('*, membros(nome)').eq('id', 1).maybeSingle();
    falhou(error);
    return estadoAoVivo(data, (data as { membros?: { nome: string } } | null)?.membros?.nome ?? null);
  }

  return {
    tipo: 'supabase',

    async sessao() {
      const id = await uid();
      if (!id) return null;
      return (await membrosCompletos(id))[0] ?? null;
    },
    async entrarComEmail(email, senha) {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      falhou(error);
    },
    async entrarComGoogle() {
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + import.meta.env.BASE_URL },
      });
      falhou(error);
    },
    async sair() {
      await sb.auth.signOut();
    },
    aoMudarSessao(cb) {
      const { data } = sb.auth.onAuthStateChange(() => cb());
      return () => data.subscription.unsubscribe();
    },

    membros: () => membrosCompletos(),

    async setlists(): Promise<Setlist[]> {
      const { data, error } = await sb
        .from('setlists')
        .select('*, setlist_eventos(*, setlist_itens(*))')
        .order('inicio');
      falhou(error);
      return (data ?? []).map((s) => ({
        id: s.id,
        inicio: s.inicio,
        fim: s.fim,
        nome: s.nome,
        tema: s.tema,
        textoBase: s.texto_base,
        youtube: s.youtube,
        publicado: s.status === 'publicado',
        eventos: [...(s.setlist_eventos ?? [])]
          .sort((a, b) => a.ordem - b.ordem || a.data.localeCompare(b.data))
          .map((e) => ({
            id: e.id,
            nome: e.nome,
            data: e.data,
            concluido: !!e.concluido_em,
            itens: [...(e.setlist_itens ?? [])]
              .sort((a, b) => a.ordem - b.ordem)
              .map((i) => ({ id: i.id, ref: refDoItem(i), tom: i.tom })),
          })),
      }));
    },

    async musicas(): Promise<Musica[]> {
      const { data, error } = await sb.from('musicas').select('*').order('titulo');
      falhou(error);
      return (data ?? []).map((m) => ({
        id: m.id,
        titulo: m.titulo,
        artista: m.artista,
        tom: m.tom,
        partes: m.partes,
        youtube: m.youtube,
        colecoes: m.colecoes ?? [],
        origem: m.origem,
        temAudio: false,
      }));
    },

    hinario: (id) => carregarHinario(id),

    async cultos(): Promise<Culto[]> {
      const { data, error } = await sb.from('cultos').select('*, escala_atribuicoes(*, membros(nome))').order('data');
      falhou(error);
      return (data ?? []).map((c) => ({
        id: c.id,
        data: c.data,
        nome: c.nome,
        atribuicoes: (c.escala_atribuicoes ?? []).map(
          (a: { funcao: string; membro_id: string | null; nome_livre: string | null; membros?: { nome: string } }) => ({
            funcao: a.funcao,
            membroId: a.membro_id,
            nome: a.membros?.nome ?? a.nome_livre ?? '',
          }),
        ),
      }));
    },

    async presencas(): Promise<Presenca[]> {
      const { data, error } = await sb.from('presencas').select('*');
      falhou(error);
      return (data ?? []).map((p) => ({ membroId: p.membro_id, cultoId: p.culto_id, status: p.status, observacao: p.observacao }));
    },
    async confirmarPresenca(cultoId, status, observacao) {
      const id = await uid();
      const { error } = await sb
        .from('presencas')
        .upsert({ membro_id: id, culto_id: cultoId, status, observacao: observacao.slice(0, 280) });
      falhou(error);
    },

    async favoritos() {
      const { data, error } = await sb.from('favoritos').select('ref');
      falhou(error);
      return (data ?? []).map((f) => f.ref as Ref);
    },
    async alternarFavorito(ref) {
      const id = await uid();
      const { data } = await sb.from('favoritos').select('ref').eq('ref', ref).maybeSingle();
      if (data) {
        const { error } = await sb.from('favoritos').delete().eq('membro_id', id).eq('ref', ref);
        falhou(error);
        return false;
      }
      const { error } = await sb.from('favoritos').insert({ membro_id: id, ref });
      falhou(error);
      return true;
    },

    aoVivo: lerAoVivo,
    assinarAoVivo(cb) {
      const canal = sb
        .channel('ao-vivo')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ao_vivo' }, () => {
          void lerAoVivo().then(cb);
        })
        .subscribe();
      return () => void sb.removeChannel(canal);
    },
    async conduzir(ref, setlistId, eventoId) {
      const id = await uid();
      const atual = await lerAoVivo();
      const { error } = await sb
        .from('ao_vivo')
        .update({
          ativo: true,
          ...colunasDaRef(ref),
          setlist_id: setlistId,
          evento_id: eventoId,
          conduzido_por: id,
          desde: atual.ativo ? atual.desde : new Date().toISOString(),
        })
        .eq('id', 1);
      falhou(error);
    },
    async encerrarAoVivo() {
      const { error } = await sb
        .from('ao_vivo')
        .update({ ativo: false, musica_id: null, hinario: null, hino_numero: null, conduzido_por: null, desde: null })
        .eq('id', 1);
      falhou(error);
    },
    assinarAcompanhando(cb) {
      const canal = sb.channel('ao-vivo-presenca');
      canal.on('presence', { event: 'sync' }, () => cb(Object.keys(canal.presenceState()).length)).subscribe();
      return () => void sb.removeChannel(canal);
    },
    anunciarAcompanhando(ativo) {
      if (!ativo) return () => undefined;
      const canal = sb.channel('ao-vivo-presenca', { config: { presence: { key: crypto.randomUUID() } } });
      canal.subscribe((status) => {
        if (status === 'SUBSCRIBED') void canal.track({ desde: Date.now() });
      });
      return () => void sb.removeChannel(canal);
    },
  };
}
