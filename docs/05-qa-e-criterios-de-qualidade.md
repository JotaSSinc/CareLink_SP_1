# 05 — QA, Evidências e Critérios de Qualidade (CareLink SP)

> **Status consolidado (`2026-12-24` · Evolução Web & App CMF Analytics, DPO `jstracci.inc@gmail.com` & Selo JSSINC × CMF · Trilha Padrão):**
> - **Suíte de Domínio, UX e LGPD (`src/lib/qaSuite.ts` — casa canônica única; não existe pasta `src/tests/`):** **`368/368` aprovados (`FAIL=0`)**
> - **Suíte CloudOps, BFF e Segurança Edge (`src/server/cloudOps.test.ts`):** **`230/230` aprovados (`FAIL=0`)**
> - **Total Combinado:** **`598/598` aprovados (`FAIL=0`)**
> - **TypeScript / Lint (`tsc --noEmit`):** **`0` erros**
> - **Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`):** **verde (`SERVER_SECRETS_IN_BUNDLE=0`, `dist/docs/` copiado sem `.md`)**

---

## 1. Distribuição SSoT Auditada (`computeUnifiedQualityMetrics` — `598/598`)

| Grupo (`agente`) | Quantidade | Participação | Escopo Validado |
| :--- | :---: | :---: | :--- |
| **CloudOps, BFF, JWT & Supabase Store** | **`230/230`** | **`38,5%`** | Roteador Edge (`56` endpoints: `49` + `5` SSR + `2` dinâmicos), BFF, **DPO oficial `jstracci.inc@gmail.com`, selo JSSINC × CMF Analytics, correções de contraste/badge/rodapé e evolução Web & App (`R-163a..R-163c`)**, **Passo a passo 4 etapas lavanda, link/deep-link `Instalar app`, `BillingCenterCard` inline 1-clique & contratos de 4 tabelas (`R-162a..R-162b`)**, **Vídeo oficial (`R-161a`)**, **Higiene 360px/Lavanda (`R-160a..R-160b`)**, **Certificação de Segurança 18 Pontos (`R-148a..R-148j`)**, JWT Web Crypto fail-closed, `supabaseStore.ts` RLS, URLs assinadas (`TTL <= 180s`), webhooks HMAC e Outbox/DLQ. |
| **Validador Segurança & LGPD** | **`150/150`** | **`25,1%`** | **Canal oficial DPO `jstracci.inc@gmail.com` em SSoT sem vazamento em consentimentos (`QA-366`)**, **Projeção pública `A8` + Chat Blindado `A4` (`QA-360`)**, **Cancelamento 1 clique preservando ciclo (`QA-364`)**, **Carteira do Encontro `CL-XXXX` zero PII (`QA-351`)**, bloqueio PII/autoindicação `?ref=` (`QA-340`), ponte Bearer em memória (`QA-336..QA-338`), massa sintética `C12` zero PII real (`QA-325`), anti-PEP/CID-10 Art. 11 (`QA-305`), `/familia/:token` e `/passagem/:token` SHA-256 + `410 Gone`, `collectsCriminalRecord = false`, magic bytes `5 MB`, cota PF `5/24h` e retenção `30d/7d/0d`. |
| **QA Crítico (cenários limite)** | **`92/92`** | **`15,4%`** | **Preços oficiais `R$ 25 / R$ 100` & cancelamento 1 clique (`QA-368`)**, **Domínio `RN-09` + Fronteira `CL-17` (`469` vs. `470 bps`) + Cota PF `5/24h` (`QA-361`)**, **multiunidade PJ + NFSe `LC 116 · 01.05` (`QA-339`)**, SSoT Zero-Drift (`QA-295`/`QA-298`), polos zerados (`Diadema`/`Mauá`), unicidade de trial pós-anonimização, disputa CDC 7d, Plano B `5/24h`, carência `5d`, escalonamento S2 e idempotência. |
| **Implementador (fluxos & UX)** | **`100/100`** | **`16,7%`** | **Modos de entrada & rotas públicas sem jargão (`QA-367`)**, **Link direto/WhatsApp/deep-link `Instalar app` (`QA-362`)**, **Card completo de faturamento na Conta (`QA-363`)**, **Régua Trial `D45/D55/D59/carência 5d` (`QA-355`, `QA-356`)**, **Escala Semanal `weeklyScheduleEngine` (`QA-347..QA-349`, `QA-352`)**, **Onboarding 4 passos enxuto (`QA-346`)**, demanda 24h (`QA-331`), bairros livres (`QA-332`), agenda futura (`QA-333`), massa sintética stress `80` pros, PWA zero-dep, Hub `/ceo` e Cockpit `/admin`. |
| **Arquiteto & Decompositor** | **`26/26`** | **`4,3%`** | **Navegação & isolamento estrito das 3 camadas (`QA-359`)**, **Especificação planejada das 4 tabelas de billing + idempotência HMAC (`QA-365`)**, Contratos SSoT, **Simulador MRR Executivo (`QA-357`)**, **rota pública `/planos` em `isBypassWelcomeRoute` (`QA-358`)**, paridade `carelinkApi` (**`45` rotas**), `qualityMetrics.ts` Zero Drift, requisitos `11/11` em `'detalhado'` e portabilidade Web Standard (`src/server/*`). |
| **Total Combinado** | **`598/598`** | **`100,0%`** | **100% aprovado, zero regressões.** |

---

## 2. Cobertura da Fatia F2-A (`QA-299..QA-308` & `cloudOps.test.ts`)

- **Checklist de 5 Perguntas de Alinhamento Pré-Plantão (`POST /api/plantao/alinhamento`):** seleção de até 5 itens objetivos, confirmação em 1 toque, bloqueio `RN-09` para `cuidador` em itens privativos de Coren e filtro `A4`.
- **Roteiro de Rotina Operacional não-clínico (`POST /api/plantao/roteiro`):** 6 marcos (*Chegada → Rotina da manhã → Alimentação → Descanso → Higiene/conforto → Saída/passagem*), aviso legal obrigatório de receita física e bloqueio de prescrição/dosagem/sinais vitais/`CID-10`/SBAR/SOAP (`CLINICAL_RECORD_TERMS_RE`).
- **Timeline no Modo Família Conectada (`GET /api/familia/acompanhar/:token`, `DELETE /api/plantao/familia-link/:id`):** somente leitura, projeção `A8` sem PII/CID, armazenamento exclusivamente em hash SHA-256 e revogação imediata **`410 Gone`**.

---

## 3. Verificações Estruturais Confirmadas (Gate `E5` Local — `2026-12-24`)

- `JARGON_HITS=0`: zero jargão técnico (`REQ-*`, `RN-09`, `CL-17`, `A4`, `A8`, `DTO`, `bps`, `kill switch`) nas Camadas 1 e 2.
- `NEW_VISUALS_SVG_MERMAID=0`: `docs/index.html`, `docs/apresentacao-ceo.html`, `PrivacyShieldCanvas.tsx`, `SpCoverageRadar.tsx`, `ExecutiveChartsSection.tsx`, `PublicFamilyAccompanimentView.tsx` e demais componentes das Camadas 1–2 sem `<svg>` inline e sem Mermaid.
- `SERVER_SECRETS_IN_BUNDLE=0` em `dist/` e `DOCS_SECRETS=0` em `docs/`.
- `TS_ANY=0`: zero `: any`, `as any`, `@ts-ignore` ou `@ts-nocheck` em `src/`.
- `EMAIL_LEAK_HITS=0`: nenhum e-mail pessoal de terceiros no repositório (apenas o canal institucional oficial de DPO `jstracci.inc@gmail.com`).
- Ergonomia mobile-first (`360px–430px`): alvos `>= 44×44px`, identidade dual-theme **Lavanda Acolhedora** (Claro `#fbfaff`/`#785daa` e Escuro `#120f18`/`#c8b1ec`, `>= 4,5:1`), `100dvh + pb-safe` e suporte a `prefers-reduced-motion`.

---

## 4. Staging Publicado vs. Pendências de Produção Final (`D2–D5`)

- **Worker Staging Ativo:** `https://carelink-sp-staging.jstracci-inc.workers.dev/` com banco Supabase conectado e migrations `0001`–`0007` prontas em disco.
- **Pendente até Go-Live Comercial:** sincronização final no GitHub (`JotaSSInc/CareLink_SP_1`), execução final `pgTAP` em Supabase Pro (`sa-east-1`) de produção, promoção do Worker para domínio oficial (`app.carelinksp.com.br`), webhooks reais (Asaas/PIX e Meta WhatsApp Cloud API), emissão real de NFSe e validação em dispositivos físicos.

---

## 5. Critérios Objetivos para Liberar Ida para Produção (Go-Live)

1. Sincronização final no GitHub (`JotaSSInc/CareLink_SP_1`) com pipeline de CI verde no GitHub Actions.
2. `tsc --noEmit`, `qaSuite` (`>= 368`), `cloudOps` (`>= 230`) e build estrito (`ALLOW_DEMO_RESET=false`, `SERVER_SECRETS_IN_BUNDLE=0`) aprovados no mesmo SHA.
3. Migrations `0001`–`0007` + seed aplicados no **Supabase Pro (`sa-east-1`)** de produção, `tabela_aberta.sql` limpo e `pgTAP` verde.
4. Bucket privado `evidencias` validado em produção (`TTL <= 180s`, expurgo `30d/7d/0d`).
5. **Cloudflare Worker** promovido para produção oficial com `worker/index.ts`, `wrangler.toml`, JWT Supabase, Cron (`*/5 * * * *`), DNS/TLS, Turnstile e secrets fora do código.
6. Webhooks reais de pagamento e WhatsApp testados com HMAC e idempotência em homologação sintética.
7. Revisão jurídica final (`D4`: Termos, LGPD, DPO, marca INPI), critério Cuidador vs. Coren (`D3`) e aprovação humana explícita (`Trava 7` CMF v3.1.0).


## Plano de Excelência Final — F2-B, F3-A, F3-B, F3-C & Massa Sintética (`QA-309..QA-326` & `R-147a..R-147l`)

- **F2-B:** Cronômetro transparente de furo, check-in/check-out voluntário UTC mútuo sem GPS/CLT (`POST /api/plantao/checkin-voluntario`), cancelamento auditável `<12h` vs `>=12h` (`POST /api/plantao/cancelar`), Dossiê PJ `@media print` + CSV neutralizado `A14` + RDC 502 (`GET /api/pj/dossie-cobertura`) e rota pública somente leitura `/passagem/:token` (`410 Gone` após 12h/revogação).
- **F3-A:** Painel **"Meu Momento"** (`PersonaMomentPanel.tsx`) com Família PF, Jornada de Prestígio Verificado (6 marcos reais + `R$ 0` comissão) e Clínica PJ (resumo 7 dias).
- **F3-B:** `useFocusTrap.ts` (WCAG 2.2 AA), `toastMessages.ts` (microcopy humano em 3 partes, `aria-live`), transições nativas `180ms` com `prefers-reduced-motion`.
- **F3-C:** Testes encadeados E2E, `docs/assets/cadeia-comando-cmf.jpg` otimizado (`1.3M → 72K`, `-94,5%`), `cadeia-comando-cmf.png` (`1.3M → 412K`, `-69,0%`) e zero `<svg>` inline nas novas views.
- **Massa Sintética Aleatória (`src/data/syntheticMassGenerator.ts` · `QA-325..QA-326` & `R-147l`):** pré-carregada no boot (`44` pros, `18` PF, `12` PJ, `33` conversas) + botão 1-clique **Stress Test (`80` pros, `32` PF, `20` PJ, `55` conversas)** em `/admin`, 100% Web Standard, determinístico por seed, zero PII real (`C12`), `RN-09`, `A8` e trava comercial `R$ 25` / `R$ 100`.
