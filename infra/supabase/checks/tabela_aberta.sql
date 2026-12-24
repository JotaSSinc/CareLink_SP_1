-- ============================================================================
-- CMF 3.1.0 — Detector de Tabela Aberta e Funções Inseguras (`tabela_aberta.sql`)
-- Execução esperada em CI/staging após migrações: TODAS as queries devem
-- retornar 0 linhas (ou lançar erro em script com ON_ERROR_STOP=1).
-- ============================================================================

-- 1. Tabelas em `public` ou `app` sem Row-Level Security (RLS) habilitado
select
  n.nspname as schema_nome,
  c.relname as tabela_nome,
  'TABELA_SEM_RLS' as achado
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'app')
  and c.relkind = 'r'
  and c.relrowsecurity = false;

-- 2. Funções SECURITY DEFINER no esquema `public` (proibidas pela regra A7)
select
  n.nspname as schema_nome,
  p.proname as funcao_nome,
  'SECURITY_DEFINER_EM_PUBLIC' as achado
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef = true;

-- 3. Funções SECURITY DEFINER em `api`/`app` sem search_path vazio fixado
select
  n.nspname as schema_nome,
  p.proname as funcao_nome,
  'SEARCH_PATH_NAO_FIXADO' as achado
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('api', 'app')
  and p.prosecdef = true
  and not exists (
    select 1
    from unnest(coalesce(p.proconfig, '{}'::text[])) cfg
    where cfg in ('search_path=', 'search_path=""')
  );

-- 4. Views expostas no esquema `api` sem security_invoker = true (regra A8)
select
  n.nspname as schema_nome,
  c.relname as view_nome,
  'VIEW_API_SEM_SECURITY_INVOKER' as achado
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'api'
  and c.relkind = 'v'
  and not exists (
    select 1
    from unnest(coalesce(c.reloptions, '{}'::text[])) opt
    where opt = 'security_invoker=true'
  );

-- 5. Policies permissivas USING (true) em tabelas contendo PII ou estado crítico
select
  schemaname as schema_nome,
  tablename as tabela_nome,
  policyname as policy_nome,
  'POLICY_USING_TRUE_EM_PII' as achado
from pg_policies
where schemaname in ('public', 'app')
  and tablename in (
    'pessoa',
    'papel_pessoa',
    'contato_privado',
    'termo_aceite',
    'credencial',
    'assinatura',
    'periodo',
    'cobranca',
    'pagamento',
    'estorno',
    'conversa',
    'mensagem',
    'saida',
    'evento_provedor',
    'auditoria_operacao',
    'suporte_tickets',
    'avaliacoes_bilaterais',
    'diario_plantao',
    'creditos_indicacao',
    'lgpd_consentimentos',
    'familia_links',
    'plantao_alinhamentos',
    'plantao_roteiros',
    'assinatura_disputas',
    'pj_unidades',
    'plantao_checkins_voluntarios',
    'plantao_cancelamentos_auditados',
    'profissional_disponibilidade_futura',
    'webhook_events',
    'conversa_eventos'
  )
  and btrim(coalesce(qual, '')) = 'true';

-- 6. Privilégios de escrita atribuídos ao papel `anon` em `public` ou `app` (proibido)
select
  table_schema as schema_nome,
  table_name as tabela_nome,
  privilege_type as achado
from information_schema.role_table_grants
where grantee = 'anon'
  and table_schema in ('public', 'app')
  and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE');

-- 7. Verificação de existência dos gatilhos append-only em auditoria e aceite de termos
select
  missing_trigger as tabela_ou_alvo,
  'TRIGGER_APPEND_ONLY_AUSENTE' as achado
from (
  select 'app.auditoria_operacao' as missing_trigger
  where not exists (
    select 1 from pg_trigger
    where tgname = 'trg_auditoria_append_only'
      and tgisinternal = false
  )
  union all
  select 'public.termo_aceite' as missing_trigger
  where not exists (
    select 1 from pg_trigger
    where tgname = 'trg_termo_aceite_append_only'
      and tgisinternal = false
  )
) checks;

-- 8. RPCs restritas a service_role não podem conceder EXECUTE para anon ou authenticated
select
  n.nspname as schema_nome,
  p.proname as funcao_nome,
  r.grantee as papel_exposto,
  'PRIVILEGIO_SERVICE_ROLE_EXPOSTO_AUTHENTICATED' as achado
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join (values ('anon'), ('authenticated')) as r(grantee)
where n.nspname = 'api'
  and p.proname in (
    'processar_trial_expirado_cron',
    'reconciliar_entrega_outbox',
    'purgar_outbox_expirado',
    'registrar_resultado_saida',
    'confirmar_pagamento_webhook',
    'listar_evidencias_expurgo_lgpd'
  )
  and has_function_privilege(r.grantee, p.oid, 'EXECUTE');

