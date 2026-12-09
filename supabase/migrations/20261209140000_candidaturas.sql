-- LB Gênios: candidaturas. Executar no projecto Supabase ligado ao site.
-- A coluna codigo guarda apenas o SHA-256 do código enviado ao candidato; o código original nunca é persistido.
-- A chave service_role/secret deve permanecer exclusivamente no servidor Vercel.

create table if not exists public.candidaturas (
  id uuid primary key default gen_random_uuid(),
  foto_url text not null,
  nome text not null,
  email text not null,
  telefone text not null,
  area text not null,
  mensagem text not null default '',
  codigo text not null unique,
  status text not null default 'pendente'
    check (status in ('pendente', 'em_analise', 'aprovado', 'reprovado')),
  created_at timestamptz not null default now(),
  mensagem_admin text,
  updated_at timestamptz not null default now()
);

create index if not exists candidaturas_email_created_at_idx
  on public.candidaturas (email, created_at desc);

alter table public.candidaturas enable row level security;
revoke all on table public.candidaturas from public, anon, authenticated;
grant select, insert, update, delete on table public.candidaturas to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidaturas-private',
  'candidaturas-private',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
