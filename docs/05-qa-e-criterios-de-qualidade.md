# 05 — QA, Evidências e Critérios de Qualidade (CareLink SP)

> **Status consolidado (Fatia 18 · `2026-12-19`):**
> - **Suíte de Domínio, UX e LGPD (`src/lib/qaSuite.ts`):** **`171/171` aprovados (`FAIL=0`)**
> - **Suíte CloudOps, BFF e Segurança Edge (`src/server/cloudOps.test.ts`):** **`108/108` aprovados (`FAIL=0`)**
> - **TypeScript / Lint (`tsc --noEmit`):** **`0` erros**
> - **Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`):** **verde (`built in 804ms`)**

---

## 1. Suíte de Domínio & LGPD (`src/lib/qaSuite.ts` — `171` asserções)

As asserções são determinísticas (`QA-01` a `QA-171`) e também podem ser executadas interativamente dentro do app em **`Ambiente Técnico · QA & Simulação → Operação & QA`**.

| Grupo (`agente`) | Quantidade | O que Valida |
| :--- | :---: | :--- |
| **Validador Segurança & LGPD** | **`79/79`** | Projeção pública `A8` (zero vazamento de CPF/WhatsApp/Coren/anexos/hashes), sanitização `A4` do chat (inclusive homógrafos e números por extenso), cota PF `5/24h`, retenção `30d/7d/0d`, exportação/anonimização Art. 18, CSV anti-injection, validação de URL de vídeo e compartilhamento WhatsApp sem PII (`QA-168..QA-171`). |
| **QA Crítico** | **`43/43`** | Casos de borda de regras de negócio: `RN-09` (`cuidador` bloqueado em `exigeCoren`), unicidade de trial pós-anonimização, selo `CL-17` em basis points (`>= 470 bps` + `>= 3` avaliações + verificado), carência de 5 dias, cancelamento em 1 clique, contestação/retirada auditada de avaliações e escalonamento S2 de denúncias. |
| **Implementador** | **`41/41`** | Fluxos principais de onboarding, edição segura de perfil, busca/filtros (`?turno=`, `?disp24h=`, `?fav=`, `?fast15=`, `?ord=match`), comparador `A8`, proposta estruturada (`pendente → aceita | recusada | contraproposta`), flywheel `?ref=` (`REFERRAL_MAX_DAILY_EVENTS = 20`) e vídeo oficial `16:9`. |
| **Arquiteto & Decompositor** | **`8/8`** | Contratos de estrutura, integridade do estado local, boost de recém-verificados (`14d` / `<= 20 min`), disponibilidade semanal e metadados de requisitos. |
| **Total** | **`171/171`** | **100% aprovado, sem regressões.** |

---

## 2. Suíte CloudOps & BFF (`src/server/cloudOps.test.ts` — `108` asserções)

Valida a camada de servidor/borda sem precisar de nuvem remota conectada:
- Roteador HTTP Web Standard (`workerRouter.ts`): `OPTIONS`/CORS, `404`, `405 Allow`, `/healthz`, SSR `/p/:slug` com escape HTML, OG e CSP nonce.
- Paridade de todos os endpoints BFF (`workerAdapter.ts`): `/api/vitrine`, `/api/onboarding/concluir`, `/api/perfil/editar`, `/api/chat/enviar`, `/api/chat/proposta`, `/api/chat/proposta-resposta`, `/api/avaliacao/submeter`, `/api/avaliacao/replica-ou-contestacao`, `/api/denuncia/submeter`, `/api/moderacao/recurso`, `/api/moderacao/retirar-avaliacao`, `/api/checkout/criar`, `/api/assinatura/ciclo`, `/api/evidencias/upload-intent`, `/api/evidencias/signed-download`, `/api/lgpd/privacidade`, `/api/indicacao/registrar`, `/api/admin/*` e `/api/cron/outbox`.
- Segurança Edge (`security.ts`): HMAC em tempo constante (com rotação de chave), janela anti-replay, *magic bytes* de upload, path traversal, rate limit deslizante, bloqueio `isDemoResetAllowed` e redação de PII em logs.
- Webhooks & Outbox (`webhooks.ts`): idempotência, DLQ, requeue, recibos Meta WhatsApp, circuit breaker e payload NFSe.

---

## 3. Verificações Estruturais Já Confirmadas (Fatia 18)

- `LAYER_1_2_HITS=0`: zero jargão técnico (`kill switch`, `Ferramentas de teste`, `Simulador SaaS`, `Operação & QA`, `6 agentes`, `REQ-*`) nas telas públicas e de usuário.
- `UI_PROMPT_HITS=0` e `DIST_PROMPT_HITS=0`: aba e textos de prompt/roteiro interno removidos do modal de vídeo e ausentes do bundle compilado.
- `SERVER_SECRETS_IN_BUNDLE=0` (`FILES_SCANNED=22` em `dist/`).
- `PUBLIC_ASSETS_SIZE=3.1M` e `DIST_ASSETS_SIZE=3.1M` (`ORPHAN_SCREENSHOTS_PUBLIC=0`, `ORPHAN_SCREENSHOTS_DIST=0`).
- Ergonomia mobile-first (`360px–430px`): alvos interativos padronizados em `>= 44×44px` e teto de altura sticky `<= 15%` da viewport (selo sobre foto mantido compacto visualmente com expansão de toque via `after:-inset-2`).
- Smoke test HTTP local (`http://localhost:3000`): `/`, `/sou-enfermeiro`, `/admin`, `/dev`, `/engenharia` (`200 text/html`) e `/assets/aistudio/gemini_generated_video_733b87ca_679182d8.mp4` (`200 video/mp4`).

---

## 4. Pendências Técnicas Conhecidas / Travadas

1. **Achado aberto em CI (Trilha Crítica — mantido travado até autorização explícita):**
   - Em `.github/workflows/carelink-ci-cd.yml:59-60`, o workflow procura pelas strings `escrita_anon_exposta` (`CI_SQL_MATCH_1=0`) e `auditoria_sem_trigger_imutabilidade` (`CI_SQL_MATCH_2=0`) dentro de `infra/supabase/checks/tabela_aberta.sql`. Apenas a checagem da linha 61 (`PRIVILEGIO_SERVICE_ROLE_EXPOSTO_AUTHENTICATED`) retorna `1` match.
   - **Ação necessária:** autorizar Trilha Crítica e alinhar os greps do workflow aos nomes reais das invariantes em `tabela_aberta.sql`.
2. **Screenshots órfãos:** **RESOLVIDO** na Fatia 18 (7 arquivos `Screenshot_20261219_*.jpg` removidos; `7.4M → 3.1M`).
3. **Verificações marcadas como `NÃO EXECUTADO` (sem runtime remoto neste ambiente):**
   - Repositório Git local (`.git` ausente neste ambiente)
   - Execução real das migrations e dos testes `pgTAP` (`infra/supabase/tests/0001_matriz_acesso.test.sql`) no PostgreSQL
   - Deploy e smoke test em **Cloudflare Worker** remoto (`worker/index.ts` e `wrangler.toml` ainda não criados)
   - Webhooks reais (gateway PIX/cartão e Meta WhatsApp Cloud API), emissão real de NFSe e conferência no link público publicado (`ais-pre`) / dispositivos físicos.

---

## 5. Critérios Objetivos para Liberar Ida para Produção (Go-Live)

Todos os itens abaixo precisam estar **verdes no mesmo commit/SHA** antes de abrir tráfego real:
1. Repositório Git privado criado, CI verde (incluindo correção de `.github/workflows/carelink-ci-cd.yml:59-60`).
2. `npm run lint`, `qaSuite` (`171/171`), `cloudOps` (`108/108`) e build estrito (`ALLOW_DEMO_RESET=false`, `SERVER_SECRETS_IN_BUNDLE=0`) aprovados.
3. Migrations `0001` e `0002` + seed aplicados no **Supabase Pro (`sa-east-1`)**, `tabela_aberta.sql` sem violações e `pgTAP` (`0001_matriz_acesso.test.sql`) verde.
4. Bucket privado `evidencias` validado (bloqueio de leitura pública anônima + URL assinada `TTL <= 180s` + expurgo `30d/7d/0d`).
5. **Cloudflare Worker** publicado com `worker/index.ts`, `wrangler.toml`, Cron Trigger (`*/5 * * * *`), DNS/TLS, Turnstile e todos os secrets injetados fora do código.
6. Webhooks reais de pagamento e WhatsApp testados com assinatura HMAC e idempotência em homologação sintética.
7. Revisão jurídica final dos Termos de Uso/LGPD (`D4`) e definição editorial oficial para Cuidador vs. Coren-SP (`D3`).
8. **Aprovação humana explícita** do responsável (`Trava 7` do CMF v3.1.0), plano de rollback e backup/PITR verificados (`RPO <= 15m`, `RTO <= 60m`).
