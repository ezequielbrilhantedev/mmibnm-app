import {
  Archive,
  BookOpen,
  ChevronRight,
  Coins,
  Download,
  History,
  LogOut,
  Megaphone,
  Mic2,
  Music2,
  Settings,
  ShieldCheck,
  Timer,
  User,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTema, type Tema } from '../app/preferencias';
import { fonte } from '../data';
import { useSessao } from '../data/consultas';
import { Avatar } from '../ui/diversos';
import { BarraTopo } from '../ui/BarraTopo';
import { Segmentado } from '../ui/Segmentado';

function Item({ Icone, rotulo, emBreve, onClick }: { Icone: typeof User; rotulo: string; emBreve?: boolean; onClick?: () => void }) {
  return (
    <li>
      <button
        type="button"
        disabled={emBreve && !onClick}
        onClick={onClick}
        className="flex min-h-14 w-full items-center gap-3 px-1 text-left text-[16px] font-semibold disabled:text-texto-2"
      >
        <Icone size={22} className="text-primaria" aria-hidden />
        <span className="flex-1">{rotulo}</span>
        {emBreve ? (
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-texto-2">em breve</span>
        ) : (
          <ChevronRight size={18} className="text-apoio" aria-hidden />
        )}
      </button>
    </li>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-sobretitulo uppercase text-texto-2">{titulo}</h2>
      <ul className="divide-y divide-borda rounded-2xl border border-borda bg-surface px-3">{children}</ul>
    </section>
  );
}

export default function Mais() {
  const { data: eu } = useSessao();
  const [tema, setTema] = useTema();
  const navegar = useNavigate();
  const ehAdm = !!eu && eu.papel !== 'membro';

  return (
    <>
      <BarraTopo titulo="Mais" />
      {eu && (
        <div className="mb-5 flex items-center gap-3">
          <Avatar nome={eu.nome} foto={eu.fotoUrl} voce tamanho={52} />
          <div>
            <p className="text-subtitulo">{eu.nome}</p>
            <p className="text-legenda text-texto-2">
              {eu.papel === 'principal' ? 'ADM principal' : eu.papel === 'adm' ? 'ADM' : 'Membro'} · {[...eu.vocais, ...eu.instrumentos].join(', ') || 'MM IBNM'}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-5">
        <Grupo titulo="Ministério">
          <Item Icone={Mic2} rotulo="Ensaios" emBreve />
          <Item Icone={History} rotulo="Histórico de músicas" emBreve />
          <Item Icone={Coins} rotulo="Setor Financeiro" emBreve />
          <Item Icone={Archive} rotulo="Inventário" emBreve />
          <Item Icone={BookOpen} rotulo="Academia de Música" emBreve />
        </Grupo>

        <Grupo titulo="Ferramentas">
          <Item Icone={Timer} rotulo="Metrônomo" emBreve />
          <Item Icone={Music2} rotulo="Afinador" emBreve />
        </Grupo>

        <section>
          <h2 className="mb-2 text-sobretitulo uppercase text-texto-2">Aparência</h2>
          <Segmentado<Tema>
            rotulo="Tema"
            compacto
            valor={tema}
            aoMudar={setTema}
            opcoes={[
              { valor: 'claro', rotulo: 'Claro' },
              { valor: 'escuro', rotulo: 'Escuro' },
              { valor: 'auto', rotulo: 'Automático' },
            ]}
          />
        </section>

        <Grupo titulo="Conta">
          <Item Icone={User} rotulo="Meu perfil" emBreve />
          <Item Icone={Download} rotulo="Instalar o app" onClick={() => alert('Android (Chrome): menu ⋮ → Instalar app.\niPhone (Safari): Compartilhar → Adicionar à Tela de Início.')} />
          <Item
            Icone={LogOut}
            rotulo="Sair"
            onClick={async () => {
              await fonte.sair();
              navegar('/entrar', { replace: true });
            }}
          />
        </Grupo>

        {ehAdm && (
          <Grupo titulo="Gestão">
            <Item Icone={Settings} rotulo="Montar setlist" emBreve />
            <Item Icone={Megaphone} rotulo="Central de avisos" emBreve />
            <Item Icone={Users} rotulo="Membros" emBreve />
            {eu?.papel === 'principal' && <Item Icone={ShieldCheck} rotulo="Papéis e permissões" emBreve />}
          </Grupo>
        )}

        <p className="text-center text-legenda text-apoio">
          MM IBNM 2.0 · {fonte.tipo === 'demo' ? 'modo demonstração' : 'conectado'}
        </p>
      </div>
    </>
  );
}
