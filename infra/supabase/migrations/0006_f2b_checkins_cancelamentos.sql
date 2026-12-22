-- ============================================================================
-- CareLink SP — Migration 0006 (Fatia F2-B: Check-in Voluntário UTC sem GPS/CLT
-- e Registro Auditável de Cancelamento de Plantão)
-- Modo estritamente aditivo e idempotente sobre 0001..0005.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Check-in Voluntário Mútuo (`app.plantao_checkins_voluntarios`)
--    Alinhado 1:1 com `recordVoluntaryShiftStampScoped` em `src/server/supabaseStore.ts`
--    Trava anti-autoconfirmação na policy de UPDATE.
-- ----------------------------------------------------------------------------
create table if not exists app.plantao_checkins_voluntarios (
  id text primary key check (char_length(btrim(id)) between 2 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_id text not null check (char_length(btrim(conversa_id)) between 1 and 80),
  tipo text not null check (tipo in ('checkin_voluntario', 'checkout_voluntario')),
  carimbo_utc timestamptz not null,
  observacao_curta text null check (observacao_curta is null or char_length(observacao_curta) <= 140),
  confirmado_mutuamente boolean not null default false,
  confirmador_id uuid null references public.pessoa(id) on delete restrict,
  confirmado_em_utc timestamptz null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_checkins_voluntarios_conversa
  on app.plantao_checkins_voluntarios (conversa_id, carimbo_utc desc);

alter table app.plantao_checkins_voluntarios enable row level security;
alter table app.plantao_checkins_voluntarios force row level security;

revoke all on table app.plantao_checkins_voluntarios from public, anon;
grant select, insert, update on table app.plantao_checkins_voluntarios to authenticated;
grant all on table app.plantao_checkins_voluntarios to service_role;

drop policy if exists p_checkins_voluntarios_insert_autor on app.plantao_checkins_voluntarios;
create policy p_checkins_voluntarios_insert_autor
  on app.plantao_checkins_voluntarios
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and confirmado_mutuamente = false
  );

drop policy if exists p_checkins_voluntarios_update_outra_parte on app.plantao_checkins_voluntarios;
create policy p_checkins_voluntarios_update_outra_parte
  on app.plantao_checkins_voluntarios
  for update
  to authenticated
  using (
    auth.uid() <> autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = plantao_checkins_voluntarios.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  )
  with check (
    auth.uid() <> autor_id
    and (confirmador_id is null or confirmador_id = auth.uid())
  );

drop policy if exists p_checkins_voluntarios_select_participante on app.plantao_checkins_voluntarios;
create policy p_checkins_voluntarios_select_participante
  on app.plantao_checkins_voluntarios
  for select
  to authenticated
  using (
    auth.uid() = autor_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_checkins_voluntarios.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Cancelamentos Auditados (`app.plantao_cancelamentos_auditados`)
--    Append-only para `authenticated` (apenas SELECT + INSERT).
--    Alinhado 1:1 com `recordShiftCancellationAuditScoped`
-- ----------------------------------------------------------------------------
create table if not exists app.plantao_cancelamentos_auditados (
  id text primary key check (char_length(btrim(id)) between 2 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  conversa_id text not null check (char_length(btrim(conversa_id)) between 1 and 80),
  profissional_id text not null check (char_length(btrim(profissional_id)) between 1 and 80),
  cancelado_por text not null check (
    cancelado_por in ('profissional', 'contratante_pf', 'contratante_pj', 'sistema')
  ),
  antecedencia_horas numeric(8,2) not null,
  tardio_menor_12h boolean not null default false,
  tardio_menor_6h boolean not null default false,
  is_no_show boolean not null default false,
  justificativa_valida boolean not null default false,
  motivo_curto text not null check (char_length(btrim(motivo_curto)) between 3 and 180),
  registrado_em_utc timestamptz not null default now()
);

create index if not exists idx_cancelamentos_auditados_pro_tempo
  on app.plantao_cancelamentos_auditados (profissional_id, registrado_em_utc desc);

alter table app.plantao_cancelamentos_auditados enable row level security;
alter table app.plantao_cancelamentos_auditados force row level security;

revoke all on table app.plantao_cancelamentos_auditados from public, anon;
grant select, insert on table app.plantao_cancelamentos_auditados to authenticated;
grant all on table app.plantao_cancelamentos_auditados to service_role;

drop policy if exists p_cancelamentos_auditados_insert_autor on app.plantao_cancelamentos_auditados;
create policy p_cancelamentos_auditados_insert_autor
  on app.plantao_cancelamentos_auditados
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_cancelamentos_auditados_select_envolvidos_ou_admin on app.plantao_cancelamentos_auditados;
create policy p_cancelamentos_auditados_select_envolvidos_ou_admin
  on app.plantao_cancelamentos_auditados
  for select
  to authenticated
  using (
    auth.uid() = autor_id
    or auth.uid()::text = profissional_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id::text = plantao_cancelamentos_auditados.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

commit;
