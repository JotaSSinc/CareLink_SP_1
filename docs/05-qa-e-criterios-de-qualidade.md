# 05 — QA, Evidências e Critérios de Qualidade (CareLink SP)

> **Status consolidado (`2026-12-20`):**
> - **Suíte de Domínio, UX e LGPD (`src/lib/qaSuite.ts`):** **`220/220` aprovados (`FAIL=0`)**
> - **Suíte CloudOps, BFF e Segurança Edge (`src/server/cloudOps.test.ts`):** **`118/118` aprovados (`FAIL=0`)**
> - **Total Combinado:** **`338/338` aprovados (`FAIL=0`)**
> - **TypeScript / Lint (`tsc --noEmit`):** **`0` erros**
> - **Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`):** **verde (`SERVER_SECRETS_IN_BUNDLE=0`)**

---

## 1. Suíte de Domínio & LGPD (`src/lib/qaSuite.ts` — `220` asserções)

As asserções são determinísticas (`QA-01` a `QA-220`) e também podem ser executadas interativamente dentro do app em **`Ambiente Técnico · QA & Simulação → Operação & QA`**.

| Grupo (`agente`) | Quantidade | O que Valida |
| :--- | :---: | :--- |
| **Validador Segurança & LGPD** | **`99/99`** | Projeção pública `A8` (vitrine, CareMatch, comparador, `/p/:slug`, lote PJ e Passaporte PNG sem PII/Coren literal), sanitização `A4`, exclusão matemática `RN-09` (incl. Pós-op Plástica/Transplante e Procedimentos Rápidos), diálogo prévio `REQ-06`, rascunhos locais LGPD-safe, cota PF `5/24h`, retenção `30d/7d/0d`, exportação/anonimização Art. 18, CSV anti-injection, ausência de segredos e zero exposição de PII no `WelcomeGateView` (`QA-183..QA-220`). |
| **QA Crítico** | **`57/57`** | Casos de borda de regras de negócio: `RN-09`, unicidade de trial pós-anonimização, fronteira exata `CL-17` (`469 bps` bloqueado vs. `470 bps` liberado + `>= 3` avaliações + verificado), roteamento resiliente `/p/:slug` / `?p=:slug` / `#/p/:slug` com bloqueio de Coren/e-mail no slug (`QA-210`), não bloqueio de rotas diretas pelo Onboarding Progressivo (`QA-215`), consistência matemática de `computeUnifiedQualityMetrics` (`QA-218`), 6 estados humanos de assinatura + cota PF `5/24h`, onboarding ~30s, Calculadora Zero Comissão sem `NaN`, Radar 10 polos, Plano B PJ Dia 1, presets CareMatch, carência de 5 dias e escalonamento S2. |
| **Implementador** | **`54/54`** | Fluxos principais: porta de entrada progressiva em 3 perfis (`QA-213..QA-214`), Vitrine limpa & fallback editorial luminoso (`QA-216`), onboarding 1-toque, Pedido Rápido, busca/filtros de modalidade, comparador `A8`, proposta estruturada, reputação viva `CL-17`, listas rápidas PJ + painel de respostas em lote, URL dinâmica de perfil & Passaporte por runtime origin (`QA-209`), compartilhamento WhatsApp (`QA-212`), flywheel `?ref=` e vídeo oficial `16:9`. |
| **Arquiteto & Decompositor** | **`10/10`** | Contratos de estrutura, integridade do estado local, boost de recém-verificados (`14d` / `<= 20 min`), disponibilidade semanal, catálogo Pós-op/Procedimentos, metadados de requisitos e paridade Single Source of Truth dos gráficos CSS (`QA-219`). |
| **Total** | **`220/220`** | **100% aprovado, sem regressões.** |

---

## 2. Suíte CloudOps & BFF (`src/server/cloudOps.test.ts` — `118` asserções)

Valida a camada de servidor/borda sem precisar de nuvem remota conectada:
- Roteador HTTP Web Standard (`workerRouter.ts`): `OPTIONS`/CORS, `404`, `405 Allow`, `/healthz` (com `persistenceMode`), SSR `/p/:slug` com escape HTML, OG e CSP nonce.
- Paridade de todos os endpoints BFF (`workerAdapter.ts`): `/api/vitrine`, `/api/onboarding/concluir`, `/api/perfil/editar`, `/api/chat/enviar`, `/api/chat/proposta`, `/api/chat/proposta-resposta`, `/api/avaliacao/submeter`, `/api/avaliacao/replica-ou-contestacao`, `/api/denuncia/submeter`, `/api/moderacao/recurso`, `/api/moderacao/retirar-avaliacao`, `/api/checkout/criar`, `/api/assinatura/ciclo`, `/api/evidencias/upload-intent`, `/api/evidencias/signed-download`, `/api/lgpd/privacidade`, `/api/indicacao/registrar`, `/api/admin/*` e `/api/cron/outbox`.
- Segurança Edge (`security.ts`) & Adapter Supabase (`supabaseStore.ts`): verificação Web Crypto JWT (`HS256`/`RS256` JWKS) fail-closed + `ADMIN_EMAIL_ALLOWLIST`, alternância automática `supabase` vs. `memory`, repasse de JWT sob RLS, URLs assinadas de `evidencias` (`TTL <= 180s`), HMAC em tempo constante, janela anti-replay, *magic bytes*, rate limit deslizante, bloqueio `isDemoResetAllowed` e redação de PII em logs (`R-127a..R-127h`).
- Webhooks & Outbox (`webhooks.ts`): idempotência, DLQ, requeue, recibos Meta WhatsApp, circuit breaker e payload NFSe.

---

## 3. Verificações Estruturais Já Confirmadas (Fatia 27)

- `LAYER_1_2_HITS=0` / `JARGON_HITS=0`: zero jargão técnico (`kill switch`, `Ferramentas de teste`, `Simulador SaaS`, `Operação & QA`, `6 agentes`, `REQ-*`, `RN-09`, `CL-17`, `A4`, `A8`, `DTO`, `bps`) nas telas públicas e de usuário.
- `NEW_VISUALS_SVG_MERMAID=0`: `WelcomeGateView.tsx`, `ExecutiveChartsSection.tsx`, `DocsPortalView.tsx`, `SpCoverageRadar.tsx`, `CareMatchPanel.tsx`, `ShiftPassportModal.tsx` (HTML5 Canvas), `AccountStatusBanner.tsx`, `NetworkResilienceBar.tsx`, `PjRosterBatchPanel.tsx`, `PublicSlugProfileView.tsx`, `docs/index.html` e `docs/apresentacao-ceo.html` com zero `<svg>` e zero Mermaid.
- `SERVER_SECRETS_IN_BUNDLE=0` em `dist/` e `DOCS_SECRETS=0` em `docs/`.
- `CI_SQL_INVARIANTS=OK` e `SQL_SEC_DEFINER_OK=30`: todas as checagens do `.github/workflows/carelink-ci-cd.yml` passam localmente.
- Ergonomia mobile-first (`360px–430px`): alvos interativos padronizados em `>= 44×44px` (`>= 48px` no Onboarding Progressivo), zero overflow horizontal, skeletons sem salto de layout e suporte integral a `prefers-reduced-motion`.

---

## 4. Itens Resolvidos & Pendências Restantes (`NÃO EXECUTADO`)

1. **CI Gate (`.github/workflows/carelink-ci-cd.yml`):** **RESOLVIDO na Fatia 19** — greps SQL alinhados às invariantes reais de `infra/supabase/checks/tabela_aberta.sql` e fallback seguro de instalação (`npm ci` / `npm install --no-audit --no-fund`).
2. **Cloudflare Worker + JWT Web Crypto + Adapter Supabase (`worker/index.ts`, `wrangler.toml`, `src/server/supabaseStore.ts`, `src/lib/carelinkApi.ts`):** **IMPLEMENTADO nas Fatias 19–22** — verificação Web Crypto (`HS256`/`RS256` JWKS) fail-closed, `ADMIN_EMAIL_ALLOWLIST`, adapter `fetch` com RLS + URLs assinadas (`TTL <= 180s`) e cliente frontend desacoplado via `VITE_DATA_MODE`.
3. **Radar Vivo, CareMatch, Passaporte PNG, Acordo + Plano B & Deck CEO (`Fatias 23–25`):** **IMPLEMENTADO** — 10 polos SP/ABC sem SVG, score explicável `0–100`, Passaporte 1080×1350 Canvas, Calculadora Zero Comissão, checklist LGPD + Plano B no chat e `docs/apresentacao-ceo.html`.
4. **Fechamento de Ciclo, Poder PJ, `/p/:slug`, Onboarding Progressivo & Gráficos CSS (`Fatias 26–27` + `BrandLogoMark`):** **IMPLEMENTADO** — confirmação mútua de plantão + avaliação rápida recalculando `CL-17` ao vivo, listas rápidas PJ + disparo em lote (`RN-09`/`A4`/`A8`), página pública `/p/:slug` blindada, banners humanos (6 estados + PF `5/24h`), porta de entrada em 3 perfis sem bloqueio de deep-link, Vitrine enxuta, fallback editorial claro, `qualityMetrics.ts` + gráficos CSS puros (`Zero Drift`).
5. **Verificações marcadas como `NÃO EXECUTADO` (sem runtime/git remoto conectado):**
   - `git push` remoto e execução remota do GitHub Actions / GitHub Pages em `JotaSSInc/CareLink_SP_1`
   - Execução real das migrations e dos testes `pgTAP` (`infra/supabase/tests/0001_matriz_acesso.test.sql`) no PostgreSQL
   - Deploy remoto do **Cloudflare Worker** (`wrangler deploy`), `wrangler secret put` e virada `VITE_DATA_MODE=api` contra Supabase Pro SP real
   - Webhooks reais (gateway PIX/cartão e Meta WhatsApp Cloud API), emissão real de NFSe e conferência em dispositivos físicos.

---

## 5. Critérios Objetivos para Liberar Ida para Produção (Go-Live)

Todos os itens abaixo precisam estar **verdes no mesmo commit/SHA** antes de abrir tráfego real:
1. Pipeline de CI verde no GitHub Actions (`JotaSSInc/CareLink_SP_1`, preferencialmente em repositório privado antes do Go-Live).
2. `npm run lint`, `qaSuite` (`220/220`), `cloudOps` (`118/118`) e build estrito (`ALLOW_DEMO_RESET=false`, `SERVER_SECRETS_IN_BUNDLE=0`) aprovados.
3. Migrations `0001` e `0002` + seed aplicados no **Supabase Pro (`sa-east-1`)**, `tabela_aberta.sql` sem violações e `pgTAP` (`0001_matriz_acesso.test.sql`) verde.
4. Bucket privado `evidencias` validado (bloqueio de leitura pública anônima + URL assinada `TTL <= 180s` + expurgo `30d/7d/0d`).
5. **Cloudflare Worker** publicado com `worker/index.ts`, `wrangler.toml`, verificação JWT Supabase, Cron Trigger (`*/5 * * * *`), DNS/TLS, Turnstile e todos os secrets injetados fora do código.
6. Webhooks reais de pagamento e WhatsApp testados com assinatura HMAC e idempotência em homologação sintética.
7. Revisão jurídica final dos Termos de Uso/LGPD + marca INPI (`D4`) e definição editorial oficial para Cuidador vs. Coren-SP (`D3`).
8. **Aprovação humana explícita** do responsável (`Trava 7` do CMF v3.1.0), plano de rollback e backup/PITR verificados (`RPO <= 15m`, `RTO <= 60m`).
