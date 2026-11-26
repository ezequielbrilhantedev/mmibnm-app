// Modo demonstração: tudo no aparelho. Presença, favoritos e Ao vivo ficam no localStorage;
// o Ao vivo é sincronizado entre abas pelo BroadcastChannel (abra duas abas para ver).
import { carregarHinario, type FonteDeDados } from '../fonte';
import {
  AO_VIVO_DESLIGADO,
  type AoVivo,
  type Membro,
  type Presenca,
  type Ref,
  type StatusPresenca,
} from '../tipos';
import { MUSICAS_DEMO, cultosDemo, hojeDemo, membrosDemo, setlistsDemo } from './dados';

const CHAVE = {
  sessao: 'mm:demo:sessao',
  presencas: 'mm:demo:presencas',
  favoritos: 'mm:demo:favoritos',
  aoVivo: 'mm:demo:aovivo',
};

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Sem armazenamento (modo privado): a demonstração segue só na memória.
  }
}

const atraso = <T>(v: T) => new Promise<T>((ok) => setTimeout(() => ok(v), 120));

type Mensagem = { tipo: 'aovivo'; estado: AoVivo } | { tipo: 'acompanhando'; aba: string; ativo: boolean } | { tipo: 'sessao' };

export function criarFonteDemo(): FonteDeDados {
  const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mm-demo') : null;
  const aba = crypto.randomUUID();
  const ouvintesSessao = new Set<() => void>();
  const ouvintesAoVivo = new Set<(e: AoVivo) => void>();
  const ouvintesAcompanhando = new Set<(n: number) => void>();
  const acompanhantes = new Map<string, number>();

  const contarAcompanhando = () => {
    const agora = Date.now();
    for (const [k, t] of acompanhantes) if (agora - t > 6000) acompanhantes.delete(k);
    // Na demonstração, soma algumas pessoas "da igreja" às abas reais.
    const n = acompanhantes.size + 12;
    ouvintesAcompanhando.forEach((cb) => cb(n));
  };

  canal?.addEventListener('message', (ev: MessageEvent<Mensagem>) => {
    const m = ev.data;
    if (m.tipo === 'aovivo') ouvintesAoVivo.forEach((cb) => cb(m.estado));
    if (m.tipo === 'sessao') ouvintesSessao.forEach((cb) => cb());
    if (m.tipo === 'acompanhando') {
      if (m.ativo) acompanhantes.set(m.aba, Date.now());
      else acompanhantes.delete(m.aba);
      contarAcompanhando();
    }
  });

  const membros = () => membrosDemo(hojeDemo());
  // A sessão é por aba (sessionStorage), com a última escolha como padrão para abas novas.
  // Assim dá para abrir o líder numa aba e um membro em outra e ver o Ao vivo.
  const idSessao = (): string | null => {
    try {
      const daAba = sessionStorage.getItem(CHAVE.sessao);
      if (daAba) return daAba;
      const padrao = ler<string | null>(CHAVE.sessao, null);
      if (padrao) sessionStorage.setItem(CHAVE.sessao, padrao);
      return padrao;
    } catch {
      return ler<string | null>(CHAVE.sessao, null);
    }
  };
  const eu = (): Membro | null => {
    const id = idSessao();
    return membros().find((m) => m.id === id) ?? null;
  };
  const exigirAprovado = () => {
    const m = eu();
    if (!m?.aprovado) throw new Error('Seu cadastro ainda não foi aprovado.');
    return m;
  };
  const avisarSessao = () => {
    ouvintesSessao.forEach((cb) => cb());
    canal?.postMessage({ tipo: 'sessao' } satisfies Mensagem);
  };
  const publicarAoVivo = (estado: AoVivo) => {
    gravar(CHAVE.aoVivo, estado);
    ouvintesAoVivo.forEach((cb) => cb(estado));
    canal?.postMessage({ tipo: 'aovivo', estado } satisfies Mensagem);
  };

  return {
    tipo: 'demo',

    sessao: () => atraso(eu()),
    perfisDeDemonstracao: () => membros().filter((m) => ['ana', 'bruno', 'novo'].includes(m.id)),
    async entrarComo(id) {
      gravar(CHAVE.sessao, id);
      try {
        sessionStorage.setItem(CHAVE.sessao, id);
      } catch {
        // Sem sessionStorage: vale a escolha gravada no localStorage.
      }
      avisarSessao();
    },
    async entrarComEmail() {
      throw new Error('No modo demonstração, escolha um dos perfis abaixo.');
    },
    async entrarComGoogle() {
      throw new Error('No modo demonstração, escolha um dos perfis abaixo.');
    },
    async sair() {
      try {
        localStorage.removeItem(CHAVE.sessao);
        sessionStorage.removeItem(CHAVE.sessao);
      } catch {
        // nada a limpar
      }
      avisarSessao();
    },
    aoMudarSessao(cb) {
      ouvintesSessao.add(cb);
      return () => ouvintesSessao.delete(cb);
    },

    membros: () => atraso(membros()),
    setlists: () => {
      const m = exigirAprovado();
      const podeVerRascunho = m.papel === 'principal' || m.secoes.includes('playlist');
      return atraso(setlistsDemo(hojeDemo()).filter((s) => s.publicado || podeVerRascunho));
    },
    musicas: () => atraso(MUSICAS_DEMO),
    hinario: (id) => carregarHinario(id),
    cultos: () => atraso(cultosDemo(hojeDemo())),

    presencas: () => atraso(ler<Presenca[]>(CHAVE.presencas, [])),
    async confirmarPresenca(cultoId: string, status: StatusPresenca, observacao: string) {
      const m = exigirAprovado();
      const lista = ler<Presenca[]>(CHAVE.presencas, []).filter((p) => !(p.membroId === m.id && p.cultoId === cultoId));
      lista.push({ membroId: m.id, cultoId, status, observacao: observacao.slice(0, 280) });
      gravar(CHAVE.presencas, lista);
      await atraso(null);
    },

    favoritos: () => {
      const m = eu();
      return atraso(m ? ler<Record<string, Ref[]>>(CHAVE.favoritos, {})[m.id] ?? [] : []);
    },
    async alternarFavorito(ref) {
      const m = exigirAprovado();
      const todos = ler<Record<string, Ref[]>>(CHAVE.favoritos, {});
      const meus = new Set(todos[m.id] ?? []);
      const agora = !meus.has(ref);
      if (agora) meus.add(ref);
      else meus.delete(ref);
      todos[m.id] = [...meus];
      gravar(CHAVE.favoritos, todos);
      return agora;
    },

    aoVivo: () => atraso(ler<AoVivo>(CHAVE.aoVivo, AO_VIVO_DESLIGADO)),
    assinarAoVivo(cb) {
      ouvintesAoVivo.add(cb);
      return () => ouvintesAoVivo.delete(cb);
    },
    async conduzir(ref, setlistId, eventoId) {
      const m = exigirAprovado();
      if (!(m.papel === 'principal' || m.secoes.includes('hinos') || m.secoes.includes('playlist')))
        throw new Error('Só quem cuida do Setlist ou dos Hinos conduz o Ao vivo.');
      const atual = ler<AoVivo>(CHAVE.aoVivo, AO_VIVO_DESLIGADO);
      publicarAoVivo({
        ativo: true,
        ref,
        setlistId,
        eventoId,
        conduzidoPor: { id: m.id, nome: m.nome },
        desde: atual.ativo ? atual.desde : new Date().toISOString(),
      });
    },
    async encerrarAoVivo() {
      publicarAoVivo(AO_VIVO_DESLIGADO);
    },
    assinarAcompanhando(cb) {
      ouvintesAcompanhando.add(cb);
      contarAcompanhando();
      const t = setInterval(contarAcompanhando, 3000);
      return () => {
        clearInterval(t);
        ouvintesAcompanhando.delete(cb);
      };
    },
    anunciarAcompanhando(ativo) {
      const enviar = (a: boolean) => canal?.postMessage({ tipo: 'acompanhando', aba, ativo: a } satisfies Mensagem);
      if (!ativo) {
        enviar(false);
        return () => undefined;
      }
      enviar(true);
      const t = setInterval(() => enviar(true), 3000);
      return () => {
        clearInterval(t);
        enviar(false);
      };
    },
  };
}
