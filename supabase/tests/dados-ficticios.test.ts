// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { criarBanco, criarMembro, recusa } from './banco';

const DADOS = readFileSync('supabase/dados-ficticios.sql', 'utf8');

it('rodar de novo refaz a semana sem duplicar pessoas', async () => {
  const db = await criarBanco();
  await db.exec(DADOS);
  await db.exec(DADOS);
  const r = await db.query(`select (select count(*)::int from membros) pessoas, (select count(*)::int from setlists) setlists,
    (select count(*)::int from cultos) cultos, (select count(*)::int from musicas) musicas, (select count(*)::int from presencas) presencas`);
  expect(r.rows[0]).toEqual({ pessoas: 12, setlists: 2, cultos: 3, musicas: 3, presencas: 2 });
});

it('recusa rodar em um banco com contas de verdade', async () => {
  const db = await criarBanco();
  await criarMembro(db, { nome: 'Conta Real' }); // e-mail fora de example.com
  expect(await recusa(db.exec(DADOS))).toMatch(/contas de verdade/);
  expect((await db.query('select * from setlists')).rows).toHaveLength(0);
});
