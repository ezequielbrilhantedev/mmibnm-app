import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Campo, CampoBusca } from './Campo';
import { ErroCarregar } from './estados';
import { Interruptor } from './Interruptor';
import { Segmentado } from './Segmentado';
import { Sheet } from './Sheet';
import { ProvedorToast, useToast } from './Toast';

describe('Campo', () => {
  it('liga o rótulo e a mensagem de erro ao campo', () => {
    render(<Campo rotulo="WhatsApp" ajuda="Com DDD" erro="Faltam números." />);
    const campo = screen.getByLabelText('WhatsApp');
    expect(campo).toBeInvalid();
    expect(campo).toHaveAccessibleDescription('Faltam números.');
    expect(screen.queryByText('Com DDD')).not.toBeInTheDocument();
  });

  it('a busca só mostra "Limpar" quando há texto', async () => {
    const Tela = () => {
      const [v, setV] = useState('');
      return <CampoBusca rotulo="Buscar" valor={v} aoMudar={setV} />;
    };
    render(<Tela />);
    expect(screen.queryByRole('button', { name: 'Limpar busca' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar'), 'reino');
    await userEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
    expect(screen.getByLabelText('Buscar')).toHaveValue('');
  });
});

describe('controles', () => {
  it('o interruptor informa o estado e avisa a mudança', async () => {
    const aoMudar = vi.fn();
    render(<Interruptor ligado rotulo="Tela sempre ligada" aoMudar={aoMudar} />);
    const chave = screen.getByRole('switch', { name: 'Tela sempre ligada' });
    expect(chave).toBeChecked();
    await userEvent.click(chave);
    expect(aoMudar).toHaveBeenCalledWith(false);
  });

  it('o segmentado marca só a opção escolhida', async () => {
    const aoMudar = vi.fn();
    render(
      <Segmentado
        rotulo="Tema"
        valor="claro"
        aoMudar={aoMudar}
        opcoes={[
          { valor: 'claro', rotulo: 'Claro' },
          { valor: 'escuro', rotulo: 'Escuro' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Claro');
    await userEvent.click(screen.getByRole('button', { name: 'Escuro' }));
    expect(aoMudar).toHaveBeenCalledWith('escuro');
  });
});

describe('folha', () => {
  it('fecha no Esc e devolve o foco a quem abriu', async () => {
    const Tela = () => {
      const [aberto, setAberto] = useState(false);
      return (
        <>
          <button onClick={() => setAberto(true)}>Abrir</button>
          <Sheet aberto={aberto} aoFechar={() => setAberto(false)} titulo="Tom">
            conteúdo
          </Sheet>
        </>
      );
    };
    render(<Tela />);
    await userEvent.click(screen.getByText('Abrir'));
    expect(screen.getByRole('dialog', { name: 'Tom' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Abrir')).toHaveFocus();
  });
});

describe('retorno', () => {
  it('o aviso com "Desfazer" desfaz uma vez e some', async () => {
    const desfazer = vi.fn();
    const Tela = () => {
      const toast = useToast();
      return <button onClick={() => toast('Guardado nos favoritos', { rotulo: 'Desfazer', fazer: desfazer })}>Favoritar</button>;
    };
    render(
      <ProvedorToast>
        <Tela />
      </ProvedorToast>,
    );
    await userEvent.click(screen.getByText('Favoritar'));
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(desfazer).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Guardado nos favoritos')).not.toBeInTheDocument();
  });

  it('o erro diz o que falhou e deixa tentar de novo', async () => {
    const tentar = vi.fn();
    render(<ErroCarregar oQue="a escala" tentar={tentar} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não deu para carregar a escala');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(tentar).toHaveBeenCalledTimes(1);
  });
});
