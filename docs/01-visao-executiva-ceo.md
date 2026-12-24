# 01 — Visão Executiva para o CEO (CareLink SP)

> **Resumo em 1 frase:** O CareLink SP é um diretório B2B2C de enfermagem e cuidados para São Paulo e Grande ABC que elimina a comissão por plantão, protege os dados dos profissionais pela LGPD e gera receita recorrente previsível via assinatura mensal fixa.

---

## 1. O Problema que o CareLink SP Resolve

- **Para profissionais de enfermagem e cuidadores:** agências e intermediadores retêm parte do valor de cada plantão, expõem contatos pessoais em grupos abertos de WhatsApp e oferecem pouca transparência sobre quem está contratando.
- **Para famílias (PF):** dificuldade em encontrar cuidadores ou técnicos confiáveis perto de casa, com clareza de turno e comprovação de credencial sem cair em perfis falsos.
- **Para clínicas e ILPIs (PJ):** alto custo de captação emergencial, triagem manual lenta e falta de histórico estruturado de propostas e avaliações por turno.

---

## 2. Modelo de Negócio (Implementado no Código)

| Segmento | Preço Mensal | Trial / Gratuidade | Comissão por Plantão |
| :--- | :--- | :--- | :--- |
| **Profissionais** (Enfermeiro, Técnico, Auxiliar, Cuidador) | **R$ 25,00/mês** | **60 dias grátis** (1 trial único por CPF/WhatsApp) | **R$ 0 (zero)** |
| **Clínicas e ILPIs (PJ)** | **R$ 100,00/mês** | Sem trial (cobrança desde o dia 1) | **R$ 0 (zero)** |
| **Famílias (PF)** | **R$ 0 (gratuito)** | Sempre gratuito (cota anti-spam de **5 novos chats/24h**) | **R$ 0 (zero)** |

- **Carência e previsibilidade:** em caso de atraso no pagamento (`past_due`), o código aplica janela de carência de até **5 dias** (`GRACE_PERIOD_MAX_DAYS = 5`) antes de mover a conta para `expirado` (paywall).
- **Cancelamento sem fricção:** fluxo de cancelamento em 1 clique implementado no domínio e na UI (`cancelSubscriptionOneClick`).
- **Preços travados no servidor:** os valores oficiais (`R$ 25` / `R$ 100`) são validados tanto no domínio (`OFFICIAL_PLAN_PRICES_BRL`) quanto no contrato de servidor (`OFFICIAL_PLAN_PRICES_CENTAVOS` — `2500` e `10000` centavos), impedindo adulteração no checkout.
- **Recibo / NFSe modelado:** payload municipal de São Paulo (`3550308`), LC 116 item `01.05`, já implementado para emissão pós-confirmação de pagamento (`buildNfseReceiptPayload`).
- **Nota estratégica para o CEO (cold-start de Clínicas/ILPIs no mês 1):** a regra oficial no código cobra **R$ 100/mês desde o dia 1 (sem trial)**. Durante o mês inicial — enquanto a densidade de profissionais verificados cresce em cada bairro — vale definir comercialmente se as primeiras clínicas parceiras entram em **piloto fechado assistido** (usando o controle operacional `checkoutEnabled` ou isenção manual de lançamento) antes de abrir a cobrança ampla.

---

## 3. Diferenciais Competitivos Implementados

1. **Verificação documental com proteção LGPD (zero antecedentes criminais):** o número do Coren-SP, CPF, WhatsApp e anexos passam por conferência administrativa assistida (checklist obrigatório, sem autoaprovação) em cofre privado — na vitrine pública e no **Passaporte CareLink (PNG 1080×1350)** aparece apenas o status verificado (`Coren Ativo` / `Doc. Ativo`), nunca os dados literais.
2. **Radar Vivo SP & Grande ABC (10 polos) + CareMatch Engine + Lista | Mapa:** mapa Web Mercator CARTO/OSM com fallback Canvas 10 polos (zero `<svg>`), alternador mobile `Lista | Mapa`, transparência em polos zerados (`Diadema`/`Mauá`) com expansão 1-toque para vizinhos, cenários prontos em 1 toque, texto curto que vira chips editáveis, score `0–100` explicável e exclusão matemática de cuidadores quando exige Coren-SP (`RN-09`).
3. **Chat blindado + Fatia F2-A (Família) + Modo Família Conectada (`/familia/:token`):** filtro `A4` bloqueia contatos externos; **Checklist de 5 Perguntas de Alinhamento Pré-Plantão** (confirmação em 1 toque, `RN-09`, anti-PEP); **Roteiro de Rotina Operacional** (6 etapas não-clínicas com aviso explícito de receita física e bloqueio `Art. 11`/CID-10/sinais vitais); link temporário **`/familia/:token`** (hash SHA-256, revogação `410 Gone`, `A8` sem PII); **Confirmação Mútua** + avaliação bilateral duplo-cego + **Plano B**.
4. **Operação PJ de Alto Valor (`R$ 100/mês` por unidade, Dia 1) + Disputa CDC 7d + `/p/:slug`:** clínicas e ILPIs operam **Multi-Unidade PJ**, **Grade Semanal 7×2**, **Listas de Escala Rápida**, **Convite em Lote** e **Alerta de Risco PJ 7d** (com Kit A4 PNG para parceiros locais em `/admin`), além de direito de arrependimento/contestação **CDC 7 dias** em `/api/assinatura/disputa` e página pública **`/p/:slug`** otimizada para WhatsApp.
5. **Onboarding Progressivo (~30s), PWA zero-dep & Resiliência Mobile 3G/4G:** criação de perfil antes do anexo Coren, fotos WebP otimizadas (**-92,3%**), manifesto + Service Worker (`manifest.webmanifest`, `sw.js`, zero dependência externa), banners humanos sem jargão, barra offline com retry e rascunhos LGPD-safe.
6. **Separação limpa em 3 camadas + Hub `/ceo` + Deck CEO standalone (`docs/apresentacao-ceo.html`):**
   - **Camada 1 — Pública & Onboarding:** vitrine limpa, seletor de jornada (**Sou Família**, **Sou Clínica / ILPI (PJ)**, **Sou Profissional**), `/p/:slug` e `/familia/:token`, sem ruído técnico.
   - **Camada 2 — Área do Usuário:** header contextual (`Minha Clínica (PJ)` / `Meu Perfil` / `Criar perfil`), listas/lote/unidades PJ, conversas, alinhamento 5 perguntas + roteiro operacional + Confirmação Mútua + Plano B, Passaporte PNG e suporte contextual.
   - **Camada 3 — Hub Executivo & Ambiente Técnico:** isolado no rodapé (`/ceo`, `/admin`, `/dev`, `/engenharia`), com Cockpit de Liquidez, Kit A4 PNG e gráficos CSS puros fora do fluxo de clientes.

---

## 4. Jornadas Principais

### Jornada A — Família (PF)
`Entra na Vitrine → Seleciona "Sou Família" → Filtra região/turno/24h no Radar SP → Compara até 3 perfis blindados → Abre conversa (até 5 novas/24h) → Envia proposta estruturada de plantão → Avalia após diálogo prévio.`

### Jornada B — Clínica / ILPI (PJ)
`Entra na Vitrine → Seleciona "Sou Clínica / ILPI (PJ)" → Cadastra/ativa conta PJ (R$ 100/mês) → Filtra profissionais verificados e de resposta rápida → Favorita e negocia plantões simultâneos no chat → Gerencia assinatura e recibo.`

### Jornada C — Profissional de Enfermagem / Cuidado
`Landing /sou-enfermeiro ou seletor "Sou Profissional" → Onboarding gamificado com preview ao vivo do card público vs. protegido LGPD → Envia documento/Coren para conferência → Recebe propostas no chat (Aceitar / Contraproposta / Recusar) → Mantém 100% do valor do plantão.`

---

## 5. Pronto para Validação vs. Fase de Backend / Infraestrutura

| Dimensão | Pronto Hoje no Repositório | Entra na Fase de Backend / Go-Live |
| :--- | :--- | :--- |
| **Interface e UX (Mobile-first 360–430px e Desktop)** | Completo: 3 camadas, porta de entrada em 3 perfis (`WelcomeGateView`), **identidade Lavanda Acolhedora (Claro/Escuro)**, fonte `Commissioner`, **Escudo de Privacidade em Canvas**, **busca guiada em 3 passos**, **comparador lado a lado**, **cadastro em 4 passos**, **Carteira do Encontro (`CL-XXXX`) + vídeo 15 min**, fotos WebP (-92,3%), PWA zero-dep, Mapa Web Mercator + fallback Canvas 10 polos, CareMatch, 5 Perguntas + Roteiro Operacional + `/familia/:token`, Grade Semanal PJ 7×2 + *"Faltou alguém hoje"* + Multi-Unidade (`1..50`), `/p/:slug`, Hub `/ceo`, Cockpit `/admin` + Kit A4 PNG e alvos `>= 44px`. | Validação visual final em dispositivos físicos no domínio oficial de produção (`app.carelinksp.com.br`). |
| **Regras de domínio e LGPD** | Completo: `carelinkRules.ts` + `weeklyScheduleEngine.ts` + `careMatchEngine.ts` + `shiftPassport.ts` + `shiftProtocol.ts` + `cycleAndOpsEngine.ts` + `qualityMetrics.ts` + `syntheticMassGenerator.ts` (`44`/`80` pros sintéticos `C12`) + multiunidade PJ (`1..50`) + ROI trial 60d + `A8` + anti-PEP Art. 11 + **`354/354` asserções QA**. | Auditoria contínua em produção com clientes reais. |
| **Contratos de API/BFF, Webhooks e Segurança Edge** | Completo e **Staging Worker ativo (`https://carelink-sp-staging.jstracci-inc.workers.dev/`)**: `worker/index.ts`, `wrangler.toml`, `supabaseStore.ts`, `carelinkApi.ts` (**`45`** rotas client-callable), `workerRouter.ts` (**`56`** endpoints Edge: `49` + `5` SSR + `2` dinâmicas), `workerAdapter.ts`, `webhooks.ts`, `security.ts` (JWT Web Crypto + SSRF/CSRF/CORS/PostgREST guards) + **`216/216` testes CloudOps**. | Promoção do Worker Staging para produção oficial (`app.carelinksp.com.br`) + secrets de produção. |
| **Banco de dados, Auth e Storage privado** | Migrations SQL (`0001`–`0007`), seed, invariantes (`tabela_aberta.sql`), suíte `pgTAP`, adapter REST/RLS (`TTL <= 180s`) e base Supabase conectada em staging. | Provisionamento final **Supabase Pro (`sa-east-1`)** de produção, `pgTAP` remoto e auditoria PITR. |
| **Pagamentos, NFSe e WhatsApp** | FSM de billing (`N × R$ 100/mês` PJ multiunidade / `R$ 25/mês` Pro), HMAC, idempotência, DLQ/outbox, disputa CDC 7d e payloads NFSe LC 116 `01.05` testados em loop E2E (`R-152a..c`). | Contas produtivas e chaves em nuvem (gateway PIX/cartão Asaas, emissor NFSe SP e WhatsApp Cloud API). |
| **Governança, Hub `/ceo`, Deck CEO e CI/CD** | `docs/apresentacao-ceo.html` (12 slides com Certificação de Segurança 18 Pontos, também em `/docs/apresentacao-ceo.html`), `docs/apresentacao-cmf-studio.html` (10 slides), `docs/index.html` (Capítulo 09), `docs/manutencao.md`, `docs/governanca/DECISOES_NEGOCIO_E_SLAS.md`, `AGENTS.md`, `HANDOFF.md`, `infra/GO_LIVE_RUNBOOK.md` e `.github/workflows/carelink-ci-cd.yml` (**`570/570` testes verdes · Staging Worker Live**). | Go-Live de produção (`D2–D5`) e revisão jurídica final (`D4`). |
