import { readFileSync } from 'node:fs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, () => undefined], updateServiceWorker: () => Promise.resolve() }),
}));

// Terça-feira à noite: a semana de exemplo tem culto na quarta e no domingo.
const AGORA = new Date('2026-12-29T20:00:00-03:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: AGORA });
  localStorage.clear();
  sessionStorage.clear();
  // Os hinários são os reais, lidos do disco.
  vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public${url}`, 'utf8')));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function abrir(caminho = '/') {
  window.history.pushState({}, '', caminho);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <App />
    </QueryClientProvider>,
  );
}

async function entrarComo(nome: string) {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(nome) }));
}

describe('entrar', () => {
  it('membro vê o setlist da semana e a própria escala', async () => {
    abrir();
    await entrarComo('Ana Souza');
    expect(await screen.findByRole('heading', { name: 'Boa noite, Ana' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Brilhe a vossa luz' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Violão · Culto da noite' })).toBeInTheDocument();
  });

  it('quem ainda não foi aprovado só vê a espera', async () => {
    abrir('/setlist');
    await entrarComo('Novo Cadastro');
    expect(await screen.findByRole('heading', { name: /Cadastro recebido/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});

describe('do setlist ao leitor', () => {
  it('abre o hino do culto e segue para a próxima música', async () => {
    abrir('/setlist');
    await entrarComo('Ana Souza');
    await userEvent.click(await screen.findByRole('link', { name: /Brilha no Viver/ }));
    expect(await screen.findByRole('heading', { name: 'Brilha no Viver' })).toBeInTheDocument();
    expect(screen.getByText('5 de 6')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Próxima/ }));
    expect(await screen.findByRole('heading', { name: 'Onde os Obreiros' })).toBeInTheDocument();
  });

  it('favoritar pode ser desfeito', async () => {
    abrir('/ler/cc:417');
    await entrarComo('Ana Souza');
    await userEvent.click(await screen.findByRole('button', { name: 'Mais' }));
    await userEvent.click(screen.getByRole('button', { name: 'Favoritar' }));
    expect(await screen.findByText('Guardado nos favoritos')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mais' }));
    expect(await screen.findByRole('button', { name: 'Favoritar' })).toBeInTheDocument();
  });
});

describe('escala', () => {
  it('a resposta de presença aparece no culto', async () => {
    abrir('/escala');
    await entrarComo('Ana Souza');
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar presença' }));
    const folha = within(screen.getByRole('dialog', { name: 'Você vai?' }));
    expect(folha.getByRole('button', { name: 'Enviar resposta' })).toBeDisabled();
    await userEvent.click(folha.getByRole('radio', { name: 'Vou' }));
    await userEvent.click(folha.getByRole('button', { name: 'Enviar resposta' }));
    expect(await screen.findByText('Você vai')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mudar resposta' })).toBeInTheDocument();
  });
});

describe('busca', () => {
  it('acha hinos pelo começo da palavra, sem trazer pedaços do meio', async () => {
    abrir('/buscar');
    await entrarComo('Ana Souza');
    await userEvent.type(await screen.findByLabelText('Buscar música, hino ou trecho'), 'graça');
    const hinos = within((await screen.findByRole('heading', { name: /^Hinos/ })).closest('section')!);
    const titulos = hinos.getAllByRole('link').map((l) => l.textContent ?? '');
    expect(titulos.length).toBeGreaterThan(0);
    for (const t of titulos) expect(t).toMatch(/(^|[^\p{L}])graça/iu);
  });
});

describe('menu Mais', () => {
  it.each(['Ana Souza', 'Bruno Lima'])('mostra a %s só o que já funciona', async (nome) => {
    abrir('/mais');
    await entrarComo(nome);
    expect(await screen.findByRole('button', { name: 'Sair' })).toBeEnabled();
    expect(screen.queryByText(/em breve/i)).not.toBeInTheDocument();
    for (const b of screen.getAllByRole('button')) expect(b).toBeEnabled();
  });
});
