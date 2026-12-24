# 04 — LGPD, Segurança e Privacidade por Desenho (CareLink SP)

> **Princípio estrutural:** privacidade no CareLink SP não depende apenas de texto em política de uso — ela é enforçada por tipos TypeScript (`PublicProfessionalCard`), sanitizadores de domínio (`src/lib/carelinkRules.ts`), primitivas de borda (`src/server/security.ts`) e regras de banco/RLS (`infra/supabase/migrations/`).

---

## 1. Projeção Pública Blindada (`A8` — `PublicProfessionalCard`)

A vitrine pública, o comparador, as respostas de `GET /api/vitrine` e o SSR de `GET /p/:slug` utilizam a projeção **`PublicProfessionalCard`** (definida em `src/types/carelink.ts` e montada por `toPublicDirectoryCard`), que **omite explicitamente** os seguintes campos privados de `ProfessionalProfile`:

- `nomeCompleto` (exibe apenas nome público formatado)
- `corenNumero` (nunca exibe o número literal do Coren-SP; mostra apenas o selo `Coren Ativo` / `Doc. Ativo` / `Em conferência`)
- `evidenciaNomeArquivo`
- `evidenciaVerificadaEmIso`
- `evidenciaDescartadaLgpd`
- `ultimoMotivoRejeicao`
- `carenciaDiasRestantes`
- `cpfHash`
- `whatsappHash`
- `cuidadorDocTipo`
- `apelacaoPendente`
- `apelacaoMotivo`
- `bloqueadoPorModeracao`

CPF e WhatsApp nunca compõem a vitrine pública, o **mapa Web Mercator/Canvas de 10 polos SP & Grande ABC** (`SpCoverageRadar.tsx` agrega estritamente por polo/bairro oficial — zero endereço, CEP, coordenadas GPS ou pino residencial), a **Central de Alertas In-App** (`InAppAlertsBell.tsx` — zero PII/jargão), a página pública dedicada **`/p/:slug`**, o **Modo Família Conectada (`/familia/:token`)** (token opaco CSPRNG armazenado apenas em **hash SHA-256**, revogação imediata **`410 Gone`**, timeline estritamente operacional sem PII nem dados clínicos), a **Grade Semanal PJ 7×2**, os alvos do **Disparo em Lote PJ**, payloads de ranking/CareMatch, **Passaporte CareLink (PNG 1080×1350)** (`plantoesConcluidosRede` sem valores monetários), links de indicação (`?ref=`) ou compartilhamento de vídeo (`?video=1&ref=`).

> **Trava Jurídica / LGPD Art. 11 (Anti-PEP · Fatia F2-A):** o CareLink SP **não é prontuário eletrônico (PEP)**, **não coleta antecedentes criminais (`collectsCriminalRecord = false`)** e **bloqueia prescrição médica, dosagem de remédio, sinais vitais (`PA`, glicemia, saturação), evolução SBAR/SOAP e códigos `CID` / `CID-10`** tanto no **Checklist de 5 Perguntas Pré-Plantão** quanto no **Roteiro de Rotina Operacional** (`CLINICAL_RECORD_TERMS_RE` em `src/lib/shiftProtocol.ts`), exibindo aviso explícito de que prescrições seguem exclusivamente a receita física do médico assistente. Na resiliência 3G/4G (`saveSafeOnboardingDraft`), os rascunhos locais descartam CPF, Coren literal, WhatsApp e CNPJ antes de gravar no navegador.

---

## 2. Direitos do Titular e Ciclo de Vida LGPD (Art. 18)

| Direito / Fluxo | Implementação no Código |
| :--- | :--- |
| **Transparência e consentimento** | Preview ao vivo no onboarding mostrando exatamente o que é público vs. protegido, além de trilha `consentLogs` visível no Console Operacional (`OperationsView.tsx`). |
| **Exportação de dados pessoais** | `buildLgpdExportPayload` + `validateLgpdExportIntegrity` (`POST /api/lgpd/privacidade`). |
| **Eliminação / Anonimização** | `anonymizeProfileLGPD` remove PII, bloqueia novas edições no perfil anonimizado (`409`) e **preserva apenas `cpfHash` / `whatsappHash` determinísticos** para impedir fraude de segundo trial gratuito (`A1`/`A2`). |
| **Mascaramento de documentos** | `maskDocumentLGPD` mascara CPF/CNPJ em exibições restritas. |
| **Redação de PII em logs** | `redactPiiForLog` limpa dados sensíveis antes da emissão de telemetria estruturada no servidor. |
| **Exposição zero em CSV de auditoria** | `sanitizeCsvCell` + `buildSafeAuditCsvExport` neutralizam CSV Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r` — `A14`). |

---

## 3. Cofre Privado de Evidências (`bucket evidencias` — `A11`)

- **Upload validado:** `validarArquivoEvidencia`, `validateEvidenceMagicBytes`, `sanitizeEvidenceObjectPath` e `deriveScopedBucketKey` exigem:
  - Extensão, MIME e assinatura binária (*magic bytes*) compatíveis (`application/pdf`, `image/jpeg`, `image/png`)
  - Tamanho máximo de **`5 MB`** (`EVIDENCE_MAX_BYTES = 5242880`)
  - Path isolado por `actorId`
- **Download restrito:** apenas o próprio titular ou `admin` via `GET /api/evidencias/signed-download`, com URL assinada de vida curta (**`EVIDENCE_SIGNED_URL_TTL_SECONDS = 180`** segundos).
- **Política automática de retenção e expurgo (`EVIDENCE_RETENTION_DAYS`):**
  - Perfil **verificado:** **`30 dias`** após conferência
  - Perfil **rejeitado:** **`7 dias`** após rejeição
  - Perfil **anonimizado:** **`0 dias`** (expurgo imediato)
  - Acionada via `evaluateEvidenceRetentionPolicy`, `purgeExpiredEvidenceAttachments` e endpoint `POST /api/admin/evidencias/expurgar`.

---

## 4. Controles de Segurança de Aplicação e Borda (`A4`..`A18`)

| Controle | Onde é Garantido | Comportamento |
| :--- | :--- | :--- |
| **Blindagem do Chat (`A4`)** | `sanitizarMensagemChat` + `normalizeUnicodeForSecurity` | Bloqueia telefone, e-mail, URL, `@handle`, chave Pix, números por extenso e homógrafos Unicode antes do envio. |
| **Anti-Scraping / Cota PF (`A5`)** | `checkChatRateLimit` + `evaluateSlidingWindowRateLimit` | Limita contas Família PF a **5 novas conversas em 24h**. |
| **Webhooks Autenticados (`A9`/`A10`)** | `verifyHmacSignature`, `verifyHmacSignatureWithRotation`, `verifyMetaWebhookPostSignature` | Verificação HMAC em tempo constante, janela anti-replay e idempotência de eventos de pagamento e WhatsApp. |
| **Preços Imutáveis (`A12`)** | `OFFICIAL_PLAN_PRICES_BRL` / `OFFICIAL_PLAN_PRICES_CENTAVOS` | Servidor rejeita adulteração de valores (`R$ 25` / `R$ 100`). |
| **CSP, CORS e Anti-Poluição JSON** | `buildNonceCspHeader`, `handleCorsPreflightRequest`, `workerRouter.ts` | Origens explícitas (sem wildcard `*` em rotas autenticadas), CSP com nonce no SSR `/p/:slug` e bloqueio de métodos não permitidos (`405 Allow`). |
| **Controle de URL de Vídeo e Share** | `validateExplainerVideoUrl`, `buildExplainerVideoWhatsAppShareUrl` | Aceita apenas `/assets/*.mp4|webm` seguros ou HTTPS permitido; bloqueia `..`, `//`, `\`, `javascript:` e query strings indevidas. |
| **RBAC Administrativo (`A18`)** | `evaluateAdminOperationAccess` + `ADMIN_EMAIL_ALLOWLIST` | Rotas `/api/admin/*` exigem papel `admin`. Metas de contingência: **`RPO <= 15 min`**, **`RTO <= 60 min`**. |
| **Segredos Isolados** | `.env.example` + varredura em `dist/` | Nenhum segredo server-side (`SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_GATEWAY_SECRET_KEY`, `PAYMENT_WEBHOOK_HMAC_SECRET`, `WHATSAPP_CLOUD_API_TOKEN`, `OUTBOX_CRON_SECRET`) usa prefixo `VITE_` ou entra no bundle frontend (`SERVER_SECRETS_IN_BUNDLE=0`). |

---

## 5. Isolamento de Dados de Teste e Sandbox

- **Apenas dados sintéticos (`C12`):** `src/data/seedData.ts` e as suítes `qaSuite.ts` / `cloudOps.test.ts` utilizam exclusivamente nomes, documentos e cenários fictícios.
- **Sandbox isolado no cliente:** a persistência atual em `localStorage` (`carelink_sp_state_v2`) é estritamente para demonstração/desenvolvimento offline.
- **Reset de demo bloqueado por padrão (`A16`):** `ALLOW_DEMO_RESET="false"` e `VITE_ALLOW_DEMO_RESET="false"` em produção (`isDemoResetAllowed`).
- **Separação visual de ferramentas técnicas:** nenhum controle de troca de persona, kill switch ou QA é exposto na vitrine pública ou no fluxo de perfil do usuário — ficam restritos ao Console Técnico isolado (Camada 3).
- **Canal institucional do Encarregado (DPO · Res. CD/ANPD nº 18/2024):** **`jstracci.inc@gmail.com`** *(exibição pública clicável via `mailto:` nos rodapés, drawer de Ajuda e painel LGPD da Conta; nenhum e-mail pessoal de terceiros ou usuário é exposto no repositório)*. Prazo de resposta ao titular: **`15 dias`**; comunicação externa de incidente relevante à **ANPD e titulares**: até **`3 dias úteis`** (Res. CD/ANPD nº 15/2024); relatório interno pós-incidente CMF (`M2`): até **`5 dias úteis`**.
- **Nota de governança:** embora a arquitetura técnica e os fluxos estejam prontos no código com o canal `jstracci.inc@gmail.com`, os textos finais de **Termos de Uso e Política de Privacidade** ainda exigem revisão jurídica humana antes do Go-Live (pendência `D4`).
