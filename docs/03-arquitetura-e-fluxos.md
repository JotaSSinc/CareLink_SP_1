# 03 — Arquitetura, Fluxos e Pontos de Acoplamento (CareLink SP)

> **Arquitetura alvo (definida em `AGENTS.md` e `infra/GO_LIVE_RUNBOOK.md`):** runtime único em **Cloudflare Worker** (SSR de `/p/:slug`, BFF API em `src/server/*` e Cron de Outbox/LGPD) + **Supabase PostgreSQL (`sa-east-1`)** com RLS e bucket privado `evidencias`. Sem Firebase, sem VPS dedicada, sem n8n e sem Redis separado.

---

## 1. Visão Geral das 3 Camadas Separadas (Fatia 17+)

```text
┌──────────────────────────────────────────────────────────────────────┐
│  CAMADA 1 · Pública e Onboarding (/, /sou-enfermeiro, /p/:slug,      │
│             /familia/:token)                                         │
│  • DirectoryView + Lista|Mapa + SpCoverageRadar + CareMatchPanel     │
│  • NurseLandingView + EconomyCalculatorCard + ExplainerVideoModal    │
│  • PublicFamilyAccompanimentView (Timeline não-clínica, 410 Gone)    │
│  • Zero menção a QA, kill switches, agentes, simuladores ou REQ-*    │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│  CAMADA 2 · Área do Usuário (Operação do Produto)                    │
│  • Header contextual: Minha Clínica (PJ) | Meu Perfil | Criar perfil │
│  • ProfileOnboardingView (onboarding ~30s, turnos, Passaporte PNG)   │
│  • ChatView (A4, 5 Perguntas F2-A, Roteiro Operacional, Link         │
│    Familiar, Confirmação Mútua, Plano B, Avaliação Bilateral)        │
│  • ProfileDrawer (card público A8 + ShiftPassportModal PNG)          │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ (Links discretos no rodapé ou
                                │  rotas /ceo, /admin, /dev, /engenharia)
┌───────────────────────────────▼──────────────────────────────────────┐
│  CAMADA 3 · Hub Executivo & Ambiente Técnico (Isolados)              │
│  • ExecutiveHubView (/ceo) + ExecutiveLiquidityCockpit (/admin +     │
│    Kit A4 PNG para parceiros locais e Risco PJ 7d)                   │
│  • OperationsView + SimulatorView + TechPersonasPanel (lazy chunks)  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Estrutura de Módulos do Repositório

### Frontend (`src/`)
| Arquivo / Módulo | Responsabilidade Única |
| :--- | :--- |
| `src/App.tsx` | Orquestrador de estado global, roteamento client-side (`/`, `/sou-enfermeiro`, `/p/:slug`, `/familia/:token`, `/ceo`, `/admin`, `/dev`, `/engenharia`, query params `?ref=`, `?video=1`), dual-theme Porcelana/Obsidiana, persistência em sandbox local (`localStorage`) e renderização isolada das 3 camadas. |
| `src/types/carelink.ts` | Contratos TypeScript canônicos e projeção pública `PublicProfessionalCard` (`A8`). |
| `src/lib/carelinkRules.ts` | Motor puro de domínio: validações (CPF/CNPJ/WhatsApp/Coren), `A4`, `A5`, `A8`, `RN-09`, `CL-17`, Match 14d, Onboarding ~30s, Billing, disputa CDC 7d, Multi-Unidade PJ, checklist assistido, Carência, NFSe, LGPD, indicação `?ref=` e vídeo oficial. |
| `src/lib/careMatchEngine.ts` | Motor determinístico do **CareMatch Engine** (cenários 1-toque, parser de texto curto → chips, exclusão matemática `RN-09`, score explicável `0..100`) e métricas filtradas do **Mapa SP & ABC (10 polos)**. |
| `src/lib/shiftPassport.ts` | Sanitizador `A8` + trava `CL-17` para o **Passaporte CareLink (Canvas 1080×1350 PNG)** (incl. `plantoesConcluidosRede` sem valores monetários) e **Calculadora de Economia Anual ("Zero Comissão")**. |
| `src/lib/shiftProtocol.ts` | Motor do **Protocolo de Acordo**, **Checklist de 5 Perguntas Pré-Plantão (F2-A)**, **Roteiro de Rotina Operacional não-clínico (F2-A, anti-PEP/CID-10 Art. 11)**, **Checklist de Passagem**, **Modo Família Conectada (`/familia/:token`, SHA-256, `410 Gone`)** e **Plano B** (`5/24h`). |
| `src/lib/cycleAndOpsEngine.ts` | Motor operacional e de ciclo: confirmação mútua (`REQ-06`), Central de Alertas In-App, Grade Semanal PJ 7×2, Listas & Lote PJ, Risco PJ 7d, URL `/p/:slug`, banners humanos e rascunhos LGPD-safe. |
| `src/lib/qualityMetrics.ts` | Single Source of Truth de métricas executivas (**`598/598`**: `368` QA + `230` CloudOps), saúde por pilar, liquidez regional e mix sintético para gráficos CSS puros sem drift entre `/ceo`, `/admin` e `/docs`. |
| `src/data/seedData.ts` + `src/data/syntheticMassGenerator.ts` | Catálogos (`MACRO_ZONES`, `AREAS_CATALOG`, `SPECIALTIES_CATALOG`), requisitos (`11/11`), seed base (8 perfis) e **gerador aleatório determinístico seeded** (`44` pros padrão / `80` pros Stress Test · `18/32` PF · `12/20` PJ · `C12` zero PII real). |
| `src/components/WelcomeGateView.tsx` | Porta de entrada progressiva em 3 cartões táteis (`>= 48px`: Família PF, Clínica PJ, Profissional), exibida sempre ao abrir/reiniciar `/` sem bloquear links diretos e acessível pelo logo **CareLink SP** ou **`← Início · Trocar perfil`** de qualquer tela. |
| `src/components/BrandLogo.tsx` | Identidade visual oficial (`BrandLogoMark`, `BrandWordmark` e `JssincCmfPartnerBadge` `JSS.INC` com `/assets/aistudio/image_4b14916e.png` em `.carelink-partner-plate` `#11111b` + link para `cmf-analytics.com.br`) aplicada em cabeçalhos, rodapés, modais, `/p/:slug`, Passaporte PNG e portais `/docs`. |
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
| `src/components/ExplainerVideoModal.tsx` | Modal com `Vídeo (31s)` oficial (`carelink-em-pe_ef095b2e.mp4`) intacto e modo `Passo a passo` em 4 etapas claras em lavanda claro (`01/04` a `04/04`, avanço manual com `Play/Pausar` opcional e código `08 10`), sem jargão técnico. |
| `src/components/ProfileDrawer.tsx` | Gaveta pública do profissional (`A8`) com reputação, tags de elogio, gatilho para `/p/:slug`, **Passaporte CareLink (PNG)** e atribuição de compartilhamento (`onTrackShare`). |
| `src/components/ProfileOnboardingView.tsx` | Cadastro progressivo (~30s) com rascunho automático LGPD-safe, edição segura de perfil/conta PJ, presets 1-toque, `AccountStatusBanner`, `EconomyCalculatorCard`, Passaporte PNG e preview ao vivo LGPD. |
| `src/components/ChatView.tsx` | Chat blindado (`A4`), cota PF (`5/24h`), rascunho automático por conversa, envio otimista, propostas estruturadas, **Acordo**, **Confirmar Plantão Realizado + Avaliação Rápida**, **Plano B** e denúncias. |
| `src/components/CheckoutModal.tsx` | Checkout em bottom-sheet para assinatura fixa (`R$ 25` Pro / `R$ 100` PJ) e exibição/cópia do protocolo RPS/NFSe. |
| `src/components/ExecutiveChartsSection.tsx` | Gráficos executivos 100% HTML/CSS puros (Evolução de Fatias, Saúde por Pilar, Radar SP/ABC e Mix/MRR Sintético) sem `<svg>` e compartilhados entre `/admin` e `/docs`. |
| `src/components/PublicFamilyAccompanimentView.tsx` | Tela pública somente leitura `/familia/:token` (Onda 12 + F2-A): Timeline Operacional não-clínica (Check-in → Etapas da rotina → Check-out), aviso de receita física, revogação `410 Gone` e blindagem `A8`. |
| `src/components/ExecutiveHubView.tsx` | Hub Executivo da Camada 3 (`/ceo`) com indicadores SSoT (`598/598`), governança e atalhos para `/docs`, `/docs/apresentacao-ceo.html` e `/admin`. |
| `src/components/ExecutiveLiquidityCockpit.tsx` | Cockpit de Liquidez em `/admin` (Camada 3): Risco PJ 7d, 4 Clusters Âncora e **Kit A4 PNG para parceiros locais**. |
| `src/components/SupportHelpSheet.tsx` | Drawer contextual WCAG 3.3.7 (ID anônimo, perfil, bairro e tela — sem PII), canal DPO oficial clicável (`jstracci.inc@gmail.com`) e prazo legal de 15 dias. |
| `src/components/PwaControls.tsx` | Pílula **Instalar app** (rodapé e aba Conta), guia Android/iOS com link direto copiável (`?instalar=1`) e autoabertura em `/baixar`, `/download` e `/instalar` (`public/manifest.webmanifest`, `public/sw.js`). |
| `src/components/OperationsView.tsx` | Console interno: Kill Switches, **Gerador de Massa Sintética (`44/80` pros)**, Gráficos Executivos CSS & Auditoria QA (**`368/368`**, colapsada em accordion), Fila Coren (com checklist assistido), Denúncias, LGPD, Outbox e matriz `REQ & A1–A18`. *(Chunk lazy)* |
| `src/components/SimulatorView.tsx` | Simulador financeiro SaaS (receita PJ + Pro, break-even de infraestrutura). *(Chunk lazy)* |
| `src/components/TechPersonasPanel.tsx` | Troca rápida de personas (`Empresa PJ`, `Família PF`, `Pro ativa`, `Pro expirada`), status de assinatura, sessão demo, **geração 1-clique de massa sintética (`44/80` pros)**, inadimplência PJ e avanço de carência (`+6 dias`). *(Chunk lazy)* |
| `src/components/ErrorBoundary.tsx` | Barreira de erro global para evitar tela branca em falhas inesperadas de renderização. |
| `src/components/Avatar.tsx` | Renderização resiliente de avatares WebP otimizados (**-92,3%**) com fallback tipográfico. |
| `src/components/marketing/CareLinkMotionCarousel.tsx` | Carrossel editorial animado respeitando `prefers-reduced-motion`. |
| `src/lib/carelinkApi.ts` | Adapter tipado do frontend (`VITE_DATA_MODE='sandbox'|'api'`) cobrindo as **`45` rotas client-callable**, mensagens humanas `0/4xx/5xx`, ponte Bearer em memória e `executeWithOptimisticRollback`. |

### Camada de Servidor / BFF Alvo (`worker/` e `src/server/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `worker/index.ts` | Entrypoint Cloudflare Worker (`fetch` + `scheduled` cron) com verificação JWT Web Crypto fail-closed e detecção automática Supabase vs. memória (**Staging publicado em `carelink-sp-staging.jstracci-inc.workers.dev`**). *(Trilha Crítica travada)* |
| `src/server/supabaseStore.ts` | Adapter nativo `fetch` para Supabase REST/RLS (repassa JWT do usuário), operações server-only (`service_role`), `suporte_tickets`, `avaliacoes_bilaterais`, `diario_plantao`, `creditos_indicacao`, `familia_links` (hash SHA-256), `alinhamento`, `roteiro`, `pj_unidades`, `disputas` e URLs assinadas (`TTL <= 180s`). |
| `src/server/workerRouter.ts` | Roteador HTTP Web Standard (`dispatchWorkerHttpRequest`): **`56` endpoints Edge** (`49` em `ROUTE_ALLOWED_METHODS` + `5` SSR + `2` dinâmicas `/api/familia/acompanhar/:token` e `/api/plantao/passagem/:token`). |
| `src/server/workerAdapter.ts` | Handlers BFF com paridade completa das regras de domínio, SSR OG/CSP com nonce, cache de borda e validação server-side de preços/unidades PJ (`1..50`), cotas e RBAC. |
| `src/server/webhooks.ts` | Processamento idempotente de webhooks de pagamento e WhatsApp, FSM de assinatura, fila Outbox/DLQ, circuit breaker e payload NFSe LC 116 `01.05`. |
| `src/server/security.ts` | Primitivas de segurança: JWT Supabase Web Crypto (`HS256`/`RS256` JWKS) + `ADMIN_EMAIL_ALLOWLIST`, HMAC em tempo constante, anti-replay, magic bytes de upload, CSP nonce (`img-src` CARTO/OSM), rate limit deslizante, anti-poluição JSON, redação de PII em logs e `isDemoResetAllowed`. |
| `src/server/cloudOps.test.ts` | Suíte automatizada com **`230` asserções** validando roteador, BFF, JWT Web Crypto, SupabaseStore, F2-A/F2-B, Multiunidade PJ (`1..50`), loop E2E Sandbox Worker, webhooks, segurança 18 pontos, higiene Lavanda/Canvas/3D/Passo-a-passo/Download/Billing/Web-App & parceria JSSINC×CMF (`R-155a..R-163c`) e invariantes Edge. |

### Infraestrutura SQL & CI (`infra/` e `.github/`)
- `infra/supabase/migrations/0001_carelink_sp_init.sql` — Schema base.
- `infra/supabase/migrations/0002_carelink_edicao3_unified.sql` — Schema unificado Edição 3 (com RLS e funções `SECURITY DEFINER` com `SET search_path = ''`).
- `infra/supabase/migrations/0003_fatias_35_36_37.sql`..`0007_u1_u2_compromisso_agenda_e_hardening_permissoes.sql` — Suporte, avaliações bilaterais, diário, créditos, pausa, disputas CDC 7d, multiunidade PJ, check-ins voluntários, cancelamentos auditados `RN-11` e agenda futura com RLS estrito.
- `infra/supabase/seed/0001_catalogos_edicao3.sql` — Catálogos oficiais.
- `infra/supabase/checks/tabela_aberta.sql` — Invariantes de auditoria de exposição/RLS.
- `infra/supabase/tests/0001_matriz_acesso.test.sql` — Testes `pgTAP` de matriz de acesso.
- `infra/scripts/backup-verify.sh` e `infra/scripts/guard-destino.sh` — Scripts operacionais de verificação e proteção de destino.
- `.github/workflows/carelink-ci-cd.yml` — Pipeline de CI/CD alinhado a `0002–0007` e `354`/`216` (`deploy-staging` sob confirmação manual).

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
   - **Gráficos Executivos & Auditoria QA:** painel visual 100% HTML/CSS + tabela das **`354` asserções** (`Todos`, `Aprovados`, `Falhas`) em acordeão recolhido por padrão.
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
| **Saúde & SSR** | `GET /healthz`, `GET /`, `GET /p/:slug`, `GET /cuidador-idosos/:bairro`, `GET /tecnico-enfermagem/:bairro`, `GET /enfermeiro/:bairro` | Cloudflare Worker (SSR + CSP nonce + OG) |
| **Vitrine Pública** | `GET /api/vitrine`, `GET /api/vitrine/buscar`, `GET /api/profissional/agenda` | Supabase (`api` views com `A8`, cursor assinado) |
| **Onboarding & Perfil** | `POST /api/onboarding/concluir`, `POST /api/perfil/editar`, `POST /api/perfil/endosso` | Supabase Auth + Turnstile + PostgreSQL RLS |
| **Evidências Privadas** | `POST /api/evidencias/upload-intent`, `GET /api/evidencias/signed-download` | Bucket privado `evidencias` (URL assinada `TTL <= 180s`) |
| **Chat, F2-A & Família** | `POST /api/chat/enviar`, `/api/chat/proposta`, `/api/chat/proposta-resposta`, `/api/chat/confirmar-plantao`, `/api/plantao/diario`, `/api/plantao/passagem`, `/api/plantao/plano-b`, `/api/plantao/alinhamento`, `/api/plantao/roteiro`, `/api/plantao/familia-link`, `GET /api/familia/acompanhar/:token`, `DELETE /api/plantao/familia-link/:id` | PostgreSQL + `A4` + anti-PEP Art. 11 + `RN-09` + SHA-256/`410 Gone` + rate limit `5/24h` |
| **Operação PJ** | `POST /api/pj/convite-lote`, `GET/POST /api/pj/unidades`, `POST /api/emergencia/cascata` | Sessão PJ ativa (`R$ 100/mês` por unidade, Dia 1) + `RN-09` + `A4` + `A8` |
| **Avaliação & Moderação** | `POST /api/avaliacao/submeter`, `/api/avaliacao/bilateral`, `/api/avaliacao/replica-ou-contestacao`, `/api/denuncia/submeter`, `/api/moderacao/recurso`, `/api/moderacao/retirar-avaliacao` | PostgreSQL + auditoria imutável + escalonamento S2 |
| **Billing & Disputa CDC** | `POST /api/checkout/criar`, `/api/assinatura/ciclo`, `/api/assinatura/disputa`, `/webhooks/pagamento` (`/api/webhooks/asaas`) | Gateway PIX/cartão (HMAC + idempotência) + CDC 7d + NFSe SP |
| **Mensageria WhatsApp** | `GET/POST /webhooks/whatsapp` (`/api/webhooks/meta`), `POST /api/cron/outbox` | Meta WhatsApp Cloud API + Cron Trigger (`*/5 * * * *`) |
| **LGPD, Suporte & Crescimento** | `POST /api/lgpd/privacidade`, `/api/suporte/ticket`, `/api/indicacao/registrar`, `/api/indicacao/credito-verificado` | PostgreSQL + expurgo de anexos + hashes determinísticos |
| **Admin & Contingência** | `GET /api/admin/resumo`, `/api/admin/contingencia`, `POST /api/admin/credencial/revisar`, `/api/admin/credencial-checklist`, `/api/admin/evidencias/expurgar` | RBAC `admin` (`ADMIN_EMAIL_ALLOWLIST`) + PITR |

---

## 6. Contrato Canônico 3FN (9 Tabelas Essenciais — Documentado em `src/lib/billingJourneyEngine.ts`, SQL em `NÃO EXECUTADO`)

> Padrões obrigatórios: `3FN`, `snake_case`, PK `uuid`, valores monetários em `integer` (centavos), datas em `timestamptz` UTC, `text` + `CHECK` (proibido `ENUM` rígido), zero `CASCADE DELETE` em `invoices`/`subscriptions` e zero arquivos em `bytea` (usar bucket privado `evidencias`).

| # | Tabela | Domínio | Chave / Colunas Essenciais | Restrições & RLS | Exclusão |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `accounts` | Identidade | `id uuid`, `role text`, `document_hash text`, `phone_hash text`, `created_at timestamptz` | `UNIQUE(document_hash)`, `UNIQUE(phone_hash)` (anti-fraude trial 60d) | `SOFT_DELETE_LGPD` |
| 2 | `professional_profiles` | Identidade | `id uuid`, `account_id uuid`, `public_name text`, `category text`, `verified_badge boolean`, `published boolean` | Projeção pública `A8` sem CPF, telefone, Coren literal ou sobrenome completo | `SOFT_DELETE_LGPD` |
| 3 | `conversations` | Operação | `id uuid`, `requester_account_id uuid`, `professional_profile_id uuid`, `actor_type text` | Canal `A4`, cota PF `5` novas conversas/24h validada server-side | `NO_CASCADE_RETENTION` |
| 4 | `proposals` | Operação | `id uuid`, `conversation_id uuid`, `amount_cents integer`, `commission_cents integer`, `status text` | `commission_cents = 0`, `waiting -> accepted -> completed -> canceled` | `RESTRICT` |
| 5 | `shift_logs` | Operação | `id uuid`, `proposal_id uuid`, `arrival_code_pair text`, `checked_in_at timestamptz`, `summary_note text` | Pareamento visual `08 10` (`^[0-9]{2} [0-9]{2}$`), anexos em `evidencias` | `NO_CASCADE_RETENTION` |
| 6 | `billing_customers` | Billing | `id uuid`, `account_id uuid`, `provider text`, `provider_customer_ref text` | Nunca exposto ao front; acesso exclusivo `service_role` no Worker | `RESTRICT` |
| 7 | `subscriptions` | Billing | `id uuid`, `billing_customer_id uuid`, `plan_code text`, `unit_price_cents integer`, `units_count integer`, `status text`, `trial_ends_at timestamptz`, `grace_ends_at timestamptz`, `canceled_at timestamptz` | `trialing -> active -> past_due (5d) -> canceled`, `units_count 1..50` | `RESTRICT` |
| 8 | `invoices` | Billing | `id uuid`, `subscription_id uuid`, `competence_month text`, `amount_cents integer`, `status text`, `due_at timestamptz`, `paid_at timestamptz` | `UNIQUE(subscription_id, competence_month)`, preservação fiscal RPS/NFSe | `RESTRICT` |
| 9 | `webhook_events` | Billing | `id uuid`, `provider text`, `provider_event_id text`, `event_type text`, `hmac_verified boolean`, `processed_at timestamptz` | `UNIQUE(provider_event_id)`, `CHECK (hmac_verified = true)`, privado | `NO_CASCADE_RETENTION` |

### Índices Explícitos Declarados (`CORE_3FN_INDEXES_SPEC` · `13` índices · SQL em `NÃO EXECUTADO`)
- **B-Tree em chaves estrangeiras (`btree_fk`):** `idx_professional_profiles_account_id`, `idx_conversations_requester_created_at`, `idx_conversations_professional_profile_id`, `idx_proposals_conversation_id`, `idx_shift_logs_proposal_id`, `idx_billing_customers_account_id`, `idx_subscriptions_billing_customer_id`.
- **Compostos por `status` (`btree_composite`):** `idx_proposals_status_shift_start`, `idx_subscriptions_status_grace`, `idx_invoices_subscription_status`, `idx_webhook_events_processed_at`.
- **Índices parciais quentes (`partial_hot_path`):** `idx_proposals_waiting_hot` (`WHERE status = 'waiting'`) e `idx_subscriptions_past_due_hot` (`WHERE status = 'past_due'`).
- **Retenção do bucket privado `evidencias` (`EVIDENCE_RETENTION_CONTRACT`):** URL assinada `TTL <= 180s`, `30d` (verificado), `7d` (rejeitado), `0d` (anonimizado).

## 7. Analytics & Funil de Produto (`src/lib/analytics.ts` — Compatível com PostHog, Zero PII)

- Eventos rastreados sem CPF, telefone, e-mail, Coren ou nome completo: `app_opened`, `onboarding_step_completed` (`01`..`04`), `pro_profile_viewed` (ID anônimo + categoria), `conversation_started` (`pf`/`pj`), `proposal_sent` e `proposal_accepted` (faixa de valor), `paywall_viewed` (`pf`/`pj`), `subscription_started`, `subscription_past_due` e `subscription_canceled_1click`.
- Alimenta diretamente os KPIs e funil de conversão (`7d | 30d | 90d`) do Hub Executivo (`/ceo`) em modo local/sintético seguro até aprovação do proxy PostHog server-side, com selo explícito *Dados sintéticos* vs. *Eventos da sessão* recalculado ao mudar o período.

## 8. Observabilidade Anônima, Resiliência por Rota & Economia de Contexto

- **`/REPO_MAP.md`:** Índice arquitetural obrigatório lido no Boot `E0` antes de varrer o repositório (`AGENTS.md`).
- **`src/lib/errorLog.ts`:** Buffer circular Web Standard (`50` itens, deduplicação de `30s`) que descarta stack trace e mascara CPF, CNPJ, e-mail, telefone e tokens antes de persistir ou exportar JSON higienizado (`piiFree: true`).
- **`src/components/ErrorBoundary.tsx`:** Barreiras independentes por grupo de rota (`ceo`, `docs`, `admin`, `explorar`, `conversas`, `perfil`) com `resetKey` automático ao navegar, mensagem humana em 3 partes e referência `CL-XXXXX`.
- **Auditoria em `/engenharia` (`src/components/TechPersonasPanel.tsx`):** Painel Boardroom Claro (`#FAF9FC`, cards brancos `rounded-2xl`) com contagem por origem (`rota`, `interface`, `adaptador`), filtro, exportação JSON sem PII e limpeza da fila local.
- **Trava SEO de homologação (`index.html`):** Mantém `noindex, nofollow` em preview/staging — inverter para `index, follow` apenas no cutover de produção (`NÃO EXECUTADO`).
