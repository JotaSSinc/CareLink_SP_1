# HANDOFF — CareLink SP (CMF v3.1.0)

- **Atualizado em:** `2026-12-19T19:48:00-08:00` (Fatia 18 — Limpeza de Assets e Polimento Mobile)
- **Responsável:** `J. Strass` (`Jstracci.inc@gmail.com`)
- **Applet ID:** `e0939842-c6b4-40a7-9f1d-a530969e965f`
- **Etapa atual:** `E6` (Fatia 18 concluída; **`11/11` requisitos em `'detalhado'`**)
- **Trilha ativa:** `Padrão` (`src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md`) — arquivos de `Trilha Crítica` (`.github/**`, `infra/supabase/migrations/**`, `infra/scripts/**`, `metadata.json`) permanecem travados até autorização explícita.
- **Arquitetura alvo (inegociável):** Cloudflare Worker único (SSR + BFF + Cron) + Supabase PostgreSQL (`api`/`app` com RLS). Sem Firebase, sem VPS dedicada, sem n8n e sem Redis separado (`infra/GO_LIVE_RUNBOOK.md`).

---

## 0. Boot Obrigatório (`E0`) — Mapa de Governança

Todo agente ou nova instância DEVE ler antes de editar qualquer arquivo:
0. `/AGENTS.md` (constituição canônica de entrada na raiz para qualquer agente)
1. `/HANDOFF.md` (este arquivo — estado vivo e métricas)
2. `/docs/governanca/INDEX.md` (Single Source of Truth, mapa de pastas e Trilha Padrão vs. Crítica)
3. `/docs/governanca/FRAMEWORK_CMF_CANONICO.md` (cópia integral offline do CMF v3.1.0 para consulta de todos os agentes)
4. `/docs/governanca/FLUXO_AGENTES_CMF.md` (máquina `E0 → E6`, papéis dos 6 agentes e protocolo Anti-Drift)
5. `/docs/governanca/MATRIZ_REGRAS_E_CONTRATOS.md` (rastreabilidade `REQ-01..REQ-11`, `A1..A18`, BFF e testes)
6. `/docs/governanca/CHECKLIST_ITERACAO_E_CORTE_CLOUD.md` (gates obrigatórios e playbook ordenado de cutover)

---

## 1. Estado Atual do Escopo (`11/11` em `detalhado`)

### Concluídos e travados (`REQ-01` a `REQ-11`)
- **Fatia 1 (`REQ-06` + brecha `REQ-09`):** `canReplyOrContestReview` (`R-97`), `resolveReviewContestation` (`R-98` / `CL-17`), `evaluateModerationEscalation` (`R-99`), fechamento de bypass em `handleReportConversation` e triagem de avaliações contestadas em `OperationsView.tsx`.
- **Fatia 2 (`REQ-07` + `REQ-09`):** `computeDeterministicIdentityHash` (`R-105`), `validateTrialAndDocumentUniqueness` (`R-106`), `validarCredencialOnboarding` (`R-107`), `canSubmitSuspensionAppeal` / `resolveSuspensionAppeal` (`R-108`) e blindagem `PublicProfessionalCard` (`A8`).
- **Fatia 3 (`REQ-08`):** `GRACE_PERIOD_MAX_DAYS = 5`, `evaluateSubscriptionGraceLifecycle` (`R-109`), `cancelSubscriptionOneClick` (`R-110`), `buildNfseReceiptPayload` (`R-111` — LC 116 `01.05`, ISS `2%`, R$ 25 / R$ 100) + UI em `CheckoutModal.tsx` e `ProfileOnboardingView.tsx`.
- **Fatia 4 (`REQ-10`, `REQ-11` e Paridade BFF em `src/server/workerAdapter.ts`):**
  - Política de retenção LGPD do bucket `evidencias` (`R-112`/`R-112b`), integridade da exportação LGPD (`R-113`), RBAC admin isolado (`R-114a`), contingência S1/S2 + PITR/RPO/RTO (`R-114b`), 6 novos handlers BFF (`R-115..R-120`), UI operacional e promoção de `REQ-10`/`REQ-11` para `'detalhado'`.
- **Governança Multi-Agente (`/docs/governanca/*`):** 5 artefatos operacionais (`INDEX.md`, `FRAMEWORK_CMF_CANONICO.md`, `FLUXO_AGENTES_CMF.md`, `MATRIZ_REGRAS_E_CONTRATOS.md`, `CHECKLIST_ITERACAO_E_CORTE_CLOUD.md`).
- **Fatia 5 (Vitrine, Chat & Perfil):** barra de filtros ativos removíveis em 1 toque, scroll do Radar SP, abertura direta da conversa no mobile e cópia de convite WhatsApp sem PII (`A8`).
- **Fatia 6 (Onboarding & Checkout):** máscara CPF/CNPJ, validação imediata de anexo de evidência, cópia de `/p/slug`, medidor `Força do perfil`, checkout em bottom-sheet e cópia do protocolo RPS/NFSe.
- **Fatia 7 (Faxina Editorial & Top Bar Contract — Trilha Padrão):**
  - `src/App.tsx` e `src/components/NurseLandingView.tsx`: wordmark limpa (`CareLink SP`), remoção do botão `Operação` do cabeçalho mobile público e remoção de links de QA/Simulador do rodapé público (mantendo acesso operacional via `/admin` e drawer discreto em `Perfil`).
  - `src/components/ChatView.tsx` e `src/components/ProfileOnboardingView.tsx`: remoção de siglas internas (`A4`, `REQ-07`) da cópia voltada ao cliente final.
- **Fatia 8 (`AGENTS.md` Canônico + Roteador HTTP Edge Web Standard — Trilha Padrão):**
  - `/AGENTS.md`: ordem de boot `E0`, Single Source of Truth, lock arquitetural (Cloudflare + Supabase), fronteira de trilhas e comandos de verificação.
  - `/src/server/workerRouter.ts`: roteador HTTP Web Standard (`dispatchWorkerHttpRequest`) conectando `OPTIONS`, `/healthz`, `/api/vitrine`, `/p/:slug` SSR com escape HTML/OG/CSP nonce, todas as rotas `/api/*`, `/webhooks/*` e `/api/cron/outbox` com `405 Allow`, stripping anti-poluição e telemetria sem PII.
- **Fatia 9 (Faxina Final de Mensagens & Touch-Zone 44px — Trilha Padrão):** remoção de códigos internos das mensagens visíveis ao cliente e `min-h-[44px]` no cancelamento PJ.
- **Fatia 10 (Turno + Comparador `A8` + Proposta Estruturada no Chat — Trilha Padrão):** `?turno=`, `buildStructuredShiftProposal`, `POST /api/chat/proposta`, comparador de até 3 perfis públicos `A8`.
- **Fatia 11 (Fechamento de Proposta em 1 Toque + Onboarding de Turno + `/api/perfil/editar` — Trilha Padrão):** `resolveShiftProposalResponse`, `POST /api/chat/proposta-resposta` e `POST /api/perfil/editar`.
- **Fatia 12 (Avaliação & Denúncia + Escalonamento S2 Automático — Trilha Padrão):** `POST /api/avaliacao/submeter`, `POST /api/denuncia/submeter` e suspensão preventiva automática S2 (`>= 3` relatos).
- **Fatia 13 (Match Algorítmico 14d, Flywheel `?ref=`, Alertas Proativos, Vídeo 40s, Contraproposta & LGPD Preview — Trilha Padrão):** `computeAlgorithmicMatchScore`, `isNewlyVerifiedBoostEligible` (`14d`), `sanitizeReferralCode`, `AMBASSADOR_TIERS`, `evaluatePjReferralBenefits`, `computeProactiveEngagementAlerts`, storyboard `9:16`, bottom-sheet de contraproposta, tags de elogio (máx. 3), preview LGPD `0–100%`, atalho `Vitrine ⇄ Operação` e KPI `CL-17 ≥ 4,70`.
- **Fatia 14 (Paridade BFF `/api/indicacao/registrar` + SSR `/p/:slug` Enriquecido + Deep-link `?video=1` — Trilha Padrão):** `validateAndRegisterReferralEvent` (`REFERRAL_MAX_DAILY_EVENTS = 20`), `POST /api/indicacao/registrar`, SSR `/p/:slug` com top 3 tags, badge 14d, link WhatsApp `?ref=perfil-...` e `?video=1`.
- **Fatia 15 (Integração do Vídeo Oficial 16:9 na Vitrine — Trilha Padrão):** `DEFAULT_EXPLAINER_VIDEO_URL = '/assets/aistudio/gemini_generated_video_733b87ca_679182d8.mp4'`, `validateExplainerVideoUrl` aceitando `/assets/*.mp4|webm` seguros (bloqueando `..`, `//`, `\`, query string), player `16:9` inline na Vitrine e modal amplo `16:9` (mantendo aba **Roteiro & Prompt** `9:16` e storyboard fallback).
- **Fatia 16 (Flywheel Viral do Vídeo Oficial `?video=1&ref=` + Landing `Sou Enfermeiro` 16:9 + Atribuição em `ProfileDrawer` — Trilha Padrão):** `buildExplainerVideoWhatsAppShareUrl` (zero PII e validação estrita de `origin`), player `16:9` inline na landing `Sou Enfermeiro` com **Expandir** e **Enviar no WhatsApp**, compartilhamento na Vitrine e no modal, e `onTrackShare` em `ProfileDrawer`.
- **Fatia 17 (Arquitetura de 3 Camadas & Separação de Contextos — Trilha Padrão):**
  - **Camada 1 (Pública e Onboarding — `DirectoryView.tsx`):** adicionado seletor de jornada claro de 3 caminhos (**Sou Família**, **Sou Clínica / ILPI (PJ)**, **Sou Profissional**) logo na primeira dobra da Vitrine, com zero menção a QA/kill switches/agentes/simuladores.
  - **Camada 2 (Operação do Produto / Área do Usuário — `App.tsx`, `ProfileOnboardingView.tsx`):** header limpo com CTA contextual real (**Minha Clínica (PJ)** / **Meu Perfil** / **Criar perfil**); removidos totalmente o botão `Operação` do header e o ícone de engrenagem + modal **`Ferramentas de teste e operação`** da aba `Perfil` (reduzindo `ProfileOnboardingView` de `73,65 kB` para `65,55 kB`).
  - **Camada 3 (Engenharia, QA e IA — `App.tsx`, `TechPersonasPanel.tsx`, `OperationsView.tsx`, `SimulatorView.tsx`):** isolada em tela dedicada sem header/footer públicos, acessível via **1 único link discreto no rodapé** (`Ambiente Técnico · QA & Simulação`) ou rotas `/admin`, `/dev`, `/engenharia`, com banner obrigatório *"Área Técnica de Engenharia — Controles internos de desenvolvimento e auditoria (não visível para usuários finais)."*, botão **`← Voltar ao CareLink SP`** e 3 abas (**Operação & QA**, **Simulador SaaS**, **Personas & Estados**).
- **Fatia 18 (Limpeza de Prompt Interno + Remoção de Assets Órfãos + Polimento Mobile 44px — Trilha Padrão):**
  - `src/components/ExplainerVideoModal.tsx`: removidos aba **Roteiro & Prompt**, botões **Copiar roteiro** / **Copiar prompt de vídeo** e bloco de prompt interno (`UI_PROMPT_HITS=0`, `DIST_PROMPT_HITS=0`).
  - `public/assets/aistudio/`: removidos os **7 screenshots antigos não referenciados** (`Screenshot_20261219_*.jpg`), reduzindo `public/assets/aistudio` e `dist/assets/aistudio` de **`7.4M` → `3.1M`** (mantendo intacto o vídeo oficial `.mp4`).
  - Ergonomia mobile-first (`360px–430px`): **81 upgrades de alvos de toque para `>= 44×44px`** em `App.tsx` (4), `DirectoryView.tsx` (25, mantendo o selo sobre a foto compacto com `after:-inset-2`), `ChatView.tsx` (24), `ProfileOnboardingView.tsx` (16), `ProfileDrawer.tsx` (8), `ExplainerVideoModal.tsx` (3 botões de cena + `flex-wrap`) e `NurseLandingView.tsx` (1 CTA + topo `h-14 md:h-16` mantendo teto sticky `<= 15%`).

---

## 2. Evidências Verificadas na Auditoria Atual (`2026-12-19T19:48:00-08:00`)

Todos os itens abaixo foram executados/observados sobre o estado atual em disco:
- `LAYER_1_2_HITS=0` | `UI_PROMPT_HITS=0` | `DIST_PROMPT_HITS=0`
- `PUBLIC_ASSETS_SIZE=3.1M` (`7.4M` → `3.1M`) | `DIST_ASSETS_SIZE=3.1M` | `ORPHAN_SCREENSHOTS_PUBLIC=0` | `ORPHAN_SCREENSHOTS_DIST=0`
- `npx tsc --noEmit` / `lint_applet`: `Linting completed successfully` (`0` erros)
- `compile_applet`: `Build succeeded - the applet is compiled`
- `runQaSuite()` (`src/lib/qaSuite.ts`): `QA_TOTAL=171 PASS=171 FAIL=0`
- `npx tsx src/server/cloudOps.test.ts`: `CLOUDOPS_TOTAL=108 PASS=108 FAIL=0`
- `ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`: `built in 804ms` (`ProfileOnboardingView` `65.55 kB`)
- Varredura de segredos em `dist/`: `FILES_SCANNED=22 SERVER_SECRETS_IN_BUNDLE=0`
- Smoke test HTTP local (`http://localhost:3000`): `/`, `/sou-enfermeiro`, `/admin`, `/dev`, `/engenharia` → `200 text/html`; `/assets/aistudio/gemini_generated_video_733b87ca_679182d8.mp4` → `200 video/mp4`
- Achado aberto em CI (confirmado em disco): `CI_SQL_MATCH_1=0` (`escrita_anon_exposta`), `CI_SQL_MATCH_2=0` (`auditoria_sem_trigger_imutabilidade`), `CI_SQL_MATCH_3=1` (`PRIVILEGIO_SERVICE_ROLE_EXPOSTO_AUTHENTICATED`)

### Achados Abertos & `NÃO EXECUTADO`
1. **Achado aberto (Trilha Crítica — mantido travado por decisão do responsável):** `.github/workflows/carelink-ci-cd.yml:59-60` busca `escrita_anon_exposta` e `auditoria_sem_trigger_imutabilidade` em `infra/supabase/checks/tabela_aberta.sql` (`SQL_MATCHES=0` confirmado; linha `61` `PRIVILEGIO_SERVICE_ROLE_EXPOSTO_AUTHENTICATED` tem `1` match).
2. **NÃO EXECUTADO (sem runtime conectado):** repositório Git local (`.git`), Cloudflare Worker remoto, Supabase PostgreSQL (`sa-east-1`), testes `pgTAP` (`0001_matriz_acesso.test.sql`), webhooks reais Asaas/Meta, emissão NFSe real e verificação visual autenticada em dispositivo físico/URL pública `ais-pre`.
3. **Pendências Humanas de Go-Live (`D1–D5`):** `D1` Git privado + Docker/Supabase CLI | `D2` Gateway PIX/cartão + WhatsApp Cloud API | `D3` Critério editorial Cuidador vs. Coren-SP | `D4` Revisão jurídica Termos/LGPD | `D5` Provisionamento Cloudflare + Supabase Pro SP + Secrets + DNS/TLS/Turnstile + RPO/RTO.

---

## 3. Próximos Passos Autorizáveis

1. **Autorizar Corte Cloud (Trilha Crítica):** responda exatamente **`"Autorizo Trilha Crítica"`** para corrigir `.github/workflows/carelink-ci-cd.yml:59-60` e criar `worker/index.ts` + `wrangler.toml` sobre `src/server/workerRouter.ts` e `src/server/workerAdapter.ts`.
2. **Publicação no link público (`ais-pre`):** usar o botão **Publish** para subir as Fatias 17 e 18 do ambiente de desenvolvimento para o link compartilhado.
3. **Ou nova fatia na Trilha Padrão:** informe o próximo ajuste desejado em UI, conversão ou regras de negócio.
