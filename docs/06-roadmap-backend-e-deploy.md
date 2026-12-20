# 06 — Roadmap de Backend, Infraestrutura e Deploy (CareLink SP)

> **Objetivo:** checklist prático para quando o projeto for levado ao computador local com Git, CLI, contas Cloud e autorização explícita de **Trilha Crítica**. Baseado diretamente em `.env.example`, `infra/GO_LIVE_RUNBOOK.md` e `src/server/workerRouter.ts`.

---

## Fase 1 — Repositório GitHub & Ambiente Local (`D1`)

- [ ] Baixar/sincronizar o código no computador local e inicializar o repositório privado:
  ```bash
  git init
  git add .
  git commit -m "chore: baseline CareLink SP (Fatia 18 + docs)"
  git branch -M main
  git remote add origin <URL_REPO_PRIVADO>
  git push -u origin main
  ```
- [ ] Conferir `.gitignore` garantindo que `.env`, `.env.local`, `node_modules/` e `dist/` não sejam enviados ao GitHub.
- [ ] Confirmar que `ALLOW_DEMO_RESET="false"` e `VITE_ALLOW_DEMO_RESET="false"` estão definidos para staging/produção.
- [ ] Instalar CLIs locais: `node` (LTS), `docker`, `supabase` CLI e `wrangler` (Cloudflare CLI).
- [ ] *(Trilha Crítica)* Corrigir os 2 greps em `.github/workflows/carelink-ci-cd.yml:59-60` para casarem com as invariantes reais de `infra/supabase/checks/tabela_aberta.sql` e validar o CI no GitHub Actions.

---

## Fase 2 — Banco de Dados, Auth e Storage Privado (`Supabase Pro · sa-east-1`)

- [ ] Criar projeto **Supabase Pro** na região **São Paulo (`sa-east-1`)** com **PITR** habilitado (`RPO <= 15 min`, `RTO <= 60 min`).
- [ ] Executar em ambiente descartável/staging e depois produção:
  1. `infra/supabase/migrations/0001_carelink_sp_init.sql`
  2. `infra/supabase/migrations/0002_carelink_edicao3_unified.sql`
  3. `infra/supabase/seed/0001_catalogos_edicao3.sql`
- [ ] Executar `infra/supabase/checks/tabela_aberta.sql` e confirmar **zero exposições** de tabelas/privilégios.
- [ ] Executar a suíte **`pgTAP`** (`infra/supabase/tests/0001_matriz_acesso.test.sql`) com 100% de aprovação.
- [ ] Criar bucket privado **`evidencias`**:
  - Acesso público **desabilitado**
  - MIME permitido: `application/pdf,image/jpeg,image/png`
  - Tamanho máximo: `5 MB` (`EVIDENCE_MAX_BYTES="5242880"`)
  - URL assinada com **`TTL <= 180s`** (`EVIDENCE_SIGNED_URL_TTL_SECONDS="180"`)
- [ ] Configurar **Supabase Auth** (provedores escolhidos, URLs de callback e claims/allowlist de admin via `ADMIN_EMAIL_ALLOWLIST`).
- [ ] Testar procedimento de restauração/backup (`infra/scripts/backup-verify.sh` e `infra/scripts/guard-destino.sh`).

---

## Fase 3 — Cloudflare Worker (BFF, SSR `/p/:slug` e Cron)

- [ ] *(Trilha Crítica)* Criar entrypoint `worker/index.ts` delegando requisições HTTP para `dispatchWorkerHttpRequest` (`src/server/workerRouter.ts`) e eventos agendados (`scheduled`) para `handleScheduledOutboxTick` (`src/server/workerAdapter.ts`).
- [ ] *(Trilha Crítica)* Criar `wrangler.toml` com:
  - Compatibilidade Node/Web Standard adequada
  - Cron Trigger **`*/5 * * * *`** para drenagem de Outbox e rotinas de retenção LGPD
  - `ALLOWED_ORIGINS="https://app.carelinksp.com.br,https://carelinksp.com.br"`
- [ ] Configurar segredos via `wrangler secret put` (nunca em `VITE_*` nem commitados):
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
  - `JWT_SECRET`, `AUTH_ISSUER_URL`
  - `LGPD_HASH_SALT`, `RATE_LIMIT_SALT`, `OUTBOX_CRON_SECRET`, `ADMIN_EMAIL_ALLOWLIST`
  - `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
- [ ] Publicar variáveis públicas de build no frontend apenas com prefixo `VITE_`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY`, `VITE_ALLOW_DEMO_RESET="false"`.
- [ ] Configurar domínio próprio, DNS/TLS e **Cloudflare Turnstile** no onboarding/chat.

---

## Fase 4 — Checkout Real, NFSe e Mensageria (`D2`)

- [ ] **Gateway de pagamento (PIX / Cartão):**
  - Definir `PAYMENT_GATEWAY_SECRET_KEY` e `PAYMENT_WEBHOOK_HMAC_SECRET`.
  - Apontar webhook para `POST /webhooks/pagamento` (`/api/webhooks/asaas`).
  - Validar cobrança fixa (`R$ 25,00` Pro / `R$ 100,00` PJ), HMAC, idempotência, reembolso/chargeback e transição de carência (`5 dias`).
- [ ] **NFSe Municipal (São Paulo `3550308`):**
  - Configurar `NFSE_PROVIDER_API_KEY` e testar emissão/consulta com item LC 116 `01.05`.
- [ ] **WhatsApp Cloud API (Meta):**
  - Configurar `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` (`WHATSAPP_GRAPH_API_VERSION="v21.0"`).
  - Validar challenge `GET /webhooks/whatsapp` (`/api/webhooks/meta`) e recebimento `POST` com assinatura HMAC e reconciliação de status na fila Outbox/DLQ.

---

## Fase 5 — Integração Frontend → API Real

- [ ] Substituir gradualmente a persistência local em `localStorage` (`carelink_sp_state_v2`) por chamadas autenticadas aos endpoints já definidos em `src/server/workerRouter.ts`:
  1. Vitrine pública (`GET /api/vitrine`) e SSR de perfil (`GET /p/:slug`)
  2. Sessão, onboarding (`POST /api/onboarding/concluir`), edição segura (`POST /api/perfil/editar`) e upload de evidência (`POST /api/evidencias/upload-intent`)
  3. Chat (`POST /api/chat/enviar`), propostas (`POST /api/chat/proposta` e `POST /api/chat/proposta-resposta`)
  4. Avaliações, denúncias e moderação (`/api/avaliacao/*`, `/api/denuncia/submeter`, `/api/moderacao/*`)
  5. Checkout/assinatura (`/api/checkout/criar`, `/api/assinatura/ciclo`), LGPD (`/api/lgpd/privacidade`) e indicações (`/api/indicacao/registrar`)
  6. Console administrativo (`/api/admin/*`) protegido por RBAC `admin`

---

## Fase 6 — Decisões Não-Técnicas e Corte de Produção (`D3`, `D4`, `D5`)

- [ ] **`D3` (Editorial):** fechar política oficial de verificação e escopo para categoria `Cuidador` vs. categorias reguladas pelo Coren-SP.
- [ ] **`D4` (Jurídico):** revisão formal dos Termos de Uso, Política de Privacidade e fluxos Art. 18 LGPD.
- [ ] **`D5` (Observabilidade & SLO):** conectar `SENTRY_DSN` e/ou `OTEL_EXPORTER_OTLP_ENDPOINT`, validar kill switches (`FEATURE_WHATSAPP_ENABLED`, `FEATURE_CHAT_ENABLED`, `FEATURE_CHECKOUT_ENABLED`), realizar homologação sintética ponta a ponta e conceder aprovação humana final (`Trava 7`).
- [ ] Publicar versão atual no link compartilhado do AI Studio (`Publish`) quando desejar compartilhar a demonstração interativa antes do domínio definitivo.
