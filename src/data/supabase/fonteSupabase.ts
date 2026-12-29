// Implementação real sobre o Supabase (mesmo contrato do modo demonstração).
// Ainda não exercitada contra um projeto Supabase: as regras do banco estão cobertas
// pelos testes em supabase/tests; ligue com VITE_FONTE_DADOS=supabase.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { carregarHinario, type FonteDeDados } from '../fonte';
import {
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
      fotoUrl: null, // o envio de foto chega com a tela de perfil
      nascimento: m.aniversario, // só dia e mês; o ano fica em membros_contato
      vocais: m.vocais ?? [],
      instrumentos: m.instrumentos ?? [],
      papel: m.papel,
      aprovado: m.situacao === 'aprovado',
      secoes: (m.permissoes_secao ?? []).map((p: { secao: Secao }) => p.secao),
    }));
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
          (a: { funcao: string; membro_id: string | null; nome: string; membros?: { nome: string } }) => ({
            funcao: a.funcao,
            membroId: a.membro_id,
            nome: a.membros?.nome ?? a.nome,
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
  };
}
