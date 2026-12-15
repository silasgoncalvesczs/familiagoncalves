-- =====================================================================
-- CORREIO DE NATAL · banco de dados no Supabase
-- Cole tudo em: Painel do Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (o script é idempotente).
-- =====================================================================

-- 1) Mensagens -------------------------------------------------------
create table if not exists public.mensagens (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (char_length(nome)  between 1 and 60),
  texto      text not null check (char_length(texto) between 1 and 1000),
  uid        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lida       boolean not null default false,
  criada_em  timestamptz not null default now(),
  lida_em    timestamptz
);

create index if not exists mensagens_uid_idx on public.mensagens (uid);
create index if not exists mensagens_criada_em_idx on public.mensagens (criada_em);

-- 2) Quem é da família (pode ler todas, marcar e apagar) ----------------
create table if not exists public.familia (
  email text primary key
);

-- >>> TROQUE pelo seu e-mail (e acrescente outros familiares, se quiser) <<<
insert into public.familia (email) values
  ('silassilvaczs@hotmail.com')
  -- , ('outro.familiar@gmail.com')
on conflict do nothing;

create or replace function public.eh_familia()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (
       select 1 from public.familia f
       where lower(f.email) = lower(auth.jwt() ->> 'email')
     );
$$;

revoke all on function public.eh_familia() from public, anon;
grant execute on function public.eh_familia() to authenticated;

-- 3) Segurança (Row Level Security) ----------------------------------
alter table public.mensagens enable row level security;
alter table public.familia   enable row level security;  -- sem políticas: ninguém lê pela API

-- colunas que cada um pode gravar
revoke insert, update on public.mensagens from anon, authenticated;
grant  select, delete on public.mensagens to authenticated;
grant  insert (nome, texto)    on public.mensagens to authenticated;
grant  update (lida, lida_em)  on public.mensagens to authenticated;

drop policy if exists "visitante envia"        on public.mensagens;
drop policy if exists "cada um le as suas"     on public.mensagens;
drop policy if exists "familia marca"          on public.mensagens;
drop policy if exists "familia apaga"          on public.mensagens;

-- qualquer visitante (login anônimo automático) envia mensagem em seu próprio nome
create policy "visitante envia" on public.mensagens
  for insert to authenticated
  with check (uid = auth.uid() and lida = false);

-- quem enviou vê só as suas; a família vê todas
create policy "cada um le as suas" on public.mensagens
  for select to authenticated
  using (uid = auth.uid() or public.eh_familia());

-- só a família marca como lida/não lida e apaga
create policy "familia marca" on public.mensagens
  for update to authenticated
  using (public.eh_familia())
  with check (public.eh_familia());

create policy "familia apaga" on public.mensagens
  for delete to authenticated
  using (public.eh_familia());

-- 4) Tempo real (avisa a família quando chega mensagem nova) -----------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mensagens'
  ) then
    alter publication supabase_realtime add table public.mensagens;
  end if;
end $$;
