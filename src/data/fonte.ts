// Contrato da camada de dados. As telas só conhecem esta interface; a implementação
// é escolhida por VITE_FONTE_DADOS: "demo" (dados de exemplo no aparelho) ou "supabase".
import type {
  AoVivo,
  Culto,
  Hino,
  HinarioId,
  Membro,
  Musica,
  Presenca,
  Ref,
  Setlist,
  StatusPresenca,
} from './tipos';

export interface FonteDeDados {
  readonly tipo: 'demo' | 'supabase';

  /** Membro logado, ou null. */
  sessao(): Promise<Membro | null>;
  entrarComEmail(email: string, senha: string): Promise<void>;
  entrarComGoogle(): Promise<void>;
  /** Só no modo demonstração: perfis prontos para entrar sem senha. */
  perfisDeDemonstracao?(): Membro[];
  entrarComo?(membroId: string): Promise<void>;
  sair(): Promise<void>;
  /** Avisa quando a sessão muda (login, logout, aprovação). */
  aoMudarSessao(cb: () => void): () => void;

  membros(): Promise<Membro[]>;
  setlists(): Promise<Setlist[]>;
  musicas(): Promise<Musica[]>;
  hinario(id: HinarioId): Promise<Hino[]>;
  cultos(): Promise<Culto[]>;

  presencas(): Promise<Presenca[]>;
  confirmarPresenca(cultoId: string, status: StatusPresenca, observacao: string): Promise<void>;

  favoritos(): Promise<Ref[]>;
  alternarFavorito(ref: Ref): Promise<boolean>;

  aoVivo(): Promise<AoVivo>;
  /** Recebe o estado sempre que o líder troca a música, inicia ou encerra. */
  assinarAoVivo(cb: (estado: AoVivo) => void): () => void;
  conduzir(ref: Ref, setlistId: string | null, eventoId: string | null): Promise<void>;
  encerrarAoVivo(): Promise<void>;
  /** Quantas pessoas acompanham agora (para a barra do líder). */
  assinarAcompanhando(cb: (n: number) => void): () => void;
  /** Este aparelho está acompanhando o Ao vivo (conta para o líder). */
  anunciarAcompanhando(ativo: boolean): () => void;
}

/** Hinários são dados estáticos versionados; ficam no cache do Service Worker depois da 1ª abertura. */
export async function carregarHinario(id: HinarioId): Promise<Hino[]> {
  const resp = await fetch(`${import.meta.env.BASE_URL}data/hinarios/${id}.json`);
  if (!resp.ok) throw new Error(`Não foi possível carregar o hinário (${resp.status})`);
  const dados = (await resp.json()) as { hinos: Omit<Hino, 'hinario'>[] };
  return dados.hinos.map((h) => ({ ...h, hinario: id }));
}
