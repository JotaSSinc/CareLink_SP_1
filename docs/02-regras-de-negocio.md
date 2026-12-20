# 02 — Regras de Negócio Implementadas (CareLink SP)

> **Fonte única de verdade (Single Source of Truth):** todas as regras abaixo refletem diretamente `src/lib/carelinkRules.ts`, `src/types/carelink.ts`, `src/data/seedData.ts` e o espelho de servidor em `src/server/workerAdapter.ts` e `src/server/webhooks.ts`.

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
- **Radar SP e Empty States Acionáveis:** toque em regiões no mapa (`SaoPauloCoverageMap`) aplica o filtro; quando não há resultados, a interface oferece limpeza de filtros de turno/selo, expansão para bairros vizinhos e criação de alerta de disponibilidade (`buildAvailabilityAlert`).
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

- **Cancelamento em 1 clique:** `cancelSubscriptionOneClick` / `POST /api/assinatura/ciclo` (`cancelar_um_clique`).
- **Recibo / NFSe SP:** `buildNfseReceiptPayload` gera payload LC 116 item `01.05`, município `3550308` (São Paulo).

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
