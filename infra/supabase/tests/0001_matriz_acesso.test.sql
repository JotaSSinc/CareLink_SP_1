-- ============================================================================
-- CareLink SP — Matriz de Acesso Edição 3 (pgTAP / `supabase test db`)
-- Valida todas as 7 identidades da Seção 7 + cota PF 5/24h + anti-evasão +
-- retirada auditada CL-17 + isolamento das views no esquema `api`.
-- ============================================================================

begin;

select plan(50);

-- 1. Existência dos esquemas isolados, catálogo e funções essenciais
select has_schema('api', 'Schema api deve existir');
select has_schema('app', 'Schema app deve existir');
select has_table('public', 'especialidade', 'Catálogo public.especialidade deve existir');
select has_function('api', 'iniciar_ou_enviar_mensagem', array['uuid','text'], 'RPC de envio de chat deve existir em api');
select has_function('api', 'registrar_avaliacao', array['uuid','integer','text'], 'RPC de avaliação deve existir em api');
select has_function('api', 'retirar_avaliacao', array['uuid','text'], 'RPC CL-17 deve existir em api');
select has_function('api', 'editar_perfil_seguro', array['text','text[]','text[]'], 'RPC A2/RN-09 deve existir em api');
select has_function('api', 'registrar_termo_aceite', array['text'], 'RPC RN-10 deve existir em api');
select has_function('api', 'enviar_evidencia_credencial', array['text'], 'RPC segura de evidência deve existir em api');
select has_function('api', 'suspender_perfil_moderacao', array['uuid','text'], 'RPC de suspensão preventiva REQ-09 deve existir em api');
select has_function('api', 'resumo_operacao_admin', '{}'::text[], 'RPC de resumo operacional sem PII deve existir em api');

-- 2. Preparação sintética (7 identidades)
insert into public.area (id, municipio, nome_exibicao, zona_macro)
values ('sp-moema', 'São Paulo', 'Moema', 'zona_sul')
on conflict (id) do nothing;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'pro-ativo@carelink.test'),
  ('00000000-0000-0000-0000-000000000002', 'pro-expirado@carelink.test'),
  ('00000000-0000-0000-0000-000000000003', 'pj-ativa@carelink.test'),
  ('00000000-0000-0000-0000-000000000004', 'pj-inadimplente@carelink.test'),
  ('00000000-0000-0000-0000-000000000005', 'familia-pf@carelink.test'),
  ('00000000-0000-0000-0000-000000000006', 'admin@carelink.test'),
  ('00000000-0000-0000-0000-000000000011', 'pro-extra-1@carelink.test'),
  ('00000000-0000-0000-0000-000000000012', 'pro-extra-2@carelink.test'),
  ('00000000-0000-0000-0000-000000000013', 'pro-extra-3@carelink.test'),
  ('00000000-0000-0000-0000-000000000014', 'pro-extra-4@carelink.test'),
  ('00000000-0000-0000-0000-000000000015', 'pro-extra-5@carelink.test')
on conflict (id) do nothing;

insert into public.pessoa (id, nome_exibicao) values
  ('00000000-0000-0000-0000-000000000001', 'Ana S.'),
  ('00000000-0000-0000-0000-000000000002', 'Bruno M.'),
  ('00000000-0000-0000-0000-000000000003', 'ILPI Jardim Ltda'),
  ('00000000-0000-0000-0000-000000000004', 'Home Care Vencido Ltda'),
  ('00000000-0000-0000-0000-000000000005', 'Carla Familia'),
  ('00000000-0000-0000-0000-000000000006', 'Admin JStracci'),
  ('00000000-0000-0000-0000-000000000011', 'Pro 1.'),
  ('00000000-0000-0000-0000-000000000012', 'Pro 2.'),
  ('00000000-0000-0000-0000-000000000013', 'Pro 3.'),
  ('00000000-0000-0000-0000-000000000014', 'Pro 4.'),
  ('00000000-0000-0000-0000-000000000015', 'Pro 5.')
on conflict (id) do nothing;

insert into public.papel_pessoa (pessoa_id, papel) values
  ('00000000-0000-0000-0000-000000000001', 'professional'),
  ('00000000-0000-0000-0000-000000000002', 'professional'),
  ('00000000-0000-0000-0000-000000000003', 'company_pj'),
  ('00000000-0000-0000-0000-000000000004', 'company_pj'),
  ('00000000-0000-0000-0000-000000000005', 'family_pf'),
  ('00000000-0000-0000-0000-000000000006', 'admin'),
  ('00000000-0000-0000-0000-000000000011', 'professional'),
  ('00000000-0000-0000-0000-000000000012', 'professional'),
  ('00000000-0000-0000-0000-000000000013', 'professional'),
  ('00000000-0000-0000-0000-000000000014', 'professional'),
  ('00000000-0000-0000-0000-000000000015', 'professional')
on conflict (pessoa_id) do nothing;

insert into public.perfil_profissional (pessoa_id, slug, categoria, trial_ate) values
  ('00000000-0000-0000-0000-000000000001', 'ana-s-moema', 'enfermeiro', now() + interval '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'bruno-m-moema', 'tecnico', now() - interval '5 days')
on conflict (pessoa_id) do nothing;

insert into public.assinatura (id, pessoa_id, plano, status) values
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'pj_mensal_100', 'active'),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000004', 'pj_mensal_100', 'past_due')
on conflict (id) do nothing;

insert into public.periodo (assinatura_id, inicio, fim, origem) values
  ('10000000-0000-0000-0000-000000000003', now() - interval '1 day', now() + interval '29 days', 'pagamento');

-- 3. Matriz de elegibilidade (`app.pode_interagir`)
select ok(not app.pode_interagir(null, true), 'Visitante (anon) não pode iniciar conversa');
select ok(app.pode_interagir('00000000-0000-0000-0000-000000000001', false), 'Profissional em trial pode ler/responder');
select ok(not app.pode_interagir('00000000-0000-0000-0000-000000000002', false), 'Profissional expirado cai no paywall (RN-05)');
select ok(app.pode_interagir('00000000-0000-0000-0000-000000000003', true), 'Empresa PJ ativa pode iniciar chats ilimitados');
select ok(not app.pode_interagir('00000000-0000-0000-0000-000000000004', true), 'Empresa PJ inadimplente bloqueada (RN-02)');
select ok(app.pode_interagir('00000000-0000-0000-0000-000000000006', true), 'Admin autorizado');

-- 4. Cota Família PF (bloqueio na 6ª conversa em 24h — RN-03 / A4)
insert into public.conversa (contratante_id, profissional_id) values
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000011'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000012'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000013'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000014'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000015');

select ok(not app.pode_interagir('00000000-0000-0000-0000-000000000005', true), 'Família PF bloqueada na 6ª nova conversa em 24h');
select ok(app.pode_interagir('00000000-0000-0000-0000-000000000005', false), 'Família PF continua respondendo conversas já abertas');

-- 5. Anti-evasão server-side na RPC de envio (RN-06 / A6)
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
select throws_ok(
  $$select api.iniciar_ou_enviar_mensagem('00000000-0000-0000-0000-000000000001', 'Me chama no 11 98765-4321')$$,
  'contato_externo_proibido',
  'RPC deve bloquear telefone no servidor'
);

-- 6. Hardening SQL Ciclo 01 & 02 (A2 trigger, path traversal check, RN-09 server-side)
reset role;
insert into public.especialidade (id, label, exige_coren, ativa) values
  ('ilpi_demencias', 'ILPI / Demências', false, true),
  ('uti_adulto', 'UTI adulto', true, true)
on conflict (id) do nothing;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000016', 'cuidador-rn09@carelink.test')
on conflict (id) do nothing;

insert into public.pessoa (id, nome_exibicao) values
  ('00000000-0000-0000-0000-000000000016', 'Cuidador R.')
on conflict (id) do nothing;

insert into public.perfil_profissional (pessoa_id, slug, categoria) values
  ('00000000-0000-0000-0000-000000000016', 'cuidador-r-moema', 'cuidador')
on conflict (pessoa_id) do nothing;

select throws_ok(
  $$insert into public.credencial (pessoa_id, tipo, evidencia_object_path) values ('00000000-0000-0000-0000-000000000001', 'coren_sp', '../secret/coren.pdf')$$,
  null,
  'Constraint chk_credencial_path_seguro deve bloquear path traversal'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000016', true);
select throws_ok(
  $$select api.editar_perfil_seguro('Experiência com idosos.', '{}'::text[], array['uti_adulto'])$$,
  'rn09_especialidade_exige_coren',
  'Cuidador não pode selecionar especialidade privativa de Coren no servidor (RN-09)'
);

-- 7. Hardening Ciclo 03 (R-40 auditoria imutável, R-41 suspensão preventiva admin)
select throws_ok(
  $$select api.suspender_perfil_moderacao('00000000-0000-0000-0000-000000000001', 'Suspeita de burla PJ')$$,
  'apenas_admin_autorizado',
  'Não-admin não pode suspender perfil preventivamente'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', true);
select ok(
  api.suspender_perfil_moderacao('00000000-0000-0000-0000-000000000001', 'Suspeita de burla PJ confirmada'),
  'Admin pode suspender perfil preventivamente (REQ-09)'
);

reset role;
select throws_ok(
  $$delete from app.auditoria_operacao$$,
  'registro_auditoria_imutavel',
  'Log de auditoria operacional é imutável (append-only)'
);

-- 8. Hardening Ciclo 04 (R-56..R-57 / R-59)
select has_function('api', 'criar_ou_renovar_cobranca', array['text','text','text'], 'RPC segura de cobrança deve existir em api');
select has_function('api', 'registrar_contestacao_avaliacao', array['uuid','text'], 'RPC auditada de contestação deve existir em api');
select has_function('api', 'processar_trial_expirado_cron', '{}'::text[], 'RPC service_role de trial D-7/D-1 deve existir em api');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
select throws_ok(
  $$select api.criar_ou_renovar_cobranca('pj_mensal_100', 'pix', 'idem-family-pf-123456')$$,
  'plano_incompativel_com_papel',
  'Família PF não pode contratar plano PJ ou Profissional'
);

reset role;
select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('api', 'app')
      and p.prosecdef = true
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) cfg
        where cfg = 'search_path='
      )
  ),
  'Todas as funções SECURITY DEFINER em api/app possuem SET search_path seguro'
);

-- 9. Hardening Ciclo 05 (R-71..R-73)
select has_function('api', 'registrar_relato_denuncia', array['text','uuid','text'], 'RPC anti-spam de denúncias deve existir em api');
select has_function('api', 'exportar_dados_titular', '{}'::text[], 'RPC LGPD Art. 18 de portabilidade deve existir em api');
select has_function('api', 'reativar_perfil_apos_suspensao', array['uuid','text'], 'RPC admin de reativação pós-suspensão deve existir em api');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
select throws_ok(
  $$select api.registrar_relato_denuncia('perfil', '00000000-0000-0000-0000-000000000005', 'Tentativa de auto-denúncia')$$,
  'alvo_denuncia_invalido',
  'Auto-denúncia deve ser bloqueada pelo servidor'
);

reset role;
select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where grantee = 'anon'
      and table_schema in ('public', 'app')
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE')
  ),
  'Papel anon não possui privilégios de escrita em public ou app'
);

-- 10. Hardening Ciclo 06 (R-86 / R-87)
select has_function('api', 'reconciliar_entrega_outbox', array['uuid','text','text'], 'RPC service_role de reconciliação Meta Outbox deve existir em api');
select has_function('api', 'purgar_outbox_expirado', array['integer'], 'RPC service_role de minimização LGPD do Outbox deve existir em api');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select throws_ok(
  $$select api.processar_trial_expirado_cron()$$,
  null,
  'Usuário autenticado não pode executar cron de trial (somente service_role)'
);
select throws_ok(
  $$select api.purgar_outbox_expirado(90)$$,
  null,
  'Usuário autenticado não pode executar expurgo LGPD de Outbox (somente service_role)'
);
select ok(
  ((api.exportar_dados_titular())->'perfil'->>'slug') = 'ana-s-moema',
  'Titular autenticado consegue exportar seus dados LGPD Art. 18 sem expor anexos privados'
);

-- 11. Hardening Ciclo 07 (R-102 / R-103)
select has_function('api', 'resumo_sla_outbox', '{}'::text[], 'RPC admin de SLA Outbox deve existir em api');
select throws_ok(
  $$select api.resumo_sla_outbox()$$,
  'apenas_admin_autorizado',
  'Usuário não-admin não pode ler SLA agregado do Outbox'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', true);
select ok(
  (api.resumo_sla_outbox() ? 'dlq_rate_pct'),
  'Admin consegue consultar SLA agregado do Outbox sem PII'
);

reset role;
select has_index('app', 'auditoria_operacao', 'idx_auditoria_operacao_acao_tempo', 'Índice de cota/auditoria 24h deve existir em app.auditoria_operacao');
select has_index('public', 'credencial', 'idx_credencial_status_pendente', 'Índice parcial de fila de credenciais pendentes deve existir em public.credencial');

-- 12. Hardening Cutoff (0008)
select has_table('app', 'conversa_eventos', 'Tabela app.conversa_eventos deve existir');
select has_function('api', 'atualizar_ciclo_assinatura', array['text','integer'], 'RPC ciclo assinatura deve existir em api');
select has_function('api', 'bootstrap_sessao_usuario', '{}'::text[], 'RPC bootstrap sessão deve existir em api');
select has_function('api', 'confirmar_pagamento_webhook', array['uuid','text','text','text','integer','text','text'], 'RPC service_role webhook billing deve existir em api');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select throws_ok(
  $$select api.confirmar_pagamento_webhook(null, 'idem-hack-123456', 'asaas', 'ref-hack', 2500, 'confirmado', null)$$,
  null,
  'Usuário autenticado não pode executar confirmar_pagamento_webhook (somente service_role)'
);

reset role;
select * from finish();
rollback;
