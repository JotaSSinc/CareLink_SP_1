# AGENTS.md — CareLink SP (Constituição Canônica de Agentes · CMF v3.1.0)

> **Escopo:** Instruções operacionais obrigatórias para qualquer agente de engenharia (`Codex`, `Claude Code`, `Gemini`, IDE copilots) que atue neste repositório.

---

## 1. Boot Obrigatório (`E0` — Leia Antes de Editar Qualquer Arquivo)

> **Regra de Economia de Contexto:** Leia **`/REPO_MAP.md`** **antes de varrer o repositório** para ir direto ao dono canônico de cada camada, billing, analytics, observabilidade, LGPD e QA.

Antes de propor planos ou modificar código, execute a leitura canônica em disco nesta ordem:
0. `/REPO_MAP.md` — Mapa estrutural real (`src/`, `docs/`, `infra/`), grafo de imports críticos e donos exatos de Camadas 1/2/3.
1. `/HANDOFF.md` — Estado vivo da última fatia, métricas reais, checklist `0003_*.sql` e travas abertas.
2. `/docs/governanca/INDEX.md` — Mapa de governança e tabela Single Source of Truth.
3. `/docs/governanca/FRAMEWORK_CMF_CANONICO.md` — Cópia integral do CMF v3.1.0 (`P-1..P-8`, `C1..C20`, `E0..E9`, 7 Travas).
4. `/docs/governanca/FLUXO_AGENTES_CMF.md` — Ciclo `E0 → E6`, papéis do enxame e regras Anti-Drift.
5. `/docs/governanca/MATRIZ_REGRAS_E_CONTRATOS.md` — Rastreabilidade 1:1 (`REQ-01..REQ-11`, `A1..A18`, BFF, testes).
6. `/docs/governanca/CHECKLIST_ITERACAO_E_CORTE_CLOUD.md` — Gate de iteração (`E5`) e playbook de corte Cloud.
7. [`README.md#cadeia-de-comando-e-orquestração-cmf-v310`](README.md#cadeia-de-comando-e-orquestração-cmf-v310) — Camada J5 de orquestração (4 níveis: Você, Gemini, Check Master, AI Studio) e protocolo `ZERG [FATIA]`.
8. `/.agents/subagentes/j5/README.md` — Camada J5 de subagentes especializados (Design unslop, UX writing/a11y, component architecture, prompt master, session continuity).

### 1.1 Papéis Operacionais & Contratos J5 (8 Papéis · Subordinados ao CMF v3.1.0)

> **Regra de Subordinação e Isolamento (CMF v3.1.0 do Christian):** prevalecem **`C9`** (1 escritor por vez em disco), **`C19`** (sem enxame autônomo sem autorização explícita) e **isolamento estrito por fatia** (cada subagente atua apenas sobre a própria fatia, sem reescrever arquivos fora do escopo).

| Papel | Entrada | Saída | Escopo Permitido | Hard Stop (Trilha Crítica) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Orquestrador Master** | Diretriz do Responsável, `/HANDOFF.md` e `/AGENTS.md` | Plano de fatia vertical (`ZERG [FATIA]`) e critérios de aceite | Decomposição de escopo, priorização e roteamento em Trilha Padrão | Bloqueia qualquer mudança em Trilha Crítica ou ação externa/nuvem sem `"Autorizo Trilha Crítica"` (`C14`) |
| **2. Check Master** | Diff real em disco e saída literal do Gate `E5` | Parecer binário (`Observado` / bloqueio) com achados `S1–S4` | **Somente leitura**: auditoria de invariantes, `C6–C8`, `C12` e separação de papéis (`C15`) | Proibido editar arquivos; trava imediatamente em drift, segredo exposto, PII real ou violação de Trilha Crítica |
| **3. Executor AI Studio** | Prompt da fatia aprovada + estado verificado em disco (`E0`) | Diffs mínimos 1 arquivo por vez (`C9`), testes verdes e stdout literal do Gate `E5` | Trilha Padrão (`src/**`, `docs/**`, `.agents/subagentes/j5/**`, `README.md`, `AGENTS.md`, `HANDOFF.md`) | Nunca altera `.github/**`, `infra/**`, `worker/index.ts`, `wrangler.toml`, `package.json`, `bun.lock`, `metadata.json`, `.cmf/**`, `scripts/ci/**` |
| **4. `j5-design-unslop.md`** *(J5)* | Componente visual ou CSS com excesso decorativo/desalinhamento | Layout enxuto *Quiet Luxury + `#820AD1`*, `100dvh + pb-safe`, contraste `>= 4,5:1` | Apenas estilização/layout da própria fatia em `src/index.css` e `src/components/*` | Zero `<svg>` inline novo, zero dependência npm nova e zero alteração de regra de negócio/Trilha Crítica |
| **5. `j5-ux-writing-a11y.md`** *(J5)* | Textos, rótulos, erros ou estados acessíveis de Camadas 1–2 | Microcopy humano em 3 partes, WCAG 2.2 AA (`>= 44×44px`, `:focus-visible`, `aria-live`, `JARGON_HITS=0`) | Apenas copy e acessibilidade da própria fatia em componentes públicos | Proibido expor termos internos (`REQ-*`, `RN-09`, `CL-17`, `A4`, `A8`) ou alterar Trilha Crítica |
| **6. `j5-component-architecture.md`** *(J5)* | Componente monolítico ou regra acoplada em JSX | Funções puras SSoT em `src/lib/*`, subcomponentes coesos e tipagem estrita (`TS_ANY=0`) | Apenas refatoração modular da própria fatia em `src/lib/*` e `src/components/*` | Proibido importar Node-only/DOM em `src/server/*`, alterar contratos BFF críticos ou tocar em Trilha Crítica |
| **7. `j5-prompt-master-gemini.md`** *(J5)* | Contexto técnico, limites de cota (RPM/TPM) e objetivo da fatia | Prompt compacto (contexto primeiro → instrução curta) anti-429 e zero desperdício | Apenas estruturação de prompts e documentação J5 da própria fatia | Nunca inventa resultado (`C6–C8`), nunca reduz travas de segurança nem autoriza Trilha Crítica |
| **8. `j5-session-continuity.md`** *(J5)* | Troca de sessão, compactação ou protocolo de 3 erros | Checkpoint incremental em `/HANDOFF.md` (`C2`) preservando histórico intacto | Apenas registros de continuidade da própria fatia em `/HANDOFF.md` e `.agents/subagentes/j5/*` | Proibido apagar histórico anterior, mascarar `NÃO EXECUTADO` ou editar arquivos de Trilha Crítica |

- **Invariantes Inegociáveis Preservadas em Todas as Fatias:** **Profissional `R$ 25/mês`** (`60d` grátis, `1 trial/CPF+WhatsApp`, `R$ 0` comissão); **Clínicas/ILPIs PJ `R$ 100/mês`** (sem trial, Dia 1); **Famílias PF gratuitas** (cota `5` novos chats/24h · `A5`); projeção pública `A8` sem PII; chat blindado `A4`; `RN-09` (cuidador bloqueado em `exigeCoren`); `CL-17` (`verificado` + `>= 3` avaliações + `>= 470 bps`); carência `5d`; cancelamento em 1 clique; **sem antecedentes criminais**; 3 camadas (`JARGON_HITS=0` nas Camadas 1–2); arquitetura **Cloudflare Worker único + Supabase `sa-east-1`**.

---

## 2. Arquitetura Alvo Inegociável

- **Runtime único de produção:** **Cloudflare Worker** (SSR de `/`, `/p/:slug` e páginas hiperlocais por categoria/bairro, BFF API 100% Web Standard em `src/server/*` e Cron de Outbox/LGPD).
- **Banco de Dados & Storage:** **Supabase PostgreSQL (`sa-east-1`)** com RLS estrito (`api`/`app`) + bucket privado `evidencias` com URL assinada (`TTL <= 180s`) + PITR (`RPO <= 15m`, `RTO <= 60m`).
- **Proibições absolutas:** ❌ Firebase, ❌ VPS dedicada, ❌ n8n, ❌ Redis separado, ❌ imports Node-only (`fs`/`path`/`express`) ou client-only (`leaflet`/`window`/`document`) em `src/server/*`, ❌ segredos de servidor expostos em `VITE_*` ou em `dist/`.
- **Contratos de Ambiente (`/.env.example`):** Segredos server-side (`SUPABASE_SERVICE_ROLE_KEY`, `WHATSAPP_CLOUD_API_TOKEN`, `PAYMENT_GATEWAY_SECRET_KEY`, `PAYMENT_WEBHOOK_HMAC_SECRET`, `OUTBOX_CRON_SECRET`) permanecem exclusivamente no runtime do Worker.

---

## 3. Single Source of Truth (Dono de Cada Camada)

| Camada | Arquivo Canônico | Regra |
| :--- | :--- | :--- |
| Tipos e projeções (`A8`) | `src/types/carelink.ts` | Proibido criar tipos paralelos em UI (`SupportTicket`, `BilateralReview`, `ShiftDiaryEntry`, `SubscriptionPauseState`, `VerifiedClinicalSkillBadge`, `ChatFraudWarning`, `OnboardingPhotoValidationResult`, `DelayedSignupDecision`, `PjPrePaywallLiquidityProof`). |
| Motor de domínio & LGPD | `src/lib/carelinkRules.ts` | UI nunca duplica CPF, Coren-SP, `A4`, detector preventivo antifraude no chat, selos de habilidades clínicas de avaliações reais (`RN-09`), guia/magic-bytes de foto profissional, Delayed Sign-Up estrito, prova real de liquidez PJ pré-paywall (`R$ 100` Dia 1), Billing, avaliação bilateral duplo-cego, crédito viral `+30d`, pausa 30d ou LGPD Art. 11/18/19 (15 dias + DPO). |
| Motores Radar Vivo, Clusters Âncora, Protocolo & Ciclo | `src/lib/{careMatchEngine,shiftPassport,shiftProtocol,cycleAndOpsEngine}.ts` | CareMatch (`RN-09`/score 0–100), 4 Clusters Âncora + `/api/vitrine?cluster=&q=`, Mapa nativo Web Mercator CARTO/OSM + fallback Canvas (`SpCoverageRadar.tsx`, zero `<svg>`), Passaporte PNG + Kit A4 PNG `1200×1697` (`A8`/`CL-17`), `plantoesConcluidosRede`, Acordo + Checklist 5 perguntas pré-plantão (`RN-09`) + Roteiro 6 etapas não-clínico + anti-PEP Art. 11 (`CID-10`/`PA`/prescrição) + Modo Família Conectada (`/familia/:token`, `410 Gone`) + Diário Leve + Plano B (`5/24h`), LC 150/2015, Grade PJ 7×2 + Risco 7d + Multi-Unidade PJ (`R$ 100/unidade`), Alertas (`InAppAlertsBell.tsx`), recibos RPS/NFSe (`LC 116 · 01.05`), contestação 30d (`REQ-06`), disputa CDC 7d e `/p/:slug` (`A8`). |
| Suporte Contextual & Acessibilidade | `src/components/SupportHelpSheet.tsx` + `src/index.css` | Drawer WCAG 3.3.7 (pré-preenchido com ID anônimo, perfil, bairro e tela — sem PII de terceiros), canal oficial DPO (`jstracci.inc@gmail.com`) + prazo legal 15 dias, botão `Ajuda` no cabeçalho/rodapé, alvos `>= 44×44px` e `:focus-visible` WCAG 2.2 AA. |
| Entrypoint Cloudflare Worker & Deploy *(Trilha Crítica)* | `worker/index.ts` + `wrangler.toml` | Entrypoint oficial (`fetch` + cron `*/5 * * * *`), verificação JWT Web Crypto fail-closed e binding `ASSETS` SPA. |
| Adapter Persistência Supabase | `src/server/supabaseStore.ts` | REST/RLS com JWT do usuário (`suporte_tickets`, `avaliacoes_bilaterais`, `diario_plantao`, `lgpd_consentimentos`, `familia_links`, `plantao_alinhamentos`, `plantao_roteiros`, `plantao_checkins_voluntarios`, `plantao_cancelamentos_auditados`, `pj_unidades`, `assinatura_disputas`), `service_role` isolado em rotas server-side (`creditos_indicacao`, webhooks, cron) e URL assinada (`TTL <= 180s`). |
| Roteador HTTP Edge (BFF) | `src/server/workerRouter.ts` | Ponto único de despacho Web `Request -> Response` (**`55` endpoints Edge**: `48` em `ROUTE_ALLOWED_METHODS` + `5` rotas SSR [`/`, `/p/:slug`, `/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro`] + `2` dinâmicas [`GET /api/familia/acompanhar/:token`, `GET /api/plantao/passagem/:token`]; **`44` client-callable em `carelinkApi.ts`**). |
| Contratos BFF / SSR / Cron | `src/server/workerAdapter.ts` | Espelha toda regra crítica no servidor (100% Web Standard). |
| Webhooks, Outbox & Billing FSM | `src/server/webhooks.ts` | Idempotência, HMAC, DLQ e NFSe LC 116 `01.05`. |
| Primitivas Edge & Segurança | `src/server/security.ts` | JWT Web Crypto, magic bytes, CSP nonce (`img-src` CARTO/OSM sem wildcard em script), rate limit, anti-poluição JSON, PII scrub. |
| Requisitos (`11/11`) & Seeds | `src/data/seedData.ts` + `src/data/syntheticMassGenerator.ts` | Dados sintéticos somente (base 8 pros + gerador aleatório seeded `44` padrão / `80` stress · `18/32` PF · `12/20` PJ); proibido PII real (`C12`). |
| Manutenção Contínua (`M1–M6`) | `docs/manutencao.md` | Calendário de rotinas, severidades `S1–S4`, pós-incidente 5 dias úteis, ANPD 3 dias úteis (Res. 15/2024) e DPO (Res. 18/2024). |
| Métricas Executivas, Analytics, Hub `/ceo` & Schema 3FN | `src/lib/qualityMetrics.ts` + `src/lib/analytics.ts` + `src/lib/errorLog.ts` + `src/lib/billingJourneyEngine.ts` + `src/components/{ExecutiveHubView,ExecutiveLiquidityCockpit,PersonaMomentPanel,BillingCenterCard,ErrorBoundary,TechPersonasPanel}.tsx` | Single Source of Truth dos gráficos CSS (**`611/611`**), telemetria LGPD-safe (`analytics.ts` · 10 eventos sem PII), observabilidade anônima (`errorLog.ts` · ring buffer 50, dedup 30s, export JSON sem PII + painel em `/engenharia`), `ErrorBoundary` por rota com `resetKey`, `CORE_3FN_SCHEMA_TABLES_SPEC` (**9 tabelas 3FN**), `CORE_3FN_INDEXES_SPEC` (**13 índices**: FK B-Tree, compostos e parciais `waiting`/`past_due`), `EVIDENCE_RETENTION_CONTRACT` (`30d/7d/0d`, bucket privado `evidencias`, SQL em `NÃO EXECUTADO`), Hub Executivo (`/ceo` em `#FAF9FC`, seletor `7d|30d|90d`, funil reativo e decisões pendentes). |
| CMF Studio · Deck B2B & Portal `/docs` *(Camada 3 isolada)* | `docs/apresentacao-ceo.html` + `src/components/DocsPortalView.tsx` | Prova de valor comercial B2B **JSSINC × Christian**: Deck standalone de **12 slides** (`apresentacao-ceo.html`) + Deck CMF Studio de **10 slides** (`apresentacao-cmf-studio.html`) + Portal `/docs` (`611/611`). Zero vazamento CMF/AI-DLC para Camadas 1–2; Cutover Cloud (Supabase Pro remoto, `pgTAP`, Worker produção, webhooks reais Asaas/WhatsApp, flip `noindex` em `index.html`, operação real e Git remoto) = **`NÃO EXECUTADO`**. |
| Suites de Verificação | `src/lib/qaSuite.ts` + `src/server/cloudOps.test.ts` | Toda regra alterada exige teste determinístico co-evoluído (**`375/375` + `236/236` = `611/611`**; casa canônica em `src/lib/qaSuite.ts`, sem pasta `src/tests/`). |

---

## 4. Fronteira de Trilhas e Travas

- **Trilha Padrão (`src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md`):** Execução contínua em fatias verticais (`E0 → E6`) com validação completa antes de reportar conclusão.
- **Trilha Crítica (TRAVADA por padrão):** `.github/**`, `worker/index.ts`, `wrangler.toml`, `infra/supabase/migrations/**`, `infra/scripts/**`, `metadata.json`, `package.json`, `.cmf/**`, `scripts/**` e ações em nuvem externa (Cloudflare/Supabase). Exige o comando explícito **`"Autorizo Trilha Crítica"`**.

---

## 5. Identidade Visual & Interface do Cliente

- Seguir o padrão editorial **"Lavanda Acolhedora" / `#FAF9FC` Boardroom** (Camadas 1–2 serenas em `#faf8ff` / `#785daa` / `#2f2640` e Hub `/ceo` limpo em `#FAF9FC` com cards brancos `rounded-2xl`).
- Proibido exibir jargão técnico, tags de QA/requisitos (`REQ-*`, `A4`), métricas de simulação ou links de operação/cockpit/Hub na Home aberta (`WelcomeGateView.tsx` — Camada 1). O acesso à Camada 3 ocorre exclusivamente pelos links discretos na base da aba **Conta** pós-login (**`Hub Executivo (CEO)`**, **`Ambiente Técnico · QA & Simulação`**, **`Documentação Técnica (/docs)`**) ou pelas rotas `/ceo`, `/admin`, `/dev` e `/engenharia`.

---

## 6. Gate Obrigatório de Verificação (`E5` — Após a Última Edição)

```bash
npx tsc --noEmit \
&& npx tsx -e "import { runQaSuite } from './src/lib/qaSuite.ts'; const res = runQaSuite(); const failed = res.filter(r => !r.passou); console.log('QA_TOTAL=' + res.length + ' PASS=' + (res.length - failed.length) + ' FAIL=' + failed.length); if (failed.length) { process.exit(1); }" \
&& npx tsx src/server/cloudOps.test.ts \
&& ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build \
&& echo "SERVER_SECRETS_IN_BUNDLE=$(grep -rnE 'SERVICE_ROLE|SUPABASE_SERVICE|PAYMENT_GATEWAY_SECRET_KEY|PAYMENT_WEBHOOK_HMAC_SECRET|WHATSAPP_CLOUD_API_TOKEN|OUTBOX_CRON_SECRET|ASAAS_API_KEY|WHATSAPP_TOKEN' dist/ | wc -l)"
```

- **Regra Zero-Bluff (`C6–C8`):** Nunca relate métrica antiga após editar arquivo. Qualquer integração sem runtime conectado (Supabase remoto, Cloudflare Worker em nuvem, webhooks reais, Git) deve ser marcada explicitamente como **`NÃO EXECUTADO`**.
