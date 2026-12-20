# 05 — QA, Evidências e Critérios de Qualidade (CareLink SP)

> **Status consolidado (`2026-12-20`):**
> - **Suíte de Domínio, UX e LGPD (`src/lib/qaSuite.ts`):** **`264/264` aprovados (`FAIL=0`)**
> - **Suíte CloudOps, BFF e Segurança Edge (`src/server/cloudOps.test.ts`):** **`147/147` aprovados (`FAIL=0`)**
> - **Total Combinado:** **`411/411` aprovados (`FAIL=0`)**
> - **TypeScript / Lint (`tsc --noEmit`):** **`0` erros**
> - **Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`):** **verde (`SERVER_SECRETS_IN_BUNDLE=0`)**

---

## 1. Suíte de Domínio & LGPD (`src/lib/qaSuite.ts` — `248` asserções)

As asserções são determinísticas (`QA-01` a `QA-248`) e também podem ser executadas interativamente dentro do app em **`Ambiente Técnico · QA & Simulação → Operação & QA`**.

| Grupo (`agente`) | Quantidade | O que Valida |
| :--- | :---: | :--- |
| **Validador Segurança & LGPD** | **`111/111`** | Projeção pública `A8` (vitrine, CareMatch, mapa esquemático 10 polos sem GPS/CEP, comparador, `/p/:slug`, lote PJ, Passaporte PNG e `InAppAlertsBell` sem PII/Coren literal), metadados dinâmicos seguros `/p/:slug` (`QA-224`), validação de *magic bytes* / PDF ativo (`QA-221`, `QA-232`), detecção simultânea CPF + telefone (`QA-231`), checklist de passagem LGPD/A4 (`QA-242`), upload evidência 5 MB/MIME/path + recovery 4xx/5xx (`QA-248`), sanitização `A4`, exclusão matemática `RN-09`, diálogo prévio `REQ-06`, cota PF `5/24h`, retenção `30d/7d/0d`, exportação/anonimização Art. 18 e CSV anti-injection. |
| **QA Crítico** | **`77/77`** | Casos de borda: mapa 10 polos zero-disponibilidade (`Diadema`/`Mauá`) + expansão (`QA-235`), `RN-09` em Pedido Rápido/Lote PJ/Protocolo (`QA-230`), `plantoesConcluidosRede` mútuo sem valores monetários (`QA-236..238`), checklist pós-aceite bloqueando privativo para cuidador (`QA-241`), janela contestação 30d (`QA-244`), unicidade de trial pós-anonimização, fronteira exata `CL-17` (`469` vs. `470 bps`) e recálculo pós-retirada (`QA-229`), `PF 5/24h` + Plano B resiliente a `NaN` (`QA-228`), roteamento `/p/:slug` / `?p=:slug` / `#/p/:slug`, carência de 5 dias e escalonamento S2. |
| **Implementador** | **`61/61`** | Fluxos principais: porta de entrada progressiva em 3 perfis, Vitrine limpa, onboarding 1-toque + chips de polos vizinhos (`QA-239`), grade semanal PJ `Seg–Dom × Diurno/Noturno` (`QA-240`), Pedido Rápido, busca/filtros, comparador `A8`, proposta estruturada, reputação viva `CL-17`, listas rápidas PJ + lote, NFSe LC 116 `01.05` (`QA-222`), coerência Single Source Fatia 34 (`QA-226`), alertas vivos/carência 5d/recibos `LC 116 · 01.05` (`QA-243`, `QA-245`, `QA-246`), URL dinâmica `/p/:slug`, flywheel `?ref=` e vídeo oficial `16:9`. |
| **Arquiteto & Decompositor** | **`15/15`** | Contratos de estrutura, integridade do estado local, mapa esquemático geográfico macro-regional `RADAR_POLE_GEO_COORDS` (`QA-233`), boost de recém-verificados (`14d`), disponibilidade semanal, catálogo Pós-op/Procedimentos, metadados de requisitos, paridade Single Source dos gráficos CSS, specs `carelinkApi` (`QA-225`) `executeWithOptimisticRollback` (`QA-227`) e contrato vitrine/`/p/:slug` `A8` (`QA-247`). |
| **Total** | **`264/264`** | **100% aprovado, sem regressões.** |

---

## 2. Suíte CloudOps & BFF (`src/server/cloudOps.test.ts` — `136` asserções)

Valida a camada de servidor/borda sem precisar de nuvem remota conectada:
- Roteador HTTP Web Standard (`workerRouter.ts`): `OPTIONS`/CORS, `404`, `405 Allow`, `/healthz` (com `persistenceMode`), SSR `/p/:slug` com escape HTML, OG e CSP nonce.
- Paridade de todos os endpoints BFF (`workerAdapter.ts`): `/api/vitrine`, `/api/onboarding/concluir`, `/api/perfil/editar` (incl. `disponivelProximas24h` e `turnosAtivos` — `R-131a..b`), `/api/chat/enviar`, `/api/chat/proposta`, `/api/chat/proposta-resposta`, `/api/chat/confirmar-plantao`, `/api/pj/convite-lote` (incl. disparo por lacuna semanal — `R-132a..b`), `/api/avaliacao/submeter`, `/api/avaliacao/replica-ou-contestacao`, `/api/denuncia/submeter`, `/api/moderacao/recurso`, `/api/moderacao/retirar-avaliacao`, `/api/checkout/criar`, `/api/assinatura/ciclo`, `/api/evidencias/upload-intent`, `/api/evidencias/signed-download`, `/api/lgpd/privacidade`, `/api/indicacao/registrar`, `/api/admin/*` e `/api/cron/outbox`.
- Segurança Edge (`security.ts`) & Adapter Supabase (`supabaseStore.ts`): verificação Web Crypto JWT (`HS256`/`RS256` JWKS) fail-closed + `ADMIN_EMAIL_ALLOWLIST`, alternância automática `supabase` vs. `memory`, repasse de JWT sob RLS, URLs assinadas de `evidencias` (`TTL <= 180s`), HMAC em tempo constante, janela anti-replay, *magic bytes*, rate limit deslizante, bloqueio `isDemoResetAllowed` e redação de PII em logs (`R-127a..R-127h`).
- Webhooks & Outbox (`webhooks.ts`): idempotência, DLQ, requeue, recibos Meta WhatsApp, circuit breaker e payload NFSe.

---

## 3. Verificações Estruturais Já Confirmadas (Fatia 37)

- `LAYER_1_2_HITS=0` / `JARGON_HITS=0`: zero jargão técnico (`kill switch`, `Ferramentas de teste`, `Simulador SaaS`, `Operação & QA`, `6 agentes`, `REQ-*`, `RN-09`, `CL-17`, `A4`, `A8`, `DTO`, `bps`) nas telas públicas e de usuário.
- `NEW_VISUALS_SVG_MERMAID=0`: `SpCoverageRadar.tsx` (HTML/CSS + HTML5 Canvas; `SaoPauloCoverageMap.tsx` `<svg>` removido), `InAppAlertsBell.tsx`, `PjRosterBatchPanel.tsx`, `ShiftProtocolSheet.tsx`, `PublicSlugProfileView.tsx`, `ShiftPassportModal.tsx`, `WelcomeGateView.tsx`, `ExecutiveChartsSection.tsx`, `DocsPortalView.tsx`, `CareMatchPanel.tsx`, `AccountStatusBanner.tsx`, `NetworkResilienceBar.tsx`, `docs/index.html` e `docs/apresentacao-ceo.html` com zero `<svg>` e zero Mermaid.
- `SERVER_SECRETS_IN_BUNDLE=0` em `dist/` e `DOCS_SECRETS=0` em `docs/`.
- `TS_ANY=0`: zero `: any`, `as any`, `@ts-ignore` ou `@ts-nocheck` em `src/`.
- `CI_SQL_INVARIANTS=OK` e `SQL_SEC_DEFINER_OK=30`: todas as checagens do `.github/workflows/carelink-ci-cd.yml` passam localmente.
- Ergonomia mobile-first (`360px–430px`): alvos interativos padronizados em `>= 44×44px` (`>= 48px` no Onboarding Progressivo), zero overflow horizontal, skeletons sem salto de layout e suporte integral a `prefers-reduced-motion`.

---

## 4. Itens Resolvidos & Pendências Restantes (`NÃO EXECUTADO`)

1. **CI Gate (`.github/workflows/carelink-ci-cd.yml`):** **RESOLVIDO na Fatia 19** — greps SQL alinhados às invariantes reais de `infra/supabase/checks/tabela_aberta.sql` e fallback seguro de instalação (`npm ci` / `npm install --no-audit --no-fund`).
2. **Cloudflare Worker + JWT Web Crypto + Adapter Supabase (`worker/index.ts`, `wrangler.toml`, `src/server/supabaseStore.ts`, `src/lib/carelinkApi.ts`):** **IMPLEMENTADO nas Fatias 19–22** — verificação Web Crypto (`HS256`/`RS256` JWKS) fail-closed, `ADMIN_EMAIL_ALLOWLIST`, adapter `fetch` com RLS + URLs assinadas (`TTL <= 180s`) e cliente frontend desacoplado via `VITE_DATA_MODE`.
3. **Radar Vivo, CareMatch, Passaporte PNG, Acordo + Plano B & Deck CEO (`Fatias 23–25`):** **IMPLEMENTADO** — 10 polos SP/ABC sem SVG, score explicável `0–100`, Passaporte 1080×1350 Canvas, Calculadora Zero Comissão, checklist LGPD + Plano B no chat e `docs/apresentacao-ceo.html`.
4. **Fechamento de Ciclo, Poder PJ, `/p/:slug`, Onboarding Progressivo, Gráficos CSS & Fatias D–F (`Fatias 26–32`):** **IMPLEMENTADO** — confirmação mútua de plantão + `plantoesConcluidosRede`, mapa esquemático HTML5 Canvas 10 polos, disponibilidade 1-toque + `InAppAlertsBell.tsx`, grade semanal PJ 7×2, checklist de passagem de plantão pós-aceite, listas rápidas PJ + lote, página `/p/:slug`, `qualityMetrics.ts` + gráficos CSS (`Zero Drift`).
5. **Verificações marcadas como `NÃO EXECUTADO` (sem runtime/git remoto conectado):**
   - `git push` remoto e execução remota do GitHub Actions / GitHub Pages em `JotaSSInc/CareLink_SP_1`
   - Execução real das migrations e dos testes `pgTAP` (`infra/supabase/tests/0001_matriz_acesso.test.sql`) no PostgreSQL
   - Deploy remoto do **Cloudflare Worker** (`wrangler deploy`), `wrangler secret put` e virada `VITE_DATA_MODE=api` contra Supabase Pro SP real
   - Webhooks reais (gateway PIX/cartão e Meta WhatsApp Cloud API), emissão real de NFSe e conferência em dispositivos físicos.

---

## 5. Critérios Objetivos para Liberar Ida para Produção (Go-Live)

Todos os itens abaixo precisam estar **verdes no mesmo commit/SHA** antes de abrir tráfego real:
1. Pipeline de CI verde no GitHub Actions (`JotaSSInc/CareLink_SP_1`, preferencialmente em repositório privado antes do Go-Live).
2. `npm run lint`, `qaSuite` (`264/264`), `cloudOps` (`147/147`) e build estrito (`ALLOW_DEMO_RESET=false`, `SERVER_SECRETS_IN_BUNDLE=0`) aprovados.
3. Migrations `0001` e `0002` + seed aplicados no **Supabase Pro (`sa-east-1`)**, `tabela_aberta.sql` sem violações e `pgTAP` (`0001_matriz_acesso.test.sql`) verde.
4. Bucket privado `evidencias` validado (bloqueio de leitura pública anônima + URL assinada `TTL <= 180s` + expurgo `30d/7d/0d`).
5. **Cloudflare Worker** publicado com `worker/index.ts`, `wrangler.toml`, verificação JWT Supabase, Cron Trigger (`*/5 * * * *`), DNS/TLS, Turnstile e todos os secrets injetados fora do código.
6. Webhooks reais de pagamento e WhatsApp testados com assinatura HMAC e idempotência em homologação sintética.
7. Revisão jurídica final dos Termos de Uso/LGPD + marca INPI (`D4`) e definição editorial oficial para Cuidador vs. Coren-SP (`D3`).
8. **Aprovação humana explícita** do responsável (`Trava 7` do CMF v3.1.0), plano de rollback e backup/PITR verificados (`RPO <= 15m`, `RTO <= 60m`).
