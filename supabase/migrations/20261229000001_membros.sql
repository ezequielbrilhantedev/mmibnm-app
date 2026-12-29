-- MM IBNM 2.0 · membros, cadastro e permissões
-- Regra geral: visitante sem login não acessa nada; só membro APROVADO lê conteúdo interno;
-- escrever depende da área liberada. O que decide papel e situação só muda por função.

create schema privado;   -- funções de apoio: fora da API
grant usage on schema privado to authenticated;

-- O Supabase libera tudo por padrão em public; aqui cada acesso é dado à mão.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.papel_membro as enum ('membro', 'adm', 'principal');
create type public.situacao_membro as enum ('esperando', 'aprovado', 'recusado', 'pausado');

create table public.membros (
  id            uuid primary key references auth.users (id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 2 and 80),
  foto          text,                        -- caminho no bucket "fotos"
  aniversario   text check (aniversario ~ '^[0-9]{2}-[0-9]{2}$'),  -- MM-DD, copiado do nascimento
  vocais        text[] not null default '{}',
  instrumentos  text[] not null default '{}',
  tecnica       text[] not null default '{}',
  papel         public.papel_membro not null default 'membro',
  situacao      public.situacao_membro not null default 'esperando',
  enviado_em    timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (papel = 'membro' or situacao in ('aprovado', 'pausado'))
);

-- Dados pessoais à parte: a regra de acesso do Postgres vale por linha, não por coluna.
create table public.membros_contato (
  membro_id   uuid primary key references public.membros (id) on delete cascade,
  whatsapp    text check (whatsapp ~ '^[0-9]{10,13}$'),   -- só dígitos, com DDD
  nascimento  date check (nascimento >= date '1900-01-01'),
  email       text,                                       -- cópia do e-mail de login
  updated_at  timestamptz not null default now()
);

create table public.permissoes_secao (
  membro_id  uuid not null references public.membros (id) on delete cascade,
  secao      text not null check (secao in ('setlist', 'musicas', 'escala', 'avisos', 'membros')),
  primary key (membro_id, secao)
);

-- Quem aprovou ou recusou, e quando. Só o ADM principal lê.
create table public.cadastro_decisoes (
  id            bigint generated always as identity primary key,
  membro_id     uuid not null references public.membros (id) on delete cascade,
  situacao      public.situacao_membro not null,
  decidido_por  uuid references public.membros (id) on delete set null,
  decidido_em   timestamptz not null default now()
);
create index on public.cadastro_decisoes (membro_id, decidido_em desc);
create index on public.cadastro_decisoes (decidido_por);

-- Quem ajudou alguém a entrar. Só o servidor escreve.
create table public.ajudas_entrada (
  id          bigint generated always as identity primary key,
  membro_id   uuid not null references public.membros (id) on delete cascade,
  tipo        text not null check (tipo in ('email', 'link')),
  criado_por  uuid references public.membros (id) on delete set null,
  criado_em   timestamptz not null default now()
);
create index on public.ajudas_entrada (membro_id, criado_em desc);
create index on public.ajudas_entrada (criado_por);

-- ---------------------------------------------------------------------------
-- Quem pode o quê
-- ---------------------------------------------------------------------------
create function privado.eh_principal() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where id = auth.uid() and papel = 'principal' and situacao = 'aprovado');
$$;

create function privado.eh_aprovado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where id = auth.uid() and situacao = 'aprovado');
$$;

-- O ADM principal cuida de tudo; o ADM, só das áreas liberadas.
create function privado.tem_secao(p_secao text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.eh_principal() or exists (
    select 1 from public.membros m join public.permissoes_secao p on p.membro_id = m.id
    where m.id = auth.uid() and m.papel = 'adm' and m.situacao = 'aprovado' and p.secao = p_secao);
$$;

-- Quem cuida dos membros vê e edita aprovados e pausados, mas não edita o ADM principal.
create function privado.cuida_do_contato(p_id uuid, p_editar boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.eh_principal() or (privado.tem_secao('membros') and exists (
    select 1 from public.membros m where m.id = p_id and m.situacao in ('aprovado', 'pausado')
      and (m.papel <> 'principal' or not p_editar)));
$$;

-- ---------------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------------
create function privado.tocar_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;

create trigger trg_membros_upd before update on public.membros
  for each row execute function privado.tocar_updated_at();

-- O ministério nunca fica sem ADM principal, nem mexendo direto no banco.
create function privado.protege_ultimo_principal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.papel = 'principal' and old.situacao = 'aprovado'
     and (tg_op = 'DELETE' or new.papel <> 'principal' or new.situacao <> 'aprovado') then
    perform pg_advisory_xact_lock(hashtext('mmibnm:principal'));  -- dois saindo ao mesmo tempo
    if not exists (select 1 from public.membros
                   where papel = 'principal' and situacao = 'aprovado' and id <> old.id) then
      raise exception 'O ministério precisa de ao menos um ADM principal' using errcode = '23514';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger trg_membros_ultimo_principal before update or delete on public.membros
  for each row execute function privado.protege_ultimo_principal();

-- O e-mail vem sempre do login; ninguém escreve outro por cima.
create function privado.completa_contato() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.email := (select u.email from auth.users u where u.id = new.membro_id);
  return new;
end $$;
create trigger trg_contato_completa before insert or update on public.membros_contato
  for each row execute function privado.completa_contato();

-- Os outros membros veem só o dia e o mês.
create function privado.copia_aniversario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.membros set aniversario = to_char(new.nascimento, 'MM-DD')
  where id = new.membro_id and aniversario is distinct from to_char(new.nascimento, 'MM-DD');
  return null;
end $$;
create trigger trg_contato_aniversario after insert or update on public.membros_contato
  for each row execute function privado.copia_aniversario();

create function privado.copia_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.membros_contato set email = new.email where membro_id = new.id;
  return null;
end $$;
create trigger trg_mmibnm_email after update of email on auth.users
  for each row execute function privado.copia_email();

-- ---------------------------------------------------------------------------
-- Funções que o app chama
-- ---------------------------------------------------------------------------

-- Cadastro e perfil. Primeiro envio e reenvio de recusado entram em "esperando".
create function public.salvar_meu_cadastro(
  p_nome text, p_whatsapp text, p_nascimento date,
  p_vocais text[], p_instrumentos text[], p_tecnica text[]
) returns public.situacao_membro
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := auth.uid();
  v_zap text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  v_situacao public.situacao_membro;
begin
  if v_id is null then
    raise exception 'Entre na sua conta para continuar' using errcode = '42501';
  end if;
  if p_nascimento is null or p_nascimento > current_date then
    raise exception 'Confira a data de nascimento' using errcode = '22023';
  end if;
  if length(v_zap) not between 10 and 13 then
    raise exception 'Confira o WhatsApp: DDD e número' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_vocais, '{}') || coalesce(p_instrumentos, '{}') || coalesce(p_tecnica, '{}')) = 0 then
    raise exception 'Marque ao menos uma função' using errcode = '22023';
  end if;

  select situacao into v_situacao from public.membros where id = v_id for update;
  if v_situacao = 'pausado' then
    raise exception 'Seu acesso está pausado' using errcode = '42501';
  end if;

  insert into public.membros as m (id, nome, vocais, instrumentos, tecnica)
  values (v_id, trim(p_nome), coalesce(p_vocais, '{}'), coalesce(p_instrumentos, '{}'), coalesce(p_tecnica, '{}'))
  on conflict (id) do update set
    nome = excluded.nome, vocais = excluded.vocais,
    instrumentos = excluded.instrumentos, tecnica = excluded.tecnica,
    enviado_em = case when m.situacao = 'recusado' then now() else m.enviado_em end,
    situacao = case when m.situacao = 'recusado' then 'esperando' else m.situacao end
  returning situacao into v_situacao;

  insert into public.membros_contato (membro_id, whatsapp, nascimento) values (v_id, v_zap, p_nascimento)
  on conflict (membro_id) do update set whatsapp = excluded.whatsapp, nascimento = excluded.nascimento;
  return v_situacao;
end $$;

-- Aprovar, recusar ou voltar atrás. Quem já entrou só volta nos 10 minutos do "Desfazer";
-- depois disso, o caminho é pausar o acesso.
create function public.decidir_cadastro(p_id uuid, p_situacao public.situacao_membro) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.membros;
begin
  if not privado.eh_principal() then
    raise exception 'Só o ADM principal decide cadastros' using errcode = '42501';
  end if;
  if p_situacao = 'pausado' then
    raise exception 'Situação inválida para um cadastro' using errcode = '22023';
  end if;
  select * into v from public.membros where id = p_id for update;
  if not found then
    raise exception 'Cadastro não encontrado' using errcode = 'P0002';
  end if;
  if v.situacao = p_situacao then return; end if;
  if v.situacao = 'pausado' or (v.situacao = 'aprovado' and (v.papel <> 'membro' or not exists (
       select 1 from public.cadastro_decisoes d
       where d.membro_id = p_id and d.situacao = 'aprovado' and d.decidido_em > now() - interval '10 minutes'))) then
    raise exception 'Esta pessoa já é membro' using errcode = '22023';
  end if;
  update public.membros set situacao = p_situacao where id = p_id;
  insert into public.cadastro_decisoes (membro_id, situacao, decidido_por) values (p_id, p_situacao, auth.uid());
end $$;

-- Apaga de vez um cadastro recusado, junto com o login.
create function public.apagar_cadastro(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.eh_principal() then
    raise exception 'Só o ADM principal apaga cadastros' using errcode = '42501';
  end if;
  perform 1 from public.membros where id = p_id and situacao = 'recusado' for update;
  if not found then
    raise exception 'Só dá para apagar um cadastro recusado' using errcode = '22023';
  end if;
  delete from auth.users where id = p_id;
end $$;

-- Para ajudar quem não consegue entrar: usa Google ou senha? Já pediu senha nova?
create function public.como_entra(p_id uuid)
returns table (provedores text[], pediu_senha_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.eh_principal() then
    raise exception 'Só o ADM principal vê como a pessoa entra' using errcode = '42501';
  end if;
  return query select
    array(select i.provider::text from auth.identities i where i.user_id = u.id order by 1), u.recovery_sent_at
  from auth.users u join public.membros m on m.id = u.id where u.id = p_id;
end $$;

-- ---------------------------------------------------------------------------
-- Acesso
-- ---------------------------------------------------------------------------
alter table public.membros           enable row level security;
alter table public.membros_contato   enable row level security;
alter table public.permissoes_secao  enable row level security;
alter table public.cadastro_decisoes enable row level security;
alter table public.ajudas_entrada    enable row level security;

grant select on public.membros, public.membros_contato, public.permissoes_secao,
  public.cadastro_decisoes, public.ajudas_entrada to authenticated;
-- Papel, situação, e-mail e aniversário ficam de fora de propósito.
grant update (nome, foto, vocais, instrumentos, tecnica) on public.membros to authenticated;
grant update (whatsapp, nascimento) on public.membros_contato to authenticated;
grant insert, delete on public.permissoes_secao to authenticated;

create policy membros_ler on public.membros for select to authenticated using (
  id = (select auth.uid())
  or (situacao = 'aprovado' and (select privado.eh_aprovado()))
  or (situacao = 'pausado' and (select privado.tem_secao('membros')))
  or (select privado.eh_principal()));
create policy membros_editar on public.membros for update to authenticated
  using ((id = (select auth.uid()) and (select privado.eh_aprovado())) or privado.cuida_do_contato(id, true))
  with check ((id = (select auth.uid()) and (select privado.eh_aprovado())) or privado.cuida_do_contato(id, true));

create policy contato_ler on public.membros_contato for select to authenticated
  using (membro_id = (select auth.uid()) or privado.cuida_do_contato(membro_id, false));
create policy contato_editar on public.membros_contato for update to authenticated
  using ((membro_id = (select auth.uid()) and (select privado.eh_aprovado())) or privado.cuida_do_contato(membro_id, true))
  with check ((membro_id = (select auth.uid()) and (select privado.eh_aprovado())) or privado.cuida_do_contato(membro_id, true));

create policy permissoes_ler on public.permissoes_secao for select to authenticated
  using (membro_id = (select auth.uid()) or (select privado.eh_principal()));
create policy permissoes_criar on public.permissoes_secao for insert to authenticated
  with check ((select privado.eh_principal()));
create policy permissoes_tirar on public.permissoes_secao for delete to authenticated
  using ((select privado.eh_principal()));

create policy decisoes_ler on public.cadastro_decisoes for select to authenticated
  using ((select privado.eh_principal()));
create policy ajudas_ler on public.ajudas_entrada for select to authenticated
  using ((select privado.eh_principal()));

grant execute on function privado.eh_principal(), privado.eh_aprovado(), privado.tem_secao(text),
  privado.cuida_do_contato(uuid, boolean) to authenticated;
grant execute on function
  public.salvar_meu_cadastro(text, text, date, text[], text[], text[]),
  public.decidir_cadastro(uuid, public.situacao_membro),
  public.apagar_cadastro(uuid), public.como_entra(uuid) to authenticated;
