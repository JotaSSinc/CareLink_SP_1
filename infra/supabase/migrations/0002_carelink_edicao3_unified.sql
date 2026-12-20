-- ============================================================================
-- CareLink SP — Migração Unificada (Arquitetura Edição 3 · CMF 3.1.0)
-- Additive & idempotent specification targeting Supabase / PostgreSQL 15+
-- Exposes ONLY schema `api` on Data API; keeps `public` locked with RLS and
-- internal automation/outbox/audit inside schema `app`.
-- Covers: RN-01..RN-10, A1..A18, CL-17, LGPD Art. 18
-- NOTE: Coexists safely with 0001_carelink_sp_init.sql (additive deployment).
-- ============================================================================

create extension if not exists pgcrypto;

create schema if not exists app;
create schema if not exists api;

-- Lock down internal schema from untrusted roles
revoke all on schema app from public;
revoke all on schema app from anon;
revoke all on schema app from authenticated;
grant usage on schema api to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 0. Utilitário de normalização de zona (`grande_abc` -> `abc`)
-- ----------------------------------------------------------------------------
create or replace function app.normalizar_zona_macro(p_zona text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_zona = 'grande_abc' then 'abc'
    else p_zona
  end;
$$;

revoke all on function app.normalizar_zona_macro(text) from public;
grant execute on function app.normalizar_zona_macro(text) to service_role, authenticated, anon;

-- ----------------------------------------------------------------------------
-- 1. Catálogo Oficial & Identidade (`public`, acesso restrito via RLS)
-- ----------------------------------------------------------------------------
create table if not exists public.area (
  id text primary key,
  municipio text not null,
  nome_exibicao text not null,
  zona_macro text not null check (zona_macro in (
    'zona_sul','zona_oeste','zona_leste','zona_norte','centro','abc','campinas','baixada_santista'
  ))
);

create table if not exists public.pessoa (
  id uuid primary key references auth.users(id) on delete restrict,
  nome_exibicao text not null check (char_length(nome_exibicao) between 2 and 80),
  avatar_url text,
  ativo boolean not null default true,
  anonimizado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- A1: Papel isolado em tabela própria sem INSERT/UPDATE pelo cliente
create table if not exists public.papel_pessoa (
  pessoa_id uuid primary key references public.pessoa(id) on delete restrict,
  papel text not null check (papel in ('professional','company_pj','family_pf','admin')),
  atribuido_em timestamptz not null default now()
);

-- RN-04: Dados pessoais sensíveis e hash anti-2º-trial isolados da vitrine
create table if not exists public.contato_privado (
  pessoa_id uuid primary key references public.pessoa(id) on delete restrict,
  documento_unico_hash text unique,
  documento_mascarado text,
  whatsapp_e164 text unique check (whatsapp_e164 is null or whatsapp_e164 ~ '^\+55[0-9]{10,11}$'),
  email_contato text,
  atualizado_em timestamptz not null default now()
);

-- RN-10: Registro imutável de aceite dos Termos (isenção de vínculo CLT)
create table if not exists public.termo_aceite (
  id uuid primary key default gen_random_uuid(),
  pessoa_id uuid not null references public.pessoa(id) on delete restrict,
  versao_termo text not null,
  aceito_em timestamptz not null default now(),
  unique (pessoa_id, versao_termo)
);

-- ----------------------------------------------------------------------------
-- 2. Perfil Profissional, Áreas & Credencial Coren
-- ----------------------------------------------------------------------------
create table if not exists public.perfil_profissional (
  pessoa_id uuid primary key references public.pessoa(id) on delete restrict,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  categoria text not null check (categoria in ('enfermeiro','tecnico','auxiliar','cuidador')),
  especialidades text[] not null default '{}',
  bio text not null default '' check (char_length(bio) <= 1000),
  publicado boolean not null default true,
  suspenso_preventivo boolean not null default false,
  -- A2: Campos controlados exclusivamente por trigger SQL / backend privilegiado
  trial_ate timestamptz not null default (now() + interval '60 days'),
  nota_media numeric(3,2) not null default 0 check (nota_media between 0 and 5),
  total_avaliacoes integer not null default 0 check (total_avaliacoes >= 0),
  selo_recomendacao boolean not null default false,
  tempo_resposta_min integer not null default 20 check (tempo_resposta_min > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_perfil_profissional_vitrine
  on public.perfil_profissional (categoria, selo_recomendacao, nota_media desc)
  where publicado = true and suspenso_preventivo = false;

create table if not exists public.perfil_area (
  pessoa_id uuid not null references public.perfil_profissional(pessoa_id) on delete cascade,
  area_id text not null references public.area(id) on delete restrict,
  principal boolean not null default false,
  primary key (pessoa_id, area_id)
);

create index if not exists idx_perfil_area_lookup on public.perfil_area (area_id, pessoa_id);

create table if not exists public.credencial (
  id uuid primary key default gen_random_uuid(),
  pessoa_id uuid unique not null references public.pessoa(id) on delete restrict,
  tipo text not null check (tipo in ('coren_sp','certificado_cuidador')),
  evidencia_object_path text,
  status_verificacao text not null default 'pending'
    check (status_verificacao in ('pending','verified','rejected','not_applicable')),
  motivo_rejeicao text,
  verificado_por uuid references public.pessoa(id),
  verificado_em timestamptz,
  atualizado_em timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Billing Histórico Normalizado (A10)
--    assinatura -> periodo -> cobranca -> pagamento -> estorno
-- ----------------------------------------------------------------------------
create table if not exists public.assinatura (
  id uuid primary key default gen_random_uuid(),
  pessoa_id uuid not null references public.pessoa(id) on delete restrict,
  plano text not null check (plano in ('pro_mensal_25','pj_mensal_100')),
  status text not null check (status in ('trial','active','past_due','canceled','expired')),
  cancelada_em timestamptz,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

create index if not exists idx_assinatura_pessoa on public.assinatura (pessoa_id, status);

create table if not exists public.periodo (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references public.assinatura(id) on delete restrict,
  inicio timestamptz not null,
  fim timestamptz not null,
  origem text not null check (origem in ('trial','pagamento','cortesia')),
  check (fim > inicio)
);

create index if not exists idx_periodo_assinatura_fim on public.periodo (assinatura_id, fim desc);

create table if not exists public.cobranca (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references public.assinatura(id) on delete restrict,
  periodo_id uuid references public.periodo(id) on delete restrict,
  idempotency_key text unique not null,
  valor_centavos integer not null check (valor_centavos > 0),
  metodo text not null check (metodo in ('pix','cartao')),
  status text not null check (status in ('pending','paid','failed','canceled')),
  criada_em timestamptz not null default now()
);

create table if not exists public.pagamento (
  id uuid primary key default gen_random_uuid(),
  cobranca_id uuid not null references public.cobranca(id) on delete restrict,
  provedor text not null,
  provedor_referencia text unique not null,
  valor_centavos integer not null check (valor_centavos > 0),
  confirmado_em timestamptz not null default now()
);

create table if not exists public.estorno (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid not null references public.pagamento(id) on delete restrict,
  valor_centavos integer not null check (valor_centavos > 0),
  motivo text not null,
  processado_em timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Conversas, Mensagens & Avaliações (CL-17)
-- ----------------------------------------------------------------------------
create table if not exists public.conversa (
  id uuid primary key default gen_random_uuid(),
  contratante_id uuid not null references public.pessoa(id) on delete restrict,
  profissional_id uuid not null references public.pessoa(id) on delete restrict,
  criada_em timestamptz not null default now(),
  ultima_mensagem_em timestamptz not null default now(),
  check (contratante_id <> profissional_id),
  unique (contratante_id, profissional_id)
);

create index if not exists idx_conversa_contratante_24h on public.conversa (contratante_id, criada_em desc);
create index if not exists idx_conversa_profissional on public.conversa (profissional_id, ultima_mensagem_em desc);

create table if not exists public.mensagem (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.conversa(id) on delete cascade,
  remetente_id uuid not null references public.pessoa(id) on delete restrict,
  conteudo text not null check (char_length(btrim(conteudo)) between 1 and 1000),
  enviada_em timestamptz not null default now()
);

create index if not exists idx_mensagem_conversa_tempo on public.mensagem (conversa_id, enviada_em asc);

create table if not exists public.relato_avaliacao (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.conversa(id) on delete restrict,
  avaliador_id uuid not null references public.pessoa(id) on delete restrict,
  profissional_id uuid not null references public.pessoa(id) on delete restrict,
  estrelas integer not null check (estrelas between 1 and 5),
  comentario text not null default '' check (char_length(comentario) <= 500),
  retirado_em timestamptz,
  motivo_retirada text,
  criado_em timestamptz not null default now(),
  unique (conversa_id, avaliador_id)
);

create index if not exists idx_relato_profissional_ativo
  on public.relato_avaliacao (profissional_id, criado_em desc)
  where retirado_em is null;

-- ----------------------------------------------------------------------------
-- 5. Schema Interno `app` (Outbox Transacional, Idempotência & Auditoria)
-- ----------------------------------------------------------------------------
create table if not exists app.saida (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('chat_whatsapp','trial_expiring','nfse_emit','coren_status')),
  destinatario_id uuid references public.pessoa(id) on delete restrict,
  conversa_id uuid references public.conversa(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','processing','sent','failed')),
  tentativas integer not null default 0 check (tentativas >= 0),
  max_tentativas integer not null default 3 check (max_tentativas > 0),
  next_retry_at timestamptz not null default now(),
  ultimo_erro text,
  criado_em timestamptz not null default now(),
  enviado_em timestamptz
);

create index if not exists idx_app_saida_claim
  on app.saida (status, next_retry_at asc)
  where status = 'pending';

create index if not exists idx_app_saida_cooldown
  on app.saida (conversa_id, destinatario_id, criado_em desc);

create table if not exists app.evento_provedor (
  provedor text not null,
  evento_id text not null,
  payload_hash text not null,
  recebido_em timestamptz not null default now(),
  primary key (provedor, evento_id)
);

create table if not exists app.auditoria_operacao (
  id uuid primary key default gen_random_uuid(),
  ator_id uuid references public.pessoa(id) on delete set null,
  acao text not null,
  alvo_id uuid,
  detalhe jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. Funções Internas `app` (SECURITY DEFINER + SET search_path = '')
-- ----------------------------------------------------------------------------
create or replace function app.eh_admin(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.papel_pessoa pp
    where pp.pessoa_id = p_uid
      and pp.papel = 'admin'
  );
$$;

create or replace function app.pode_interagir(p_uid uuid, p_nova_conversa boolean default false)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_papel text;
  v_ativo boolean;
  v_chats_24h integer;
begin
  if p_uid is null then
    return false;
  end if;

  select p.ativo into v_ativo
  from public.pessoa p
  where p.id = p_uid;

  if coalesce(v_ativo, false) = false then
    return false;
  end if;

  select pp.papel into v_papel
  from public.papel_pessoa pp
  where pp.pessoa_id = p_uid
  limit 1;

  if v_papel = 'admin' then
    return true;
  elsif v_papel = 'family_pf' then
    if not p_nova_conversa then
      return true;
    end if;
    select count(*) into v_chats_24h
    from public.conversa c
    where c.contratante_id = p_uid
      and c.criada_em >= now() - interval '24 hours';
    return v_chats_24h < 5;
  elsif v_papel = 'company_pj' then
    return exists (
      select 1
      from public.assinatura a
      join public.periodo per on per.assinatura_id = a.id
      where a.pessoa_id = p_uid
        and a.status = 'active'
        and per.fim > now()
    );
  elsif v_papel = 'professional' then
    return exists (
      select 1
      from public.perfil_profissional pf
      where pf.pessoa_id = p_uid
        and pf.suspenso_preventivo = false
        and pf.trial_ate > now()
    ) or exists (
      select 1
      from public.assinatura a
      join public.periodo per on per.assinatura_id = a.id
      where a.pessoa_id = p_uid
        and a.status = 'active'
        and per.fim > now()
    );
  end if;

  return false;
end;
$$;

create or replace function app.recalcular_reputacao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prof_id uuid := coalesce(new.profissional_id, old.profissional_id);
  v_avg numeric(3,2);
  v_count integer;
  v_cred_ok boolean;
begin
  select coalesce(round(avg(r.estrelas)::numeric, 2), 0), count(*)
  into v_avg, v_count
  from public.relato_avaliacao r
  where r.profissional_id = v_prof_id
    and r.retirado_em is null;

  select exists (
    select 1
    from public.credencial c
    where c.pessoa_id = v_prof_id
      and c.status_verificacao in ('verified','not_applicable')
  ) into v_cred_ok;

  update public.perfil_profissional
  set nota_media = v_avg,
      total_avaliacoes = v_count,
      selo_recomendacao = (v_count >= 3 and v_avg >= 4.70 and v_cred_ok),
      atualizado_em = now()
  where pessoa_id = v_prof_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_relato_recalcular_reputacao on public.relato_avaliacao;
create trigger trg_relato_recalcular_reputacao
after insert or update on public.relato_avaliacao
for each row execute function app.recalcular_reputacao();

create or replace function app.reclamar_saida_lote(p_limit integer default 25)
returns setof app.saida
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with picked as (
    select s.id
    from app.saida s
    where s.status = 'pending'
      and s.next_retry_at <= now()
    order by s.criado_em asc
    limit greatest(1, least(p_limit, 100))
    for update skip locked
  )
  update app.saida s
  set status = 'processing'
  from picked
  where s.id = picked.id
  returning s.*;
end;
$$;

-- A7: Restringir execução das funções privilegiadas internas
revoke all on function app.eh_admin(uuid) from public, anon;
revoke all on function app.pode_interagir(uuid, boolean) from public, anon;
revoke all on function app.recalcular_reputacao() from public, anon, authenticated;
revoke all on function app.reclamar_saida_lote(integer) from public, anon, authenticated;

grant execute on function app.eh_admin(uuid) to authenticated, service_role;
grant execute on function app.pode_interagir(uuid, boolean) to authenticated, service_role;
grant execute on function app.reclamar_saida_lote(integer) to service_role;

-- ----------------------------------------------------------------------------
-- 7. RPCs do Esquema `api` (Únicas Mutações Permitidas ao Cliente)
-- ----------------------------------------------------------------------------
create or replace function api.iniciar_ou_enviar_mensagem(
  p_profissional_id uuid,
  p_conteudo text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_conv_id uuid;
  v_dest_id uuid;
  v_cooldown boolean;
  v_texto text := btrim(coalesce(p_conteudo, ''));
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if char_length(v_texto) < 1 or char_length(v_texto) > 1000 then
    raise exception 'tamanho_invalido';
  end if;

  -- RN-06 / A6: Sanitização server-side anti-evasão no banco
  if v_texto ~* '(\d[\s\-\.]*){8,}|wa\.me|whatsapp|@[a-z0-9_\.]+|[a-z0-9._%+-]+(\s*[\(\[]?arroba[\)\]]?\s*|@)[a-z0-9.-]+(\s*[\(\[]?ponto[\)\]]?\s*|\.)[a-z]{2,}' then
    raise exception 'contato_externo_proibido';
  end if;

  select c.id into v_conv_id
  from public.conversa c
  where (c.contratante_id = v_uid and c.profissional_id = p_profissional_id)
     or (c.contratante_id = p_profissional_id and c.profissional_id = v_uid)
  limit 1;

  if v_conv_id is null then
    if v_uid = p_profissional_id then
      raise exception 'conversa_propria_invalida';
    end if;
    if not app.pode_interagir(v_uid, true) then
      raise exception 'assinatura_ou_cota_invalida';
    end if;
    insert into public.conversa (contratante_id, profissional_id)
    values (v_uid, p_profissional_id)
    returning id into v_conv_id;
  else
    if not app.pode_interagir(v_uid, false) then
      raise exception 'assinatura_inativa';
    end if;
  end if;

  insert into public.mensagem (conversa_id, remetente_id, conteudo)
  values (v_conv_id, v_uid, v_texto);

  update public.conversa
  set ultima_mensagem_em = now()
  where id = v_conv_id;

  select case when c.contratante_id = v_uid then c.profissional_id else c.contratante_id end
  into v_dest_id
  from public.conversa c
  where c.id = v_conv_id;

  select exists (
    select 1
    from app.saida s
    where s.conversa_id = v_conv_id
      and s.destinatario_id = v_dest_id
      and s.tipo = 'chat_whatsapp'
      and s.criado_em >= now() - interval '5 minutes'
  ) into v_cooldown;

  if not v_cooldown then
    insert into app.saida (tipo, destinatario_id, conversa_id, payload)
    values (
      'chat_whatsapp',
      v_dest_id,
      v_conv_id,
      jsonb_build_object('conversa_id', v_conv_id)
    );
  end if;

  return v_conv_id;
end;
$$;

create or replace function api.registrar_avaliacao(
  p_conversa_id uuid,
  p_estrelas integer,
  p_comentario text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_prof_id uuid;
  v_tem_msg boolean;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if p_estrelas not between 1 and 5 then
    raise exception 'nota_invalida';
  end if;

  select c.profissional_id into v_prof_id
  from public.conversa c
  where c.id = p_conversa_id
    and c.contratante_id = v_uid;

  if v_prof_id is null then
    raise exception 'conversa_invalida';
  end if;

  select exists (
    select 1 from public.mensagem m where m.conversa_id = p_conversa_id
  ) into v_tem_msg;

  if not v_tem_msg then
    raise exception 'dialogo_obrigatorio';
  end if;

  insert into public.relato_avaliacao (conversa_id, avaliador_id, profissional_id, estrelas, comentario)
  values (p_conversa_id, v_uid, v_prof_id, p_estrelas, btrim(coalesce(p_comentario, '')))
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function api.retirar_avaliacao(
  p_avaliacao_id uuid,
  p_motivo text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_eh_admin boolean;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  v_eh_admin := app.eh_admin(v_uid);

  update public.relato_avaliacao
  set retirado_em = now(),
      motivo_retirada = btrim(coalesce(p_motivo, 'retirada_auditada'))
  where id = p_avaliacao_id
    and retirado_em is null
    and (avaliador_id = v_uid or v_eh_admin);

  if not found then
    raise exception 'nao_autorizado_ou_ja_retirado';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'retirar_avaliacao', p_avaliacao_id, jsonb_build_object('motivo', btrim(coalesce(p_motivo, ''))));

  return true;
end;
$$;

revoke all on function api.iniciar_ou_enviar_mensagem(uuid, text) from public, anon;
revoke all on function api.registrar_avaliacao(uuid, integer, text) from public, anon;
revoke all on function api.retirar_avaliacao(uuid, text) from public, anon;

grant execute on function api.iniciar_ou_enviar_mensagem(uuid, text) to authenticated, service_role;
grant execute on function api.registrar_avaliacao(uuid, integer, text) to authenticated, service_role;
grant execute on function api.retirar_avaliacao(uuid, text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 8. Views Públicas & Autenticadas no Esquema `api` (security_invoker + barrier)
-- ----------------------------------------------------------------------------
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
  exists (
    select 1
    from public.credencial c
    where c.pessoa_id = p.id
      and c.status_verificacao = 'verified'
  ) as coren_verificado,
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

create or replace view api.relato_publico
with (security_invoker = true, security_barrier = true) as
select
  r.id,
  r.profissional_id,
  r.estrelas,
  r.comentario,
  r.criado_em
from public.relato_avaliacao r
where r.retirado_em is null;

-- A5: Retorna linhas somente quando participante e elegível
create or replace view api.mensagens_conversa
with (security_invoker = true, security_barrier = true) as
select
  m.id,
  m.conversa_id,
  m.remetente_id,
  m.conteudo,
  m.enviada_em
from public.mensagem m
where app.pode_interagir(auth.uid(), false)
  and exists (
    select 1
    from public.conversa c
    where c.id = m.conversa_id
      and auth.uid() in (c.contratante_id, c.profissional_id)
  );

-- RN-05: Profissional expirado enxerga somente a contagem de mensagens aguardando
create or replace view api.contagem_mensagens_retidas
with (security_invoker = true, security_barrier = true) as
select
  c.id as conversa_id,
  count(m.id)::integer as mensagens_aguardando,
  not app.pode_interagir(auth.uid(), false) as bloqueado_paywall
from public.conversa c
left join public.mensagem m on m.conversa_id = c.id
where auth.uid() in (c.contratante_id, c.profissional_id)
group by c.id;

grant select on api.vitrine_profissionais to anon, authenticated;
grant select on api.relato_publico to anon, authenticated;
grant select on api.mensagens_conversa to authenticated;
grant select on api.contagem_mensagens_retidas to authenticated;

-- ----------------------------------------------------------------------------
-- 9. Row-Level Security (100% das tabelas `public` e `app`)
-- ----------------------------------------------------------------------------
alter table public.area enable row level security;
alter table public.pessoa enable row level security;
alter table public.papel_pessoa enable row level security;
alter table public.contato_privado enable row level security;
alter table public.termo_aceite enable row level security;
alter table public.perfil_profissional enable row level security;
alter table public.perfil_area enable row level security;
alter table public.credencial enable row level security;
alter table public.assinatura enable row level security;
alter table public.periodo enable row level security;
alter table public.cobranca enable row level security;
alter table public.pagamento enable row level security;
alter table public.estorno enable row level security;
alter table public.conversa enable row level security;
alter table public.mensagem enable row level security;
alter table public.relato_avaliacao enable row level security;
alter table app.saida enable row level security;
alter table app.evento_provedor enable row level security;
alter table app.auditoria_operacao enable row level security;

-- Catálogo de áreas (somente leitura pública)
drop policy if exists area_leitura_publica on public.area;
create policy area_leitura_publica on public.area
  for select using (true);

-- Pessoa (sem PII; PII fica em contato_privado). Visitantes enxergam apenas profissionais ativos/publicados para a view api.vitrine_profissionais (security_invoker=true).
drop policy if exists pessoa_propria_ou_admin on public.pessoa;
create policy pessoa_propria_ou_admin on public.pessoa
  for select using (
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

-- Papel pessoa (A1: zero INSERT/UPDATE pelo cliente)
drop policy if exists papel_leitura_propria_ou_admin on public.papel_pessoa;
create policy papel_leitura_propria_ou_admin on public.papel_pessoa
  for select using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

-- Contato privado (RN-04: somente titular ou admin auditado)
drop policy if exists contato_so_dono_ou_admin on public.contato_privado;
create policy contato_so_dono_ou_admin on public.contato_privado
  for select using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists termo_so_dono_ou_admin on public.termo_aceite;
create policy termo_so_dono_ou_admin on public.termo_aceite
  for select using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

-- Perfil profissional & áreas (leitura de publicados ou titular/admin; sem UPDATE direto do cliente)
drop policy if exists perfil_leitura_publicada_ou_dono on public.perfil_profissional;
create policy perfil_leitura_publicada_ou_dono on public.perfil_profissional
  for select using (
    (publicado = true and suspenso_preventivo = false)
    or auth.uid() = pessoa_id
    or app.eh_admin(auth.uid())
  );

drop policy if exists perfil_area_leitura on public.perfil_area;
create policy perfil_area_leitura on public.perfil_area
  for select using (true);

drop policy if exists credencial_dono_ou_admin on public.credencial;
create policy credencial_dono_ou_admin on public.credencial
  for select using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

-- Billing (isolado ao titular ou admin)
drop policy if exists assinatura_dono_ou_admin on public.assinatura;
create policy assinatura_dono_ou_admin on public.assinatura
  for select using (auth.uid() = pessoa_id or app.eh_admin(auth.uid()));

drop policy if exists periodo_dono_ou_admin on public.periodo;
create policy periodo_dono_ou_admin on public.periodo
  for select using (
    exists (
      select 1 from public.assinatura a
      where a.id = assinatura_id
        and (a.pessoa_id = auth.uid() or app.eh_admin(auth.uid()))
    )
  );

drop policy if exists cobranca_dono_ou_admin on public.cobranca;
create policy cobranca_dono_ou_admin on public.cobranca
  for select using (
    exists (
      select 1 from public.assinatura a
      where a.id = assinatura_id
        and (a.pessoa_id = auth.uid() or app.eh_admin(auth.uid()))
    )
  );

drop policy if exists pagamento_dono_ou_admin on public.pagamento;
create policy pagamento_dono_ou_admin on public.pagamento
  for select using (
    exists (
      select 1
      from public.cobranca cb
      join public.assinatura a on a.id = cb.assinatura_id
      where cb.id = cobranca_id
        and (a.pessoa_id = auth.uid() or app.eh_admin(auth.uid()))
    )
  );

drop policy if exists estorno_dono_ou_admin on public.estorno;
create policy estorno_dono_ou_admin on public.estorno
  for select using (
    exists (
      select 1
      from public.pagamento pg
      join public.cobranca cb on cb.id = pg.cobranca_id
      join public.assinatura a on a.id = cb.assinatura_id
      where pg.id = pagamento_id
        and (a.pessoa_id = auth.uid() or app.eh_admin(auth.uid()))
    )
  );

-- Conversas, mensagens (A3/A5) e relatos
drop policy if exists conversa_so_participantes_ou_admin on public.conversa;
create policy conversa_so_participantes_ou_admin on public.conversa
  for select using (auth.uid() in (contratante_id, profissional_id) or app.eh_admin(auth.uid()));

drop policy if exists mensagem_so_participantes_elegiveis on public.mensagem;
create policy mensagem_so_participantes_elegiveis on public.mensagem
  for select using (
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

drop policy if exists relato_leitura_publica_ativa on public.relato_avaliacao;
create policy relato_leitura_publica_ativa on public.relato_avaliacao
  for select using (retirado_em is null or avaliador_id = auth.uid() or app.eh_admin(auth.uid()));

-- Tabelas internas `app`: somente service_role (zero policies para anon/authenticated)
drop policy if exists auditoria_admin_leitura on app.auditoria_operacao;
create policy auditoria_admin_leitura on app.auditoria_operacao
  for select using (app.eh_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 10. Hardening Avançado Ciclo 01 (R-11..R-14)
-- ----------------------------------------------------------------------------

-- R-11: Trigger A2 impedindo mutação direta de métricas, selo, slug ou trial
create or replace function app.bloquear_escrita_a2()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'service_role', 'supabase_admin')
     and not app.eh_admin(auth.uid()) then
    if new.slug is distinct from old.slug
       or new.trial_ate is distinct from old.trial_ate
       or new.nota_media is distinct from old.nota_media
       or new.total_avaliacoes is distinct from old.total_avaliacoes
       or new.selo_recomendacao is distinct from old.selo_recomendacao then
      raise exception 'a2_campo_imutavel_pelo_cliente';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_perfil_bloquear_a2 on public.perfil_profissional;
create trigger trg_perfil_bloquear_a2
before update on public.perfil_profissional
for each row execute function app.bloquear_escrita_a2();

revoke all on function app.bloquear_escrita_a2() from public, anon, authenticated;

-- R-12: Constraint anti-path-traversal e extensão permitida em public.credencial
do $$ begin
  alter table public.credencial
    add constraint chk_credencial_path_seguro
    check (
      evidencia_object_path is null
      or (
        evidencia_object_path not like '%..%'
        and evidencia_object_path not like '%\\%'
        and evidencia_object_path not like '/%'
        and evidencia_object_path ~* '^[a-z0-9-]{8,64}/[a-z0-9][a-z0-9._-]{0,80}\.(pdf|jpe?g|png)$'
      )
    );
exception when duplicate_object then null; end $$;

-- R-13: Índice único parcial impedindo múltiplas assinaturas ativas concorrentes
create unique index if not exists idx_assinatura_ativa_unica
  on public.assinatura (pessoa_id)
  where status in ('trial', 'active', 'past_due');

-- R-14a: RPC Admin para aprovar/rejeitar credencial Coren-SP com auditoria e fila
create or replace function api.decidir_credencial_admin(
  p_pessoa_id uuid,
  p_status text,
  p_motivo text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;
  if p_status not in ('verified', 'rejected', 'not_applicable') then
    raise exception 'status_credencial_invalido';
  end if;

  update public.credencial
  set status_verificacao = p_status,
      motivo_rejeicao = case when p_status = 'rejected' then btrim(coalesce(p_motivo, 'Reenvio solicitado')) else null end,
      verificado_por = v_uid,
      verificado_em = now(),
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  if not found then
    raise exception 'credencial_nao_encontrada';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'decidir_credencial',
    p_pessoa_id,
    jsonb_build_object('status', p_status, 'motivo', btrim(coalesce(p_motivo, '')))
  );

  insert into app.saida (tipo, destinatario_id, payload)
  values (
    'coren_status',
    p_pessoa_id,
    jsonb_build_object('status', p_status)
  );

  return true;
end;
$$;

-- R-14b: RPC LGPD Art. 18 — anonimização preservando hash anti-2º-trial
create or replace function api.anonimizar_titular_lgpd(p_pessoa_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or (v_uid <> p_pessoa_id and not app.eh_admin(v_uid)) then
    raise exception 'nao_autorizado_lgpd';
  end if;

  update public.pessoa
  set nome_exibicao = 'Titular A.',
      avatar_url = null,
      ativo = false,
      anonimizado_em = now(),
      atualizado_em = now()
  where id = p_pessoa_id;

  -- Preserva documento_unico_hash para impedir 2º trial fraudulento
  update public.contato_privado
  set whatsapp_e164 = null,
      email_contato = null,
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  update public.perfil_profissional
  set publicado = false,
      bio = 'Dados pessoais anonimizados a pedido do titular (LGPD Art. 18).',
      selo_recomendacao = false,
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  update public.credencial
  set evidencia_object_path = null,
      motivo_rejeicao = null,
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'anonimizar_lgpd_art18', p_pessoa_id, jsonb_build_object('hash_preservado', true));

  return true;
end;
$$;

-- R-14c: RPC exclusiva service_role para registrar resultado da fila app.saida (backoff + DLQ)
create or replace function api.registrar_resultado_saida(
  p_saida_id uuid,
  p_ok boolean,
  p_http_status integer,
  p_erro text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row app.saida%rowtype;
  v_next_tent integer;
  v_transiente boolean;
  v_status text;
  v_delay interval;
begin
  select * into v_row from app.saida where id = p_saida_id for update;
  if not found then
    raise exception 'saida_nao_encontrada';
  end if;

  if p_ok then
    update app.saida
    set status = 'sent',
        tentativas = v_row.tentativas + 1,
        ultimo_erro = null,
        enviado_em = now()
    where id = p_saida_id;
    return 'sent';
  end if;

  v_next_tent := v_row.tentativas + 1;
  v_transiente := (p_http_status = 429 or p_http_status >= 500);

  if (not v_transiente) or v_next_tent >= v_row.max_tentativas then
    v_status := 'failed';
    update app.saida
    set status = v_status,
        tentativas = v_next_tent,
        ultimo_erro = coalesce(p_erro, 'HTTP ' || p_http_status::text)
    where id = p_saida_id;
    return v_status;
  end if;

  v_delay := make_interval(secs => (120 * power(2, greatest(0, v_next_tent - 1)))::double precision);
  update app.saida
  set status = 'pending',
      tentativas = v_next_tent,
      next_retry_at = now() + v_delay,
      ultimo_erro = coalesce(p_erro, 'HTTP ' || p_http_status::text)
  where id = p_saida_id;
  return 'pending';
end;
$$;

revoke all on function api.decidir_credencial_admin(uuid, text, text) from public, anon;
revoke all on function api.anonimizar_titular_lgpd(uuid) from public, anon;
revoke all on function api.registrar_resultado_saida(uuid, boolean, integer, text) from public, anon, authenticated;

grant execute on function api.decidir_credencial_admin(uuid, text, text) to authenticated, service_role;
grant execute on function api.anonimizar_titular_lgpd(uuid) to authenticated, service_role;
grant execute on function api.registrar_resultado_saida(uuid, boolean, integer, text) to service_role;


-- ----------------------------------------------------------------------------
-- 11. Hardening Avançado Ciclo 02 (R-23..R-27)
-- ----------------------------------------------------------------------------

-- R-23: Catálogo oficial de especialidades (`public.especialidade`) com trava RN-09
create table if not exists public.especialidade (
  id text primary key,
  label text not null,
  exige_coren boolean not null default false,
  ativa boolean not null default true
);

alter table public.especialidade enable row level security;

drop policy if exists especialidade_leitura_publica on public.especialidade;
create policy especialidade_leitura_publica on public.especialidade
  for select using (ativa = true);

-- R-24: RPC segura de edição de perfil (A2 + REQ-02 max 4 áreas + RN-09 + A6 anti-evasão)
create or replace function api.editar_perfil_seguro(
  p_bio text,
  p_areas_secundarias_ids text[],
  p_especialidades_ids text[]
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_categoria text;
  v_ativo boolean;
  v_anonimizado timestamptz;
  v_bio text := btrim(coalesce(p_bio, ''));
  v_areas_sec text[];
  v_specs text[];
  v_area_principal text;
  v_areas_validas integer;
  v_specs_validas integer;
  v_exige_coren_count integer;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  select p.ativo, p.anonimizado_em, pf.categoria
  into v_ativo, v_anonimizado, v_categoria
  from public.pessoa p
  join public.perfil_profissional pf on pf.pessoa_id = p.id
  where p.id = v_uid;

  if not found then
    raise exception 'perfil_nao_encontrado';
  end if;

  if coalesce(v_ativo, false) = false or v_anonimizado is not null then
    raise exception 'conta_inativa_ou_anonimizada';
  end if;

  if char_length(v_bio) > 1000 then
    raise exception 'bio_excede_limite';
  end if;

  if v_bio ~* '(\d[\s\-\.]*){8,}|wa\.me|t\.me|whatsapp|@[a-z0-9_\.]+|[a-z0-9._%+-]+(\s*[\(\[]?arroba[\)\]]?\s*|@)[a-z0-9.-]+(\s*[\(\[]?ponto[\)\]]?\s*|\.)[a-z]{2,}' then
    raise exception 'contato_externo_proibido';
  end if;

  select pa.area_id into v_area_principal
  from public.perfil_area pa
  where pa.pessoa_id = v_uid and pa.principal = true
  limit 1;

  select coalesce(array_agg(distinct a), '{}'::text[])
  into v_areas_sec
  from unnest(coalesce(p_areas_secundarias_ids, '{}'::text[])) as a
  where a is not null and btrim(a) <> '' and a <> coalesce(v_area_principal, '');

  if coalesce(array_length(v_areas_sec, 1), 0) > 4 then
    raise exception 'max_4_areas_secundarias';
  end if;

  if coalesce(array_length(v_areas_sec, 1), 0) > 0 then
    select count(*) into v_areas_validas
    from public.area ar
    where ar.id = any(v_areas_sec);

    if v_areas_validas <> array_length(v_areas_sec, 1) then
      raise exception 'area_secundaria_invalida';
    end if;
  end if;

  select coalesce(array_agg(distinct s), '{}'::text[])
  into v_specs
  from unnest(coalesce(p_especialidades_ids, '{}'::text[])) as s
  where s is not null and btrim(s) <> '';

  if coalesce(array_length(v_specs, 1), 0) < 1 or coalesce(array_length(v_specs, 1), 0) > 5 then
    raise exception 'quantidade_especialidades_invalida';
  end if;

  select count(*), count(*) filter (where e.exige_coren = true)
  into v_specs_validas, v_exige_coren_count
  from public.especialidade e
  where e.id = any(v_specs) and e.ativa = true;

  if v_specs_validas <> array_length(v_specs, 1) then
    raise exception 'especialidade_invalida';
  end if;

  if v_categoria = 'cuidador' and v_exige_coren_count > 0 then
    raise exception 'rn09_especialidade_exige_coren';
  end if;

  update public.perfil_profissional
  set bio = v_bio,
      especialidades = v_specs,
      atualizado_em = now()
  where pessoa_id = v_uid;

  delete from public.perfil_area
  where pessoa_id = v_uid and principal = false;

  if coalesce(array_length(v_areas_sec, 1), 0) > 0 then
    insert into public.perfil_area (pessoa_id, area_id, principal)
    select v_uid, unnest(v_areas_sec), false
    on conflict (pessoa_id, area_id) do nothing;
  end if;

  return true;
end;
$$;

-- R-25a: RPC RN-10 — registro idempotente de aceite dos Termos (isenção vínculo CLT)
create or replace function api.registrar_termo_aceite(p_versao_termo text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_versao text := btrim(coalesce(p_versao_termo, ''));
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;
  if char_length(v_versao) < 2 or char_length(v_versao) > 40 then
    raise exception 'versao_termo_invalida';
  end if;

  insert into public.termo_aceite (pessoa_id, versao_termo)
  values (v_uid, v_versao)
  on conflict (pessoa_id, versao_termo) do nothing;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'aceite_termo', v_uid, jsonb_build_object('versao', v_versao));

  return true;
end;
$$;

-- R-25b: RPC de reenvio seguro de evidência Coren-SP / certificado com validação de posse do prefixo
create or replace function api.enviar_evidencia_credencial(p_object_path text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_path text := lower(btrim(coalesce(p_object_path, '')));
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if position('..' in v_path) > 0
     or position('\' in v_path) > 0
     or left(v_path, 1) = '/'
     or v_path !~ '^[a-z0-9-]{8,64}/[a-z0-9][a-z0-9._-]{0,80}\.(pdf|jpe?g|png)$'
     or left(v_path, length(v_uid::text) + 1) <> (v_uid::text || '/') then
    raise exception 'caminho_evidencia_invalido_ou_nao_pertence_ao_titular';
  end if;

  update public.credencial
  set evidencia_object_path = v_path,
      status_verificacao = 'pending',
      motivo_rejeicao = null,
      atualizado_em = now()
  where pessoa_id = v_uid;

  if not found then
    raise exception 'credencial_nao_encontrada';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'reenviar_evidencia_credencial', v_uid, jsonb_build_object('path', v_path));

  return true;
end;
$$;

-- R-26: Trigger de revogação automática de período/assinatura em caso de estorno (chargeback)
create or replace function app.processar_estorno_pagamento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_assinatura_id uuid;
begin
  select cb.assinatura_id into v_assinatura_id
  from public.pagamento pg
  join public.cobranca cb on cb.id = pg.cobranca_id
  where pg.id = new.pagamento_id;

  if v_assinatura_id is not null then
    update public.periodo
    set fim = least(fim, now())
    where assinatura_id = v_assinatura_id
      and fim > now();

    update public.assinatura
    set status = 'past_due',
        atualizada_em = now()
    where id = v_assinatura_id
      and status in ('active', 'trial');

    insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
    values (
      null,
      'estorno_assinatura_suspensa',
      v_assinatura_id,
      jsonb_build_object('pagamento_id', new.pagamento_id, 'valor_centavos', new.valor_centavos, 'motivo', new.motivo)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_estorno_suspender_assinatura on public.estorno;
create trigger trg_estorno_suspender_assinatura
after insert on public.estorno
for each row execute function app.processar_estorno_pagamento();

-- R-27: Bloqueio explícito de permissões para as novas funções
revoke all on function app.processar_estorno_pagamento() from public, anon, authenticated;
revoke all on function api.editar_perfil_seguro(text, text[], text[]) from public, anon;
revoke all on function api.registrar_termo_aceite(text) from public, anon;
revoke all on function api.enviar_evidencia_credencial(text) from public, anon;

grant execute on function api.editar_perfil_seguro(text, text[], text[]) to authenticated, service_role;
grant execute on function api.registrar_termo_aceite(text) to authenticated, service_role;
grant execute on function api.enviar_evidencia_credencial(text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 12. Hardening Avançado Ciclo 03 (R-40..R-43)
-- ----------------------------------------------------------------------------

-- R-40: Imutabilidade append-only em app.auditoria_operacao e public.termo_aceite
create or replace function app.bloquear_mutacao_auditoria()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'registro_auditoria_imutavel';
end;
$$;

drop trigger if exists trg_auditoria_append_only on app.auditoria_operacao;
create trigger trg_auditoria_append_only
before update or delete on app.auditoria_operacao
for each row execute function app.bloquear_mutacao_auditoria();

drop trigger if exists trg_termo_aceite_append_only on public.termo_aceite;
create trigger trg_termo_aceite_append_only
before update or delete on public.termo_aceite
for each row execute function app.bloquear_mutacao_auditoria();

-- R-41: RPC Admin para suspensão preventiva de perfil (REQ-09) com auditoria obrigatória
create or replace function api.suspender_perfil_moderacao(
  p_pessoa_id uuid,
  p_motivo text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;
  if v_uid = p_pessoa_id then
    raise exception 'auto_suspensao_invalida';
  end if;
  if char_length(v_motivo) < 5 or char_length(v_motivo) > 300 then
    raise exception 'motivo_suspensao_invalido';
  end if;

  update public.perfil_profissional
  set publicado = false,
      suspenso_preventivo = true,
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  if not found then
    raise exception 'perfil_nao_encontrado';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'suspender_perfil_moderacao', p_pessoa_id, jsonb_build_object('motivo', v_motivo));

  return true;
end;
$$;

-- R-42: Trigger DB-level de rate-limit (máx 30 mensagens em 60 segundos por remetente)
create or replace function app.enforce_rate_limit_mensagem()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_count integer;
begin
  select count(*) into v_recent_count
  from public.mensagem m
  where m.remetente_id = new.remetente_id
    and m.enviada_em >= now() - interval '60 seconds';

  if v_recent_count >= 30 then
    raise exception 'rate_limit_30_por_minuto';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_mensagem_rate_limit on public.mensagem;
create trigger trg_mensagem_rate_limit
before insert on public.mensagem
for each row execute function app.enforce_rate_limit_mensagem();

-- R-43: RPC Admin de resumo operacional agregado (sem PII)
create or replace function api.resumo_operacao_admin()
returns table (
  publicados bigint,
  com_selo bigint,
  fila_coren bigint,
  outbox_pendente bigint,
  outbox_failed bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;

  return query
  select
    (select count(*) from public.perfil_profissional pf where pf.publicado = true and pf.suspenso_preventivo = false),
    (select count(*) from public.perfil_profissional pf where pf.publicado = true and pf.suspenso_preventivo = false and pf.selo_recomendacao = true),
    (select count(*) from public.credencial c where c.status_verificacao = 'pending'),
    (select count(*) from app.saida s where s.status = 'pending'),
    (select count(*) from app.saida s where s.status = 'failed');
end;
$$;

revoke all on function app.bloquear_mutacao_auditoria() from public, anon, authenticated;
revoke all on function app.enforce_rate_limit_mensagem() from public, anon, authenticated;
revoke all on function api.suspender_perfil_moderacao(uuid, text) from public, anon;
revoke all on function api.resumo_operacao_admin() from public, anon;

grant execute on function api.suspender_perfil_moderacao(uuid, text) to authenticated, service_role;
grant execute on function api.resumo_operacao_admin() to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 13. Hardening Avançado Ciclo 04 (R-56..R-57)
-- ----------------------------------------------------------------------------

-- R-56a: RPC segura de criação/renovação idempotente de cobrança (preço fixado no servidor)
create or replace function api.criar_ou_renovar_cobranca(
  p_plano text,
  p_metodo text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ativo boolean;
  v_anonimizado timestamptz;
  v_papel text;
  v_idem text := btrim(coalesce(p_idempotency_key, ''));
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

  v_valor := case when p_plano = 'pro_mensal_25' then 2500 else 10000 end;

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
    insert into public.assinatura (pessoa_id, plano, status)
    values (v_uid, p_plano, 'trial')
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
    jsonb_build_object('plano', p_plano, 'valor_centavos', v_valor, 'metodo', p_metodo)
  );

  return v_cobranca_id;
end;
$$;

-- R-56b: RPC segura de contestação formal de avaliação pelo profissional (auditável, sem alterar estrelas)
create or replace function api.registrar_contestacao_avaliacao(
  p_avaliacao_id uuid,
  p_motivo text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_prof_id uuid;
  v_retirado timestamptz;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  if char_length(v_motivo) < 10 or char_length(v_motivo) > 400 then
    raise exception 'motivo_contestacao_invalido';
  end if;

  select r.profissional_id, r.retirado_em
  into v_prof_id, v_retirado
  from public.relato_avaliacao r
  where r.id = p_avaliacao_id;

  if not found or v_retirado is not null then
    raise exception 'avaliacao_indisponivel';
  end if;

  if v_prof_id <> v_uid then
    raise exception 'apenas_profissional_avaliado_pode_contestar';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'contestacao_avaliacao',
    p_avaliacao_id,
    jsonb_build_object('motivo', v_motivo)
  );

  return true;
end;
$$;

-- R-57: Scheduler transacional service_role para alertas idempotentes de trial D-7 / D-1
create or replace function api.processar_trial_expirado_cron()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted integer := 0;
begin
  if current_setting('role', true) <> 'service_role' then
    raise exception 'apenas_service_role_autorizado';
  end if;

  with candidatos as (
    select
      pf.pessoa_id,
      pe.nome_exibicao,
      pf.slug,
      case
        when pf.trial_ate <= now() + interval '24 hours' then 'D-1'
        else 'D-7'
      end as milestone
    from public.perfil_profissional pf
    join public.pessoa pe on pe.id = pf.pessoa_id
    where pe.ativo = true
      and pe.anonimizado_em is null
      and pf.suspenso_preventivo = false
      and pf.trial_ate > now()
      and pf.trial_ate <= now() + interval '7 days'
      and not exists (
        select 1
        from public.assinatura a
        join public.periodo pr on pr.assinatura_id = a.id
        where a.pessoa_id = pf.pessoa_id
          and a.status = 'active'
          and pr.fim > now()
      )
  )
  insert into app.saida (tipo, destinatario_id, payload)
  select
    'trial_expiring',
    c.pessoa_id,
    jsonb_build_object(
      'nome_publico', c.nome_exibicao,
      'slug', c.slug,
      'milestone', c.milestone,
      'conversa_url_path', '/operacao'
    )
  from candidatos c
  where not exists (
    select 1
    from app.saida s
    where s.tipo = 'trial_expiring'
      and s.destinatario_id = c.pessoa_id
      and s.payload->>'milestone' = c.milestone
  );

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke all on function api.criar_ou_renovar_cobranca(text, text, text) from public, anon;
revoke all on function api.registrar_contestacao_avaliacao(uuid, text) from public, anon;
revoke all on function api.processar_trial_expirado_cron() from public, anon, authenticated;

grant execute on function api.criar_ou_renovar_cobranca(text, text, text) to authenticated, service_role;
grant execute on function api.registrar_contestacao_avaliacao(uuid, text) to authenticated, service_role;
grant execute on function api.processar_trial_expirado_cron() to service_role;

-- ----------------------------------------------------------------------------
-- 14. Hardening Avançado Ciclo 05 (R-71)
-- ----------------------------------------------------------------------------

-- R-71a: Trigger automático sincronizando selo_recomendacao quando status da credencial muda
create or replace function app.sincronizar_selo_ao_verificar_credencial()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred_ok boolean := (new.status_verificacao in ('verified', 'not_applicable'));
begin
  update public.perfil_profissional pf
  set selo_recomendacao = (
        v_cred_ok
        and pf.total_avaliacoes >= 3
        and pf.nota_media >= 4.70
      ),
      atualizado_em = now()
  where pf.pessoa_id = new.pessoa_id;

  return new;
end;
$$;

drop trigger if exists trg_credencial_sincronizar_selo on public.credencial;
create trigger trg_credencial_sincronizar_selo
after insert or update of status_verificacao on public.credencial
for each row execute function app.sincronizar_selo_ao_verificar_credencial();

-- R-71b: RPC autenticada anti-spam para registro de denúncias com cota 10/24h
create or replace function api.registrar_relato_denuncia(
  p_alvo_tipo text,
  p_alvo_id uuid,
  p_motivo text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_reports_24h integer;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;
  if p_alvo_tipo not in ('perfil', 'conversa') then
    raise exception 'tipo_alvo_denuncia_invalido';
  end if;
  if p_alvo_id is null or p_alvo_id = v_uid then
    raise exception 'alvo_denuncia_invalido';
  end if;
  if char_length(v_motivo) < 10 or char_length(v_motivo) > 400 then
    raise exception 'motivo_denuncia_invalido';
  end if;

  select count(*) into v_reports_24h
  from app.auditoria_operacao ao
  where ao.ator_id = v_uid
    and ao.acao = 'relato_denuncia'
    and ao.criado_em >= now() - interval '24 hours';

  if v_reports_24h >= 10 then
    raise exception 'cota_denuncias_24h_excedida';
  end if;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (
    v_uid,
    'relato_denuncia',
    p_alvo_id,
    jsonb_build_object('alvo_tipo', p_alvo_tipo, 'motivo', v_motivo)
  );

  return true;
end;
$$;

-- R-71c: RPC LGPD Art. 18 de portabilidade segura (nunca vaza path privado ou hash completo)
create or replace function api.exportar_dados_titular()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pessoa record;
  v_perfil record;
  v_conv_count bigint;
  v_rev_count bigint;
begin
  if v_uid is null then
    raise exception 'nao_autenticado';
  end if;

  select pe.id, pe.nome_exibicao, pe.ativo, pe.anonimizado_em, pe.criado_em
  into v_pessoa
  from public.pessoa pe
  where pe.id = v_uid;

  if not found then
    raise exception 'titular_nao_encontrado';
  end if;

  select pf.slug, pf.categoria, pf.especialidades, pf.publicado, pf.suspenso_preventivo, pf.nota_media, pf.total_avaliacoes
  into v_perfil
  from public.perfil_profissional pf
  where pf.pessoa_id = v_uid;

  select count(*) into v_conv_count
  from public.conversa c
  where c.contratante_id = v_uid or c.profissional_id = v_uid;

  select count(*) into v_rev_count
  from public.relato_avaliacao r
  where r.profissional_id = v_uid and r.retirado_em is null;

  return jsonb_build_object(
    'base_legal', 'LGPD Art. 18 (Portabilidade e Acesso)',
    'exportado_em', now(),
    'titular', jsonb_build_object(
      'id', v_pessoa.id,
      'nome_exibicao', v_pessoa.nome_exibicao,
      'ativo', v_pessoa.ativo,
      'anonimizado', (v_pessoa.anonimizado_em is not null),
      'criado_em', v_pessoa.criado_em
    ),
    'perfil', case when v_perfil.slug is null then null else jsonb_build_object(
      'slug', v_perfil.slug,
      'categoria', v_perfil.categoria,
      'especialidades', v_perfil.especialidades,
      'publicado', v_perfil.publicado,
      'suspenso_preventivo', v_perfil.suspenso_preventivo,
      'nota_media', v_perfil.nota_media,
      'total_avaliacoes', v_perfil.total_avaliacoes
    ) end,
    'conversas_count', v_conv_count,
    'avaliacoes_ativas_count', v_rev_count
  );
end;
$$;

-- R-71d: RPC Admin para reativação auditada após suspensão preventiva (bloqueia anonimizados)
create or replace function api.reativar_perfil_apos_suspensao(
  p_pessoa_id uuid,
  p_motivo text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_anon timestamptz;
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;
  if char_length(v_motivo) < 5 or char_length(v_motivo) > 300 then
    raise exception 'motivo_reativacao_invalido';
  end if;

  select pe.anonimizado_em into v_anon
  from public.pessoa pe
  where pe.id = p_pessoa_id;

  if not found or v_anon is not null then
    raise exception 'conta_anonimizada_ou_inexistente';
  end if;

  update public.perfil_profissional
  set suspenso_preventivo = false,
      atualizado_em = now()
  where pessoa_id = p_pessoa_id;

  insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
  values (v_uid, 'reativar_perfil_apos_suspensao', p_pessoa_id, jsonb_build_object('motivo', v_motivo));

  return true;
end;
$$;

revoke all on function app.sincronizar_selo_ao_verificar_credencial() from public, anon, authenticated;
revoke all on function api.registrar_relato_denuncia(text, uuid, text) from public, anon;
revoke all on function api.exportar_dados_titular() from public, anon;
revoke all on function api.reativar_perfil_apos_suspensao(uuid, text) from public, anon;

grant execute on function api.registrar_relato_denuncia(text, uuid, text) to authenticated, service_role;
grant execute on function api.exportar_dados_titular() to authenticated, service_role;
grant execute on function api.reativar_perfil_apos_suspensao(uuid, text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 15. Hardening Avançado Ciclo 06 (R-86)
-- ----------------------------------------------------------------------------

-- R-86a: RPC service_role para reconciliar recibos Meta WhatsApp Cloud API no Outbox
create or replace function api.reconciliar_entrega_outbox(
  p_saida_id uuid,
  p_status text,
  p_erro text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_erro text := left(coalesce(nullif(btrim(p_erro), ''), 'meta_delivery_failed'), 240);
begin
  if current_setting('role', true) <> 'service_role' then
    raise exception 'apenas_service_role_autorizado';
  end if;

  if p_status not in ('sent', 'delivered', 'read', 'failed') then
    raise exception 'status_recibo_outbox_invalido';
  end if;

  if p_status in ('sent', 'delivered', 'read') then
    update app.saida
    set status = 'sent',
        enviado_em = coalesce(enviado_em, now()),
        ultimo_erro = null
    where id = p_saida_id;
  else
    update app.saida
    set status = 'failed',
        tentativas = tentativas + 1,
        ultimo_erro = v_erro
    where id = p_saida_id;

    insert into app.auditoria_operacao (ator_id, acao, alvo_id, detalhe)
    values (
      null,
      'outbox_falha_meta_dlq',
      p_saida_id,
      jsonb_build_object('erro', v_erro)
    );
  end if;

  return found;
end;
$$;

-- R-86b: RPC service_role de minimização LGPD para purgar app.saida enviado há >30 dias (nunca remove auditoria)
create or replace function api.purgar_outbox_expirado(
  p_dias_retencao integer default 90
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dias integer := greatest(30, coalesce(p_dias_retencao, 90));
  v_deleted integer := 0;
begin
  if current_setting('role', true) <> 'service_role' then
    raise exception 'apenas_service_role_autorizado';
  end if;

  delete from app.saida
  where status = 'sent'
    and coalesce(enviado_em, criado_em) < now() - make_interval(days => v_dias);

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function api.reconciliar_entrega_outbox(uuid, text, text) from public, anon, authenticated;
revoke all on function api.purgar_outbox_expirado(integer) from public, anon, authenticated;

grant execute on function api.reconciliar_entrega_outbox(uuid, text, text) to service_role;
grant execute on function api.purgar_outbox_expirado(integer) to service_role;

-- ----------------------------------------------------------------------------
-- 16. Índices Operacionais e Telemetria SLA Ciclo 07 (R-102)
-- ----------------------------------------------------------------------------

-- R-102a: Índices parciais/compostos de alta seletividade para filas admin, cota 24h e purga LGPD
create index if not exists idx_credencial_status_pendente
  on public.credencial (status_verificacao, atualizado_em asc)
  where status_verificacao = 'pending';

create index if not exists idx_auditoria_operacao_acao_tempo
  on app.auditoria_operacao (ator_id, acao, criado_em desc);

create index if not exists idx_app_saida_status_enviado
  on app.saida (status, enviado_em asc)
  where status = 'sent';

create index if not exists idx_cobranca_assinatura_status
  on public.cobranca (assinatura_id, status, criada_em desc);

create index if not exists idx_estorno_pagamento
  on public.estorno (pagamento_id, processado_em desc);

-- R-102b: RPC Admin agregada de SLA do Outbox (zero PII)
create or replace function api.resumo_sla_outbox()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pending bigint;
  v_processing bigint;
  v_sent bigint;
  v_failed bigint;
  v_loop_risk bigint;
  v_terminal bigint;
  v_dlq_pct numeric;
begin
  if v_uid is null or not app.eh_admin(v_uid) then
    raise exception 'apenas_admin_autorizado';
  end if;

  select
    count(*) filter (where status = 'pending'),
    count(*) filter (where status = 'processing'),
    count(*) filter (where status = 'sent'),
    count(*) filter (where status = 'failed'),
    count(*) filter (where status = 'pending' and tentativas >= 3)
  into v_pending, v_processing, v_sent, v_failed, v_loop_risk
  from app.saida;

  v_terminal := coalesce(v_sent, 0) + coalesce(v_failed, 0);
  v_dlq_pct := case when v_terminal = 0 then 0 else round((v_failed::numeric / v_terminal::numeric) * 100, 1) end;

  return jsonb_build_object(
    'pending', coalesce(v_pending, 0),
    'processing', coalesce(v_processing, 0),
    'sent', coalesce(v_sent, 0),
    'failed', coalesce(v_failed, 0),
    'loop_risk', coalesce(v_loop_risk, 0),
    'dlq_rate_pct', v_dlq_pct,
    'healthy', (coalesce(v_loop_risk, 0) = 0 and not (v_terminal >= 3 and v_dlq_pct >= 50))
  );
end;
$$;

revoke all on function api.resumo_sla_outbox() from public, anon;
grant execute on function api.resumo_sla_outbox() to authenticated, service_role;
