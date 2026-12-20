# HANDOFF — CareLink SP (CMF v3.1.0)

- **Atualizado em:** `2026-12-20` (Fatia 37 — Fatias 35 → 36 → 37 concluídas em Trilha Padrão · **`411/411` testes verdes: `264/264` QA + `147/147` CloudOps, `FAIL=0`**)
- **Responsável:** `J. Strass` (`[EMAIL_REDACTADO]`)
- **Applet ID:** `e0939842-c6b4-40a7-9f1d-a530969e965f`
- **Etapa atual:** `E6` (Fatia 37 concluída; **`11/11` requisitos em `'detalhado'`** · **`411/411` testes determinísticos verdes: `264/264` QA + `147/147` CloudOps, `FAIL=0`**)
- **Trilha ativa:** **`Padrão` SOMENTE** (`src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md`). Todos os arquivos de **`Trilha Crítica`** (`.github/**`, `infra/**`, `metadata.json`, `worker/index.ts`, `wrangler.toml`, `package.json`, `.cmf/**`, `scripts/**`) permaneceram **TRAVADOS e intocados** nesta entrega (Fatias 35–37).
- **Arquitetura alvo (inegociável):** Cloudflare Worker único (SSR + BFF + Cron · runtime 100% Web Standard em `src/server/*`) + Supabase PostgreSQL (`sa-east-1`, schemas `api`/`app` com RLS + bucket privado `evidencias` `TTL <= 180s`). Sem Firebase, sem VPS dedicada, sem n8n e sem Redis separado (`infra/GO_LIVE_RUNBOOK.md`).

---

## 0. Boot Obrigatório (`E0`) — Mapa de Governança

Todo agente ou nova instância DEVE ler antes de editar qualquer arquivo:
0. `/AGENTS.md` (constituição canônica de entrada na raiz para qualquer agente)
1. `/HANDOFF.md` (este arquivo — estado vivo, métricas reais e checklist de Trilha Crítica)
2. `/docs/governanca/INDEX.md` (Single Source of Truth, mapa de pastas e Trilha Padrão vs. Crítica)
3. `/docs/governanca/FRAMEWORK_CMF_CANONICO.md` (cópia integral offline do CMF v3.1.0 para consulta de todos os agentes)
4. `/docs/governanca/FLUXO_AGENTES_CMF.md` (máquina `E0 → E6`, papéis dos 6 agentes e protocolo Anti-Drift)
5. `/docs/governanca/MATRIZ_REGRAS_E_CONTRATOS.md` (rastreabilidade `REQ-01..REQ-11`, `A1..A18`, BFF e testes)
6. `/docs/governanca/CHECKLIST_ITERACAO_E_CORTE_CLOUD.md` (gates obrigatórios e playbook ordenado de cutover)

---

## 1. Histórico Consolidado do Escopo (`11/11` em `detalhado`)

### Base Consolidada (`Fatias 1–34`)
- **Fatias 1–4 (`REQ-01`..`REQ-11`):** regras de domínio (`carelinkRules.ts`), contestação `REQ-06`, escalonamento `S2`, unicidade trial/documento (`1 trial/CPF+WhatsApp`), carência `5d`, cancelamento 1 clique, NFSe LC 116 `01.05`, retenção LGPD (`30d/7d/0d`) e paridade BFF (`workerAdapter.ts`).
- **Fatias 5–16:** Vitrine limpa, Chat blindado `A4`, roteador HTTP Edge (`workerRouter.ts`), propostas estruturadas e contrapropostas, CareMatch algorítmico (`14d` boost), flywheel `?ref=` e vídeo oficial `16:9`.
- **Fatias 17–26:** Arquitetura estrita de **3 Camadas** (`JARGON_HITS=0` nas Camadas 1–2), portal `/docs` + `apresentacao-ceo.html`, JWT Web Crypto fail-closed + `supabaseStore.ts`, `carelinkApi.ts`, Passaporte PNG `1080×1350` (HTML5 Canvas), confirmação mútua de plantão (`plantoesConcluidosRede`), listas/lote PJ, página pública `/p/:slug` (`A8`) e resiliência mobile 3G/4G.
- **Fatias 27–32 (`374/374`):** Welcome Gate 3 personas, 4 gráficos executivos em CSS puro (`qualityMetrics.ts`, zero `<svg>`), validação *magic bytes* / PDF ativo no browser, `executeWithOptimisticRollback` em `carelinkApi.ts`, `docs/manutencao.md` (`M1–M6`), Central de Alertas In-App (`InAppAlertsBell.tsx`), Grade Semanal PJ `7×2` e checklist de passagem de plantão.
- **Fatias S1 → 33A → 33B → 34 (`391/391` no ciclo anterior):**
  - **S1 (`ACH-01` + ANPD/DPO):** remoção de e-mail pessoal real em claro (`[EMAIL_REDACTADO]`, `EMAIL_LEAK_HITS=0`), distinção explícita de prazos LGPD (`3 dias úteis` ANPD Res. CD/ANPD 15/2024 vs. `5 dias úteis` pós-incidente interno CMF M2), canal do Encarregado (DPO · Res. CD/ANPD 18/2024) e aviso de minimização de dados sensíveis de saúde (Art. 11 LGPD).
  - **33A (Mapa Real SP & Grande ABC sem Dependência Externa):** `SpCoverageRadar.tsx` implementado com **motor nativo Web Mercator Tile Engine (zero dependência `leaflet` em `package.json`, zero `<svg>`)**, carregando tiles reais **CARTO Positron** com fallback **OpenStreetMap** e fallback offline HTML5 Canvas, respeitando `A8` (apenas centroides macro-regionais `<= 4` casas decimais, zero GPS/CEP residencial), controles `+`/`-` (`>= 44×44px`), arraste e atribuição `© OpenStreetMap · © CARTO`. `src/server/security.ts` libera estritamente `https://*.basemaps.cartocdn.com` e `https://*.tile.openstreetmap.org` em `img-src` sem abrir wildcard em `script-src`.
  - **33B (LC 150/2015, Reagendamento 1 Toque, Funil Lote PJ & Economia):** guardrail educativo **LC 150/2015** (`> 2 dias/semana` para Família PF), botão **Agendar novamente** (preservando `RN-09` e cota PF `5/24h`), barra de andamento de lote PJ monotônica e card de economia mensal `R$ 0` comissão.

### Novas Entregas em Trilha Padrão (`Fatias 35 → 36 → 37` · **`411/411`**)
- **Fatia 35 — SEO Programático Hiperlocal SSR, Suporte Contextual (WCAG 3.3.7) & Acessibilidade WCAG 2.2 AA:**
  - **SSR Edge (`src/server/workerAdapter.ts`, `src/server/workerRouter.ts`):** adicionados `handleProgrammaticCategoryAreaSsrRequest` (`/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro`) e `handleHomeVitrineSsrRequest` (`GET /` com `Accept: text/html` ou `?ssr=1`), com projeção `A8` estrita (zero CPF/WhatsApp/Coren literal), CSP nonce (`'strict-dynamic'`) e meta/OG sem jargão técnico.
  - **Suporte Contextual (`src/components/SupportHelpSheet.tsx`, `src/App.tsx`, `src/server/workerAdapter.ts`, `src/server/workerRouter.ts`, `src/server/supabaseStore.ts`, `src/lib/carelinkApi.ts`):** drawer acessível (`>= 44×44px`) com contexto pré-preenchido (papel, região, tela — WCAG 3.3.7, zero PII de terceiros), rota `POST /api/suporte/ticket` com persistência escopada por JWT (`createSupportTicketScoped`) e botão `Ajuda` no rodapé público.
  - **WCAG 2.2 AA (`src/index.css`):** anel `:focus-visible` de alto contraste (`2.5px solid #820ad1`), reforço de contraste em rótulos (`#27272e`) e prevenção de overflow horizontal em reflow.
  - **Testes:** `QA-255..QA-257` + `R-136a..R-136d`.
- **Fatia 36 — Confiança Bilateral Duplo-Cego, Diário Leve de Plantão (LGPD Art. 11), Crédito Viral `+30d` & Retenção:**
  - **Avaliação Bilateral Duplo-Cego (`src/types/carelink.ts`, `src/lib/carelinkRules.ts`, `src/components/ChatView.tsx`, `workerAdapter.ts`, `workerRouter.ts`, `supabaseStore.ts`, `carelinkApi.ts`):** profissional avalia o contratante (`clareza`, `pontualidade`, `segurancaAmbiente`, tags objetivas) sob filtro `A4`, oculta até envio mútuo ou expiração da janela de 7 dias (`resolveBilateralReviewVisibility`), rota `POST /api/avaliacao/bilateral` + `submitBilateralReviewScoped`.
  - **Diário Leve de Plantão (`src/lib/shiftProtocol.ts`, `src/components/ChatView.tsx`, BFF & `supabaseStore.ts`):** check-in e resumo operacional pós-aceite com bloqueio determinístico de CPF/telefone e registros clínicos/prontuários/CID (LGPD Art. 11), rota `POST /api/plantao/diario` + `createShiftDiaryEntryScoped`.
  - **Crédito Viral `+30 dias` Antifraude (`src/lib/carelinkRules.ts`, BFF & `supabaseStore.ts`):** `evaluateVerifiedReferralCredit` concede `+30 dias` na 1ª verificação do indicado bloqueando autoindicação (`403`), indicado não verificado (`422`), duplicidade (`409`) e fraude pós-anonimização (`historicalIdentityHashes`), rota `POST /api/indicacao/credito-verificado` + `recordReferralCreditServerSide` (`service_role`).
  - **Cadência Trial 60d & Pausa Voluntária 30d (`src/lib/cycleAndOpsEngine.ts`, `src/components/ProfileOnboardingView.tsx`, BFF):** lembretes humanos nos marcos `Dia 3 / 14 / 45 / 55` no sino `InAppAlertsBell`; Passo 1 do onboarding com indicador real de demanda regional do polo e guia claro de foto; botão voluntário **"Pausar por 30 dias"** (`mode: 'pause_30d'` em `POST /api/assinatura/ciclo`) sempre lado a lado com **"Cancelar recorrência em 1 clique"** preservado.
  - **Testes:** `QA-258..QA-262` + `R-137a..R-137e`.
- **Fatia 37 — Retenção (`CURR`), Cockpit Executivo Camada 3 (`/admin`), Guardrails A/B & Zero-Drift (`411/411`):**
  - **Motor Retenção & Cockpit (`src/lib/qualityMetrics.ts`):** `classifyUserRetentionSegment` (`novo | ativo_semanal | em_risco_7d | inativo | reativado`), `computeCurrMetrics` (zero `NaN`), `buildExecutiveLiquidityCockpit` (razão oferta:demanda nos 10 polos, mediana de resposta, funil Trial 60d → Pago, `CURR`, Unit Economics simulados preservando Pro `R$ 25/mês`, PJ `R$ 100/mês`, `R$ 0` comissão e Guardrails A/B com trava automática em risco de denúncias/churn/kill switch), com selo obrigatório **`Simulação / Sessão Local (Cloud/Prod: NÃO EXECUTADO)`**.
  - **Camada 3 Isolada (`src/components/ExecutiveLiquidityCockpit.tsx`, `src/components/ExecutiveChartsSection.tsx`, `src/components/OperationsView.tsx`):** painel em HTML/CSS puro (zero `<svg>`), restrito à Camada 3 (`/admin`), com eixo horizontal unificado nos 11 marcos de maturidade (`Fatias 17–37`).
  - **Portabilidade Worker & Testes (`src/lib/qaSuite.ts`, `src/server/cloudOps.test.ts`):** `QA-219`/`QA-226` sincronizados (`CLOUDOPS_TOTAL_COUNT = 147`), `QA-263..QA-264` e `R-138a` (prova automatizada de zero imports Node-only/`fs`/`path`/`express`/`leaflet`/`window`/`document` em `src/server/{security,webhooks,supabaseStore,workerAdapter,workerRouter}.ts` + paridade exata das `34` rotas em `ROUTE_ALLOWED_METHODS` + `5` rotas SSR = `39` rotas HTTP Edge; `28` client-callable em `carelinkApi.ts`).

---

## 2. Checklist de Trilha Crítica Futura (Plug-and-Play Go-Live · NÃO EDITADO AGORA)

> Os arquivos abaixo pertencem à **Trilha Crítica** e permaneceram **TRAVADOS** nas Fatias 35–37. Executar somente após autorização explícita **`"Autorizo Trilha Crítica"`**:

### 2.1 Migration Futura `infra/supabase/migrations/0003_fatias_35_36_37.sql`
1. **Tabela `app.suporte_tickets`** (`id uuid pk`, `autor_id uuid not null`, `role text not null`, `categoria text not null`, `regiao_label text`, `contexto_tela text`, `resumo text not null`, `criado_em timestamptz default now()`):
   - **RLS:** `ENABLE ROW LEVEL SECURITY`; `INSERT` somente `auth.uid() = autor_id`; `SELECT` somente `auth.uid() = autor_id` ou papel admin isolado; índice em `(autor_id, criado_em desc)`.
2. **Tabela `app.avaliacoes_bilaterais`** (`id uuid pk`, `conversa_id uuid not null`, `profissional_id uuid not null`, `contratante_id uuid not null`, `clareza smallint check (clareza between 1 and 5)`, `pontualidade smallint check (pontualidade between 1 and 5)`, `seguranca_ambiente smallint check (seguranca_ambiente between 1 and 5)`, `tags text[] default '{}'`, `comentario text`, `oculta_duplo_cego boolean not null default true`, `janela_expira_em timestamptz not null`, `criado_em timestamptz default now()`, `UNIQUE (conversa_id, profissional_id)`):
   - **RLS:** `INSERT` restrito ao profissional participante da conversa; `SELECT` (ou view `api.v_avaliacoes_bilaterais` com `security_invoker = true`) só revela o registro quando houver avaliação recíproca na mesma conversa ou `now() >= janela_expira_em`.
3. **Tabela `app.diario_plantao`** (`id uuid pk`, `conversa_id uuid not null`, `autor_id uuid not null`, `tipo text not null check (tipo in ('checkin','resumo'))`, `itens_verificados text[] default '{}'`, `resumo_estruturado text not null`, `criado_em timestamptz default now()`):
   - **RLS:** `INSERT` e `SELECT` restritos aos dois participantes da conversa; índice em `(conversa_id, criado_em desc)`.
4. **Tabela `app.creditos_indicacao`** (`id uuid pk`, `indicador_id uuid not null`, `indicado_id uuid not null`, `chave_idempotencia text unique not null`, `dias_credito smallint not null check (dias_credito = 30)`, `criado_em timestamptz default now()`, `CHECK (indicador_id <> indicado_id)`):
   - **RLS:** bloqueado para escrita client-side (`anon`/`authenticated`); escrita exclusivamente server-side via `service_role` após validação antifraude (`cpf_hash`/`whatsapp_hash` distintos + checagem de histórico pós-anonimização).
5. **Alteração em `app.perfis_profissionais`:** adicionar coluna `pausa_ate timestamptz null` (pausa voluntária 30d; não altera nem oculta o fluxo de cancelamento em 1 clique).

### 2.2 Ajustes Futuros em Arquivos de Trilha Crítica Travados
- **`worker/index.ts`:** encaminhar `GET /cuidador-idosos/:bairro`, `GET /tecnico-enfermagem/:bairro`, `GET /enfermeiro/:bairro` e `GET /` (quando `Accept: text/html` ou `?ssr=1` sem asset estático) para `dispatchWorkerHttpRequest` antes do fallback `env.ASSETS.fetch(request)`.
- **`.github/workflows/carelink-ci-cd.yml` (delta pendente):** metas atualmente em `254/254` (QA) e `137/137` (CloudOps) -> atualizar para **`264/264`** e **`147/147`** (`411/411`).
- **`infra/GO_LIVE_RUNBOOK.md` (delta pendente):** contagens atualmente em `254/254`, `137/137`, `391/391` -> atualizar para **`264/264`**, **`147/147`**, **`411/411`** e adicionar `0003_fatias_35_36_37.sql` ao passo de migrations.
- **Nota sobre `package.json`:** permanece **intocado** (sem `leaflet` npm); `SpCoverageRadar.tsx` renderiza tiles reais CARTO Positron / OSM via Web Mercator nativo + fallback HTML5 Canvas com bundle mais enxuto e zero `<svg>`.

---

## 3. Estado de Verificação (`Gate E5`) & Pendências Externas

- **Verificado localmente (após a última edição — Fatia 37):**
  - `npx tsc --noEmit`: **`0 erros`**
  - `qaSuite.ts`: **`264/264` (`FAIL=0`)**
  - `cloudOps.test.ts`: **`147/147` (`FAIL=0`)**
  - Total combinado: **`411/411` (`FAIL=0`)**
  - Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`): **aprovado**
  - Auditorias de higiene: `SERVER_SECRETS_IN_BUNDLE=0` (`dist/` e `docs/`), `JARGON_HITS=0` nas Camadas 1–2, `NEW_VISUALS_SVG_MERMAID=0`, `TS_ANY=0`, `EMAIL_LEAK_HITS=0`, `LOCAL_ROOT=200`.
- **Artefatos CMF v3.1.0 opcionais ainda ausentes em disco:** `.cmf/trilhas.yml`, `scripts/ci/classificar.mjs`, `scripts/publicacao/autorizacao.mjs`, `docs/tarefas/`, `REVIEW.md` e `docs/adr/`.
- **NÃO EXECUTADO (sem runtime/git remoto conectado):** `git` local / `git push` remoto no GitHub, execução remota do GitHub Actions em `JotaSSInc/CareLink_SP_1`, verificação ao vivo em `jotassinc.github.io/CareLink_SP_1/docs/apresentacao-ceo.html`, `wrangler deploy` / Cloudflare Worker remoto, Supabase PostgreSQL remoto (`sa-east-1`), migrations `0001/0002/0003` e `pgTAP` (`0001_matriz_acesso.test.sql`), webhooks reais Asaas/Meta, emissão NFSe real, OTP WhatsApp e QA visual em aparelho físico.
- **Pendências Humanas de Go-Live (`D1–D5`):** `D1` Migração p/ repo privado + Docker/Supabase CLI | `D2` Gateway PIX/cartão + WhatsApp Cloud API | `D3` Critério editorial Cuidador vs. Coren-SP | `D4` Revisão jurídica Termos/LGPD + canal institucional definitivo DPO + marca INPI | `D5` Provisionamento Cloudflare + Supabase Pro SP + Secrets + DNS/TLS/Turnstile + RPO/RTO.
