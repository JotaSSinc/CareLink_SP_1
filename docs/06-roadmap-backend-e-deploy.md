# 06 — Roadmap de Backend, Infraestrutura e Deploy (CareLink SP)

> **Objetivo:** checklist prático para quando o projeto for levado ao computador local com Git, CLI, contas Cloud e autorização explícita de **Trilha Crítica**. Baseado diretamente em `.env.example`, `infra/GO_LIVE_RUNBOOK.md` e `src/server/workerRouter.ts`.

---

## Fase 1 — Repositório GitHub & Ambiente Local (`D1`)

- [ ] Baixar/sincronizar o código no computador local e inicializar o repositório privado:
  ```bash
  git init
  git add .
  git commit -m "chore: baseline CareLink SP (598/598 testes + Web/App CMF Analytics + DPO jstracci.inc@gmail.com + JSSINC x CMF)"
  git branch -M main
  git remote add origin <URL_REPO_PRIVADO>
  git push -u origin main
  ```
- [ ] Conferir `.gitignore` garantindo que `.env`, `.env.local`, `node_modules/` e `dist/` não sejam enviados ao GitHub.
- [ ] Confirmar que `ALLOW_DEMO_RESET="false"` e `VITE_ALLOW_DEMO_RESET="false"` estão definidos para staging/produção.
- [ ] Instalar CLIs locais: `node` (LTS), `docker`, `supabase` CLI e `wrangler` (Cloudflare CLI).
- [x] **Concluído na Fatia 19:** Corrigidos os greps SQL em `.github/workflows/carelink-ci-cd.yml` e fallback seguro de instalação (`npm ci` / `npm install --no-audit --no-fund`).
- [ ] Confirmar execução verde do workflow no GitHub Actions após o push em `JotaSSInc/CareLink_SP_1` (e avaliar migração para repositório privado antes do Go-Live).

---

## Fase 2 — Banco de Dados, Auth e Storage Privado (`Supabase Pro · sa-east-1`)

- [ ] Criar projeto **Supabase Pro** na região **São Paulo (`sa-east-1`)** com **PITR** habilitado (`RPO <= 15 min`, `RTO <= 60 min`).
- [x] **Concluído em disco (`0001`–`0007`):**
  1. `infra/supabase/migrations/0001_carelink_sp_init.sql`
  2. `infra/supabase/migrations/0002_carelink_edicao3_unified.sql`
  3. `infra/supabase/migrations/0003_fatias_35_36_37.sql` (suporte, avaliações bilaterais, diário, créditos, pausa)
  4. `infra/supabase/migrations/0004_ondas_3_10_consent_planob_onda10.sql` (consentimentos, plano B, passagens, links familiares SHA-256, alinhamento e roteiro)
  5. `infra/supabase/migrations/0005_disputas_multiunidade_pj.sql` (disputas CDC 7d e multiunidade PJ)
  6. `infra/supabase/migrations/0006_f2b_checkins_cancelamentos.sql` (check-ins voluntários e cancelamentos auditados)
  7. `infra/supabase/migrations/0007_u1_u2_compromisso_agenda_e_hardening_permissoes.sql` (`RN-11`, agenda futura, `app.webhook_events`, `app.outbox_notificacoes` e hardening de permissões)
  8. `infra/supabase/seed/0001_catalogos_edicao3.sql`
- [ ] Validar em projeto Supabase Pro de produção (`sa-east-1`): `infra/supabase/checks/tabela_aberta.sql` + suíte **`pgTAP`** (`infra/supabase/tests/0001_matriz_acesso.test.sql`).
- [ ] Criar bucket privado **`evidencias`**:
  - Acesso público **desabilitado**
  - MIME permitido: `application/pdf,image/jpeg,image/png`
  - Tamanho máximo: `5 MB` (`EVIDENCE_MAX_BYTES="5242880"`)
  - URL assinada com **`TTL <= 180s`** (`EVIDENCE_SIGNED_URL_TTL_SECONDS="180"`)
- [ ] Configurar **Supabase Auth** (provedores escolhidos, URLs de callback e claims/allowlist de admin via `ADMIN_EMAIL_ALLOWLIST`).
- [ ] Testar procedimento de restauração/backup (`infra/scripts/backup-verify.sh` e `infra/scripts/guard-destino.sh`).

---

## Fase 3 — Cloudflare Worker (BFF, SSR `/p/:slug` e Cron)

- [x] **Concluído na Fatia 19:** Criados `worker/index.ts` (conectado a `dispatchWorkerHttpRequest` + `scheduled` cron, autenticação fail-closed e fallback SPA `ASSETS`) e `wrangler.toml` (`nodejs_compat`, cron `*/5 * * * *` e ambiente `staging`).
- [x] **Concluído na Fatia 22:** Implementados verificação real Web Crypto JWT (`HS256`/`RS256` JWKS) + `ADMIN_EMAIL_ALLOWLIST` em `worker/index.ts`/`src/server/security.ts` e adapter nativo `src/server/supabaseStore.ts` (RLS + URLs assinadas `TTL <= 180s` em `evidencias`, fallback automático em memória sem `SUPABASE_URL`).
- [x] **Staging Cloudflare Worker Publicado:** ativo em **`https://carelink-sp-staging.jstracci-inc.workers.dev/`** com banco Supabase conectado.
- [ ] Promover para produção oficial com segredos via `wrangler secret put` (nunca em `VITE_*` nem commitados):
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
  - `SUPABASE_JWT_SECRET` (ou `JWT_SECRET`), `AUTH_ISSUER_URL`
  - `LGPD_HASH_SALT`, `RATE_LIMIT_SALT`, `OUTBOX_CRON_SECRET`, `ADMIN_EMAIL_ALLOWLIST`
  - `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
- [ ] Publicar variáveis públicas de build no frontend apenas com prefixo `VITE_`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY`, `VITE_ALLOW_DEMO_RESET="false"`.
- [ ] Configurar domínio próprio (`app.carelinksp.com.br`), DNS/TLS e **Cloudflare Turnstile** no onboarding/chat.

---

## Fase 4 — Checkout Real, Contratos de Faturamento (Trilha Crítica Planejada), NFSe e Mensageria (`D2`)

- [ ] **Especificação Planejada de Faturamento em Banco (`PLANNED_BILLING_TABLES_SPEC` em `src/lib/billingJourneyEngine.ts` + tipos em `src/types/carelink.ts` · `NÃO EXECUTADO` em SQL ainda — aguardando `"Autorizo Trilha Crítica"`):**
  - `billing_customers`: vínculo único `user_id` / `org_id` + `provider_customer_id`, protegido por RLS (`user_id = auth.uid()` ou membro PJ) e CPF/CNPJ somente em hash/cofre.
  - `subscriptions`: ciclo oficial (`pro_25` com 60d grátis e 1 trial por CPF/WhatsApp · `pj_100` Dia 1), status (`trialing`, `active`, `past_due` até 5 dias, `canceled` preservando acesso até `current_period_end`) e cancelamento em 1 clique.
  - `invoices`: histórico mensal imutável (`amount_cents`: `2500` ou `N × 10000`), vencimento, status e protocolo NFSe (`LC 116 · 01.05`).
  - `webhook_events`: log idempotente com chave única `provider_event_id`, assinatura **HMAC** validada antes da leitura do payload e escrita exclusiva via `service_role` no Worker (nunca no browser/cliente, usando dados estritamente sintéticos em homologação).
- [ ] **Gateway de pagamento (PIX / Cartão):**
  - Definir `PAYMENT_GATEWAY_SECRET_KEY` e `PAYMENT_WEBHOOK_HMAC_SECRET` exclusivamente no runtime do Worker.
  - Apontar webhook para `POST /webhooks/pagamento` (`/api/webhooks/asaas`).
  - Validar cobrança fixa (`R$ 25,00` Pro / `R$ 100,00` PJ), HMAC, idempotência, reembolso/chargeback e transição de carência (`5 dias`).
- [ ] **NFSe Municipal (São Paulo `3550308`):**
  - Configurar `NFSE_PROVIDER_API_KEY` e testar emissão/consulta com item LC 116 `01.05`.
- [ ] **WhatsApp Cloud API (Meta):**
  - Configurar `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` (`WHATSAPP_GRAPH_API_VERSION="v21.0"`).
  - Validar challenge `GET /webhooks/whatsapp` (`/api/webhooks/meta`) e recebimento `POST` com assinatura HMAC e reconciliação de status na fila Outbox/DLQ.

---

## Fase 5 — Integração Frontend → API Real

- [x] **Concluído (Multiunidade PJ + Loop E2E Sandbox):** Adapter tipado `src/lib/carelinkApi.ts` (`VITE_DATA_MODE='sandbox'|'api'`) mapeando **`45` rotas client-callable** em paridade com os **`56` endpoints Edge** de `src/server/workerRouter.ts`.
- [ ] Virar `VITE_DATA_MODE="api"` no build de produção assim que o domínio oficial e os webhooks produtivos estiverem ativos:
  1. Vitrine pública (`GET /api/vitrine`) e SSR de perfil (`GET /p/:slug`)
  2. Sessão, onboarding (`POST /api/onboarding/concluir`), edição segura (`POST /api/perfil/editar`) e upload de evidência (`POST /api/evidencias/upload-intent`)
  3. Chat (`POST /api/chat/enviar`), propostas (`POST /api/chat/proposta` e `POST /api/chat/proposta-resposta`)
  4. Avaliações, denúncias e moderação (`/api/avaliacao/*`, `/api/denuncia/submeter`, `/api/moderacao/*`)
  5. Checkout/assinatura (`/api/checkout/criar`, `/api/assinatura/ciclo`), LGPD (`/api/lgpd/privacidade`) e indicações (`/api/indicacao/registrar`)
  6. Console administrativo (`/api/admin/*`) protegido por RBAC `admin`

---

## Fase 6 — Decisões Não-Técnicas e Corte de Produção (`D3`, `D4`, `D5`)

- [x] **Pré-Go-Live concluído em código + Staging Worker Live:** `598/598` testes (`368` QA + `230` CloudOps), Ondas 1–5 + Polimento Lavanda + Evolução Web & App CMF Analytics + DPO oficial `jstracci.inc@gmail.com` + Selo JSSINC × CMF Analytics, Vídeo 31s + Passo a passo 4 etapas + Download App `?instalar=1` + Central de Faturamento 1 Clique, F2-B, Alavancagem, Faturamento Multiunidade PJ (`1..50`), migrations `0001–0007` e `https://carelink-sp-staging.jstracci-inc.workers.dev/`.
- [ ] **`D3` (Editorial):** fechar política oficial de verificação e escopo para categoria `Cuidador` vs. categorias reguladas pelo Coren-SP.
- [ ] **`D4` (Jurídico):** revisão formal dos Termos de Uso, Política de Privacidade, Art. 11 LGPD (anti-PEP) e canal definitivo do DPO.
- [ ] **`D5` (Observabilidade & SLO):** conectar `SENTRY_DSN` e/ou `OTEL_EXPORTER_OTLP_ENDPOINT`, validar kill switches, realizar homologação sintética ponta a ponta em produção e conceder aprovação humana final (`Trava 7`).
- [ ] Publicar versão atual no link compartilhado do AI Studio (`Publish`) quando desejar compartilhar a demonstração interativa antes do domínio definitivo.
