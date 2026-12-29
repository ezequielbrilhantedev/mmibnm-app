import { describe, expect, it } from 'vitest';
import { corresponde, letraInicial, normalizar, posicaoNoTexto, trechoEncontrado } from './busca';
import {
  dataISO,
  fazAniversario,
  fimDaSemana,
  inicioDaSemana,
  lerDataDePlanilha,
  periodoCurto,
  saudacao,
  semanaISO,
} from './calendario';
import { posicaoNoSetlist, proximoSetlist, setlistAnterior, setlistDaSemana } from './setlist';

describe('busca', () => {
  it('ignora acento e caixa', () => {
    expect(normalizar('Ó Jesus, ÉS Rei!')).toBe('o jesus es rei');
    expect(corresponde('fernandin', 'Fernandinho')).toBe(true);
    expect(corresponde('alegria dor', 'Na Alegria Ou na Dor')).toBe(true);
    expect(corresponde('alegria paz', 'Na Alegria Ou na Dor')).toBe(false);
  });

  it('o termo casa com o começo da palavra, nunca com o meio', () => {
    expect(corresponde('graça', 'Graça Inefável')).toBe(true);
    expect(corresponde('graça', 'Consagração')).toBe(false);
    expect(corresponde('rei', 'Este Reino', 'Diante do Trono')).toBe(true);
    expect(corresponde('eino', 'Este Reino')).toBe(false);
    // O artista vem depois do título: a emenda entre os campos não cria palavra nova.
    expect(corresponde('inodi', 'Este Reino', 'Diante do Trono')).toBe(false);
  });

  it('destaca o começo da palavra, mesmo que o trecho apareça antes no meio de outra', () => {
    const texto = 'Em consagração, canto a graça de Deus';
    const p = posicaoNoTexto(texto, 'graça')!;
    expect(texto.slice(p[0], p[1])).toBe('graça');
    expect(p[0]).toBe(texto.indexOf(' graça') + 1);
    expect(posicaoNoTexto('Consagração', 'graça')).toBeNull();
  });

  it('A–Z inclui iniciais acentuadas e põe números em #', () => {
    expect(letraInicial('Ó Pai')).toBe('O');
    expect(letraInicial('Ébano')).toBe('E');
    expect(letraInicial('1000 vozes')).toBe('#');
  });

  it('acha o termo no texto original, com acentos', () => {
    const texto = 'Deves fazê-las com fervor';
    const p = posicaoNoTexto(texto, 'faze')!;
    expect(texto.slice(p[0], p[1])).toBe('fazê');
    expect(posicaoNoTexto(texto, 'nada')).toBeNull();
  });

  it('recorta o trecho da letra em volta do termo', () => {
    const t = trechoEncontrado('Mas as coisas mais humildes por exemplo dar, deves fazê-las com fervor', 'humildes', 10);
    expect(t).toContain('humildes');
    expect(t!.startsWith('…')).toBe(true);
  });
});

describe('calendário (fuso de São Paulo)', () => {
  it('a data é a de São Paulo, não a do aparelho', () => {
    // 02:30 UTC de 30/11 ainda é 29/11 à noite em São Paulo.
    expect(dataISO(new Date('2026-11-30T02:30:00Z'))).toBe('2026-11-29');
    expect(saudacao(new Date('2026-11-29T22:00:00Z'))).toBe('Boa noite'); // 19h
    expect(saudacao(new Date('2026-11-29T12:00:00Z'))).toBe('Bom dia'); // 9h
  });

  it('semana de segunda a domingo e semana ISO', () => {
    expect(inicioDaSemana('2026-11-29')).toBe('2026-11-23'); // domingo
    expect(inicioDaSemana('2026-11-30')).toBe('2026-11-30'); // segunda
    expect(fimDaSemana('2026-11-25')).toBe('2026-11-29');
    expect(semanaISO('2026-11-26')).toBe('2026-W48');
    expect(semanaISO('2027-01-01')).toBe('2026-W53');
  });

  it('formata o período como no design', () => {
    expect(periodoCurto('2026-11-25', '2026-11-29')).toBe('25 A 29 NOV');
    expect(periodoCurto('2026-11-28', '2026-12-02')).toBe('28 NOV A 2 DEZ');
  });

  it('aniversário compara só dia e mês', () => {
    expect(fazAniversario('1990-11-26', '2026-11-26')).toBe(true);
    expect(fazAniversario('11-26', '2026-11-26')).toBe(true);
    expect(fazAniversario('1990-11-27', '2026-11-26')).toBe(false);
  });

  it('lê datas de planilha em vários formatos', () => {
    expect(lerDataDePlanilha('7-Jun', 2026)).toBe('2026-06-07');
    expect(lerDataDePlanilha('2-Aug', 2026)).toBe('2026-08-02');
    expect(lerDataDePlanilha('07/06', 2026)).toBe('2026-06-07');
    expect(lerDataDePlanilha('7 de junho', 2026)).toBe('2026-06-07');
    expect(lerDataDePlanilha('07/06/27', 2026)).toBe('2027-06-07');
    expect(lerDataDePlanilha('31/02', 2026)).toBeNull();
    expect(lerDataDePlanilha('ensaio', 2026)).toBeNull();
  });
});

describe('setlist da semana', () => {
  const s = (id: string, inicio: string, fim: string, publicado = true) => ({ id, inicio, fim, publicado });
  const lista = [
    s('a', '2026-11-18', '2026-11-22'),
    s('b', '2026-11-25', '2026-11-29'),
    s('c', '2026-12-02', '2026-12-06'),
    s('rascunho', '2026-12-09', '2026-12-13', false),
  ];

  it('durante o período, vale o setlist em andamento', () => {
    expect(setlistDaSemana(lista, '2026-11-26')?.id).toBe('b');
    expect(proximoSetlist(lista, '2026-11-26')?.id).toBe('c');
    expect(setlistAnterior(lista, '2026-11-26')?.id).toBe('a');
  });

  it('na segunda-feira, o da nova semana já assume mesmo antes do início', () => {
    expect(setlistDaSemana(lista, '2026-11-30')?.id).toBe('c');
    expect(proximoSetlist(lista, '2026-11-30')).toBeNull(); // rascunho não aparece
  });

  it('sem setlist publicado para a semana, mostra vazio e oferece o anterior', () => {
    expect(setlistDaSemana(lista, '2026-12-07')).toBeNull();
    expect(setlistAnterior(lista, '2026-12-07')?.id).toBe('c');
  });

  it('um setlist de daqui a três semanas não vira "esta semana"', () => {
    expect(setlistDaSemana([s('x', '2026-12-20', '2026-12-27')], '2026-11-26')).toBeNull();
    expect(proximoSetlist([s('x', '2026-12-20', '2026-12-27')], '2026-11-26')?.id).toBe('x');
  });

  it('posição no culto conta todos os eventos', () => {
    const eventos = [
      { id: 'qua', nome: 'Quarta-feira', itens: ['cc:20', 'cc:132', 'm:teu-reino'] },
      { id: 'ebd', nome: 'EBD', itens: ['m:alegria'] },
      { id: 'noite', nome: 'Culto da noite', itens: ['cc:417', 'cc:434'] },
    ];
    const p = posicaoNoSetlist(eventos, (i) => i === 'cc:417')!;
    expect([p.posicao, p.total, p.evento.nome]).toEqual([5, 6, 'Culto da noite']);
    expect(p.anterior?.item).toBe('m:alegria');
    expect(p.proximo?.item).toBe('cc:434');
    expect(posicaoNoSetlist(eventos, (i) => i === 'cc:434')!.proximo).toBeNull();
  });
});
