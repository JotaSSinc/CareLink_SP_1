-- ============================================================================
-- CareLink SP — Migration 0003 (Fatias 35, 36 & 37 · CMF v3.1.0)
-- Modo estritamente aditivo e idempotente sobre 0001 + 0002.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações):
--   • Todas as tabelas em `app` com ENABLE + FORCE ROW LEVEL SECURITY
--   • Zero privilégios de escrita para `anon`
--   • View exposta em `api` com `security_invoker = true`
--   • Zero função `SECURITY DEFINER` em `public`
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Pausa Voluntária 30d em `public.perfil_profissional`
--    (Preserva integralmente o fluxo de cancelamento em 1 clique)
-- ----------------------------------------------------------------------------
alter table public.perfil_profissional
  add column if not exists pausa_ate timestamptz null;

create index if not exists idx_perfil_profissional_pausa_ate
  on public.perfil_profissional (pausa_ate)
  where pausa_ate is not null;

-- ----------------------------------------------------------------------------
-- 2. Suporte Contextual (Fatia 35 · WCAG 3.3.7) — `app.suporte_tickets`
--    Alinhado 1:1 com `createSupportTicketScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.suporte_tickets (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  protocolo text unique not null check (char_length(btrim(protocolo)) between 4 and 64),
  categoria text not null check (char_length(btrim(categoria)) between 2 and 60),
  regiao_label text not null default '' check (char_length(regiao_label) <= 60),
  contexto_tela text not null default '' check (char_length(contexto_tela) <= 60),
  resumo text not null check (char_length(btrim(resumo)) between 8 and 600),
  criado_em timestamptz not null default now()
);

create index if not exists idx_suporte_tickets_autor_criado
  on app.suporte_tickets (autor_id, criado_em desc);

alter table app.suporte_tickets enable row level security;
alter table app.suporte_tickets force row level security;

revoke all on table app.suporte_tickets from public, anon;
grant select, insert on table app.suporte_tickets to authenticated;
grant all on table app.suporte_tickets to service_role;

drop policy if exists p_suporte_tickets_insert_dono on app.suporte_tickets;
create policy p_suporte_tickets_insert_dono
  on app.suporte_tickets
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_suporte_tickets_select_dono_ou_admin on app.suporte_tickets;
create policy p_suporte_tickets_select_dono_ou_admin
  on app.suporte_tickets
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. Avaliação Bilateral Duplo-Cego (Fatia 36) — `app.avaliacoes_bilaterais`
--    Alinhado 1:1 com `submitBilateralReviewScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.avaliacoes_bilaterais (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.conversa(id) on delete restrict,
  pro_id uuid not null references public.pessoa(id) on delete restrict,
  contratante_id uuid not null references public.pessoa(id) on delete restrict,
  clareza smallint not null check (clareza between 1 and 5),
  pontualidade smallint not null check (pontualidade between 1 and 5),
  seguranca_ambiente smallint not null check (seguranca_ambiente between 1 and 5),
  tags text[] not null default '{}',
  comentario text not null default '' check (char_length(comentario) <= 320),
  oculta_duplo_cego boolean not null default true,
  janela_expira_em timestamptz not null,
  criado_em timestamptz not null default now(),
  check (pro_id <> contratante_id),
  unique (conversa_id, pro_id)
);

create index if not exists idx_avaliacoes_bilaterais_contratante
  on app.avaliacoes_bilaterais (contratante_id, criado_em desc);

alter table app.avaliacoes_bilaterais enable row level security;
alter table app.avaliacoes_bilaterais force row level security;

revoke all on table app.avaliacoes_bilaterais from public, anon;
grant select, insert on table app.avaliacoes_bilaterais to authenticated;
grant all on table app.avaliacoes_bilaterais to service_role;

drop policy if exists p_avaliacoes_bilaterais_insert_pro on app.avaliacoes_bilaterais;
create policy p_avaliacoes_bilaterais_insert_pro
  on app.avaliacoes_bilaterais
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = pro_id
    and exists (
      select 1
      from public.conversa c
      where c.id = avaliacoes_bilaterais.conversa_id
        and c.profissional_id = auth.uid()
        and c.contratante_id = avaliacoes_bilaterais.contratante_id
    )
  );

drop policy if exists p_avaliacoes_bilaterais_select_duplo_cego on app.avaliacoes_bilaterais;
create policy p_avaliacoes_bilaterais_select_duplo_cego
  on app.avaliacoes_bilaterais
  for select
  to authenticated
  using (
    app.eh_admin(auth.uid())
    or auth.uid() = pro_id
    or (
      auth.uid() = contratante_id
      and (
        now() >= janela_expira_em
        or exists (
          select 1
          from public.relato_avaliacao r
          where r.conversa_id = avaliacoes_bilaterais.conversa_id
            and r.retirado_em is null
        )
      )
    )
  );

create or replace view api.v_avaliacoes_bilaterais
with (security_invoker = true) as
select
  ab.id,
  ab.conversa_id,
  ab.pro_id,
  ab.contratante_id,
  ab.clareza,
  ab.pontualidade,
  ab.seguranca_ambiente,
  ab.tags,
  ab.comentario,
  ab.janela_expira_em,
  ab.criado_em,
  (
    now() >= ab.janela_expira_em
    or exists (
      select 1
      from public.relato_avaliacao r
      where r.conversa_id = ab.conversa_id
        and r.retirado_em is null
    )
  ) as visivel_ao_contratante
from app.avaliacoes_bilaterais ab;

revoke all on table api.v_avaliacoes_bilaterais from public, anon;
grant select on table api.v_avaliacoes_bilaterais to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4. Diário Leve de Plantão (Fatia 36 · LGPD Art. 11) — `app.diario_plantao`
--    Alinhado 1:1 com `createShiftDiaryEntryScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.diario_plantao (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.conversa(id) on delete restrict,
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  tipo text not null check (tipo in ('checkin', 'resumo')),
  resumo_estruturado text not null check (char_length(btrim(resumo_estruturado)) between 1 and 320),
  itens_verificados text[] not null default '{}',
  criado_em timestamptz not null default now()
);

create index if not exists idx_diario_plantao_conversa_criado
  on app.diario_plantao (conversa_id, criado_em desc);

alter table app.diario_plantao enable row level security;
alter table app.diario_plantao force row level security;

revoke all on table app.diario_plantao from public, anon;
grant select, insert on table app.diario_plantao to authenticated;
grant all on table app.diario_plantao to service_role;

drop policy if exists p_diario_plantao_insert_participante on app.diario_plantao;
create policy p_diario_plantao_insert_participante
  on app.diario_plantao
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and exists (
      select 1
      from public.conversa c
      where c.id = diario_plantao.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

drop policy if exists p_diario_plantao_select_participante_ou_admin on app.diario_plantao;
create policy p_diario_plantao_select_participante_ou_admin
  on app.diario_plantao
  for select
  to authenticated
  using (
    app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id = diario_plantao.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Crédito Viral +30 Dias Antifraude (Fatia 36) — `app.creditos_indicacao`
--    Alinhado 1:1 com `recordReferralCreditServerSide` (`service_role` ONLY)
-- ----------------------------------------------------------------------------
create table if not exists app.creditos_indicacao (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.pessoa(id) on delete restrict,
  referred_id uuid not null references public.pessoa(id) on delete restrict,
  idempotency_key text unique not null check (char_length(btrim(idempotency_key)) between 6 and 160),
  credit_days smallint not null check (credit_days = 30),
  criado_em timestamptz not null default now(),
  check (referrer_id <> referred_id)
);

create index if not exists idx_creditos_indicacao_referrer
  on app.creditos_indicacao (referrer_id, criado_em desc);

alter table app.creditos_indicacao enable row level security;
alter table app.creditos_indicacao force row level security;

-- Bloqueio absoluto para clientes (anon e authenticated); escrita exclusiva via service_role
revoke all on table app.creditos_indicacao from public, anon, authenticated;
grant select, insert on table app.creditos_indicacao to service_role;

drop policy if exists p_creditos_indicacao_select_admin on app.creditos_indicacao;
create policy p_creditos_indicacao_select_admin
  on app.creditos_indicacao
  for select
  to authenticated
  using (app.eh_admin(auth.uid()));

commit;
