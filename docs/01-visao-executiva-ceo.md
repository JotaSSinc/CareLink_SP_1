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

1. **Verificação documental com proteção LGPD:** o número do Coren-SP, CPF, WhatsApp e anexos passam por conferência administrativa em cofre privado — na vitrine pública e no **Passaporte CareLink (PNG 1080×1350)** aparece apenas o status verificado (`Coren Ativo` / `Doc. Ativo`), nunca os dados literais.
2. **Radar Vivo SP & Grande ABC (10 polos) + CareMatch Engine:** matriz interativa de **10 polos** (`5 Capital + 5 Grande ABC`) com contagem real da sessão, transparência em polos zerados (`Diadema`/`Mauá`) com expansão 1-toque para vizinhos, cenários prontos em 1 toque, texto curto que vira chips editáveis, score `0–100` explicável e exclusão matemática de cuidadores quando o caso exige Coren-SP (`RN-09`).
3. **Chat blindado + Fechamento Mútuo de Plantão + Plano B:** filtro automático `A4` bloqueia contatos externos; checklist de acordo no chat com minimização LGPD, botão **"Confirmar Plantão Realizado"** (confirmação mútua com `R$ 0` comissão) liberando avaliação rápida (`1–5` estrelas + 4 tags objetivas) com recálculo ao vivo do selo `CL-17`, e **Plano B** com reservas compatíveis.
4. **Operação PJ de Alto Valor (R$ 100/mês desde o Dia 1) + Página Pública `/p/:slug`:** clínicas e ILPIs operam **Listas de Escala Rápida** (*Plantão Noturno*, *Urgência 24h*, *Pós-Operatório*) com **Disparo de Convite Estruturado em Lote** (excluindo cuidadores automaticamente quando exige Coren-SP) e painel ao vivo de respostas; profissionais recebem página pública **`/p/:slug`** otimizada para WhatsApp com CTA único e blindagem `A8`.
5. **Onboarding Progressivo (~30s), Estados Humanos & Resiliência Mobile 3G/4G:** criação do perfil antes do anexo Coren, Calculadora Zero Comissão, banners humanos sem jargão para os 6 estados de assinatura + cota PF `5/24h`, barra offline com retry e rascunhos automáticos LGPD-safe.
6. **Separação limpa em 3 camadas + Deck CEO standalone (`docs/apresentacao-ceo.html`):**
   - **Camada 1 — Pública & Onboarding:** vitrine limpa, seletor de jornada (**Sou Família**, **Sou Clínica / ILPI (PJ)**, **Sou Profissional**) e página pública `/p/:slug`, sem ruído técnico.
   - **Camada 2 — Área do Usuário:** header contextual (`Minha Clínica (PJ)` / `Meu Perfil` / `Criar perfil`), listas/lote PJ, conversas, Acordo + Confirmação Mútua + Plano B, Passaporte PNG e assinatura humana.
   - **Camada 3 — Ambiente Técnico (QA & Simulação):** isolado no rodapé (`/admin`, `/dev`, `/engenharia`), fora do fluxo de clientes.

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
| **Interface e UX (Mobile-first 360–430px e Desktop)** | Completo: 3 camadas, porta de entrada em 3 perfis (`WelcomeGateView`), Vitrine limpa com acordeões, Design Upgrade Quiet Luxury + Nubank Pulse, `BrandLogoMark` oficial, Mapa esquemático HTML5 Canvas 10 polos, CareMatch, Alertas In-App, `plantoesConcluidosRede`, Passaporte PNG, Acordo + Checklist de passagem + Plano B, Grade Semanal PJ 7×2 + Lote PJ, `/p/:slug`, gráficos executivos CSS puros e alvos `>= 44px`. | Validação visual em dispositivos físicos reais e no domínio oficial. |
| **Regras de domínio e LGPD** | Completo: `carelinkRules.ts` + `careMatchEngine.ts` + `shiftPassport.ts` + `shiftProtocol.ts` + `cycleAndOpsEngine.ts` + `qualityMetrics.ts` + `A8` + **`248/248` asserções QA**. | Execução autoritativa no servidor com banco PostgreSQL e RLS. |
| **Contratos de API/BFF, Webhooks e Segurança Edge** | Completo em código: `worker/index.ts`, `wrangler.toml`, `supabaseStore.ts`, `carelinkApi.ts`, `workerRouter.ts`, `workerAdapter.ts`, `webhooks.ts`, `security.ts` (JWT Web Crypto) + **`136/136` testes CloudOps**. | Deploy real na **Cloudflare**, `wrangler secret put` e virada `VITE_DATA_MODE=api` em produção. |
| **Banco de dados, Auth e Storage privado** | Migrations SQL (`0001`, `0002`), seed, invariantes (`tabela_aberta.sql`), suíte `pgTAP` e adapter REST/RLS (`TTL <= 180s`) prontos em disco. | Provisionamento **Supabase Pro (`sa-east-1`)**, execução de migrations/`pgTAP`, Auth real e bucket privado `evidencias`. |
| **Pagamentos, NFSe e WhatsApp** | FSM de billing, HMAC, idempotência, DLQ/outbox e payloads NFSe modelados e testados localmente. | Contas reais e chaves em nuvem (gateway PIX/cartão, emissor NFSe SP e WhatsApp Cloud API). |
| **Governança, Deck CEO e CI/CD** | `docs/apresentacao-ceo.html` (8 slides), `docs/index.html`, `docs/manutencao.md`, `AGENTS.md`, `HANDOFF.md`, `infra/GO_LIVE_RUNBOOK.md` e `.github/workflows/carelink-ci-cd.yml` prontos em disco (**`384/384` testes verdes**). | Validação remota no GitHub Actions (`JotaSSInc/CareLink_SP_1`), política Cuidador vs. Coren (`D3`) e revisão jurídica/marca (`D4`). |
