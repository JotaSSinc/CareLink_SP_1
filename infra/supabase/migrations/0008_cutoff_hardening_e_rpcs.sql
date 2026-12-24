-- ============================================================================
-- CareLink SP — Migration 0008 (Cutoff Hardening, RLS Restrito, Billing PJ/Webhook
-- & RPCs de Persistência Completa)
-- Modo estritamente aditivo e idempotente sobre 0001..0007.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações):
--   • Zero rotinas com definidor de seguranca em `public`
--   • Todas as rotinas `security definer` declaradas com `set search_path = ''`
--   • RPCs de `service_role` revogadas de `public`, `anon` e `authenticated`
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Hardening de Políticas INSERT em `app.*` (Exigência de Participação Real)
-- ----------------------------------------------------------------------------
drop policy if exists p_familia_links_insert_dono on app.familia_links;
create policy p_familia_links_insert_dono
  on app.familia_links
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = familia_links.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_plantao_alinhamentos_insert_participante on app.plantao_alinhamentos;
create policy p_plantao_alinhamentos_insert_participante
  on app.plantao_alinhamentos
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = plantao_alinhamentos.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_plantao_roteiros_insert_participante on app.plantao_roteiros;
create policy p_plantao_roteiros_insert_participante
  on app.plantao_roteiros
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = plantao_roteiros.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_checkins_voluntarios_insert_autor on app.plantao_checkins_voluntarios;
create policy p_checkins_voluntarios_insert_autor
  on app.plantao_checkins_voluntarios
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and confirmado_mutuamente = false
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = plantao_checkins_voluntarios.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_cancelamentos_auditados_insert_autor on app.plantao_cancelamentos_auditados;
create policy p_cancelamentos_auditados_insert_autor
  on app.plantao_cancelamentos_auditados
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id::text = plantao_cancelamentos_auditados.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_assinatura_disputas_insert_dono on app.assinatura_disputas;
create policy p_assinatura_disputas_insert_dono
  on app.assinatura_disputas
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and elegivel_estorno_automatico = false
    and status = 'aberta'
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.assinatura a
        where a.pessoa_id = auth.uid()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Campos de Disponibilidade / Turnos na Vitrine + Sobrecarga Segura `editar_perfil_seguro`
-- ----------------------------------------------------------------------------
alter table public.perfil_profissional
  add column if not exists disponibilidade_texto text not null default 'Disponibilidade a combinar' check (char_length(disponibilidade_texto) <= 180),
  add column if not exists disponivel_proximas_24h boolean not null default false,
  add column if not exists turnos_ativos text[] not null default '{"diurno"}';

create or replace view api.vitrine_profissionais
with (security_invoker = true, security_barrier = true) as
select
  p.id,
  p.nome_exibicao,
  p.avatar_url,
  pf.slug,
  pf.categoria,
  pf.especialidades,
  pf.bio,
  pf.nota_media,
  pf.total_avaliacoes,
  pf.selo_recomendacao,
  pf.tempo_resposta_min,
  api.profissional_coren_verificado(p.id) as coren_verificado,
  pa.area_id,
  ar.zona_macro,
  ar.nome_exibicao as area_nome,
  pf.disponibilidade_texto,
  pf.disponivel_proximas_24h,
  pf.turnos_ativos
from public.pessoa p
join public.perfil_profissional pf on pf.pessoa_id = p.id
join public.perfil_area pa on pa.pessoa_id = p.id
join public.area ar on ar.id = pa.area_id
where p.ativo = true
  and p.anonimizado_em is null
  and pf.publicado = true
  and pf.suspenso_preventivo = false
  and (pf.pausa_ate is null or pf.pausa_ate <= now());

grant select on api.vitrine_profissionais to anon, authenticated;

-- Sobrecarga 6 argumentos preservando assinatura original de 3 argumentos (pgTAP)
create or replace function api.editar_perfil_seguro(
  p_bio text,
  p_areas_secundarias_ids text[],
  p_especialidades_ids text[],
  p_disponibilidade_texto text,
  p_disponivel_proximas_24h boolean,
  p_turnos_ativos text[]
)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_disp text := btrim(coalesce(p_disponibilidade_texto, 'Disponibilidade a combinar'));
  v_turnos text[];
begin
  perform api.editar_perfil_seguro(p_bio, p_areas_secundarias_ids, p_especialidades_ids);

  if char_length(v_disp) > 180 then
    raise exception 'disponibilidade_excede_limite';
  end if;

  if v_disp ~* '(\d[\s\-\.]*){8,}|wa\.me|t\.me|whatsapp|@[a-z0-9_\.]+|[a-z0-9._%+-]+(\s*[\(\[]?arroba[\)\]]?\s*|@)[a-z0-9.-]+(\s*[\(\[]?ponto[\)\]]?\s*|\.)[a-z]{2,}' then
    raise exception 'contato_externo_proibido';
  end if;

  select coalesce(array_agg(distinct t), '{"diurno"}'::text[])
  into v_turnos
  from unnest(coalesce(p_turnos_ativos, '{"diurno"}'::text[])) as t
  where t in ('diurno', 'noturno', 'fim_de_semana');

  if coalesce(array_length(v_turnos, 1), 0) = 0 then
    v_turnos := '{"diurno"}'::text[];
  end if;

  update public.perfil_profissional
  set disponibilidade_texto = case when v_disp = '' then 'Disponibilidade a combinar' else v_disp end,
      disponivel_proximas_24h = coalesce(p_disponivel_proximas_24h, false),
      turnos_ativos = v_turnos,
      atualizado_em = now()
  where pessoa_id = v_uid;

  return true;
end;
$$;

revoke all on function api.editar_perfil_seguro(text, text[], text[], text, boolean, text[]) from public, anon;
grant execute on function api.editar_perfil_seguro(text, text[], text[], text, boolean, text[]) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 3. Correção do Checkout Multi-Unidade PJ & Regra Sem Trial PJ (`criar_ou_renovar_cobranca`)
-- ----------------------------------------------------------------------------
create or replace function api.criar_ou_renovar_cobranca(
  p_plano text,
  p_metodo text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ativo boolean;
  v_anonimizado timestamptz;
  v_papel text;
  v_idem text := btrim(coalesce(p_idempotency_key, ''));
  v_units integer := 1;
  v_valor integer;
  v_assinatura_id uuid;
  v_cobranca_id uuid;
  v_existing_cobranca record;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  select pe.ativo, pe.anonimizado_em into v_ativo, v_anonimizado
  from public.pessoa pe
  where pe.id = v_uid;

  if coalesce(v_ativo, false) = false or v_anonimizado is not null then
    raise exception 'conta_inativa_ou_anonimizada';
  end if;

  if p_plano not in ('pro_mensal_25', 'pj_mensal_100') then
    raise exception 'plano_invalido';
  end if;

  if p_metodo not in ('pix', 'cartao') then
    raise exception 'metodo_pagamento_invalido';
  end if;

  if v_idem !~ '^[a-zA-Z0-9:_-]{12,80}$' then
    raise exception 'chave_idempotencia_invalida';
  end if;

  select pp.papel into v_papel
  from public.papel_pessoa pp
  where pp.pessoa_id = v_uid
  limit 1;

  if (p_plano = 'pro_mensal_25' and coalesce(v_papel, '') not in ('professional', 'admin'))
     or (p_plano = 'pj_mensal_100' and coalesce(v_papel, '') not in ('company_pj', 'admin')) then
    raise exception 'plano_incompativel_com_papel';
  end if;

  if p_plano = 'pj_mensal_100' then
    select greatest(1, count(*)::integer)
    into v_units
    from app.pj_unidades u
    where u.dono_id = v_uid;
  end if;

  v_valor := case when p_plano = 'pro_mensal_25' then 2500 else 10000 * v_units end;

  select cb.id, cb.valor_centavos, cb.metodo, a.pessoa_id, a.plano
  into v_existing_cobranca
  from public.cobranca cb
  join public.assinatura a on a.id = cb.assinatura_id
  where cb.idempotency_key = v_idem
  limit 1;

  if found then
    if v_existing_cobranca.pessoa_id <> v_uid
       or v_existing_cobranca.plano <> p_plano
       or v_existing_cobranca.valor_centavos <> v_valor
       or v_existing_cobranca.metodo <> p_metodo then
      raise exception 'conflito_idempotencia_cobranca';
    end if;
    return v_existing_cobranca.id;
  end if;

  select a.id into v_assinatura_id
  from public.assinatura a
  where a.pessoa_id = v_uid
    and a.plano = p_plano
  order by a.criada_em desc
  limit 1;

  if v_assinatura_id is null then
    -- PJ nunca recebe trial gratuito (cobrança a partir do Dia 1 -> inicia pendente em past_due até confirmação do pagamento)
    insert into public.assinatura (pessoa_id, plano, status)
    values (
      v_uid,
      p_plano,
      case when p_plano = 'pj_mensal_100' then 'past_due' else 'trial' end
    )
    returning id into v_assinatura_id;
  end if;

  insert into public.cobranca (assinatura_id, idempotency_key, valor_centavos, metodo, status)
  values (v_assinatura_id, v_idem, v_valor, p_metodo, 'pending')
  returning id into v_cobranca_id;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'criar_cobranca_checkout',
    v_cobranca_id,
    jsonb_build_object('plano', p_plano, 'valor_centavos', v_valor, 'unidades', v_units, 'metodo', p_metodo)
  );

  return v_cobranca_id;
end;
$$;

revoke all on function api.criar_ou_renovar_cobranca(text, text, text) from public, anon;
grant execute on function api.criar_ou_renovar_cobranca(text, text, text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4. Tabela de Eventos Estruturados de Conversa (`app.conversa_eventos`)
--    Persiste propostas de plantão, aceite/recusa/contraproposta e pareamento
-- ----------------------------------------------------------------------------
create table if not exists app.conversa_eventos (
  id text primary key check (char_length(btrim(id)) between 4 and 100),
  conversa_id uuid not null references public.conversa(id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  tipo text not null check (tipo in ('proposta_criada', 'proposta_resposta', 'plantao_confirmado', 'convite_video')),
  payload jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);

create index if not exists idx_conversa_eventos_conv_tempo
  on app.conversa_eventos (conversa_id, criado_em asc);

alter table app.conversa_eventos enable row level security;
alter table app.conversa_eventos force row level security;

revoke all on table app.conversa_eventos from public, anon;
grant select, insert on table app.conversa_eventos to authenticated;
grant all on table app.conversa_eventos to service_role;

drop policy if exists p_conversa_eventos_insert_participante on app.conversa_eventos;
create policy p_conversa_eventos_insert_participante
  on app.conversa_eventos
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and (
      app.eh_admin(auth.uid())
      or exists (
        select 1
        from public.conversa c
        where c.id = conversa_eventos.conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
  );

drop policy if exists p_conversa_eventos_select_participante on app.conversa_eventos;
create policy p_conversa_eventos_select_participante
  on app.conversa_eventos
  for select
  to authenticated
  using (
    app.eh_admin(auth.uid())
    or exists (
      select 1
      from public.conversa c
      where c.id = conversa_eventos.conversa_id
        and auth.uid() in (c.contratante_id, c.profissional_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 5. RPCs de Webhook Billing, Ciclo de Assinatura, Moderação, Bootstrap & LGPD Purge
-- ----------------------------------------------------------------------------
create or replace function api.confirmar_pagamento_webhook(
  p_cobranca_id uuid default null,
  p_idempotency_key text default null,
  p_provedor text default 'asaas',
  p_referencia text default null,
  p_valor_centavos integer default 0,
  p_status text default 'confirmado',
  p_motivo_estorno text default null
)
returns jsonb
language plpgsql
security definer set search_path = ''
as $$
declare
  v_cb public.cobranca%rowtype;
  v_ass public.assinatura%rowtype;
  v_pag_id uuid;
  v_per_id uuid;
  v_ref text := coalesce(nullif(btrim(p_referencia), ''), 'ref-' || coalesce(p_idempotency_key, p_cobranca_id::text, gen_random_uuid()::text));
  v_prov text := left(coalesce(nullif(btrim(p_provedor), ''), 'asaas'), 40);
begin
  if current_setting('role', true) <> 'service_role' then
    raise exception 'apenas_service_role_autorizado';
  end if;

  if p_status not in ('confirmado', 'recusado', 'estornado', 'chargeback') then
    raise exception 'status_webhook_invalido';
  end if;

  select * into v_cb
  from public.cobranca cb
  where (p_cobranca_id is not null and cb.id = p_cobranca_id)
     or (p_idempotency_key is not null and cb.idempotency_key = btrim(p_idempotency_key))
  order by cb.criada_em desc
  limit 1
  for update;

  if not found then
    return jsonb_build_object('applied', false, 'reason', 'cobranca_nao_encontrada');
  end if;

  select * into v_ass from public.assinatura a where a.id = v_cb.assinatura_id for update;

  if p_status = 'confirmado' then
    insert into public.periodo (assinatura_id, inicio, fim, origem)
    values (v_ass.id, now(), now() + interval '30 days', 'pagamento')
    returning id into v_per_id;

    update public.cobranca
    set status = 'paid',
        periodo_id = v_per_id
    where id = v_cb.id;

    update public.assinatura
    set status = 'active',
        atualizada_em = now()
    where id = v_ass.id;

    insert into public.pagamento (cobranca_id, provedor, provedor_referencia, valor_centavos)
    values (
      v_cb.id,
      v_prov,
      v_ref,
      case when p_valor_centavos > 0 then p_valor_centavos else v_cb.valor_centavos end
    )
    on conflict (provedor_referencia) do nothing
    returning id into v_pag_id;

    insert into app.saida (tipo, destinatario_id, payload)
    values (
      'nfse_emit',
      v_ass.pessoa_id,
      jsonb_build_object(
        'cobranca_id', v_cb.id,
        'assinatura_id', v_ass.id,
        'valor_centavos', v_cb.valor_centavos,
        'codigo_servico_lc116', '01.05',
        'provedor', v_prov
      )
    );

    return jsonb_build_object('applied', true, 'assinatura_status', 'active', 'cobranca_id', v_cb.id, 'periodo_id', v_per_id);
  elsif p_status = 'recusado' then
    update public.cobranca set status = 'failed' where id = v_cb.id;
    update public.assinatura set status = 'past_due', atualizada_em = now() where id = v_ass.id;
    return jsonb_build_object('applied', true, 'assinatura_status', 'past_due', 'cobranca_id', v_cb.id);
  else
    select pg.id into v_pag_id from public.pagamento pg where pg.cobranca_id = v_cb.id order by pg.confirmado_em desc limit 1;
    if v_pag_id is not null then
      insert into public.estorno (pagamento_id, valor_centavos, motivo)
      values (v_pag_id, v_cb.valor_centavos, left(coalesce(nullif(btrim(p_motivo_estorno), ''), p_status), 200));
    else
      update public.assinatura set status = 'canceled', cancelada_em = now(), atualizada_em = now() where id = v_ass.id;
    end if;
    return jsonb_build_object('applied', true, 'assinatura_status', 'canceled', 'cobranca_id', v_cb.id);
  end if;
end;
$$;

create or replace function api.atualizar_ciclo_assinatura(
  p_acao text,
  p_pausa_dias integer default 30
)
returns jsonb
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_dias integer := greatest(1, least(coalesce(p_pausa_dias, 30), 60));
  v_pausa_ate timestamptz;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if p_acao not in ('pause_30d', 'retomar_pausa', 'cancel_one_click') then
    raise exception 'acao_ciclo_invalida';
  end if;

  if p_acao = 'pause_30d' then
    v_pausa_ate := now() + make_interval(days => v_dias);
    update public.perfil_profissional
    set pausa_ate = v_pausa_ate,
        atualizado_em = now()
    where pessoa_id = v_uid;

    insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
    values (v_uid, 'pausa_assinatura_30d', v_uid, jsonb_build_object('pausa_ate', v_pausa_ate));

    return jsonb_build_object('acao', p_acao, 'pausa_ate', v_pausa_ate);
  elsif p_acao = 'retomar_pausa' then
    update public.perfil_profissional
    set pausa_ate = null,
        atualizado_em = now()
    where pessoa_id = v_uid;

    insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
    values (v_uid, 'retomar_pausa_assinatura', v_uid, '{}'::jsonb);

    return jsonb_build_object('acao', p_acao, 'pausa_ate', null);
  else
    update public.assinatura
    set status = 'canceled',
        cancelada_em = now(),
        atualizada_em = now()
    where pessoa_id = v_uid
      and status in ('trial', 'active', 'past_due');

    insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
    values (v_uid, 'cancelamento_assinatura_um_clique', v_uid, '{}'::jsonb);

    return jsonb_build_object('acao', p_acao, 'status', 'canceled', 'cancelada_em', now());
  end if;
end;
$$;

create or replace function api.recorrer_suspensao(p_motivo text)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;
  if char_length(v_motivo) < 10 or char_length(v_motivo) > 400 then
    raise exception 'motivo_recurso_invalido';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'recurso_suspensao_enviado', v_uid, jsonb_build_object('motivo', v_motivo));

  return true;
end;
$$;

create or replace function api.resolver_recurso_admin(
  p_pessoa_id uuid,
  p_decisao text,
  p_bloquear_doc boolean default false
)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;

  if p_decisao not in ('reativar', 'manter_bloqueio') then
    raise exception 'decisao_recurso_invalida';
  end if;

  if p_decisao = 'reativar' then
    update public.perfil_profissional
    set suspenso_preventivo = false,
        atualizado_em = now()
    where pessoa_id = p_pessoa_id;
  else
    update public.perfil_profissional
    set suspenso_preventivo = true,
        publicado = false,
        atualizado_em = now()
    where pessoa_id = p_pessoa_id;
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'resolver_recurso_moderacao',
    p_pessoa_id,
    jsonb_build_object('decisao', p_decisao, 'bloquear_documento', p_bloquear_doc)
  );

  return true;
end;
$$;

create or replace function api.bootstrap_sessao_usuario()
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_nome text;
  v_papel text;
  v_perfil jsonb := null;
  v_cred jsonb := null;
  v_ass jsonb := null;
  v_chats_24h integer := 0;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  select pe.nome_exibicao into v_nome from public.pessoa pe where pe.id = v_uid;
  select pp.papel into v_papel from public.papel_pessoa pp where pp.pessoa_id = v_uid limit 1;

  select jsonb_build_object(
    'pessoa_id', pf.pessoa_id,
    'slug', pf.slug,
    'categoria', pf.categoria,
    'especialidades', pf.especialidades,
    'bio', pf.bio,
    'publicado', pf.publicado,
    'suspenso_preventivo', pf.suspenso_preventivo,
    'pausa_ate', pf.pausa_ate,
    'selo_recomendacao', pf.selo_recomendacao,
    'nota_media', pf.nota_media,
    'total_avaliacoes', pf.total_avaliacoes,
    'disponibilidade_texto', pf.disponibilidade_texto,
    'disponivel_proximas_24h', pf.disponivel_proximas_24h,
    'turnos_ativos', pf.turnos_ativos
  ) into v_perfil
  from public.perfil_profissional pf
  where pf.pessoa_id = v_uid;

  select jsonb_build_object(
    'tipo', c.tipo,
    'status_verificacao', c.status_verificacao,
    'tem_evidencia', (c.evidencia_object_path is not null)
  ) into v_cred
  from public.credencial c
  where c.pessoa_id = v_uid
  limit 1;

  select jsonb_build_object(
    'id', a.id,
    'plano', a.plano,
    'status', a.status,
    'cancelada_em', a.cancelada_em,
    'criada_em', a.criada_em
  ) into v_ass
  from public.assinatura a
  where a.pessoa_id = v_uid
  order by a.criada_em desc
  limit 1;

  select count(*)::integer into v_chats_24h
  from public.conversa c
  where c.contratante_id = v_uid
    and c.criada_em >= now() - interval '24 hours';

  return jsonb_build_object(
    'pessoa_id', v_uid,
    'nome_exibicao', coalesce(v_nome, 'Usuário CareLink'),
    'papel', coalesce(v_papel, 'family_pf'),
    'perfil', v_perfil,
    'credencial', v_cred,
    'assinatura', v_ass,
    'chats_iniciados_24h', v_chats_24h
  );
end;
$$;

create or replace function api.listar_evidencias_expurgo_lgpd(p_dias integer default 90)
returns table (
  pessoa_id uuid,
  evidencia_object_path text,
  anonimizado_em timestamptz
)
language plpgsql
security definer set search_path = ''
as $$
declare
  v_dias integer := greatest(30, coalesce(p_dias, 90));
begin
  if current_setting('role', true) <> 'service_role' then
    raise exception 'apenas_service_role_autorizado';
  end if;

  return query
  select
    c.pessoa_id,
    c.evidencia_object_path,
    pe.anonimizado_em
  from public.credencial c
  join public.pessoa pe on pe.id = c.pessoa_id
  where c.evidencia_object_path is not null
    and (
      pe.anonimizado_em is not null
      or c.atualizado_em < now() - make_interval(days => v_dias)
    );
end;
$$;

revoke all on function api.confirmar_pagamento_webhook(uuid, text, text, text, integer, text, text) from public, anon, authenticated;
revoke all on function api.atualizar_ciclo_assinatura(text, integer) from public, anon;
revoke all on function api.recorrer_suspensao(text) from public, anon;
revoke all on function api.resolver_recurso_admin(uuid, text, boolean) from public, anon;
revoke all on function api.bootstrap_sessao_usuario() from public, anon;
revoke all on function api.listar_evidencias_expurgo_lgpd(integer) from public, anon, authenticated;

grant execute on function api.confirmar_pagamento_webhook(uuid, text, text, text, integer, text, text) to service_role;
grant execute on function api.atualizar_ciclo_assinatura(text, integer) to authenticated, service_role;
grant execute on function api.recorrer_suspensao(text) to authenticated, service_role;
grant execute on function api.resolver_recurso_admin(uuid, text, boolean) to authenticated, service_role;
grant execute on function api.bootstrap_sessao_usuario() to authenticated, service_role;
grant execute on function api.listar_evidencias_expurgo_lgpd(integer) to service_role;

commit;
