// Modo demonstração: tudo no aparelho. Presença e favoritos ficam no localStorage.
import { carregarHinario, type FonteDeDados } from '../fonte';
import type { Membro, Presenca, Ref, StatusPresenca } from '../tipos';
import { MUSICAS_DEMO, cultosDemo, hojeDemo, membrosDemo, setlistsDemo } from './dados';

const CHAVE = {
  sessao: 'mm:demo:sessao',
  presencas: 'mm:demo:presencas',
  favoritos: 'mm:demo:favoritos',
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

export function criarFonteDemo(): FonteDeDados {
  const ouvintesSessao = new Set<() => void>();

  const membros = () => membrosDemo(hojeDemo());
  // A sessão é por aba (sessionStorage), com a última escolha como padrão para abas novas.
  // Assim dá para abrir o líder numa aba e um membro em outra e comparar as telas.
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
  const avisarSessao = () => ouvintesSessao.forEach((cb) => cb());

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
  };
}
