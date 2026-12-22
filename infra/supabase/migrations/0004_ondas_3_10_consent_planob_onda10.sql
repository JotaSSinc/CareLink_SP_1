-- ============================================================================
-- CareLink SP — Migration 0004 (Ondas 3–12: Consentimentos LGPD Art. 11,
-- Plano B, Emergências, Passagem 60s, Endossos, Família Conectada, Alinhamento
-- Pré-Plantão e Roteiro Não-Clínico)
-- Modo estritamente aditivo e idempotente sobre 0001 + 0002 + 0003.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Consentimentos LGPD Art. 11 (`app.lgpd_consentimentos`)
--    Alinhado 1:1 com `recordLgpdConsentScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.lgpd_consentimentos (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  titular_id text not null check (char_length(btrim(titular_id)) between 1 and 80),
  acao text not null check (acao in ('registrar_consentimento_saude', 'revogar_consentimento')),
  escopo text not null check (escopo in ('cadastro', 'chat_saude')),
  registrado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);

create index if not exists idx_lgpd_consentimentos_autor_tempo
  on app.lgpd_consentimentos (autor_id, registrado_em desc);

alter table app.lgpd_consentimentos enable row level security;
alter table app.lgpd_consentimentos force row level security;

revoke all on table app.lgpd_consentimentos from public, anon;
grant select, insert on table app.lgpd_consentimentos to authenticated;
grant all on table app.lgpd_consentimentos to service_role;

drop policy if exists p_lgpd_consentimentos_insert_dono on app.lgpd_consentimentos;
create policy p_lgpd_consentimentos_insert_dono
  on app.lgpd_consentimentos
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_lgpd_consentimentos_select_dono_ou_admin on app.lgpd_consentimentos;
create policy p_lgpd_consentimentos_select_dono_ou_admin
  on app.lgpd_consentimentos
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 2. Acionamentos de Plano B (`app.plano_b_acionamentos`)
--    Alinhado 1:1 com `recordPlanBActivationScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.plano_b_acionamentos (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_origem_id text not null check (char_length(btrim(conversa_origem_id)) between 1 and 80),
  profissional_substituto_id text not null check (char_length(btrim(profissional_substituto_id)) between 1 and 80),
  area_id text not null check (char_length(btrim(area_id)) between 1 and 60),
  turno text not null check (char_length(btrim(turno)) between 1 and 30),
  exige_coren boolean not null default false,
  idempotency_key text unique not null check (char_length(btrim(idempotency_key)) between 4 and 120),
  acionado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);

create index if not exists idx_plano_b_autor_tempo
  on app.plano_b_acionamentos (autor_id, acionado_em desc);

alter table app.plano_b_acionamentos enable row level security;
alter table app.plano_b_acionamentos force row level security;

revoke all on table app.plano_b_acionamentos from public, anon;
grant select, insert on table app.plano_b_acionamentos to authenticated;
grant all on table app.plano_b_acionamentos to service_role;

drop policy if exists p_plano_b_insert_dono on app.plano_b_acionamentos;
create policy p_plano_b_insert_dono
  on app.plano_b_acionamentos
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_plano_b_select_dono_ou_admin on app.plano_b_acionamentos;
create policy p_plano_b_select_dono_ou_admin
  on app.plano_b_acionamentos
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. Emergências de Escala (`app.emergencias_escala`)
-- ----------------------------------------------------------------------------
create table if not exists app.emergencias_escala (
  id uuid primary key default gen_random_uuid(),
  solicitante_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  area_id text not null check (char_length(btrim(area_id)) between 1 and 60),
  turno text not null check (char_length(btrim(turno)) between 1 and 30),
  exige_coren boolean not null default false,
  candidatos_contatados integer not null default 0 check (candidatos_contatados >= 0),
  criado_em timestamptz not null default now()
);

alter table app.emergencias_escala enable row level security;
alter table app.emergencias_escala force row level security;

revoke all on table app.emergencias_escala from public, anon;
grant select, insert on table app.emergencias_escala to authenticated;
grant all on table app.emergencias_escala to service_role;

drop policy if exists p_emergencias_escala_insert_dono on app.emergencias_escala;
create policy p_emergencias_escala_insert_dono
  on app.emergencias_escala
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = solicitante_id);

drop policy if exists p_emergencias_escala_select_dono_ou_admin on app.emergencias_escala;
create policy p_emergencias_escala_select_dono_ou_admin
  on app.emergencias_escala
  for select
  to authenticated
  using (auth.uid() = solicitante_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 4. Passagem de Turno 60s (`app.passagens_turno`)
-- ----------------------------------------------------------------------------
create table if not exists app.passagens_turno (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_id text not null check (char_length(btrim(conversa_id)) between 1 and 80),
  token_hash_sha256 text unique not null check (token_hash_sha256 ~ '^[a-f0-9]{64}$'),
  turno text not null check (char_length(btrim(turno)) between 1 and 40),
  bairro_referencia text not null check (char_length(btrim(bairro_referencia)) between 2 and 80),
  itens jsonb not null default '[]'::jsonb,
  observacoes_operacionais text not null default '' check (char_length(observacoes_operacionais) <= 400),
  expira_em timestamptz not null,
  revogado_em timestamptz null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_passagens_turno_autor
  on app.passagens_turno (autor_id, criado_em desc);

alter table app.passagens_turno enable row level security;
alter table app.passagens_turno force row level security;

revoke all on table app.passagens_turno from public, anon;
grant select, insert, update on table app.passagens_turno to authenticated;
grant all on table app.passagens_turno to service_role;

drop policy if exists p_passagens_turno_insert_dono on app.passagens_turno;
create policy p_passagens_turno_insert_dono
  on app.passagens_turno
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_passagens_turno_update_dono on app.passagens_turno;
create policy p_passagens_turno_update_dono
  on app.passagens_turno
  for update
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()))
  with check (auth.uid() = autor_id or app.eh_admin(auth.uid()));

drop policy if exists p_passagens_turno_select_dono_ou_admin on app.passagens_turno;
create policy p_passagens_turno_select_dono_ou_admin
  on app.passagens_turno
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 5. Endossos entre Pares Verificados (`app.endossos_pares`)
-- ----------------------------------------------------------------------------
create table if not exists app.endossos_pares (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  target_pro_id uuid not null references public.pessoa(id) on delete restrict,
  habilidade text not null check (char_length(btrim(habilidade)) between 2 and 80),
  depoimento_curto text not null check (char_length(btrim(depoimento_curto)) between 8 and 240),
  criado_em timestamptz not null default now(),
  check (autor_id <> target_pro_id),
  unique (autor_id, target_pro_id, habilidade)
);

alter table app.endossos_pares enable row level security;
alter table app.endossos_pares force row level security;

revoke all on table app.endossos_pares from public, anon;
grant select, insert on table app.endossos_pares to authenticated;
grant all on table app.endossos_pares to service_role;

drop policy if exists p_endossos_pares_insert_autor on app.endossos_pares;
create policy p_endossos_pares_insert_autor
  on app.endossos_pares
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id and auth.uid() <> target_pro_id);

drop policy if exists p_endossos_pares_select_envolvidos_ou_admin on app.endossos_pares;
create policy p_endossos_pares_select_envolvidos_ou_admin
  on app.endossos_pares
  for select
  to authenticated
  using (
    auth.uid() = autor_id
    or auth.uid() = target_pro_id
    or app.eh_admin(auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 6. Links Temporários Família Conectada (`app.familia_links`)
--    Alinhado 1:1 com `createFamilyShareLinkScoped`, `revokeFamilyShareLinkScoped`
--    e `getFamilyShareByTokenHashServerSide` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.familia_links (
  id text primary key check (char_length(btrim(id)) between 4 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_id text not null check (char_length(btrim(conversa_id)) between 1 and 80),
  token_hash_sha256 text unique not null check (token_hash_sha256 ~ '^[a-f0-9]{64}$'),
  titulo text not null check (char_length(btrim(titulo)) between 2 and 80),
  ttl_horas integer not null check (ttl_horas between 1 and 168),
  expira_em timestamptz not null,
  revogado_em timestamptz null,
  profissional_primeiro_nome text not null default 'Profissional' check (char_length(profissional_primeiro_nome) <= 28),
  categoria_label text not null default 'Profissional de Saúde' check (char_length(categoria_label) <= 60),
  verificado boolean not null default false,
  plantao_data text not null default '' check (char_length(plantao_data) <= 16),
  turno_label text not null default '' check (char_length(turno_label) <= 40),
  area_nome text not null default 'São Paulo' check (char_length(area_nome) <= 60),
  checkin_horario text null check (checkin_horario is null or char_length(checkin_horario) <= 8),
  diario_entradas jsonb not null default '[]'::jsonb,
  roteiro_etapas jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now()
);

create index if not exists idx_familia_links_autor_criado
  on app.familia_links (autor_id, criado_em desc);

alter table app.familia_links enable row level security;
alter table app.familia_links force row level security;

revoke all on table app.familia_links from public, anon;
grant select, insert, update on table app.familia_links to authenticated;
grant all on table app.familia_links to service_role;

drop policy if exists p_familia_links_insert_dono on app.familia_links;
create policy p_familia_links_insert_dono
  on app.familia_links
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_familia_links_update_dono on app.familia_links;
create policy p_familia_links_update_dono
  on app.familia_links
  for update
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()))
  with check (auth.uid() = autor_id or app.eh_admin(auth.uid()));

drop policy if exists p_familia_links_select_dono_ou_admin on app.familia_links;
create policy p_familia_links_select_dono_ou_admin
  on app.familia_links
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 7. Checklist 5 Perguntas Pré-Plantão (`app.plantao_alinhamentos`)
--    Alinhado 1:1 com `upsertPreShiftAlignmentScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.plantao_alinhamentos (
  id text primary key check (char_length(btrim(id)) between 2 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_id text unique not null check (char_length(btrim(conversa_id)) between 1 and 80),
  question_ids text[] not null default '{}',
  observacao_curta text null check (observacao_curta is null or char_length(observacao_curta) <= 180),
  confirmado_pelo_profissional boolean not null default false,
  confirmado_em timestamptz null,
  atualizado_em timestamptz not null default now()
);

alter table app.plantao_alinhamentos enable row level security;
alter table app.plantao_alinhamentos force row level security;

revoke all on table app.plantao_alinhamentos from public, anon;
grant select, insert, update on table app.plantao_alinhamentos to authenticated;
grant all on table app.plantao_alinhamentos to service_role;

drop policy if exists p_plantao_alinhamentos_insert_participante on app.plantao_alinhamentos;
create policy p_plantao_alinhamentos_insert_participante
  on app.plantao_alinhamentos
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
  );

drop policy if exists p_plantao_alinhamentos_update_participante on app.plantao_alinhamentos;
create policy p_plantao_alinhamentos_update_participante
  on app.plantao_alinhamentos
  for update
  to authenticated
  using (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_alinhamentos.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  )
  with check (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_alinhamentos.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

drop policy if exists p_plantao_alinhamentos_select_participante on app.plantao_alinhamentos;
create policy p_plantao_alinhamentos_select_participante
  on app.plantao_alinhamentos
  for select
  to authenticated
  using (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_alinhamentos.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 8. Roteiro Não-Clínico de Plantão (`app.plantao_roteiros`)
--    Alinhado 1:1 com `upsertOperationalRoutineScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.plantao_roteiros (
  conversa_id text primary key check (char_length(btrim(conversa_id)) between 1 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  etapas jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now()
);

alter table app.plantao_roteiros enable row level security;
alter table app.plantao_roteiros force row level security;

revoke all on table app.plantao_roteiros from public, anon;
grant select, insert, update on table app.plantao_roteiros to authenticated;
grant all on table app.plantao_roteiros to service_role;

drop policy if exists p_plantao_roteiros_insert_participante on app.plantao_roteiros;
create policy p_plantao_roteiros_insert_participante
  on app.plantao_roteiros
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_plantao_roteiros_update_participante on app.plantao_roteiros;
create policy p_plantao_roteiros_update_participante
  on app.plantao_roteiros
  for update
  to authenticated
  using (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_roteiros.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  )
  with check (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_roteiros.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

drop policy if exists p_plantao_roteiros_select_participante on app.plantao_roteiros;
create policy p_plantao_roteiros_select_participante
  on app.plantao_roteiros
  for select
  to authenticated
  using (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_roteiros.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

commit;
