import { LogOut, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTema, type Tema } from '../app/preferencias';
import { fonte } from '../data';
import { useSessao } from '../data/consultas';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { Avatar } from '../ui/diversos';
import { GrupoMenu, LinhaMenu } from '../ui/LinhaMenu';
import { Segmentado } from '../ui/Segmentado';
import { Sheet } from '../ui/Sheet';

const PAPEIS = { membro: 'Membro', adm: 'ADM', principal: 'ADM principal' } as const;

/** Só entra aqui o que já funciona: nada de "em breve". */
export default function Mais() {
  const { data: eu } = useSessao();
  const [tema, setTema] = useTema();
  const [instalar, setInstalar] = useState(false);
  const navegar = useNavigate();

  return (
    <>
      <BarraTopo titulo="Mais" />
      {eu && (
        <div className="flex min-h-18 items-center gap-4 px-1">
          <Avatar nome={eu.nome} foto={eu.fotoUrl} voce tamanho={52} />
          <div>
            <p className="text-subtitulo">{eu.nome}</p>
            <p className="text-legenda text-texto-2">{[PAPEIS[eu.papel], [...eu.vocais, ...eu.instrumentos].join(', ')].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-6">
        <section>
          <h2 className="mb-2 text-sobretitulo uppercase text-texto-2">Aparência</h2>
          <Segmentado<Tema>
            rotulo="Tema"
            valor={tema}
            aoMudar={setTema}
            opcoes={[
              { valor: 'claro', rotulo: 'Claro' },
              { valor: 'escuro', rotulo: 'Escuro' },
              { valor: 'auto', rotulo: 'Automático' },
            ]}
          />
        </section>

        <GrupoMenu titulo="Ajustes">
          <LinhaMenu Icone={Smartphone} rotulo="Instalar o app" onClick={() => setInstalar(true)} />
          <LinhaMenu
            Icone={LogOut}
            rotulo="Sair"
            onClick={async () => {
              await fonte.sair();
              navegar('/entrar', { replace: true });
            }}
          />
        </GrupoMenu>

        <p className="text-center text-legenda text-texto-2">MM IBNM 2.0 · {fonte.tipo === 'demo' ? 'modo demonstração' : 'conectado'}</p>
      </div>

      <Sheet aberto={instalar} aoFechar={() => setInstalar(false)} titulo="Instalar o app" descricao="O app fica na tela inicial e abre mais rápido.">
        <dl className="flex flex-col gap-4">
          <div>
            <dt className="text-subtitulo">Android, no Chrome</dt>
            <dd className="text-corpo text-texto-2">Abra o menu do navegador e toque em Instalar app.</dd>
          </div>
          <div>
            <dt className="text-subtitulo">iPhone, no Safari</dt>
            <dd className="text-corpo text-texto-2">Toque em Compartilhar e depois em Adicionar à Tela de Início.</dd>
          </div>
        </dl>
        <Botao largo className="mt-6" onClick={() => setInstalar(false)}>
          Entendi
        </Botao>
      </Sheet>
    </>
  );
}
