# 02 — Regras de Negócio Implementadas (CareLink SP)

> **Fonte única de verdade (Single Source of Truth):** todas as regras abaixo refletem diretamente `src/lib/carelinkRules.ts`, `src/lib/careMatchEngine.ts`, `src/lib/shiftPassport.ts`, `src/lib/shiftProtocol.ts`, `src/lib/cycleAndOpsEngine.ts`, `src/types/carelink.ts`, `src/data/seedData.ts` e o espelho de servidor em `src/server/workerAdapter.ts` e `src/server/webhooks.ts`.

---

## 1. Cadastro, Onboarding e Verificação de Profissionais

### Categorias e Restrição de Especialidades (`RN-09`)
- Categorias suportadas (`ProfessionalCategory`): `enfermeiro`, `tecnico`, `auxiliar`, `cuidador`.
- Especialidades que exigem registro ativo no Coren-SP (`exigeCoren`) **bloqueiam** a categoria `cuidador` (`isSpecialtyAllowedForCategory`).
- Edições pós-cadastro passam obrigatoriamente por `aplicarEdicaoSeguraPerfil` (espelhada em `POST /api/perfil/editar`), que impede alteração de campos protegidos, bloqueia perfis anonimizados (`409`) e valida titularidade (`403`) e `RN-09`.

### Validação de Identidade e Unicidade de Trial (`REQ-01` / `A1` / `A2`)
- **CPF e CNPJ:** validados por dígitos verificadores reais (`validarCPF`, `validarCNPJ`).
- **WhatsApp:** validado no padrão E.164 (`validarWhatsAppE164`).
- **Nome público:** formatado para preservar privacidade (`formatPublicDisplayName`).
- **Trial único por identidade:** `computeDeterministicIdentityHash` gera `cpfHash` e `whatsappHash` determinísticos. `validateTrialAndDocumentUniqueness` impede que o mesmo CPF/WhatsApp ative um segundo período de 60 dias grátis — inclusive após anonimização LGPD (os hashes são preservados para antifraude).

### Status de Verificação Documental (`Coren-SP` e `Cuidador`)
- Estados possíveis (`VerificationStatus`):
  - `pendente` (**Em conferência**): perfil recém-enviado aguardando análise na Fila Coren do Console Operacional.
  - `verificado` (**Coren Ativo** para enfermagem / **Doc. Ativo** para cuidador): exibido apenas como selo/status na vitrine, nunca com o número literal do registro.
  - `rejeitado`: registra motivo (`ultimoMotivoRejeicao`) e dispara prazo reduzido de retenção da evidência (`7` dias).
- Validação de credencial (`validarNumeroCorenSP`, `validarCredencialOnboarding` e `validarArquivoEvidencia`): exige extensão, MIME e magic bytes válidos (`application/pdf`, `image/jpeg`, `image/png`) e tamanho máximo de `5 MB` (`EVIDENCE_MAX_BYTES = 5242880`).
- **Checklist assistido de credencial (sem autoaprovação):** `POST /api/admin/credencial-checklist` exige conferência objetiva de integridade e bloqueia aprovação pelo próprio titular; **`collectsCriminalRecord = false`** — o CareLink SP **não coleta antecedentes criminais**.
- **Onboarding gamificado com preview LGPD:** `computeOnboardingProgressAndPreview` e `computeProfileCompletionScore` calculam a força do perfil em tempo real e mostram lado a lado o que fica visível no card público vs. protegido pela LGPD.

### Selo Recomendado (`CL-17` / `RN-08`) e Boost de Novos Verificados
- **Critério matemático sem erro de ponto flutuante:** um perfil conquista o selo recomendado quando cumpre simultaneamente (`recomputeBadgeAndRankScore`):
  1. `statusVerificacao === 'verificado'`
  2. `totalAvaliacoes >= 3`
  3. `notaMediaBps >= 470` (equivalente exato a média **`>= 4,70`** em basis points inteiros)
- **Boost temporário para recém-verificados (sem leilão pago):** `isNewlyVerifiedBoostEligible` prioriza temporariamente profissionais verificados nos últimos **`14 dias`** (`NEWLY_VERIFIED_BOOST_DAYS = 14`) com tempo médio de resposta **`<= 20 minutos`** (`NEWLY_VERIFIED_MAX_REPLY_MIN = 20`).

### Bairros, Regiões e Slug Público
- **Macro-regiões (`MACRO_ZONES`):** `todas`, `zona_sul`, `grande_abc` (com normalização bidirecional `'abc'` ↔ `'grande_abc'` no servidor via `mapLegacyZoneToEdicao3` / `mapEdicao3ZoneToLegacy`), `centro`, `zona_oeste`, `zona_norte`, `zona_leste`, `campinas` e `baixada_santista`.
- **Slug público (`/p/:slug`):** gerado e sanitizado sem colisão (`gerarSlugUnico`, `sanitizarSlugPerfil`).

---

## 2. Busca, Filtros, Comparador e Radar SP

- **Parâmetros de query (`parseDirectoryQuery`):** suporta zona/região, busca textual, categoria/especialidade, turno (`?turno=`), disponibilidade 24h (`?disp24h=1`), favoritos (`?fav=1`), resposta rápida (`?fast15=1`) e modo de ordenação (`?ord=ranking|match|avaliacoes|resposta`).
- **Turnos (`DirectoryShiftFilter`):** `todos`, `diurno`, `noturno`, `12x36`, `fim_de_semana`.
- **Disponibilidade semanal rápida:** `applyQuickWeeklyAvailability` e `validarDisponibilidadeTexto` controlam disponibilidade diurna, noturna e de fim de semana (`WeeklyShiftKey`), refletindo no filtro de disponibilidade nas próximas 24h.
- **Ranking algorítmico (`computeAlgorithmicMatchScore` / `sortProfessionalsByMatch`):** considera aderência geográfica (zona/bairro), especialidade, turno desejado, tempo médio de resposta, taxa de conclusão/reputação e boost de recém-verificado (14 dias), sem venda paga de posição.
- **Favoritos e Comparador blindado (`A8`):**
  - `toggleFavoriteProfileId`: persiste favoritos no estado local.
  - `toggleCompareSelection`: permite comparar até **3 perfis públicos** lado a lado usando exclusivamente a projeção `PublicProfessionalCard` (`A8`).
- **Radar SP & Grande ABC (10 polos — `SpCoverageRadar.tsx` / `computeFilteredSpRadarMetrics`):** mapa geográfico esquemático interativo em HTML/CSS + HTML5 Canvas (zero `<svg>`) dos 10 polos (`Centro`, `Zona Sul`, `Zona Oeste`, `Zona Leste`, `Zona Norte`, `Santo André`, `São Bernardo`, `São Caetano`, `Diadema`, `Mauá`) com coordenadas macro-regionais (`RADAR_POLE_GEO_COORDS`, zero GPS/CEP/pino residencial), filtros cruzados (`Todos`, `Plantão`, `Procedimento Rápido`, `Urgência Hoje`, `Coren-SP ativo` com `RN-09`), contagem real ao vivo e acesso rápido a `Campinas`/`Baixada Santista`. Polos sem cobertura (`Diadema` e `Mauá` na base seed) exibem `0 disponíveis` com vizinhos a 1 toque e alerta (`buildAvailabilityAlert`).
- **CareMatch Engine (`src/lib/careMatchEngine.ts` / `CareMatchPanel.tsx`):** 3 cenários 1-toque (incl. `"Urgência hoje (próx. 6h) · ≤ 15 min"`), parser determinístico de texto curto → chips editáveis, exclusão matemática de `cuidador` quando `exigeCoren` ou termo clínico for detectado (`RN-09`), score explicável `0–100` (`breakdown[]` com soma exata) e blindagem `A8`.
- **Passaporte CareLink (PNG 1080×1350) & Calculadora Zero Comissão (`src/lib/shiftPassport.ts`):** projeção pública estrita (`buildPassportPayload`) removendo CPF/WhatsApp/e-mail/Coren literal, selo `Destaque` condicionado estritamente a `CL-17`, contador **`plantoesConcluidosRede`** derivado apenas de confirmações mútuas (`REQ-06`, sem valores monetários), e calculadora anual (`calculateAnnualEconomy`) livre de `NaN`/divisão por zero com aviso explícito de referência ilustrativa editável.
- **Flywheel de indicação orgânica (`?ref=`):**
  - Códigos sanitizados (`sanitizeReferralCode`) sem PII.
  - Limite anti-abuso: **`REFERRAL_MAX_DAILY_EVENTS = 20`** eventos por 24h, bloqueio de auto-indicação (`403`) e idempotência (`409`).
  - **Níveis de embaixador (`AMBASSADOR_TIERS`):** `Rede Inicial` (`0` indicações), `Indicador Bronze` (`1+`) e `Indicador Prata` (`3+`, destaque editorial sem leilão pago).
  - **Benefícios PJ (`evaluatePjReferralBenefits`):** clínicas/ILPIs que indicam outras instituições ganham benefícios de prioridade/filtros no Radar SP.
  - **Compartilhamento do vídeo oficial (`16:9`):** `buildExplainerVideoWhatsAppShareUrl` gera link `?video=1&ref=...` com mensagem pronta sem expor dados pessoais e validando estritamente a `origin`.

---

## 3. Chat Blindado, Propostas Estruturadas e Avaliações

### Filtro Anti-Vazamento e Anti-Scraping (`A4`)
- Toda mensagem enviada e toda observação de proposta/contraproposta passa por `sanitizarMensagemChat` + `normalizeUnicodeForSecurity`, bloqueando:
  - Telefones (formatados, parciais ou com números por extenso)
  - E-mails, URLs e `@handles`
  - Chaves Pix
  - Homógrafos Unicode / tentativas de ofuscação
- **Sem intermediação de pagamento de plantão:** o CareLink SP não retém comissão nem processa o pagamento do plantão entre família/clínica e profissional.

### Cota Gratuita de Famílias PF (`A5`)
- `checkChatRateLimit` (espelhado em `evaluateSlidingWindowRateLimit` no servidor) limita contas **Família PF** a **`5` novas conversas a cada 24 horas**, prevenindo spam e scraping.

### Proposta Estruturada de Plantão e Máquina de Estados
- `buildStructuredShiftProposal` gera card estruturado dentro do chat (data, turno/janela, ala/perfil e valor negociado).
- Transições permitidas (`ShiftProposalStatus`, validadas em `resolveShiftProposalResponse` e `POST /api/chat/proposta-resposta`):
  - **`pendente` → `aceita`** (pelo destinatário; decisão única, `409` em tentativa duplicada)
  - **`pendente` → `recusada`**
  - **`pendente` → `contraproposta`** (abre bottom-sheet com novos termos e passa novamente pelo filtro `A4`)
- **Sugestão de próxima ação:** `getChatNextActionSuggestion` orienta ambos os lados para evitar conversas travadas.
- **Protocolo de Acordo de Plantão, Checklist de Passagem & Plano B (`src/lib/shiftProtocol.ts` / `ShiftProtocolSheet.tsx`):**
  - Checklist de acordo no chat bloqueia atividades privativas de enfermagem para `cuidador` (`RN-09`), exibe aviso obrigatório LGPD de minimização, detecta e trava CPF/telefone antes do envio (`detectSensitivePatientPii`) e mantém status local (`Rascunho → Enviado → Confirmado`). Após aceite/confirmação (`agreementStatus === 'confirmado'`), libera o **Checklist simples de rotina/passagem de plantão** (`validateAndBuildHandoffChecklist`) com bloqueio `RN-09`, `A4`, CPF/telefone e links/Pix.
  - **Plano B de Contingência (`buildContingencyPlanB`):** sugere 2–3 reservas compatíveis excluindo profissionais já contatados, respeitando `RN-09`, aplicando a cota PF `5/24h` (`quotaBlocked` ao atingir 5) e priorizando favoritos para clínicas PJ com assinatura ativa.
- **Fechamento Mútuo do Ciclo & Avaliação Rápida (`evaluateShiftCompletionEligibility`, `applyMutualShiftConfirmation`, `computeMutualCompletedShiftsByPro`, `recomputeLiveReputationWithReview`):**
  - Após proposta aceita/acordo confirmado e diálogo prévio bilateral (`REQ-06`), habilita **"Confirmar Plantão Realizado"** (`R$ 0` comissão, acerto direto, `A4`), incrementando **`plantoesConcluidosRede`** em `ProfileDrawer`, `/p/:slug` e Passaporte PNG (zero valores monetários).
  - Libera modal de avaliação rápida (`1–5` estrelas + 4 tags objetivas: `Pontualidade`, `Postura`, `Cuidado Técnico`, `Comunicação`), recalculando imediatamente a média em `bps` inteiros e ativando/removendo `CL-17` (`>= 470 bps` + `>= 3` avaliações + verificado) em tempo real.
- **Fatia F2-A — Checklist de 5 Perguntas de Alinhamento Pré-Plantão (`src/lib/shiftProtocol.ts`, `POST /api/plantao/alinhamento`):** permite selecionar até 5 critérios objetivos antes de fechar o plantão (rotina/mobilidade, horário exato, ciência de acerto direto sem comissão, regras da casa/acesso, canal de emergência familiar) com confirmação em 1 toque pelo profissional, respeitando `RN-09` (bloqueia itens privativos de Coren para `cuidador`), `A4` e trava anti-PEP (`Art. 11`).
- **Fatia F2-A — Roteiro de Rotina Operacional & Modo Família Conectada (`/familia/:token`, `POST /api/plantao/roteiro`, `POST /api/plantao/familia-link`, `GET /api/familia/acompanhar/:token`, `DELETE /api/plantao/familia-link/:id`):** 6 marcos operacionais não-clínicos (*Chegada → Rotina da manhã → Alimentação → Descanso → Higiene/conforto → Saída/passagem*) com aviso legal explícito de que prescrições seguem exclusivamente a receita física do médico assistente; bloqueia termos clínicos/PEP (`CID-10`, `PA`, glicemia, saturação, prescrição, SBAR/SOAP) e PII. Integrado à Timeline somente leitura de `/familia/:token` (token opaco CSPRNG armazenado apenas em hash SHA-256, revogação imediata **`410 Gone`**, projeção `A8` sem PII/CID).
- **Grade Semanal PJ 7×2, Multi-Unidade PJ, Risco PJ 7d & Disparo em Lote (`buildPjWeeklyCoverageGrid`, `buildPjBatchInvitePlan`, `summarizePjBatchResponses`, `GET/POST /api/pj/unidades`):**
  - Grade interativa `Seg–Dom × Diurno/Noturno` (14 células) abrindo disparo pré-preenchido por lacuna (`dataIso`/`janela`); listas rápidas (*Plantão Noturno*, *Urgência 24h*, *Pós-Operatório*) integradas aos favoritos PJ; exige assinatura PJ ativa desde o Dia 1 (**`R$ 100/mês` por unidade**), aplica filtro `A4`, projeta apenas `A8`, exclui automaticamente `cuidador` quando exige Coren-SP (`RN-09`) e sinaliza **Alerta de Risco PJ 7d** no Cockpit `/admin` (Onda 12).
- **Página Pública `/p/:slug` (`parsePublicSlugFromLocation`, `buildPublicSlugPageModel`):** página dedicada para links WhatsApp/Passaporte com blindagem `A8` integral e CTA único acima da dobra (**"Enviar proposta de plantão"**).
- **Estados Humanos & Rascunhos LGPD-Safe (`resolveHumanSubscriptionBanner`, `saveSafeOnboardingDraft`, `saveChatMessageDraft`):** 6 estados claros de assinatura + cota PF `5/24h` sem jargão técnico; rascunhos automáticos descartam CPF, Coren literal, WhatsApp e CNPJ antes de gravar no storage local.

### Avaliações, Réplica, Contestação e Denúncias (`REQ-06` / `REQ-09`)
- **Avaliação condicionada a diálogo prévio:** `canSubmitReviewOnConversation` exige conversa prévia válida, unicidade (`409`) e até **3 tags de elogio** (`TOO_MANY_PRAISE_TAGS`).
- **Réplica ou contestação:** titular do perfil pode responder ou contestar avaliação (`canReplyOrContestReview`); moderação decide via `resolveReviewContestation` ou retira avaliação com justificativa auditável (`retirarAvaliacaoAuditada` / `CL-17`), recalculando imediatamente a média em `bps` e o selo.
- **Denúncias e escalonamento S2:** `validateModerationReportInput` bloqueia auto-denúncia (`403`) e aplica cota (`429`). `evaluateModerationEscalation` aciona suspensão preventiva automática (`S2`) ao atingir o limiar de relatos abertos (conforme regra do domínio e `POST /api/denuncia/submeter`).
- **Recurso de suspensão:** `canSubmitSuspensionAppeal` e `resolveSuspensionAppeal` controlam pedido e decisão administrativa de desbloqueio.

---

## 4. Planos, Trial (60 dias), Carência, Expiração e Paywall

### Preços Oficiais Travados (`A12`)
```ts
OFFICIAL_PLAN_PRICES_BRL = {
  professional: 25, // R$ 25,00/mês (2500 centavos no servidor)
  company_pj: 100,  // R$ 100,00/mês (10000 centavos no servidor)
}
```
- `validateCheckoutTarget` e `handleCheckoutCreateRequest` recusam (`PLAN_PRICE_MISMATCH`) qualquer tentativa de alterar o valor no cliente.

### Ciclo de Vida de Assinatura (`SubscriptionStatus`)
| Status | Significado no Produto | Efeito Prático |
| :--- | :--- | :--- |
| `trial` | **60 dias grátis** (exclusivo para profissional, 1 por CPF/WhatsApp). | Perfil ativo sem cobrança durante a janela inicial. |
| `ativo` | Assinatura mensal paga em dia (`R$ 25` Pro ou `R$ 100` PJ). | Acesso pleno à vitrine, chat e operações do plano. |
| `past_due` | Falha/atraso no pagamento. Entra em **carência de até 5 dias** (`GRACE_PERIOD_MAX_DAYS = 5`). | `evaluateSubscriptionGraceLifecycle` contabiliza dias restantes (`carenciaDiasRestantes`) e alerta o titular antes do bloqueio. |
| `expirado` | Fim do trial sem pagamento ou encerramento da carência (`+6 dias` no simulador técnico). | Paywall ativo; reativação via checkout oficial (`PIX` ou cartão). |

- **Card Completo na Conta (`BillingCenterCard.tsx` + `buildAccountBillingDetails` em `src/lib/billingJourneyEngine.ts`):** exibe plano atual, selo de status (`trialing`, `active`, `past_due`, `canceled`), valor mensal travado (`R$ 25` Pro / `R$ 100 × unidades` PJ), próxima data (`dd/mm/aaaa`), comissão **`R$ 0` por plantão**, aviso âmbar de carência de até **`5 dias`** e trilha planejada em 4 tabelas para Trilha Crítica (`billing_customers`, `subscriptions`, `invoices`, `webhook_events` com `provider_event_id`, HMAC e RLS — somente especificação, sem SQL aplicado nesta rodada).
- **Cancelamento em 1 clique mantendo acesso até o fim do ciclo:** `cancelSubscriptionOneClick` / `POST /api/assinatura/ciclo` (`cancelar_um_clique`), com confirmação simples inline na tela sem bloquear imediatamente durante dias pagos ou período de teste restante.
- **Disputa e Arrependimento CDC 7 dias (Ponto 1):** `POST /api/assinatura/disputa` registra contestação/desistência em até 7 dias (CDC Art. 49) com trilha auditável e status sem cobrança duplicada.
- **Multi-Unidade PJ:** cada unidade/filial clínica adicional cobra **`R$ 100/mês`** (sem trial, `GET/POST /api/pj/unidades`), mantendo isolamento de escala e favoritos por unidade.
- **Recibo / NFSe SP:** `buildNfseReceiptPayload` gera payload LC 116 item `01.05`, município `3550308` (São Paulo).
- **Apresentação 4 Etapas (`ExplainerVideoModal.tsx`) & Link Direto de Download (`carelinkRules.ts` + `PwaControls.tsx`):** modo `Passo a passo` em lavanda claro (`01/04` a `04/04`, avanço manual com `Play/Pausar` opcional e código `08 10`) preservando `Vídeo (31s)` intacto; pílula **Instalar app** no rodapé (grade 2×3 igual à captura) e na aba *Conta* abrindo guia com link copiável `?instalar=1`, compartilhamento WhatsApp e autoabertura em `/baixar`, `/download` e `/instalar`.

---

## 5. Estados e Transições das Personas (Simuláveis no Ambiente Técnico)

No console isolado **`Ambiente Técnico · QA & Simulação` → aba `Personas & Estados`** (`src/components/TechPersonasPanel.tsx`), a equipe técnica consegue alternar entre as 4 personas canônicas:

| Persona | `UserRole` / Seed | Estado Padrão e Comportamento |
| :--- | :--- | :--- |
| **Empresa PJ** | `company_pj` | Assinatura PJ (`R$ 100/mês`), sem cota de 5 chats/24h. Permite simular **inadimplência PJ**, reabrir checkout PJ e avançar carência (`+6 dias`). |
| **Família PF** | `family_pf` | Gratuito, sujeito à cota de **`N/5` novos chats/24h** (`pfChatsUsed24h`). |
| **Pro ativa (Mariana)** | `professional` (`pro-1`) | Perfil verificado e ativo na vitrine; permite alternar `trial`, `ativo`, `past_due` e `expirado`. |
| **Pro expirada (Camila)** | `professional` (`pro-5`) | Perfil em estado de paywall/expiração para validar bloqueios, CTAs de reativação e ausência de vazamento `A8`. |

- **Alertas proativos de retenção (`computeProactiveEngagementAlerts`):** geram lembretes discretos conforme o estado real da persona (ex.: completar perfil até 100%, manter tempo de resposta abaixo de 15 min, novas buscas no bairro).
