-- LB Gênios: CV PDF em armazenamento privado e desafios temporários de verificação por email.
-- Os códigos são guardados apenas como hash; esta tabela só pode ser lida/escrita pelo servidor.

alter table public.candidaturas
  add column if not exists curriculo_url text;

create table if not exists public.candidatura_email_verifications (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  verified_at timestamptz,
  consumed_at timestamptz,
  curriculo_path text,
  created_at timestamptz not null default now()
);

create index if not exists candidatura_email_verifications_email_created_at_idx
  on public.candidatura_email_verifications (email, created_at desc);

alter table public.candidatura_email_verifications enable row level security;
revoke all on table public.candidatura_email_verifications from public, anon, authenticated;
grant select, insert, update, delete on table public.candidatura_email_verifications to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidaturas-private',
  'candidaturas-private',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
