# REPO_MAP.md — CareLink SP (Mapa Arquitetural & Grafo de Imports)

> **Regra de Economia de Contexto:** Leia este arquivo **antes** de varrer o repositório ou abrir múltiplos arquivos. Todo agente (`Codex`, `Claude Code`, `Gemini`, subagentes J5) deve usar este mapa como índice de navegação em `E0`.

---

## 1. Fronteira de Trilhas

| Trilha | Caminhos | Regra |
| :--- | :--- | :--- |
| **Padrão** | `src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md`, `REPO_MAP.md`, `.agents/subagentes/j5/**` | Execução contínua em fatias verticais (`E0 → E6`) com Gate E5 |
| **Crítica (`HARD STOP`)** | `.github/**`, `infra/supabase/migrations/**`, `infra/scripts/**`, `worker/index.ts`, `wrangler.toml`, `package.json`, `metadata.json` | Travada sem `"Autorizo Trilha Crítica"` (ex.: contratos 3FN e índices vivem em TS/docs) |

---

## 2. Árvore Real do Repositório (Resumo de Alto Sinal)

```text
/
├── REPO_MAP.md                          # Este mapa (leitura obrigatória em E0)
├── AGENTS.md                            # Constituição de agentes (8 papéis + invariantes)
├── HANDOFF.md                           # Estado vivo, métricas Gate E5 e checklist cutover
├── index.html                           # SEO, OG/Twitter, JSON-LD (noindex em staging)
├── worker/index.ts                      # Entrypoint Cloudflare Worker (TRILHA CRÍTICA)
├── infra/
│   ├── GO_LIVE_RUNBOOK.md               # Roteiro D1–D5 de produção
│   ├── scripts/                         # backup-verify.sh, guard-destino.sh (TRILHA CRÍTICA)
│   └── supabase/                        # migrations 0001..0008, checks, seed, tests pgTAP (NÃO EXECUTADO)
├── docs/
│   ├── 01-visao-executiva-ceo.md        # Tese comercial e modelo R$ 25 / R$ 100 / R$ 0 PF
│   ├── 02-regras-de-negocio.md          # RN-09, CL-17, A4, A5, A8, carência 5d
│   ├── 03-arquitetura-e-fluxos.md       # Cloudflare Worker + Supabase 3FN + índices + retenção
│   ├── 04-lgpd-seguranca-e-privacidade.md # Art. 11/18/19, bucket evidencias (30d/7d/0d), DPO
│   ├── 05-qa-e-criterios-de-qualidade.md # Gate E5 e matriz de testes
│   ├── 06-roadmap-backend-e-deploy.md   # Cutover e pendências remotas
│   ├── apresentacao-ceo.html            # Deck executivo standalone
│   ├── apresentacao-cmf-studio.html     # Deck CMF Studio standalone
│   └── governanca/                      # FRAMEWORK_CMF_CANONICO, INDEX, MATRIZ_REGRAS_E_CONTRATOS
└── src/
    ├── main.tsx                         # Bootstrap + ErrorBoundary raiz
    ├── App.tsx                          # Roteador SPA, estado local/API, isolamento 3 camadas + ErrorBoundaries
    ├── index.css                        # Paleta Lavanda Acolhedora + Commissioner + WCAG AA
    ├── types/carelink.ts                # SSoT de tipos e projeção pública A8
    ├── data/                            # seedData.ts, syntheticMassGenerator.ts, securityCertificationMatrix.ts
    ├── lib/                             # Motores puros Web Standard (domínio, billing, analytics, erro, QA)
    ├── server/                          # BFF/SSR/Cron 100% Web Standard (sem fs/path/express/window)
    └── components/                      # Views das Camadas 1, 2 e 3
```

---

## 3. Grafo de Imports Críticos

```text
index.html
  └─> src/main.tsx (ErrorBoundary raiz)
        └─> src/App.tsx
              ├─> [Camada 1 · Pública]
              │     ├─> WelcomeGateView.tsx ──> ExplainerVideoModal.tsx (Vídeo 31s)
              │     ├─> PrivacyShieldCanvas.tsx
              │     ├─> NurseLandingView.tsx
              │     ├─> ProgrammaticAreaLandingView.tsx
              │     └─> PublicSlugProfileView.tsx / PublicFamilyAccompanimentView.tsx / PublicFastHandoffView.tsx
              ├─> [Camada 2 · Autenticada]
              │     ├─> DirectoryView.tsx ──> CareMatchPanel.tsx, SpCoverageRadar.tsx, ComparisonDrawer.tsx
              │     ├─> ChatView.tsx ──> ShiftProtocolSheet.tsx, ShiftPassportModal.tsx, CarteiraDoEncontroModal.tsx
              │     ├─> ProfileOnboardingView.tsx ──> RegistrationFlowCard.tsx (4 etapas), MinhaSemanaView.tsx
              │     ├─> ContaFamiliaView.tsx (cota 5/24h + links discretos Camada 3 pós-login)
              │     ├─> PlansBillingView.tsx / BillingCenterCard.tsx / CheckoutModal.tsx
              │     └─> SupportHelpSheet.tsx / InAppAlertsBell.tsx
              ├─> [Camada 3 · Governança Isolada]
              │     ├─> ExecutiveHubView.tsx (/ceo · #FAF9FC · 7d|30d|90d · funnel + MRR + D1–D5)
              │     ├─> ExecutiveLiquidityCockpit.tsx (/admin)
              │     ├─> OperationsView.tsx / SimulatorView.tsx (/dev)
              │     ├─> TechPersonasPanel.tsx (/engenharia · personas + massa + auditoria de erros anônimos)
              │     └─> DocsPortalView.tsx (/docs)
              ├─> [Observabilidade & Resiliência]
              │     ├─> ErrorBoundary.tsx (por rota, resetKey automático)
              │     ├─> src/lib/errorLog.ts (ring buffer zero-PII, deduplicação, export JSON)
              │     └─> src/lib/analytics.ts (10 eventos PostHog-compatível, zero PII)
              └─> [Domínio, Billing & API]
                    ├─> src/lib/carelinkRules.ts (CPF/Coren, A4, A8, RN-09, CL-17, retenção 30d/7d/0d)
                    ├─> src/lib/billingJourneyEngine.ts (ciclo, MRR, 9 tabelas 3FN, índices FK/parciais)
                    ├─> src/lib/careMatchEngine.ts / shiftPassport.ts / shiftProtocol.ts / cycleAndOpsEngine.ts
                    ├─> src/lib/carelinkApi.ts (44 rotas client-callable em VITE_DATA_MODE='api')
                    └─> src/types/carelink.ts

src/server/ (Edge Runtime · 100% Web Standard)
  └─> workerRouter.ts ──> workerAdapter.ts ──> supabaseStore.ts + webhooks.ts + security.ts
```

---

## 4. Donos Exatos por Domínio (SSoT)

| Domínio | Arquivo(s) Canônico(s) |
| :--- | :--- |
| **Camada 1 (Home Pública)** | `src/components/WelcomeGateView.tsx`, `src/components/NurseLandingView.tsx`, `src/components/ExplainerVideoModal.tsx` |
| **Camada 2 (App Logado)** | `src/components/DirectoryView.tsx`, `src/components/ChatView.tsx`, `src/components/ContaFamiliaView.tsx`, `src/components/ProfileOnboardingView.tsx` |
| **Camada 3 (CEO / Ops / Dev / Eng / Docs)** | `src/components/ExecutiveHubView.tsx`, `src/components/ExecutiveLiquidityCockpit.tsx`, `src/components/TechPersonasPanel.tsx`, `src/components/DocsPortalView.tsx` |
| **Paywall, Billing & Contrato 3FN + Índices** | `src/lib/billingJourneyEngine.ts`, `src/components/BillingCenterCard.tsx`, `src/components/PlansBillingView.tsx`, `src/server/webhooks.ts` |
| **Analytics Zero-PII (PostHog-compat.)** | `src/lib/analytics.ts` (10 eventos do funil) |
| **Fila Anônima de Erros & Error Boundary** | `src/lib/errorLog.ts`, `src/components/ErrorBoundary.tsx`, `src/components/TechPersonasPanel.tsx` |
| **LGPD, `A8`, `A4`, `RN-09`, `CL-17`, Retenção `30d/7d/0d`** | `src/lib/carelinkRules.ts`, `src/types/carelink.ts`, `src/server/security.ts` |
| **Métricas, QA & CloudOps** | `src/lib/qualityMetrics.ts`, `src/lib/qaSuite.ts` *(sem pasta `src/tests/`)*, `src/server/cloudOps.test.ts` |
| **Subagentes J5** | `.agents/subagentes/j5/README.md` (8 subagentes em Trilha Padrão) |

---

## 5. Convenção Rápida de Busca
- Antes de usar `grep` amplo, localize o dono na tabela da Seção 4.
- Não existe pasta `src/tests/` — a casa canônica de testes de domínio é `src/lib/qaSuite.ts`.
- Ao adicionar/remover testes em `qaSuite.ts` ou `cloudOps.test.ts`, sincronize `src/lib/qualityMetrics.ts`, `QA-226`, `QA-295` e `QA-298`.
