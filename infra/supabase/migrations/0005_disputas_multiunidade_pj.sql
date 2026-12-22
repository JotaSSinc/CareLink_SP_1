-- ============================================================================
-- CareLink SP — Migration 0005 (Disputas CDC 7d & Multi-Unidade PJ R$ 100/un)
-- Modo estritamente aditivo e idempotente sobre 0001..0004.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Contestações de Cobrança & Arrependimento CDC 7d (`app.assinatura_disputas`)
--    Alinhado 1:1 com `createBillingDisputeScoped` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.assinatura_disputas (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  protocolo text unique not null check (char_length(btrim(protocolo)) between 4 and 32),
  transaction_id text not null check (char_length(btrim(transaction_id)) between 2 and 80),
  motivo text not null check (
    motivo in ('arrependimento_cdc_7d', 'cobranca_duplicada', 'apos_cancelamento', 'falha_tecnica')
  ),
  descricao text not null check (char_length(btrim(descricao)) between 5 and 400),
  valor_contestado_brl numeric(10,2) not null check (valor_contestado_brl > 0),
  elegivel_estorno_automatico boolean not null default false,
  status text not null default 'aberta' check (
    status in ('aberta', 'em_analise', 'estornada', 'indeferida')
  ),
  criado_em timestamptz not null default now()
);

create unique index if not exists idx_assinatura_disputas_tx_ativa
  on app.assinatura_disputas (autor_id, transaction_id)
  where status in ('aberta', 'em_analise', 'estornada');

create index if not exists idx_assinatura_disputas_autor_criado
  on app.assinatura_disputas (autor_id, criado_em desc);

alter table app.assinatura_disputas enable row level security;
alter table app.assinatura_disputas force row level security;

revoke all on table app.assinatura_disputas from public, anon;
grant select, insert on table app.assinatura_disputas to authenticated;
grant all on table app.assinatura_disputas to service_role;

drop policy if exists p_assinatura_disputas_insert_dono on app.assinatura_disputas;
create policy p_assinatura_disputas_insert_dono
  on app.assinatura_disputas
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = autor_id);

drop policy if exists p_assinatura_disputas_select_dono_ou_admin on app.assinatura_disputas;
create policy p_assinatura_disputas_select_dono_ou_admin
  on app.assinatura_disputas
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 2. Gestão Multi-Unidade PJ (`app.pj_unidades` + `app.pj_membros` RBAC)
--    Invariante comercial: mensalidade fixa de R$ 100/unidade (sem trial)
--    Alinhado 1:1 com `listPjUnitsScoped` e `createPjUnitScoped`
-- ----------------------------------------------------------------------------
create table if not exists app.pj_unidades (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  cnpj_raiz text not null check (cnpj_raiz ~ '^[0-9]{8}$'),
  nome_unidade text not null check (char_length(btrim(nome_unidade)) between 2 and 64),
  area_id text not null check (char_length(btrim(area_id)) between 2 and 48),
  mensalidade_brl integer not null default 100 check (mensalidade_brl = 100),
  criado_em timestamptz not null default now()
);

create index if not exists idx_pj_unidades_dono
  on app.pj_unidades (dono_id, criado_em asc);

alter table app.pj_unidades enable row level security;
alter table app.pj_unidades force row level security;

revoke all on table app.pj_unidades from public, anon;
grant select, insert on table app.pj_unidades to authenticated;
grant all on table app.pj_unidades to service_role;

create table if not exists app.pj_membros (
  id uuid primary key default gen_random_uuid(),
  unidade_id uuid not null references app.pj_unidades(id) on delete cascade,
  pessoa_id uuid not null references public.pessoa(id) on delete restrict,
  papel text not null check (papel in ('gestor_matriz', 'coordenador_unidade', 'rh_leitura')),
  criado_em timestamptz not null default now(),
  unique (unidade_id, pessoa_id)
);

alter table app.pj_membros enable row level security;
alter table app.pj_membros force row level security;

revoke all on table app.pj_membros from public, anon;
grant select, insert, update on table app.pj_membros to authenticated;
grant all on table app.pj_membros to service_role;

drop policy if exists p_pj_unidades_insert_dono on app.pj_unidades;
create policy p_pj_unidades_insert_dono
  on app.pj_unidades
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = dono_id);

drop policy if exists p_pj_unidades_select_membro_ou_admin on app.pj_unidades;
create policy p_pj_unidades_select_membro_ou_admin
  on app.pj_unidades
  for select
  to authenticated
  using (
    auth.uid() = dono_id
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from app.pj_membros pm
      where pm.unidade_id = pj_unidades.id
        and pm.pessoa_id = auth.uid()
    )
  );

drop policy if exists p_pj_membros_insert_dono_ou_admin on app.pj_membros;
create policy p_pj_membros_insert_dono_ou_admin
  on app.pj_membros
  for insert
  to authenticated
  with check (
    app.eh_admin(auth.uid())
    or exists (
      select 1
      from app.pj_unidades u
      where u.id = pj_membros.unidade_id
        and u.dono_id = auth.uid()
    )
  );

drop policy if exists p_pj_membros_update_dono_ou_admin on app.pj_membros;
create policy p_pj_membros_update_dono_ou_admin
  on app.pj_membros
  for update
  to authenticated
  using (
    app.eh_admin(auth.uid())
    or exists (
      select 1
      from app.pj_unidades u
      where u.id = pj_membros.unidade_id
        and u.dono_id = auth.uid()
    )
  )
  with check (
    app.eh_admin(auth.uid())
    or exists (
      select 1
      from app.pj_unidades u
      where u.id = pj_membros.unidade_id
        and u.dono_id = auth.uid()
    )
  );

drop policy if exists p_pj_membros_select_proprio_dono_ou_admin on app.pj_membros;
create policy p_pj_membros_select_proprio_dono_ou_admin
  on app.pj_membros
  for select
  to authenticated
  using (
    pessoa_id = auth.uid()
    or app.eh_admin(auth.uid())
    or exists (
      select 1
      from app.pj_unidades u
      where u.id = pj_membros.unidade_id
        and u.dono_id = auth.uid()
    )
  );

commit;
