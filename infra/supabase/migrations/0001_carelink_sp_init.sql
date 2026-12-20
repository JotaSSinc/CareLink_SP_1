-- ============================================================================
-- CareLink SP — Initial Production Schema, RLS, Storage & Outbox RPC
-- Target: Supabase / PostgreSQL 15+
-- Covers: REQ-01..11, RN-01..10, A1..A18, CL-17, LGPD Art. 18
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Domain Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('company_pj', 'family_pf', 'professional', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type professional_category as enum ('enfermeiro', 'tecnico', 'auxiliar', 'cuidador');
exception when duplicate_object then null; end $$;

do $$ begin
  create type verification_status as enum ('pendente', 'verificado', 'rejeitado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_status as enum ('trial', 'ativo', 'past_due', 'expirado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type outbox_status as enum ('pending', 'processing', 'sent', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('confirmado', 'recusado', 'estornado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_status as enum ('aberta', 'resolvida');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. Reference Catalogs (Public read-only)
-- ----------------------------------------------------------------------------
create table if not exists areas (
  id text primary key,
  nome text not null,
  zona_macro text not null check (zona_macro in (
    'zona_sul','grande_abc','centro','zona_oeste','zona_norte','zona_leste','campinas','baixada_santista'
  )),
  zona_label text not null,
  municipio text not null
);

create table if not exists specialties (
  id text primary key,
  label text not null,
  exige_coren boolean not null default false,
  descricao text not null
);

-- ----------------------------------------------------------------------------
-- 3. Accounts & Profiles
-- ----------------------------------------------------------------------------
create table if not exists user_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_uid uuid unique not null,
  role user_role not null,
  display_name text not null,
  cpf_cnpj_hash text,
  cpf_cnpj_masked text,
  whatsapp_e164 text,
  pj_assinatura_ativa boolean not null default false,
  pj_past_due_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists professionals (
  id uuid primary key default gen_random_uuid(),
  account_id uuid unique not null references user_accounts(id) on delete restrict,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  -- Private PII (NEVER exposed through public_directory_cards view)
  nome_completo text not null,
  coren_numero text,
  evidencia_object_path text,
  ultimo_motivo_rejeicao text,
  -- Public-safe fields (toPublicDirectoryCard)
  nome_publico text not null,
  iniciais text not null check (char_length(iniciais) between 1 and 3),
  avatar_url text,
  categoria professional_category not null,
  area_principal_id text not null references areas(id),
  bio text not null check (char_length(bio) <= 1000),
  disponibilidade_texto text not null default 'A combinar no chat seguro',
  tempo_resposta_min integer not null default 20 check (tempo_resposta_min > 0),
  status_verificacao verification_status not null default 'pendente',
  assinatura_status subscription_status not null default 'trial',
  trial_ends_at timestamptz default (now() + interval '60 days'),
  publicado boolean not null default true,
  suspenso_preventivo boolean not null default false,
  anonimizado_lgpd boolean not null default false,
  nota_media numeric(3,2) not null default 0,
  total_avaliacoes integer not null default 0,
  selo_recomendacao boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_coren_required check (
    categoria = 'cuidador' or coren_numero is not null or anonimizado_lgpd = true
  )
);

create index if not exists idx_professionals_public_filter
  on professionals (categoria, area_principal_id, status_verificacao, selo_recomendacao)
  where publicado = true and suspenso_preventivo = false and anonimizado_lgpd = false;

create index if not exists idx_professionals_response_time
  on professionals (tempo_resposta_min)
  where publicado = true and suspenso_preventivo = false and anonimizado_lgpd = false;

create table if not exists professional_secondary_areas (
  professional_id uuid not null references professionals(id) on delete cascade,
  area_id text not null references areas(id),
  primary key (professional_id, area_id)
);

create table if not exists professional_specialties (
  professional_id uuid not null references professionals(id) on delete cascade,
  specialty_id text not null references specialties(id),
  primary key (professional_id, specialty_id)
);

-- Helper: avoids RLS self-recursion when checking admin role on user_accounts
create or replace function is_carelink_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_accounts ua
    where ua.auth_uid = auth.uid() and ua.role = 'admin'
  );
$$;

revoke all on function is_carelink_admin() from public;
grant execute on function is_carelink_admin() to authenticated, service_role;

-- A2 Immutability Guard: prevent non-admin updates to protected fields
create or replace function enforce_professional_a2_immutability()
returns trigger language plpgsql set search_path = public as $$
declare
  is_service_or_admin boolean := (
    current_setting('role', true) = 'service_role'
    or is_carelink_admin()
  );
begin
  if not is_service_or_admin then
    if old.anonimizado_lgpd then
      raise exception 'LGPD_ERASED_LOCK: perfil anonimizado não permite edição posterior';
    end if;
    if new.slug is distinct from old.slug
       or new.coren_numero is distinct from old.coren_numero
       or new.status_verificacao is distinct from old.status_verificacao
       or new.assinatura_status is distinct from old.assinatura_status
       or new.suspenso_preventivo is distinct from old.suspenso_preventivo
       or new.anonimizado_lgpd is distinct from old.anonimizado_lgpd
       or new.nota_media is distinct from old.nota_media
       or new.total_avaliacoes is distinct from old.total_avaliacoes
       or new.selo_recomendacao is distinct from old.selo_recomendacao then
      raise exception 'A2_IMMUTABLE_FIELD: alteração direta de campo protegido não permitida';
    end if;
    if old.suspenso_preventivo and new.publicado then
      raise exception 'MODERATION_LOCK: perfil suspenso preventivamente não pode ser reativado pelo titular';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_professional_a2 on professionals;
create trigger trg_protect_professional_a2
  before update on professionals
  for each row execute function enforce_professional_a2_immutability();

-- RN-09 Legal Lock: block Coren-only specialties for categoria = 'cuidador'
create or replace function enforce_rn09_specialty_lock()
returns trigger language plpgsql set search_path = public as $$
declare
  v_cat professional_category;
  v_exige boolean;
begin
  select categoria into v_cat from professionals where id = new.professional_id;
  select exige_coren into v_exige from specialties where id = new.specialty_id;
  if v_cat = 'cuidador' and v_exige = true then
    raise exception 'RN09_COREN_REQUIRED: especialidade % exige Coren ativo', new.specialty_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_rn09 on professional_specialties;
create trigger trg_enforce_rn09
  before insert or update on professional_specialties
  for each row execute function enforce_rn09_specialty_lock();

-- ----------------------------------------------------------------------------
-- 4. Conversations, Messages & Reviews
-- ----------------------------------------------------------------------------
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professionals(id) on delete restrict,
  contratante_account_id uuid not null references user_accounts(id) on delete restrict,
  contratante_tipo user_role not null check (contratante_tipo in ('company_pj', 'family_pf')),
  contratante_nome text not null,
  avaliacao_feita boolean not null default false,
  created_at timestamptz not null default now(),
  unique (professional_id, contratante_account_id)
);

create index if not exists idx_conversations_pf_quota
  on conversations (contratante_account_id, created_at desc)
  where contratante_tipo = 'family_pf';

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_account_id uuid not null references user_accounts(id) on delete restrict,
  remetente_tipo text not null check (remetente_tipo in ('contratante', 'profissional')),
  autor_nome text not null,
  texto text not null check (char_length(texto) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on messages (conversation_id, created_at asc);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid unique not null references conversations(id) on delete restrict,
  professional_id uuid not null references professionals(id) on delete restrict,
  autor_nome text not null,
  autor_tipo user_role not null check (autor_tipo in ('company_pj', 'family_pf')),
  nota integer not null check (nota between 1 and 5),
  elogio text not null check (char_length(elogio) between 1 and 600),
  replica_profissional text,
  replica_em timestamptz,
  contestada boolean not null default false,
  contestacao_motivo text,
  retirada boolean not null default false,
  retirada_motivo text,
  retirada_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_active_pro
  on reviews (professional_id, created_at desc)
  where retirada = false;

-- A3 + A5 Centralized Guard mirrored in Postgres
create or replace function can_access_message_content(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from conversations c
    join user_accounts ua on ua.auth_uid = auth.uid()
    join professionals p on p.id = c.professional_id
    where c.id = p_conversation_id
      and (
        ua.role = 'admin'
        or (
          ua.role = 'professional'
          and p.account_id = ua.id
          and p.assinatura_status <> 'expirado'
          and p.anonimizado_lgpd = false
        )
        or (
          ua.role = 'company_pj'
          and c.contratante_account_id = ua.id
          and ua.pj_assinatura_ativa = true
        )
        or (
          ua.role = 'family_pf'
          and c.contratante_account_id = ua.id
        )
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 5. Payments, Idempotency & Webhook Deduplication (A10)
-- ----------------------------------------------------------------------------
create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  chave_idempotencia text unique not null,
  account_id uuid not null references user_accounts(id) on delete restrict,
  professional_id uuid references professionals(id) on delete restrict,
  alvo_tipo text not null check (alvo_tipo in ('professional', 'company_pj')),
  valor_mensal_centavos integer not null check (valor_mensal_centavos > 0),
  metodo text not null check (metodo in ('pix', 'cartao')),
  status payment_status not null,
  gateway_event_id text unique,
  nfse_protocolo text,
  nfse_emitida_em timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists webhook_events (
  provider text not null,
  event_id text not null,
  payload_sha256 text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  primary key (provider, event_id)
);

-- ----------------------------------------------------------------------------
-- 6. Transactional Outbox (FOR UPDATE SKIP LOCKED) & Feature Flags
-- ----------------------------------------------------------------------------
create table if not exists outbox_events (
  id uuid primary key default gen_random_uuid(),
  evento text not null check (evento in (
    'chat_whatsapp','trial_aviso','credencial_resultado','assinatura_aviso','nfse_emissao'
  )),
  destinatario_masked text not null,
  template_name text not null,
  chave_idempotencia text unique not null,
  resumo_sem_conteudo text not null,
  status outbox_status not null default 'pending',
  tentativas integer not null default 0,
  max_tentativas integer not null default 3,
  next_retry_at timestamptz not null default now(),
  ultimo_erro text,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists idx_outbox_pending_claim
  on outbox_events (next_retry_at asc)
  where status = 'pending';

create or replace function claim_outbox_batch(p_batch_size integer default 25)
returns setof outbox_events language plpgsql security definer set search_path = public as $$
begin
  return query
  with cte as (
    select id
    from outbox_events
    where status = 'pending'
      and next_retry_at <= now()
      and tentativas < max_tentativas
    order by next_retry_at asc
    limit greatest(1, least(p_batch_size, 100))
    for update skip locked
  )
  update outbox_events o
  set status = 'processing',
      locked_at = now()
  from cte
  where o.id = cte.id
  returning o.*;
end;
$$;

revoke all on function claim_outbox_batch(integer) from public, anon, authenticated;
grant execute on function claim_outbox_batch(integer) to service_role;

create table if not exists feature_flags (
  flag_key text primary key,
  enabled boolean not null default true,
  updated_by uuid references user_accounts(id),
  updated_at timestamptz not null default now()
);

insert into feature_flags (flag_key, enabled) values
  ('FEATURE_WHATSAPP_ENABLED', true),
  ('FEATURE_CHAT_ENABLED', true),
  ('FEATURE_CHECKOUT_ENABLED', true)
on conflict (flag_key) do nothing;

-- ----------------------------------------------------------------------------
-- 7. Moderation Reports, Immutable Audit Log (CL-17) & LGPD Deletion Hashes
-- ----------------------------------------------------------------------------
create table if not exists moderation_reports (
  id uuid primary key default gen_random_uuid(),
  alvo_tipo text not null check (alvo_tipo in ('conversa', 'perfil')),
  alvo_professional_id uuid references professionals(id) on delete set null,
  conversation_id uuid references conversations(id) on delete set null,
  autor_account_id uuid not null references user_accounts(id) on delete restrict,
  motivo text not null,
  detalhes text not null default '',
  status report_status not null default 'aberta',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  evento text not null,
  actor_account_id uuid references user_accounts(id) on delete set null,
  titular_ref text not null,
  versao_termo text not null default 'lgpd-2026.1',
  detalhe text not null,
  created_at timestamptz not null default now()
);

create or replace function prevent_audit_log_mutation()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'AUDIT_LOG_APPEND_ONLY: registros em audit_logs são imutáveis (CL-17)';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on audit_logs
  for each row execute function prevent_audit_log_mutation();

-- Stores ONLY irreversible salted HMAC-SHA256 hash after LGPD Art. 18 erasure
create table if not exists deletion_hash_registry (
  doc_hmac_sha256 text primary key,
  hash_version text not null default 'v1',
  erased_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. A8 Public Directory Projection View (STRICTLY zero PII / docs)
-- ----------------------------------------------------------------------------
create or replace view public_directory_cards
with (security_invoker = false) as
select
  p.id,
  p.slug,
  p.nome_publico,
  p.iniciais,
  p.avatar_url,
  p.categoria,
  p.area_principal_id,
  coalesce((
    select array_agg(psa.area_id order by psa.area_id)
    from professional_secondary_areas psa
    where psa.professional_id = p.id
  ), '{}'::text[]) as areas_secundarias_ids,
  coalesce((
    select array_agg(ps.specialty_id order by ps.specialty_id)
    from professional_specialties ps
    where ps.professional_id = p.id
  ), '{}'::text[]) as especialidades_ids,
  p.bio,
  p.status_verificacao,
  p.assinatura_status,
  p.publicado,
  p.suspenso_preventivo,
  p.anonimizado_lgpd,
  p.disponibilidade_texto,
  p.tempo_resposta_min,
  p.nota_media,
  p.total_avaliacoes,
  p.selo_recomendacao
from professionals p
where p.publicado = true
  and p.suspenso_preventivo = false
  and p.anonimizado_lgpd = false;

revoke all on public_directory_cards from anon, authenticated;
grant select on public_directory_cards to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 9. Row-Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table areas enable row level security;
alter table specialties enable row level security;
alter table user_accounts enable row level security;
alter table professionals enable row level security;
alter table professional_secondary_areas enable row level security;
alter table professional_specialties enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table reviews enable row level security;
alter table payment_transactions enable row level security;
alter table webhook_events enable row level security;
alter table outbox_events enable row level security;
alter table feature_flags enable row level security;
alter table moderation_reports enable row level security;
alter table audit_logs enable row level security;
alter table deletion_hash_registry enable row level security;

-- Public read-only catalogs
create policy areas_read_all on areas for select using (true);
create policy specialties_read_all on specialties for select using (true);

-- User accounts: owner or admin only (uses SECURITY DEFINER helper to avoid RLS self-recursion)
create policy user_accounts_self_read on user_accounts
  for select using (auth.uid() = auth_uid or is_carelink_admin());

-- Professionals table: NEVER directly readable by anon (must use public_directory_cards view)
create policy professionals_owner_or_admin_read on professionals
  for select using (
    exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid()
        and (ua.id = professionals.account_id or ua.role = 'admin')
    )
  );

create policy professionals_owner_safe_update on professionals
  for update using (
    exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid() and ua.id = professionals.account_id
    )
  )
  with check (
    exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid() and ua.id = professionals.account_id
    )
  );

-- Conversations: strictly participants or admin
create policy conversations_participant_read on conversations
  for select using (
    exists (
      select 1 from user_accounts ua
      left join professionals p on p.id = conversations.professional_id
      where ua.auth_uid = auth.uid()
        and (
          ua.role = 'admin'
          or ua.id = conversations.contratante_account_id
          or p.account_id = ua.id
        )
    )
  );

-- Messages: A3 + A5 paywall enforced server-side inside RLS
create policy messages_access_guard_read on messages
  for select using (can_access_message_content(conversation_id));

create policy messages_access_guard_insert on messages
  for insert with check (
    can_access_message_content(conversation_id)
    and exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid() and ua.id = messages.sender_account_id
    )
  );

-- Reviews: public sees only non-withdrawn reviews; no direct client deletion
create policy reviews_public_active_read on reviews
  for select using (retirada = false);

-- Payment transactions, audit logs, outbox, webhooks, deletion hashes: STRICTLY admin / service_role
create policy payments_owner_or_admin_read on payment_transactions
  for select using (
    exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid()
        and (ua.id = payment_transactions.account_id or ua.role = 'admin')
    )
  );

create policy audit_logs_admin_read on audit_logs
  for select using (
    exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  );

create policy outbox_admin_read on outbox_events
  for select using (
    exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  );

create policy feature_flags_admin_write on feature_flags
  for all using (is_carelink_admin())
  with check (is_carelink_admin());

create policy feature_flags_public_read on feature_flags
  for select using (true);

create policy pro_secondary_areas_owner_or_admin on professional_secondary_areas
  for all using (
    exists (
      select 1 from professionals p
      join user_accounts ua on ua.id = p.account_id
      where p.id = professional_secondary_areas.professional_id
        and (ua.auth_uid = auth.uid() or ua.role = 'admin')
    )
  )
  with check (
    exists (
      select 1 from professionals p
      join user_accounts ua on ua.id = p.account_id
      where p.id = professional_secondary_areas.professional_id
        and (ua.auth_uid = auth.uid() or ua.role = 'admin')
    )
  );

create policy pro_specialties_owner_or_admin on professional_specialties
  for all using (
    exists (
      select 1 from professionals p
      join user_accounts ua on ua.id = p.account_id
      where p.id = professional_specialties.professional_id
        and (ua.auth_uid = auth.uid() or ua.role = 'admin')
    )
  )
  with check (
    exists (
      select 1 from professionals p
      join user_accounts ua on ua.id = p.account_id
      where p.id = professional_specialties.professional_id
        and (ua.auth_uid = auth.uid() or ua.role = 'admin')
    )
  );

create policy moderation_reports_insert_auth on moderation_reports
  for insert to authenticated
  with check (
    exists (
      select 1 from user_accounts ua
      where ua.auth_uid = auth.uid() and ua.id = moderation_reports.autor_account_id
    )
  );

create policy moderation_reports_admin_read on moderation_reports
  for select using (
    exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  );

create policy moderation_reports_admin_update on moderation_reports
  for update using (
    exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  )
  with check (
    exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  );

-- Note: webhook_events and deletion_hash_registry have RLS enabled with ZERO anon/auth policies;
-- only service_role backend workers may read/write them.

-- ----------------------------------------------------------------------------
-- 10. Private Storage Bucket (evidencias: no public listing, 5 MB, PDF/JPG/PNG)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidencias',
  'evidencias',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

-- Upload strictly into user's own folder: evidencias/{auth.uid()}/...
create policy evidencias_owner_upload on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Direct select allowed only for admin (signed URLs issued server-side, TTL <= 180s)
create policy evidencias_admin_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidencias'
    and exists (select 1 from user_accounts ua where ua.auth_uid = auth.uid() and ua.role = 'admin')
  );
