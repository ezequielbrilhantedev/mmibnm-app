import { Clock, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { fonte } from '../data';
import { useSessao } from '../data/consultas';
import { Botao } from '../ui/Botao';
import { Avatar, Logo } from '../ui/diversos';

const PAPEIS = { membro: 'Membro', adm: 'ADM', principal: 'ADM principal' } as const;

export function Entrar() {
  const { data: membro } = useSessao();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? '/';
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (membro) return <Navigate to={membro.aprovado ? destino : '/aguardando'} replace />;

  const perfis = fonte.perfisDeDemonstracao?.() ?? [];

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await fonte.entrarComEmail(email.trim(), senha);
    } catch (x) {
      setErro((x as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col px-5 pt-14 pb-8">
      <Logo tamanho={72} />
      <h1 className="mt-6 text-display">MM IBNM</h1>
      <p className="mt-1 text-corpo text-texto-2">Ministério de Música da IBNM</p>

      {perfis.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-subtitulo">Modo demonstração</h2>
          <p className="mt-1 text-[15px] text-texto-2">
            O app ainda não está ligado ao banco. Escolha um perfil para conhecer as telas com dados de exemplo.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {perfis.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={async () => {
                    await fonte.entrarComo?.(p.id);
                    navegar(p.aprovado ? destino : '/aguardando', { replace: true });
                  }}
                  className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-borda bg-surface px-4 text-left hover:border-primaria"
                >
                  <Avatar nome={p.nome} />
                  <span className="flex-1">
                    <span className="block font-bold">{p.nome}</span>
                    <span className="block text-legenda text-texto-2">
                      {p.aprovado ? `${PAPEIS[p.papel]} · ${[...p.vocais, ...p.instrumentos].join(', ')}` : 'Cadastro aguardando aprovação'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <form onSubmit={entrar} className="mt-8 flex flex-col gap-3">
          <Botao variante="secundario" largo onClick={() => fonte.entrarComGoogle().catch((x) => setErro((x as Error).message))}>
            Entrar com Google
          </Botao>
          <p className="my-2 text-center text-legenda text-texto-2">ou com e-mail</p>
          <label className="flex flex-col gap-1">
            <span className="text-legenda text-texto-2">E-mail</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 rounded-xl border border-borda bg-surface px-3 text-corpo outline-none focus:border-primaria"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-legenda text-texto-2">Senha</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="min-h-12 rounded-xl border border-borda bg-surface px-3 text-corpo outline-none focus:border-primaria"
            />
          </label>
          {erro && (
            <p role="alert" className="text-legenda text-erro">
              {erro}
            </p>
          )}
          <Botao type="submit" largo disabled={enviando} className="mt-2">
            {enviando ? 'Entrando…' : 'Entrar'}
          </Botao>
        </form>
      )}
    </main>
  );
}

export function AguardandoAprovacao() {
  const { data: membro, isLoading } = useSessao();
  const navegar = useNavigate();
  if (isLoading) return null;
  if (!membro) return <Navigate to="/entrar" replace />;
  if (membro.aprovado) return <Navigate to="/" replace />;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col px-5 pt-14 pb-8">
      <Logo tamanho={56} />
      <span className="mt-8 flex size-14 items-center justify-center rounded-2xl bg-dourado-suave text-dourado-texto">
        <Clock size={28} aria-hidden />
      </span>
      <h1 className="mt-4 text-titulo">Cadastro recebido, {membro.nome.split(' ')[0]}!</h1>
      <p className="mt-2 text-corpo text-texto-2">
        Um ADM do ministério precisa aprovar seu acesso. Assim que isso acontecer, o app abre normalmente neste aparelho.
      </p>
      <Botao
        variante="terciario"
        className="mt-auto"
        icone={<LogOut size={18} aria-hidden />}
        onClick={async () => {
          await fonte.sair();
          navegar('/entrar', { replace: true });
        }}
      >
        Sair
      </Botao>
    </main>
  );
}
