# CareLink SP — Go-Live Runbook (Cloud Ops)

## 1. Pré-voo (Segurança & Borda)
- **DNS & TLS:** `app.carelinksp.com.br` com TLS 1.3 obrigatório, HSTS (`max-age=31536000; includeSubDomains; preload`) e redirecionamento 301 de HTTP para HTTPS.
- **WAF & Anti-Bot:** Cloudflare WAF com managed rules ativo + Turnstile (`TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`) nos endpoints públicos de cadastro, login e abertura de conversa.
- **CORS:** Permitir somente origens exatas em `ALLOWED_ORIGINS` (sem `*` em rotas autenticadas ou com cookies).
- **CSP recomendado:**
  `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.basemaps.cartocdn.com https://*.tile.openstreetmap.org https://*.supabase.co; connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self';`
- **Reset Demo:** `ALLOW_DEMO_RESET=false` e `VITE_ALLOW_DEMO_RESET=false` obrigatórios em produção (validado no workflow `.github/workflows/carelink-ci-cd.yml`).

## 2. Banco, Storage Privado, PITR & Backup (Edição 3 · CMF 3.1.0)
- **Topologia alvo 100% Cloud:** Cloudflare Workers (`US$ 5/mês`, SSR `/p/:slug`, rotas hiperlocais `/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro`, `GET /` para bots/`?ssr=1`, BFF `/api/*`, `/webhooks/*`, Cron `*/5 * * * *`) + Supabase Pro São Paulo (`US$ 25/mês`, PITR + Storage privado `evidencias`).
- **Migrações versionadas (modo aditivo):**
  - `infra/supabase/migrations/0001_carelink_sp_init.sql` (base legado preservada)
  - `infra/supabase/migrations/0002_carelink_edicao3_unified.sql` (esquemas `api`, `public` e `app`, billing normalizado `assinatura → periodo → cobranca → pagamento → estorno`, `app.saida`, `app.evento_provedor`, `app.auditoria_operacao`, `SET search_path = ''`)
  - `infra/supabase/migrations/0003_fatias_35_36_37.sql` (tabelas `app.suporte_tickets`, `app.avaliacoes_bilaterais` com trava duplo-cego + `api.v_avaliacoes_bilaterais`, `app.diario_plantao`, `app.creditos_indicacao` restrito a `service_role`, e coluna `pausa_ate timestamptz null` em `public.perfil_profissional`)
- **Provas obrigatórias CMF 3.1.0:**
  - `infra/scripts/guard-destino.sh` (bloqueia execução fora de local/DEV com exit code `2`)
  - `infra/supabase/checks/tabela_aberta.sql` (deve retornar `0` linhas: sem tabela aberta, sem `SECURITY DEFINER` em `public`, sem view `api` sem `security_invoker=true`)
  - `infra/supabase/tests/0001_matriz_acesso.test.sql` (suíte `pgTAP` cobrindo as 7 identidades da matriz + cota PF 5/24h + anti-evasão)
- **Projeção pública A8:** Front-end/SSR consulta exclusivamente `api.vitrine_profissionais` e `api.relato_publico` (sem telefone, CPF, Coren literal ou caminho de anexo).
- **Paywall A3/A5:** Enforce no Postgres via `app.pode_interagir()` em `api.mensagens_conversa`; profissional expirado recebe apenas contagem em `api.contagem_mensagens_retidas` (RN-05).
- **Storage privado (`evidencias`):** `public = false`, limite 5 MB, MIME allowlist (`application/pdf`, `image/jpeg`, `image/png`), validação de magic bytes via `src/server/security.ts`, URLs assinadas com TTL máximo de 180s.
- **PITR & Backup criptografado:**
  - Ativar Point-in-Time Recovery (PITR) diário com retenção mínima de 7 dias no projeto Supabase Pro.
  - Snapshot lógico diário criptografado em AES-256 usando `BACKUP_ENCRYPTION_KEY_BASE64`, armazenado em bucket separado com versionamento e teste mensal de restauração em staging (`infra/scripts/backup-verify.sh`).

## 3. Ordem Exata de Cutover
1. **Guardião de ambiente:** Validar destino com `bash infra/scripts/guard-destino.sh`.
2. **Banco:** Aplicar `0002_carelink_edicao3_unified.sql` e `0003_fatias_35_36_37.sql` em staging/prod (`psql -v ON_ERROR_STOP=1`), rodar `infra/supabase/checks/tabela_aberta.sql` (`8` invariantes retornando `0` violações) e `supabase test db` (`pgTAP` 45/45), além do portão CI (`QA 264/264` e `Cloud Ops 147/147` = `411/411`).
3. **Secrets:** Injetar variáveis server-side de `.env.example` nos Secrets do Cloudflare Worker (`SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_WEBHOOK_HMAC_SECRET`, `WHATSAPP_APP_SECRET`, `OUTBOX_CRON_SECRET`, `LGPD_HASH_SALT`, `NFSE_PROVIDER_API_KEY`, `TURNSTILE_SECRET_KEY`).
4. **Deploy da aplicação:** Publicar com `NODE_ENV=production`, `ALLOW_DEMO_RESET=false` e `VITE_ALLOW_DEMO_RESET=false`.
5. **Webhooks externos:**
   - Registrar `/webhooks/pagamento` no gateway escolhido (HMAC-SHA256 + janela anti-replay 300s).
   - Registrar webhook Meta Cloud API / Z-API (`WHATSAPP_WEBHOOK_VERIFY_TOKEN` + `WHATSAPP_APP_SECRET`) com templates sem conteúdo de chat.
6. **Worker Cron Outbox:** Agendar trigger de 5 min (`*/5 * * * *`, conforme `wrangler.toml`, `Authorization: Bearer $OUTBOX_CRON_SECRET`) chamando `app.reclamar_saida_lote(25)` (`FOR UPDATE SKIP LOCKED`), cooldown 5 min, backoff exponencial + jitter e DLQ após 3 falhas.
7. **Smoke tests:**
   - `GET /healthz` → HTTP 200
   - `api.vitrine_profissionais` retorna cards sem PII/Coren literal; `GET /p/:slug` retorna OG escapado
   - `api.mensagens_conversa` bloqueia conta expirada/terceiro; `api.iniciar_ou_enviar_mensagem` recusa telefone
   - Webhook HMAC inválido ou timestamp >300s retorna HTTP 401; `event_id` duplicado retorna HTTP 200 sem reemitir NFSe
   - Upload de `.pdf` com magic bytes inválidos rejeitado com `MAGIC_BYTES_MISMATCH`

## 4. SLOs, Kill Switches & Rollback
| Indicador | SLO Alvo | Ação de Mitigação / Rollback |
|---|---|---|
| Latência API p95 | `< 400 ms` | Ativar rate limit estrito WAF; escalar réplicas |
| Taxa de erro HTTP 5xx | `< 0,5%` (janela 5 min) | Rollback automático para revisão anterior + alerta Sentry |
| Fila Outbox (`pending` > 10 min) | `< 50 itens` | Acionar `FEATURE_WHATSAPP_ENABLED=false` até normalização |
| Dead-letter Outbox (`failed`) | `0` em 15 min | Alerta operacional; investigar HTTP 429/503 e reenfileirar após correção |
| Incidentes no Chat/Checkout | `0` vazamentos A3/A5/A8 | Acionar `FEATURE_CHAT_ENABLED=false` ou `FEATURE_CHECKOUT_ENABLED=false` |

## 5. Pendências Humanas (Edição 3 — D1 a D5) & Status
- **D1 (Início local, R$ 0):** Autorizar Supabase CLI + Docker e repositório privado.
- **D2 (Integrações):** Escolher gateway recorrente (Asaas, Mercado Pago ou Stripe) e API WhatsApp (Meta oficial ou Z-API) — adaptadores já desacoplados em `src/server/workerAdapter.ts`.
- **D3 (Curadoria):** Definir critério final de verificação para `Cuidador` (sem Coren) vs. Enfermagem (`Coren-SP/SIGEN`).
- **D4 (Jurídico):** Revisão final dos Termos de Uso (diretório SaaS sem vínculo CLT) e política LGPD/moderação.
- **D5 (Produção):** Autorizar Cloudflare Workers (`US$ 5/mês`) + Supabase Pro (`US$ 25/mês`) e confirmar RPO/RTO alvo.

**Status:** `[BLOQUEADO — PENDÊNCIA EXTERNA]` — Provisionar projeto Supabase Pro real, configurar secrets de produção (`.env.example`), concluir decisões D1–D5 e configurar DNS/TLS/Turnstile.
