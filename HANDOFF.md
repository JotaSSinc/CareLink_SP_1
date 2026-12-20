# HANDOFF — CareLink SP (CMF v3.1.0)

- **Atualizado em:** `2026-12-19T17:33:10-08:00` (Checkpoint de retomada salvo em disco)
- **Responsável:** `J. Strass` (`Jstracci.inc@gmail.com`)
- **Applet ID:** `e0939842-c6b4-40a7-9f1d-a530969e965f`
- **Etapa atual:** `E6` (Fatia 12 — Paridade BFF/HTTP `POST /api/avaliacao/submeter` e `POST /api/denuncia/submeter` + Escalonamento S2 Automático + Atalho Pós-Aceite no Chat concluída e verificada; **`11/11` requisitos em `'detalhado'`**)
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
  - `/AGENTS.md`: criado na raiz do projeto com ordem de boot `E0`, Single Source of Truth, lock arquitetural (Cloudflare + Supabase), fronteira de trilhas e comandos de verificação.
  - `/src/server/workerRouter.ts`: roteador HTTP Web Standard (`dispatchWorkerHttpRequest`) conectando `OPTIONS`, `/healthz`, `/api/vitrine`, `/p/:slug` SSR com escape HTML/OG/CSP nonce, todas as rotas `/api/*`, `/webhooks/*` e `/api/cron/outbox` com `405 Allow`, stripping anti-poluição e telemetria sem PII.
  - `/src/server/cloudOps.test.ts`: adicionados casos `R-121a..R-121f` (`90/90` passando).
- **Fatia 9 (Faxina Final de Mensagens & Touch-Zone 44px — Trilha Padrão):**
  - `src/lib/carelinkRules.ts`, `src/App.tsx` e `src/components/ProfileOnboardingView.tsx`: removidos códigos internos (`REQ-02/06/09/10`, `A2`, `A10`, `CL-17`, `paywall`) das mensagens/toasts visíveis ao usuário final e ajustado alvo de toque `min-h-[44px]` no cancelamento PJ de 1 clique.
- **Fatia 10 (Extra Mile Funcional: Turno + Comparador `A8` + Proposta Estruturada no Chat — Trilha Padrão):**
  - **Domínio & Contratos (`src/types/carelink.ts`, `src/lib/carelinkRules.ts`):** classificação e filtro por turno (`classifyAvailabilityShift`, `matchesDirectoryShiftFilter`, `?turno=` em `parseDirectoryQuery`) + construtor/validador `buildStructuredShiftProposal` (bairro oficial, turno `12h/6h/visita`, data calendário válida `>= hoje`, referência `R$ 50–5.000` sem taxa e sanitização `A4` nas observações).
  - **Paridade BFF & HTTP (`src/server/workerAdapter.ts`, `src/server/workerRouter.ts`):** suporte a `?turno=` em `handleVitrineSearchRequest` (`GET /api/vitrine`), handler `handleChatProposalRequest` e rota `POST /api/chat/proposta` (auth, kill switch, rate limit e bloqueio `A4`).
  - **UI (`DirectoryView.tsx`, `ChatView.tsx`, `App.tsx`):** filtro de turno sincronizado na URL, barra flutuante e modal **Comparar selecionados** (até 3 perfis públicos `A8` antes de abrir chat) e compositor/card **Proposta de plantão (sem taxa)** no chat blindado.
- **Fatia 11 (Extra Mile Funcional: Fechamento de Proposta em 1 Toque + Onboarding de Turno + Paridade `/api/perfil/editar` — Trilha Padrão):**
  - **Domínio & Contratos (`src/types/carelink.ts`, `src/lib/carelinkRules.ts`):** status `ShiftProposalStatus` (`'pendente' | 'aceita' | 'recusada'`), evento `'proposta_plantao_respondida'` no log de consentimento e função `resolveShiftProposalResponse` (bloqueio de autoaceite `SELF_RESPONSE_FORBIDDEN`, dupla resolução `PROPOSAL_ALREADY_RESOLVED`, paywall/não-participante e sanitização `A4` na observação).
  - **Paridade BFF & HTTP (`src/server/workerAdapter.ts`, `src/server/workerRouter.ts`):** `handleChatProposalResponseRequest` (`POST /api/chat/proposta-resposta`) e `handleProfileSafeUpdateRequest` (`POST /api/perfil/editar` com travas `RN-09`, `A4`, `anonimizadoLgpd`, limite de 4 áreas e retorno público `A8`).
  - **UI (`ChatView.tsx`, `ProfileOnboardingView.tsx`, `App.tsx`):** confirmação/recusa em 1 toque (`min-h-[40px]`) exclusiva para o destinatário da proposta pendente, bolha automática de confirmação + Outbox idempotente, e presets de disponibilidade/turno no Step 2 do onboarding (alvos `min-h-[36px..44px]`).
- **Fatia 12 (Paridade Completa Avaliação & Denúncia + Escalonamento S2 Automático — Trilha Padrão):**
  - **Paridade BFF & HTTP (`src/server/workerAdapter.ts`, `src/server/workerRouter.ts`):** `handleSubmitReviewRequest` (`POST /api/avaliacao/submeter` com diálogo prévio, unicidade `409`, `A4`, recálculo de nota/Selo `CL-17` e projeção `A8`) e `handleModerationReportRequest` (`POST /api/denuncia/submeter` com anti-autodenúncia `403`, cota `429` e cálculo automático de suspensão preventiva S2 `>= 3` relatos).
  - **App & Chat (`src/App.tsx`, `src/components/ChatView.tsx`):** `handleReportProfile` e `handleReportConversation` passam a acionar `evaluateModerationEscalation` (suspensão preventiva automática em acúmulo de relatos) com copy limpa sem jargão interno; bolha de proposta aceita ganha botão direto **Avaliar atendimento** para o contratante e botão **Avaliar** sobe para `min-h-[40px]`.

---

## 2. Evidências Verificadas na Última Execução (Fatia 12)

Todos os comandos abaixo foram executados sobre o estado atual em disco após a última edição de código:
- `compile_applet`: `Build succeeded - the applet is compiled`
- `lint_applet` (`tsc --noEmit`): `Linting completed successfully` (`0` erros)
- `runQaSuite()` (`src/lib/qaSuite.ts`): `QA_TOTAL=142 PASS=142 FAIL=0`
- `npx tsx src/server/cloudOps.test.ts`: `CLOUDOPS_TOTAL=102 PASS=102 FAIL=0`
- `ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`: build Vite concluído em `769ms`
- Varredura de segredos no bundle (`dist/`): `FILES_SCANNED=10 SERVER_SECRETS_IN_BUNDLE=0`
- `restart_dev_server` + `curl -s -o /dev/null -w "LOCAL_ROOT=%{http_code}\n" http://localhost:3000/`: `LOCAL_ROOT=200` (reconfirmado no checkpoint `17:33:10-08:00`)
- **Preferência operacional salva:** manter respostas e raciocínio em português (`pt-BR`), comunicação curta sem textão e retomar a partir da **Fatia 13** (ou **Trilha Crítica** se autorizada).

### NÃO EXECUTADO / Travas Abertas
- **Workspace sem `.git`:** ambiente local não possui repositório Git inicializado (`git status` retorna erro `not a git repository`).
- **Infraestrutura externa:** Cloudflare Worker real, Supabase PostgreSQL remoto, webhooks Asaas/Meta em produção e emissão fiscal real **NÃO EXECUTADOS**.
- **Achado aberto (Trilha Crítica — NÃO EDITADO):** `.github/workflows/carelink-ci-cd.yml:59-60` busca `escrita_anon_exposta` e `auditoria_sem_trigger_imutabilidade` em `infra/supabase/checks/tabela_aberta.sql` (strings ausentes no SQL de checagem). Requer autorização explícita de Trilha Crítica antes de corrigir.

---

## 3. Próximos Passos Autorizáveis

1. **Autorizar Corte Cloud (Trilha Crítica):** responda exatamente **`"Autorizo Trilha Crítica"`** para corrigirmos `.github/workflows/carelink-ci-cd.yml:59-60` e montarmos `worker/index.ts` + `wrangler.toml` sobre `src/server/workerRouter.ts` e `src/server/workerAdapter.ts`.
2. **Ou ajuste pontual em Trilha Padrão:** informe qualquer mudança específica de copy ou fluxo na interface antes do corte.
