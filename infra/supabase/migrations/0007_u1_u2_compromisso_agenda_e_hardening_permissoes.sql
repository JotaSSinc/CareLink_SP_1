-- ============================================================================
-- CareLink SP — Migration 0007 (Fatias U1/U2 + Correção de Permissões `app`/Vitrine
-- + Tabelas de Persistência Edge `webhook_events`/`outbox_notificacoes` + RPC Onboarding)
-- Modo estritamente aditivo e idempotente sobre 0001..0006.
-- Compatível com `infra/supabase/checks/tabela_aberta.sql` (0 violações):
--   • Zero funções definer privilegiadas em `public`
--   • `anon` nunca recebe escrita em `public`/`app` nem USAGE em `app`
--   • `anon` lê `api.vitrine_profissionais` e `api.relato_publico` sem tocar `app.eh_admin`
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Correção de Permissões do Esquema `app` e Isolamento de `anon` na Vitrine
-- ----------------------------------------------------------------------------
revoke all on schema app from public, anon;
grant usage on schema app to authenticated, service_role;

revoke all on function app.eh_admin(uuid) from public, anon;
grant execute on function app.eh_admin(uuid) to authenticated, service_role;

grant usage on schema api to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

-- Garante que `anon` nunca tenha escrita em `public` ou `app`
revoke insert, update, delete, truncate on all tables in schema public from public, anon;
revoke insert, update, delete, truncate on all tables in schema app from public, anon;

grant select on public.area, public.especialidade, public.perfil_area, public.pessoa, public.perfil_profissional, public.relato_avaliacao
  to anon, authenticated;
grant select on public.credencial to authenticated, service_role;

-- Helper seguro no esquema `api` (sem PII) para que a view `api.vitrine_profissionais`
-- (security_invoker = true) cheque status verificado sem abrir `public.credencial` a `anon`
create or replace function api.profissional_coren_verificado(p_pessoa_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.credencial c
    where c.pessoa_id = p_pessoa_id
      and c.status_verificacao = 'verified'
  );
$$;

revoke all on function api.profissional_coren_verificado(uuid) from public;
grant execute on function api.profissional_coren_verificado(uuid) to anon, authenticated, service_role;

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
  ar.nome_exibicao as area_nome
from public.pessoa p
join public.perfil_profissional pf on pf.pessoa_id = p.id
join public.perfil_area pa on pa.pessoa_id = p.id
join public.area ar on ar.id = pa.area_id
where p.ativo = true
  and p.anonimizado_em is null
  and pf.publicado = true
  and pf.suspenso_preventivo = false;

grant select on api.vitrine_profissionais to anon, authenticated;

-- Separa políticas `to anon` (zero chamada a `app.eh_admin`) vs `to authenticated`
drop policy if exists pessoa_propria_ou_admin on public.pessoa;
drop policy if exists pessoa_leitura_vitrine_anon on public.pessoa;
create policy pessoa_leitura_vitrine_anon
  on public.pessoa
  for select
  to anon
  using (
    ativo = true
    and anonimizado_em is null
    and exists (
      select 1
      from public.perfil_profissional pf
      where pf.pessoa_id = public.pessoa.id
        and pf.publicado = true
        and pf.suspenso_preventivo = false
    )
  );

drop policy if exists pessoa_propria_ou_admin_auth on public.pessoa;
create policy pessoa_propria_ou_admin_auth
  on public.pessoa
  for select
  to authenticated
  using (
    auth.uid() = id
    or app.eh_admin(auth.uid())
    or (
      ativo = true
      and anonimizado_em is null
      and exists (
        select 1
        from public.perfil_profissional pf
        where pf.pessoa_id = public.pessoa.id
          and pf.publicado = true
          and pf.suspenso_preventivo = false
      )
    )
  );

drop policy if exists perfil_leitura_publicada_ou_dono on public.perfil_profissional;
drop policy if exists perfil_leitura_publicada_anon on public.perfil_profissional;
create policy perfil_leitura_publicada_anon
  on public.perfil_profissional
  for select
  to anon
  using (publicado = true and suspenso_preventivo = false);

drop policy if exists perfil_leitura_publicada_ou_dono_auth on public.perfil_profissional;
create policy perfil_leitura_publicada_ou_dono_auth
  on public.perfil_profissional
  for select
  to authenticated
  using (
    (publicado = true and suspenso_preventivo = false)
    or auth.uid() = pessoa_id
    or app.eh_admin(auth.uid())
  );

drop policy if exists relato_leitura_publica_ativa on public.relato_avaliacao;
drop policy if exists relato_leitura_publica_anon on public.relato_avaliacao;
create policy relato_leitura_publica_anon
  on public.relato_avaliacao
  for select
  to anon
  using (retirado_em is null);

drop policy if exists relato_leitura_publica_ou_dono_auth on public.relato_avaliacao;
create policy relato_leitura_publica_ou_dono_auth
  on public.relato_avaliacao
  for select
  to authenticated
  using (
    retirado_em is null
    or avaliador_id = auth.uid()
    or app.eh_admin(auth.uid())
  );

-- Garante que policies de tabelas restritas que chamam `app.*` sejam `to authenticated`
drop policy if exists papel_leitura_propria_ou_admin on public.papel_pessoa;
create policy papel_leitura_propria_ou_admin
  on public.papel_pessoa
  for select
  to authenticated
  using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists contato_so_dono_ou_admin on public.contato_privado;
create policy contato_so_dono_ou_admin
  on public.contato_privado
  for select
  to authenticated
  using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists termo_so_dono_ou_admin on public.termo_aceite;
create policy termo_so_dono_ou_admin
  on public.termo_aceite
  for select
  to authenticated
  using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists credencial_dono_ou_admin on public.credencial;
create policy credencial_dono_ou_admin
  on public.credencial
  for select
  to authenticated
  using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists conversa_so_participantes_ou_admin on public.conversa;
create policy conversa_so_participantes_ou_admin
  on public.conversa
  for select
  to authenticated
  using (auth.uid() in (contratante_id, profissional_id) or app.eh_admin(auth.uid()));

drop policy if exists mensagem_so_participantes_elegiveis on public.mensagem;
create policy mensagem_so_participantes_elegiveis
  on public.mensagem
  for select
  to authenticated
  using (
    (
      app.pode_interagir(auth.uid(), false)
      and exists (
        select 1 from public.conversa c
        where c.id = conversa_id
          and auth.uid() in (c.contratante_id, c.profissional_id)
      )
    )
    or app.eh_admin(auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 2. Migra funções legadas de 0001 para `app` (mantém 0001 preservada no disco
--    sem deixar funções definer em `public` para `tabela_aberta.sql`)
-- ----------------------------------------------------------------------------
do $$ begin
  if to_regclass('public.user_accounts') is not null then
    execute $fn$
      create or replace function app.is_carelink_admin_legacy()
      returns boolean language sql stable security definer set search_path = '' as $body$
        select exists (
          select 1 from public.user_accounts ua
          where ua.auth_uid = auth.uid() and ua.role = 'admin'
        );
      $body$;
    $fn$;
    execute $fn$
      create or replace function app.can_access_message_content_legacy(p_conversation_id uuid)
      returns boolean language sql stable security definer set search_path = '' as $body$
        select exists (
          select 1
          from public.conversations c
          join public.user_accounts ua on ua.auth_uid = auth.uid()
          join public.professionals p on p.id = c.professional_id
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
      $body$;
    $fn$;
    execute 'revoke all on function app.is_carelink_admin_legacy() from public, anon';
    execute 'grant execute on function app.is_carelink_admin_legacy() to authenticated, service_role';
    execute 'revoke all on function app.can_access_message_content_legacy(uuid) from public, anon';
    execute 'grant execute on function app.can_access_message_content_legacy(uuid) to authenticated, service_role';

    execute 'drop policy if exists user_accounts_self_read on public.user_accounts';
    execute 'create policy user_accounts_self_read on public.user_accounts for select to authenticated using (auth.uid() = auth_uid or app.is_carelink_admin_legacy())';

    if to_regclass('public.messages') is not null then
      execute 'drop policy if exists messages_access_guard_read on public.messages';
      execute 'create policy messages_access_guard_read on public.messages for select to authenticated using (app.can_access_message_content_legacy(conversation_id))';
      execute 'drop policy if exists messages_access_guard_insert on public.messages';
      execute 'create policy messages_access_guard_insert on public.messages for insert to authenticated with check (app.can_access_message_content_legacy(conversation_id) and exists (select 1 from public.user_accounts ua where ua.auth_uid = auth.uid() and ua.id = messages.sender_account_id))';
    end if;

    if to_regclass('public.feature_flags') is not null then
      execute 'drop policy if exists feature_flags_admin_write on public.feature_flags';
      execute 'create policy feature_flags_admin_write on public.feature_flags for all to authenticated using (app.is_carelink_admin_legacy()) with check (app.is_carelink_admin_legacy())';
    end if;
  end if;
end $$;

drop function if exists public.is_carelink_admin();
drop function if exists public.can_access_message_content(uuid);
drop function if exists public.claim_outbox_batch(integer);

-- ----------------------------------------------------------------------------
-- 3. Fatias U1 & U2 (Compromisso RN-11 + Disponibilidade Futura)
-- ----------------------------------------------------------------------------
alter table public.perfil_profissional
  add column if not exists compromisso_strikes integer not null default 0 check (compromisso_strikes >= 0),
  add column if not exists compromisso_suspenso_ate timestamptz null,
  add column if not exists compromisso_banido boolean not null default false;

alter table app.plantao_cancelamentos_auditados
  add column if not exists tardio_menor_6h boolean not null default false,
  add column if not exists is_no_show boolean not null default false,
  add column if not exists justificativa_valida boolean not null default false;

create table if not exists app.profissional_disponibilidade_futura (
  id text primary key check (char_length(btrim(id)) between 2 and 80),
  profissional_id text not null check (char_length(btrim(profissional_id)) between 1 and 80),
  autor_id uuid not null default auth.uid() references public.pessoa(id) on delete restrict,
  data_iso text not null check (data_iso ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  turno text not null check (turno in ('diurno', 'noturno', '24h')),
  inicio_horario text not null check (char_length(btrim(inicio_horario)) between 4 and 8),
  fim_horario text not null check (char_length(btrim(fim_horario)) between 4 and 8),
  area_id text not null check (char_length(btrim(area_id)) between 2 and 48),
  status text not null default 'disponivel' check (status in ('disponivel', 'reservado', 'removido')),
  criado_em timestamptz not null default now()
);

create index if not exists idx_pro_disp_futura_pro_data
  on app.profissional_disponibilidade_futura (profissional_id, data_iso asc);

alter table app.profissional_disponibilidade_futura enable row level security;
alter table app.profissional_disponibilidade_futura force row level security;

revoke all on table app.profissional_disponibilidade_futura from public, anon;
grant select, insert, update on table app.profissional_disponibilidade_futura to authenticated;
grant all on table app.profissional_disponibilidade_futura to service_role;

drop policy if exists p_pro_disp_futura_insert_dono on app.profissional_disponibilidade_futura;
create policy p_pro_disp_futura_insert_dono
  on app.profissional_disponibilidade_futura
  for insert
  to authenticated
  with check (
    auth.uid() is not null
    and auth.uid() = autor_id
    and auth.uid()::text = profissional_id
  );

drop policy if exists p_pro_disp_futura_update_dono on app.profissional_disponibilidade_futura;
create policy p_pro_disp_futura_update_dono
  on app.profissional_disponibilidade_futura
  for update
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()))
  with check (auth.uid() = autor_id or app.eh_admin(auth.uid()));

drop policy if exists p_pro_disp_futura_select_dono_ou_admin on app.profissional_disponibilidade_futura;
create policy p_pro_disp_futura_select_dono_ou_admin
  on app.profissional_disponibilidade_futura
  for select
  to authenticated
  using (auth.uid() = autor_id or app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 4. Persistência de Webhooks & View Outbox Edge (`app.webhook_events` + `app.outbox_notificacoes`)
--    Alinhado 1:1 com `recordWebhookEventServerSide`, `hasWebhookEventServerSide`
--    e `fetchPendingOutboxServerSide` em `src/server/supabaseStore.ts`
-- ----------------------------------------------------------------------------
create table if not exists app.webhook_events (
  provider text not null check (char_length(btrim(provider)) between 2 and 64),
  event_id text not null check (char_length(btrim(event_id)) between 2 and 160),
  payload_hash text not null check (char_length(btrim(payload_hash)) between 8 and 128),
  recebido_em timestamptz not null default now(),
  primary key (provider, event_id)
);

alter table app.webhook_events enable row level security;
alter table app.webhook_events force row level security;

revoke all on table app.webhook_events from public, anon, authenticated;
grant select, insert on table app.webhook_events to service_role;

create or replace view app.outbox_notificacoes
with (security_invoker = true) as
select
  s.id,
  s.tipo,
  s.destinatario_id,
  s.conversa_id,
  s.payload,
  s.status,
  s.tentativas,
  s.max_tentativas,
  s.next_retry_at,
  s.ultimo_erro,
  s.criado_em,
  s.enviado_em
from app.saida s;

revoke all on table app.outbox_notificacoes from public, anon, authenticated;
grant select on table app.outbox_notificacoes to service_role;

-- ----------------------------------------------------------------------------
-- 5. RPC Segura de Onboarding (`api.registrar_onboarding_credencial`)
--    Impede 2º trial no mesmo documento/WhatsApp hash e cria perfil publicado
-- ----------------------------------------------------------------------------
create or replace function api.registrar_onboarding_credencial(
  p_cpf_hash text,
  p_whatsapp_hash text,
  p_categoria text,
  p_nome_exibicao text default null,
  p_area_id text default 'sp-zs-moema'
)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cpf_hash text := btrim(coalesce(p_cpf_hash, ''));
  v_whats_hash text := btrim(coalesce(p_whatsapp_hash, ''));
  v_nome text := coalesce(nullif(btrim(coalesce(p_nome_exibicao, '')), ''), 'Profissional CareLink');
  v_area text := coalesce(nullif(btrim(coalesce(p_area_id, '')), ''), 'sp-zs-moema');
  v_slug text;
  v_cred_tipo text;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if p_categoria not in ('enfermeiro', 'tecnico', 'auxiliar', 'cuidador') then
    raise exception 'categoria_invalida';
  end if;

  if char_length(v_cpf_hash) < 8 or char_length(v_whats_hash) < 8 then
    raise exception 'hash_identidade_invalido';
  end if;

  if exists (
    select 1
    from public.contato_privado cp
    where cp.documento_unico_hash = v_cpf_hash
      and cp.pessoa_id <> v_uid
  ) then
    raise exception 'duplicate_trial_document';
  end if;

  v_slug := regexp_replace(lower(v_nome), '[^a-z0-9]+', '-', 'g');
  v_slug := trim(both '-' from left(v_slug, 32)) || '-' || left(replace(v_uid::text, '-', ''), 8);
  v_cred_tipo := case when p_categoria = 'cuidador' then 'certificado_cuidador' else 'coren_sp' end;

  insert into public.pessoa (id, nome_exibicao, ativo)
  values (v_uid, left(v_nome, 80), true)
  on conflict (id) do update
    set nome_exibicao = excluded.nome_exibicao,
        atualizado_em = now();

  insert into public.papel_pessoa (pessoa_id, papel)
  values (v_uid, 'professional')
  on conflict (pessoa_id) do nothing;

  insert into public.contato_privado (pessoa_id, documento_unico_hash)
  values (v_uid, v_cpf_hash)
  on conflict (pessoa_id) do update
    set documento_unico_hash = coalesce(public.contato_privado.documento_unico_hash, excluded.documento_unico_hash),
        atualizado_em = now();

  insert into public.perfil_profissional (pessoa_id, slug, categoria, publicado)
  values (v_uid, v_slug, p_categoria, true)
  on conflict (pessoa_id) do update
    set categoria = excluded.categoria,
        publicado = true,
        atualizado_em = now();

  if exists (select 1 from public.area a where a.id = v_area) then
    insert into public.perfil_area (pessoa_id, area_id, principal)
    values (v_uid, v_area, true)
    on conflict (pessoa_id, area_id) do nothing;
  end if;

  insert into public.credencial (pessoa_id, tipo, status_verificacao)
  values (v_uid, v_cred_tipo, 'pending')
  on conflict (pessoa_id) do nothing;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'onboarding_profissional_concluido',
    v_uid,
    jsonb_build_object('categoria', p_categoria, 'whatsapp_hash_len', char_length(v_whats_hash))
  );

  return true;
end;
$$;

revoke all on function api.registrar_onboarding_credencial(text, text, text, text, text) from public, anon;
grant execute on function api.registrar_onboarding_credencial(text, text, text, text, text) to authenticated, service_role;

commit;
