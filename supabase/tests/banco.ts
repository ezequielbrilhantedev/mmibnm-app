// Seam do banco: aplica as migrações num Postgres em memória (PGlite) com um "auth" mínimo
// igual ao do Supabase, e executa consultas como cada papel (anônimo, membro, ADM…).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite, type Transaction } from '@electric-sql/pglite';

// Inclui os acessos que o Supabase dá por padrão: a migração é que precisa tirá-los.
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

  create schema auth;
  create table auth.users (id uuid primary key, email text, recovery_sent_at timestamptz,
    instance_id uuid, aud text, role text, email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
    created_at timestamptz, updated_at timestamptz, confirmation_token text, recovery_token text, email_change text, email_change_token_new text);
  create table auth.identities (user_id uuid references auth.users (id) on delete cascade, provider text,
    provider_id text, identity_data jsonb, created_at timestamptz, updated_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;

  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;

  create publication supabase_realtime;
`;

export async function criarBanco(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE);
  const pasta = path.resolve(process.cwd(), 'supabase/migrations');
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(path.join(pasta, arquivo), 'utf8'));
  }
  return db;
}

export type Papel = 'membro' | 'adm' | 'principal';
export type Situacao = 'esperando' | 'aprovado' | 'recusado' | 'pausado';

/** Cria um usuário do Auth e o membro (como o SQL Editor faria). */
export async function criarMembro(
  db: PGlite,
  dados: { nome: string; papel?: Papel; situacao?: Situacao; secoes?: string[] },
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${id}@teste.local`]);
  await db.query('insert into public.membros (id, nome, papel, situacao) values ($1, $2, $3, $4)', [
    id,
    dados.nome,
    dados.papel ?? 'membro',
    dados.situacao ?? 'aprovado',
  ]);
  await db.query(`insert into public.membros_contato (membro_id, whatsapp, nascimento) values ($1, '84900001234', '1998-03-14')`, [id]);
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
