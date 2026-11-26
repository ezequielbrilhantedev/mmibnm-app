// Seam do banco: aplica as migrações num Postgres em memória (PGlite) com um "auth" mínimo
// igual ao do Supabase, e executa consultas como cada papel (anônimo, membro, ADM…).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite, type Transaction } from '@electric-sql/pglite';

const AUTH_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

const GRANTS = `
  grant usage on schema public to anon, authenticated;
  grant all on all tables in schema public to anon, authenticated;
  grant all on all sequences in schema public to anon, authenticated;
`;

export async function criarBanco(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(AUTH_STUB);
  const pasta = path.resolve(process.cwd(), 'supabase/migrations');
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(path.join(pasta, arquivo), 'utf8'));
  }
  await db.exec(GRANTS);
  return db;
}

export type Papel = 'membro' | 'adm' | 'principal';

/** Cria um usuário do Auth e o membro (como o SQL Editor faria). */
export async function criarMembro(
  db: PGlite,
  dados: { nome: string; papel?: Papel; aprovado?: boolean; secoes?: string[] },
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${id}@teste.local`]);
  await db.query('insert into public.membros (id, nome, papel, aprovado) values ($1, $2, $3, $4)', [
    id,
    dados.nome,
    dados.papel ?? 'membro',
    dados.aprovado ?? true,
  ]);
  for (const s of dados.secoes ?? []) {
    await db.query('insert into public.permissoes_secao (membro_id, secao) values ($1, $2)', [id, s]);
  }
  return id;
}

/**
 * Roda `fn` como o usuário `id` (ou anônimo, se null), numa transação desfeita no fim.
 * Assim cada teste vê o banco igual e só observa o que o papel consegue fazer.
 */
export async function como<T>(db: PGlite, id: string | null, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  let resultado!: T;
  let erro: unknown;
  await db
    .transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [id ?? '']);
      await tx.exec(`set local role ${id ? 'authenticated' : 'anon'}`);
      try {
        resultado = await fn(tx);
      } catch (e) {
        erro = e;
      }
      await tx.rollback();
    })
    .catch(() => undefined);
  if (erro) throw erro;
  return resultado;
}

/** Espera que a operação seja recusada pelo banco (RLS, permissão ou regra). */
export async function recusa(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('Era para o banco recusar, mas aceitou');
}
