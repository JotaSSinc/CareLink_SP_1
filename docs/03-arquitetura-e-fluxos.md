# 03 — Arquitetura, Fluxos e Pontos de Acoplamento (CareLink SP)

> **Arquitetura alvo (definida em `AGENTS.md` e `infra/GO_LIVE_RUNBOOK.md`):** runtime único em **Cloudflare Worker** (SSR de `/p/:slug`, BFF API em `src/server/*` e Cron de Outbox/LGPD) + **Supabase PostgreSQL (`sa-east-1`)** com RLS e bucket privado `evidencias`. Sem Firebase, sem VPS dedicada, sem n8n e sem Redis separado.

---

## 1. Visão Geral das 3 Camadas Separadas (Fatia 17+)

```text
┌──────────────────────────────────────────────────────────────────────┐
│  CAMADA 1 · Pública e Onboarding (/ , /sou-enfermeiro)               │
│  • DirectoryView + SpCoverageRadar (10 polos) + CareMatchPanel       │
│  • NurseLandingView + EconomyCalculatorCard + ExplainerVideoModal    │
│  • Zero menção a QA, kill switches, agentes, simuladores ou REQ-*    │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│  CAMADA 2 · Área do Usuário (Operação do Produto)                    │
│  • Header contextual: Minha Clínica (PJ) | Meu Perfil | Criar perfil │
│  • ProfileOnboardingView (onboarding ~30s, turnos, Passaporte PNG)   │
│  • ChatView (A4, propostas, ShiftProtocolSheet Acordo + Plano B)     │
│  • ProfileDrawer (card público A8 + ShiftPassportModal PNG 1080×1350)│
└───────────────────────────────┬──────────────────────────────────────┘
                                │ (Link único discreto no rodapé ou
                                │  rotas /admin, /dev, /engenharia)
┌───────────────────────────────▼──────────────────────────────────────┐
│  CAMADA 3 · Ambiente Técnico · QA & Simulação (Isolada)              │
│  • Sem header/footer/nav públicos + banner obrigatório de aviso      │
│  • Abas: Operação & QA | Simulador SaaS | Personas & Estados         │
│  • OperationsView + SimulatorView + TechPersonasPanel (lazy chunks)  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Estrutura de Módulos do Repositório

### Frontend (`src/`)
| Arquivo / Módulo | Responsabilidade Única |
| :--- | :--- |
| `src/App.tsx` | Orquestrador de estado global, roteamento client-side (`/`, `/sou-enfermeiro`, `/admin`, `/dev`, `/engenharia`, query params `?ref=`, `?video=1`), persistência em sandbox local (`localStorage`) e renderização isolada das 3 camadas. |
| `src/types/carelink.ts` | Contratos TypeScript canônicos e projeção pública `PublicProfessionalCard` (`A8`). |
| `src/lib/carelinkRules.ts` | Motor puro de domínio: validações (CPF/CNPJ/WhatsApp/Coren), `A4`, `A5`, `A8`, `RN-09`, `CL-17`, Match 14d, Onboarding ~30s, Billing, Carência, NFSe, LGPD, indicação `?ref=` e vídeo oficial. |
| `src/lib/careMatchEngine.ts` | Motor determinístico do **CareMatch Engine** (cenários 1-toque, parser de texto curto → chips, exclusão matemática `RN-09`, score explicável `0..100`) e métricas filtradas do **Mapa Esquemático SP & ABC (10 polos)** (`RADAR_POLE_GEO_COORDS`, `computeFilteredSpRadarMetrics`). |
| `src/lib/shiftPassport.ts` | Sanitizador `A8` + trava `CL-17` para o **Passaporte CareLink (Canvas 1080×1350 PNG)** (incl. `plantoesConcluidosRede` sem valores monetários) e **Calculadora de Economia Anual ("Zero Comissão")**. |
| `src/lib/shiftProtocol.ts` | Motor do **Protocolo de Acordo de Plantão**, **Checklist de Passagem de Plantão** (`validateAndBuildHandoffChecklist`, `RN-09`, minimização LGPD, bloqueio pré-envio de CPF/telefone/`A4`) e **Plano B de Contingência** (`5/24h`). |
| `src/lib/cycleAndOpsEngine.ts` | Motor operacional e de ciclo: confirmação mútua de plantão (`REQ-06`) + contador `plantoesConcluidosRede`, Central de Alertas In-App (`buildInAppAlertsFeed`), Grade Semanal PJ 7×2 (`buildPjWeeklyCoverageGrid`), Listas & Lote PJ (`RN-09`/`A4`/`A8`), URL dinâmica `/p/:slug`, banners humanos e rascunhos LGPD-safe. |
| `src/lib/qualityMetrics.ts` | Single Source of Truth de métricas executivas (`411/411`), saúde por pilar (`D1–D5` transparente), liquidez regional e mix sintético para gráficos CSS puros sem drift entre `/admin` e `/docs`. |
| `src/data/seedData.ts` | Catálogos (`MACRO_ZONES`, `AREAS_CATALOG`, `SPECIALTIES_CATALOG`), requisitos (`11/11`), controles de segurança e dados sintéticos de demonstração (`C12`). |
| `src/components/WelcomeGateView.tsx` | Porta de entrada progressiva em 3 cartões táteis (`>= 48px`: Família PF, Clínica PJ, Profissional), exibida sempre ao abrir/reiniciar `/` sem bloquear links diretos e acessível pelo logo **CareLink SP** ou **`← Início · Trocar perfil`** de qualquer tela. |
| `src/components/BrandLogo.tsx` | Identidade visual oficial (`BrandLogoMark` / `BrandWordmark`) aplicada em cabeçalhos, modais, `/p/:slug`, Passaporte PNG e portais `/docs`. |
| `src/components/DirectoryView.tsx` | Vitrine pública, seletor de jornada na primeira dobra, **CareMatchPanel**, **SpCoverageRadar (10 polos)**, **PjRosterBatchPanel**, score explicável nos cards, favoritos PJ 24h, comparador `A8`, skeletons sem salto e player `16:9`. |
| `src/components/PjRosterBatchPanel.tsx` | Operação PJ: **Grade semanal de cobertura (`Seg–Dom × Diurno/Noturno`)** com abertura de lacuna pré-preenchida, Listas de Escala Rápida, Disparo de Convite Estruturado em Lote (`RN-09`/`A4`/`A8`) e mini-painel de status das respostas ao vivo. |
| `src/components/PublicSlugProfileView.tsx` | Página pública standalone `/p/:slug` (e `?p=slug` / `#/p/:slug`) otimizada para WhatsApp/Passaporte, com `BrandLogoMark`, selo `CL-17` condicional, contador `plantoesConcluidosRede`, avaliações reais e blindagem `A8`. |
| `src/components/InAppAlertsBell.tsx` | Sino discreto de alertas in-app na Camada 2 (zero jargão/zero PII, alvo `>= 44×44px`, leitura persistida em `localStorage`). |
| `src/components/AccountStatusBanner.tsx` | Banners humanos sem jargão técnico para os 6 estados de assinatura (Trial 60d, Fim de trial, Carência 5d, Pausada, Cancelamento 1 clique e Cota PF `5/24h`). |
| `src/components/NetworkResilienceBar.tsx` | Barra amigável de resiliência 3G/4G com detecção offline e botão **Tentar novamente** (`>= 44px`). |
| `src/components/SpCoverageRadar.tsx` | Mapa geográfico esquemático interativo em HTML/CSS + HTML5 Canvas (zero `<svg>`) dos **10 polos SP & Grande ABC** com filtros cruzados (`RN-09`), pins clicáveis ao vivo, painel Match `A8`, vizinhos em polos `0` e acesso rápido a `Campinas`/`Baixada Santista`. |
| `src/components/CareMatchPanel.tsx` | Painel interativo de cenários em 1 toque (incl. `"Urgência hoje (próx. 6h) · ≤ 15 min"`), entrada de texto curto, chips editáveis e aviso clínico humano (`RN-09`). |
| `src/components/ShiftPassportModal.tsx` | Modal de visualização e exportação PNG (`1080×1350` via HTML5 Canvas, zero SVG) e cópia WhatsApp do Passaporte CareLink. |
| `src/components/EconomyCalculatorCard.tsx` | Calculadora interativa de economia anual ("Zero Comissão") com sliders, taxa ilustrativa editável e aviso transparente. |
| `src/components/ShiftProtocolSheet.tsx` | Sheet de duas abas no chat: **Acordo de Plantão** (checklist protegido LGPD/RN-09 + **Checklist simples de rotina/passagem** pós-aceite) e **Plano B** (reservas imediatas respeitando cota PF `5/24h` e favoritos PJ). |
| `src/components/NurseLandingView.tsx` | Landing de conversão `/sou-enfermeiro` com prova de confiança acima da dobra, `EconomyCalculatorCard`, player `16:9`, compartilhamento WhatsApp e CTA fixo mobile. |
| `src/components/ExplainerVideoModal.tsx` | Modal do vídeo oficial `16:9` (com fallback storyboard `9:16` caso não haja URL de vídeo) e compartilhamento `?video=1&ref=`. *(Sem aba/prompt interno.)* |
| `src/components/ProfileDrawer.tsx` | Gaveta pública do profissional (`A8`) com reputação, tags de elogio, gatilho para `/p/:slug`, **Passaporte CareLink (PNG)** e atribuição de compartilhamento (`onTrackShare`). |
| `src/components/ProfileOnboardingView.tsx` | Cadastro progressivo (~30s) com rascunho automático LGPD-safe, edição segura de perfil/conta PJ, presets 1-toque, `AccountStatusBanner`, `EconomyCalculatorCard`, Passaporte PNG e preview ao vivo LGPD. |
| `src/components/ChatView.tsx` | Chat blindado (`A4`), cota PF (`5/24h`), rascunho automático por conversa, envio otimista, propostas estruturadas, **Acordo**, **Confirmar Plantão Realizado + Avaliação Rápida**, **Plano B** e denúncias. |
| `src/components/CheckoutModal.tsx` | Checkout em bottom-sheet para assinatura fixa (`R$ 25` Pro / `R$ 100` PJ) e exibição/cópia do protocolo RPS/NFSe. |
| `src/components/ExecutiveChartsSection.tsx` | Gráficos executivos 100% HTML/CSS puros (Evolução de Fatias, Saúde por Pilar, Radar SP/ABC e Mix/MRR Sintético) sem `<svg>` e compartilhados entre `/admin` e `/docs`. |
| `src/components/OperationsView.tsx` | Console interno: Kill Switches, Gráficos Executivos CSS & Auditoria QA (**`264/264`**, colapsada em accordion), Fila Coren, Denúncias, LGPD, Outbox e matriz `REQ & A1–A18`. *(Chunk lazy)* |
| `src/components/SimulatorView.tsx` | Simulador financeiro SaaS (receita PJ + Pro, break-even de infraestrutura). *(Chunk lazy)* |
| `src/components/TechPersonasPanel.tsx` | Troca rápida de personas (`Empresa PJ`, `Família PF`, `Pro ativa`, `Pro expirada`), status de assinatura, sessão demo, inadimplência PJ e avanço de carência (`+6 dias`). *(Chunk lazy)* |
| `src/components/ErrorBoundary.tsx` | Barreira de erro global para evitar tela branca em falhas inesperadas de renderização. |
| `src/components/Avatar.tsx` | Renderização resiliente de avatares com fallback tipográfico. |
| `src/components/marketing/CareLinkMotionCarousel.tsx` | Carrossel editorial animado respeitando `prefers-reduced-motion`. |
| `src/lib/carelinkApi.ts` | Adapter tipado do frontend (`VITE_DATA_MODE='sandbox'|'api'`) cobrindo as **28 rotas client-callable**, mensagens humanas `0/4xx/5xx` e `executeWithOptimisticRollback`. |

### Camada de Servidor / BFF Alvo (`worker/` e `src/server/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `worker/index.ts` | Entrypoint Cloudflare Worker (`fetch` + `scheduled` cron) com verificação JWT Web Crypto fail-closed e detecção automática Supabase vs. memória. |
| `src/server/supabaseStore.ts` | Adapter nativo `fetch` para Supabase REST/RLS (repassa JWT do usuário), operações server-only (`service_role`) e URLs assinadas (`TTL <= 180s`) do bucket `evidencias`. |
| `src/server/workerRouter.ts` | Roteador HTTP Web Standard (`dispatchWorkerHttpRequest`): CORS, `OPTIONS`, `405 Allow`, `/p/:slug` SSR, todos os endpoints `/api/*`, `/webhooks/*`, `/api/cron/outbox` e telemetria sem PII. |
| `src/server/workerAdapter.ts` | Handlers BFF com paridade completa das regras de domínio, SSR OG/CSP com nonce, cache de borda e validação server-side de preços/cotas/RBAC. |
| `src/server/webhooks.ts` | Processamento idempotente de webhooks de pagamento e WhatsApp, FSM de assinatura, fila Outbox/DLQ, circuit breaker e payload NFSe. |
| `src/server/security.ts` | Primitivas de segurança: JWT Supabase Web Crypto (`HS256`/`RS256` JWKS) + `ADMIN_EMAIL_ALLOWLIST`, HMAC em tempo constante, anti-replay, magic bytes de upload, CSP nonce, rate limit deslizante, anti-poluição JSON, redação de PII em logs e `isDemoResetAllowed`. |
| `src/server/cloudOps.test.ts` | Suíte automatizada com **147 asserções** validando roteador, BFF, JWT Web Crypto, SupabaseStore, webhooks, segurança e invariantes Edge. |

### Infraestrutura SQL & CI (`infra/` e `.github/`)
- `infra/supabase/migrations/0001_carelink_sp_init.sql` — Schema base.
- `infra/supabase/migrations/0002_carelink_edicao3_unified.sql` — Schema unificado Edição 3 (com RLS e funções `SECURITY DEFINER` com `SET search_path = ''`).
- `infra/supabase/seed/0001_catalogos_edicao3.sql` — Catálogos oficiais.
- `infra/supabase/checks/tabela_aberta.sql` — Invariantes de auditoria de exposição/RLS.
- `infra/supabase/tests/0001_matriz_acesso.test.sql` — Testes `pgTAP` de matriz de acesso.
- `infra/scripts/backup-verify.sh` e `infra/scripts/guard-destino.sh` — Scripts operacionais de verificação e proteção de destino.
- `.github/workflows/carelink-ci-cd.yml` — Pipeline de CI/CD (alinhado na Fatia 19; execução remota pendente de push no GitHub).

---

## 3. Gerenciamento de Estado e Persistência Atual

- Hoje o app opera como **SPA client-side** com estado centralizado em `src/App.tsx`.
- Persistência em sandbox local usa `localStorage` sob a chave **`carelink_sp_state_v2`** (com leitura de migração para `carelink_sp_state_v1`).
- Em produção, o reset de dados demo é travado pelas variáveis `ALLOW_DEMO_RESET="false"` e `VITE_ALLOW_DEMO_RESET="false"` (`isDemoResetAllowed`).
- Lazy loading (code splitting) mantém os componentes da Camada 3 (`OperationsView`, `SimulatorView`, `TechPersonasPanel`) fora do bundle inicial do visitante.
- Ergonomia mobile-first (`360px–430px`): alvos de toque padronizados em `>= 44×44px` e teto de altura agregada de barras fixas `<= 15%` da viewport (cabeçalho `h-14` + barra inferior compacta).

---

## 4. Console Operacional / Ambiente Técnico (Camada 3)

Acessível **apenas** via link discreto **`Ambiente Técnico · QA & Simulação`** no rodapé ou pelas rotas `/admin`, `/dev` e `/engenharia`. Quando ativo, oculta toda a navegação pública e exibe o banner obrigatório:
> *"Área Técnica de Engenharia — Controles internos de desenvolvimento e auditoria (não visível para usuários finais)."*

Composto por 3 áreas:
1. **Operação & QA (`OperationsView.tsx`):**
   - **Kill Switches (`FeatureFlags`):** liga/desliga `Disparos WhatsApp`, `Envio no Chat` e `Checkout PIX/Cartão`.
   - **Gráficos Executivos & Auditoria QA:** painel visual 100% HTML/CSS + tabela das **264 asserções** (`Todos`, `Aprovados`, `Falhas`) em acordeão recolhido por padrão.
   - **Fila Coren:** aprovação/rejeição de credenciais pendentes com motivo auditável.
   - **Denúncias:** triagem (`Todas`, `Abertas`, `Resolvidas`), retirada auditada de avaliação (`CL-17`) e decisão de recurso de suspensão.
   - **LGPD:** visualização de `consentLogs` e ações de auditoria/exportação/anonimização.
   - **Outbox:** acompanhamento da fila de notificações WhatsApp (`Todos`, `Pendentes`, `Enviados`, `Falhas`).
   - **REQ & A1–A18:** rastreabilidade dos `11/11` requisitos e controles de segurança.
2. **Simulador SaaS (`SimulatorView.tsx`):** projeções financeiras com os planos fixos (`R$ 25` Pro / `R$ 100` PJ) e cálculo de break-even de infraestrutura.
3. **Personas & Estados (`TechPersonasPanel.tsx`):** troca entre `Empresa PJ`, `Família PF (N/5)`, `Pro ativa (Mariana)` e `Pro expirada (Camila)`, mudança de status de assinatura (`trial`, `ativo`, `past_due`, `expirado`), simulação de inadimplência PJ e avanço de carência (`+6 dias`).

---

## 5. Pontos de Acoplamento para o Backend Real (`src/server/workerRouter.ts`)

Quando o Cloudflare Worker e o Supabase forem provisionados, o frontend deixará de gravar apenas em `localStorage` e passará a consumir os endpoints já mapeados em `ROUTE_ALLOWED_METHODS`:

| Domínio | Rotas Já Modeladas no Roteador BFF | Serviço Externo / Camada Alvo |
| :--- | :--- | :--- |
| **Saúde & SSR** | `GET /healthz`, `GET /p/:slug` | Cloudflare Worker (SSR + CSP nonce + OG) |
| **Vitrine Pública** | `GET /api/vitrine`, `GET /api/vitrine/buscar` | Supabase (`api` views com `A8`, cursor assinado) |
| **Onboarding & Perfil** | `POST /api/onboarding/concluir`, `POST /api/perfil/editar` | Supabase Auth + Turnstile + PostgreSQL RLS |
| **Evidências Privadas** | `POST /api/evidencias/upload-intent`, `GET /api/evidencias/signed-download` | Bucket privado `evidencias` (URL assinada `TTL <= 180s`) |
| **Chat & Propostas** | `POST /api/chat/enviar`, `POST /api/chat/proposta`, `POST /api/chat/proposta-resposta`, `POST /api/chat/confirmar-plantao`, `POST /api/pj/convite-lote` | PostgreSQL + filtro `A4` + `RN-09` + rate limit `5/24h` |
| **Avaliação & Moderação** | `POST /api/avaliacao/submeter`, `POST /api/avaliacao/replica-ou-contestacao`, `POST /api/denuncia/submeter`, `POST /api/moderacao/recurso`, `POST /api/moderacao/retirar-avaliacao` | PostgreSQL + auditoria imutável + escalonamento S2 |
| **Billing & Assinatura** | `POST /api/checkout/criar`, `POST /api/assinatura/ciclo`, `POST /webhooks/pagamento` (`/api/webhooks/asaas`) | Gateway PIX/cartão (HMAC + idempotência) + NFSe SP |
| **Mensageria WhatsApp** | `GET/POST /webhooks/whatsapp` (`/api/webhooks/meta`), `POST /api/cron/outbox` | Meta WhatsApp Cloud API + Cron Trigger (`*/5 * * * *`) |
| **LGPD & Crescimento** | `POST /api/lgpd/privacidade`, `POST /api/indicacao/registrar` | PostgreSQL + expurgo de anexos + hashes determinísticos |
| **Admin & Contingência** | `GET /api/admin/resumo`, `GET /api/admin/contingencia`, `POST /api/admin/credencial/revisar`, `POST /api/admin/evidencias/expurgar` | RBAC `admin` (`ADMIN_EMAIL_ALLOWLIST`) + PITR |
