# Governança Multi-Agente — CareLink SP (Índice Mestre / Boot E0)

> **Propósito:** Fonte canônica de navegação para que qualquer agente, LLM ou engenheiro humano entre em qualquer iteração sem perder contexto, sem inventar arquitetura e sem violar travas de segurança.

---

## 1. Protocolo de Boot Obrigatório (`E0` — Antes de Editar Qualquer Linha)

Todo agente DEVE ler os artefatos abaixo nesta ordem exata antes de propor ou executar mudanças:

| Ordem | Arquivo | Por que ler |
| :---: | :--- | :--- |
| **0** | `/AGENTS.md` | Constituição raiz de entrada para qualquer agente (`CLI`/IDE). |
| **1** | `/HANDOFF.md` | Estado vivo da última iteração: métricas verificadas, travas abertas e próximo passo autorizado. |
| **2** | `/docs/governanca/FRAMEWORK_CMF_CANONICO.md` | **Fonte canônica integral do Framework CMF v3.1.0** (`P-1..P-8`, `C1..C20`, `E0..E9`, `M1..M6`, 7 Travas e `Apêndice H` para agentes). |
| **3** | `/docs/governanca/FLUXO_AGENTES_CMF.md` | Adaptação operacional no CareLink SP (`E0 → E6`), papéis dos 6 agentes, protocolo Anti-Drift e regras de escalonamento. |
| **4** | `/docs/governanca/MATRIZ_REGRAS_E_CONTRATOS.md` | Mapeamento 1:1 de `REQ-01..REQ-11`, invariantes `A1..A18`, funções de domínio, rotas BFF e suites de teste. |
| **5** | `/docs/governanca/CHECKLIST_ITERACAO_E_CORTE_CLOUD.md` | Comandos de gate obrigatórios por iteração e plano ordenado de corte para Cloudflare + Supabase. |
| **6** | `/infra/GO_LIVE_RUNBOOK.md` | Decisões inegociáveis de arquitetura alvo, variáveis de ambiente e runbook de produção. |

---

## 2. Single Source of Truth (Dono Canônico de Cada Domínio)

Nunca duplique regras ou tipos em locais paralelos. Cada domínio possui um único dono:

| Domínio | Dono Canônico (Arquivo) | Proibido fazer fora do dono |
| :--- | :--- | :--- |
| **Contratos e Tipos TS** | `src/types/carelink.ts` | Criar interfaces ad-hoc de perfil, avaliação, assinatura ou log em componentes. |
| **Regras de Negócio & LGPD** | `src/lib/carelinkRules.ts` | Replicar validação de CPF, Coren-SP, Chat A4, Billing ou LGPD inline na UI. |
| **Roteador HTTP Edge (Worker)** | `src/server/workerRouter.ts` | Criar roteamento HTTP paralelo ou parsear JSON sem `verifyContentLengthAndJson`. |
| **Paridade BFF (Cloudflare Worker)** | `src/server/workerAdapter.ts` | Confiar em validação apenas no client sem handler correspondente no BFF. |
| **Webhooks, Outbox & Billing Server** | `src/server/webhooks.ts` | Tratar webhooks Asaas/Meta sem idempotência, HMAC ou state machine central. |
| **Primitivas de Segurança Edge** | `src/server/security.ts` | Validar HMAC, magic bytes, CSP, rate limit ou PII redaction manualmente em rotas. |
| **Catálogo de Requisitos & Seeds** | `src/data/seedData.ts` | Promover `REQ-XX` para `'detalhado'` sem testes verdes no domínio e no BFF. |
| **Suite QA de Domínio** | `src/lib/qaSuite.ts` (`runQaSuite`) | Alterar regra de negócio sem adicionar/atualizar casos determinísticos `QA-*`. |
| **Suite CloudOps & BFF** | `src/server/cloudOps.test.ts` | Alterar handler em `src/server/*` sem cobertura automatizada na suite `cloudOps`. |
| **Schema SQL, RLS & Auditoria** | `infra/supabase/migrations/` | Criar tabelas sem RLS, sem privilégio mínimo ou com PII em view pública. |
| **Estado entre Sessões** | `/HANDOFF.md` | Encerrar iteração sem atualizar métricas reais, achados abertos e próximo passo. |

---

## 3. Arquitetura Alvo Inegociável

- **Runtime único:** **Cloudflare Worker** (SSR da Vitrine/Perfil público + BFF API + Cron do Outbox).
- **Banco de Dados & Storage:** **Supabase PostgreSQL** (schemas `api`/`app` com RLS estrito, `evidencias` em bucket privado com URL assinada) + PITR.
- **Integrações oficiais:** Asaas (Pix / Cartão / NFSe LC 116 `01.05`) + WhatsApp Cloud API (via tabela `outbox` interna).
- **Proibições absolutas:** ❌ Firebase, ❌ VPS dedicada, ❌ n8n, ❌ Redis separado, ❌ segredos de servidor no bundle client (`dist/`).

---

## 4. Fronteira de Autorização: Trilha Padrão vs. Trilha Crítica

| Trilha | Caminhos Abrangidos | Permissão Padrão do Agente | Regra de Governança |
| :--- | :--- | :--- | :--- |
| **Trilha Padrão** | `src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md` | Autorizada após aprovação da fatia | Executar `E1 → E5` com gate completo (compile + lint + QA + CloudOps + build prod + secret scan). |
| **Trilha Crítica** | `.github/**`, `infra/supabase/migrations/**`, `infra/scripts/**`, `metadata.json`, `package.json` (scripts de deploy), ações em cloud externa | **TRAVADA POR PADRÃO** | Exige autorização explícita do Responsável (`J. Strass`) listando o arquivo exato antes de qualquer edição ou execução. |

---

## 5. Mapa Rápido do Repositório

```text
/
├── AGENTS.md                                    # Constituição raiz para agentes (Codex, Claude, Gemini)
├── HANDOFF.md                                   # Estado vivo para retomada em E0
├── worker/index.ts                              # Entrypoint Cloudflare Worker (fetch + cron, Trilha Crítica)
├── wrangler.toml                                # Config Cloudflare Worker + ASSETS (Trilha Crítica)
├── docs/
│   ├── manutencao.md                            # Manutenção M1–M6, S1–S4, pós-incidente e ANPD/LGPD
│   ├── index.html                               # Portal web executivo (GitHub Pages)
│   ├── apresentacao-ceo.html                    # Deck CEO standalone (8 slides, zero SVG)
│   ├── carelink-sp-context-bundle.json          # Pacote JSON consolidado para handoff LLM
│   ├── 01..06-*.md                              # Documentação executiva, regras, arquitetura, LGPD, QA e deploy
│   └── governanca/
│       ├── INDEX.md                             # Este índice mestre (Boot E0)
│       ├── FRAMEWORK_CMF_CANONICO.md            # Snapshot integral CMF v3.1.0
│       ├── FLUXO_AGENTES_CMF.md                 # Protocolo CMF v3.1.0, 6 agentes e Anti-Drift
│       ├── MATRIZ_REGRAS_E_CONTRATOS.md         # Rastreabilidade REQ-01..11, A1..A18, 55 endpoints Edge e QA
│       ├── DECISOES_NEGOCIO_E_SLAS.md           # D3, antecedentes (false), SLAs S1-S3/LGPD e fronteira de Trilhas
│       └── CHECKLIST_ITERACAO_E_CORTE_CLOUD.md  # Gates por iteração + Cutover Cloudflare/Supabase
├── src/
│   ├── types/carelink.ts                        # Contratos TS (incl. PublicProfessionalCard A8 e F2-A)
│   ├── data/seedData.ts                         # REQUIREMENTS_LIST (11 REQs) e seed base (8 pros · C12)
│   ├── data/syntheticMassGenerator.ts           # Gerador aleatório seeded (44 padrão / 80 stress · zero PII)
│   ├── lib/
│   │   ├── carelinkRules.ts                     # Motor de regras puras (R-01..R-129+, disputa CDC 7d, checklist)
│   │   ├── careMatchEngine.ts                   # CareMatch (RN-09 / score 0–100) e Radar/Mapa 10 polos
│   │   ├── shiftPassport.ts                     # Passaporte PNG + Kit A4 PNG 1200×1697 (Canvas, A8/CL-17)
│   │   ├── shiftProtocol.ts                     # Acordo, 5 Perguntas, Roteiro 6 etapas, anti-PEP, Família & Plano B
│   │   ├── cycleAndOpsEngine.ts                 # Confirmação mútua, Alertas, Grade/Risco PJ 7d, Multi-Unidade e /p/:slug
│   │   ├── weeklyScheduleEngine.ts              # Motor escala semanal, conflito data, cobertura vizinha, CL-XXXX e vídeo 15 min
│   │   ├── qualityMetrics.ts                    # Single Source of Truth dos gráficos CSS e contadores (580/580)
│   │   ├── carelinkApi.ts                       # Adapter tipado client <-> BFF (VITE_DATA_MODE, 45 rotas)
│   │   └── qaSuite.ts                           # Suite QA determinística (runQaSuite, 358/358)
│   ├── server/
│   │   ├── security.ts                          # JWT Web Crypto, HMAC, magic bytes, CSP, rate limit
│   │   ├── supabaseStore.ts                     # Adapter REST/RLS + service_role + URL assinada <= 180s
│   │   ├── webhooks.ts                          # Asaas/Meta idempotência, Outbox, NFSe, Circuit Breaker
│   │   ├── workerAdapter.ts                     # Contratos BFF + SSR + Cron do Cloudflare Worker
│   │   ├── workerRouter.ts                      # Despacho HTTP Edge (56 endpoints: 49 + 5 SSR + 2 dinâmicas)
│   │   └── cloudOps.test.ts                     # Testes automatizados de BFF/Edge/Webhooks/Router (222/222)
│   ├── components/                              # Views e modais (incl. /familia/:token, /ceo, PWA, zero SVG novo)
│   └── App.tsx                                  # Orquestração SPA + persistência + hooks API
├── infra/
│   ├── GO_LIVE_RUNBOOK.md                       # Runbook de produção Cloudflare + Supabase (Trilha Crítica)
│   ├── scripts/                                 # guard-destino.sh e backup-verify.sh (Trilha Crítica)
│   └── supabase/                                # migrations/, checks/, seed/, tests/ (Trilha Crítica)
└── .github/workflows/carelink-ci-cd.yml         # Pipeline CI/CD (Trilha Crítica)
```
