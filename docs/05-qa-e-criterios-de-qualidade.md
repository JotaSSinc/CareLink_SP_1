# 05 — QA, Evidências e Critérios de Qualidade (CareLink SP)

> **Status consolidado (`2026-12-21` · Certificação de Segurança 18 Pontos + F2-B/F3-C + Massa Sintética `44/80` pros concluídos):**
> - **Suíte de Domínio, UX e LGPD (`src/lib/qaSuite.ts`):** **`326/326` aprovados (`FAIL=0`)**
> - **Suíte CloudOps, BFF e Segurança Edge (`src/server/cloudOps.test.ts`):** **`189/189` aprovados (`FAIL=0`)**
> - **Total Combinado:** **`515/515` aprovados (`FAIL=0`)**
> - **TypeScript / Lint (`tsc --noEmit`):** **`0` erros**
> - **Build estrito (`ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build`):** **verde (`SERVER_SECRETS_IN_BUNDLE=0`, `dist/docs/` copiado sem `.md`)**

---

## 1. Distribuição SSoT Auditada (`computeUnifiedQualityMetrics` — `515/515`)

| Grupo (`agente`) | Quantidade | Participação | Escopo Validado |
| :--- | :---: | :---: | :--- |
| **CloudOps, BFF, JWT & Supabase Store** | **`189/189`** | **`36,7%`** | Roteador Edge (`55` endpoints: `48` + `5` SSR + `2` dinâmicos), BFF, **Certificação de Segurança 18 Pontos (`R-148a..R-148j`)**, JWT Web Crypto fail-closed, `supabaseStore.ts` RLS + guarda PostgREST/SSRF/CSRF/CORS, URLs assinadas (`TTL <= 180s`), F2-A/F2-B/F3-C, massa sintética Web Standard (`R-147l`), Pontos 1–5, Onda 12, webhooks HMAC, Outbox/DLQ e CSP nonce. |
| **Validador Segurança & LGPD** | **`135/135`** | **`26,2%`** | Projeção pública `A8`, massa sintética `C12` zero PII real (`QA-325`), anti-PEP/CID-10 Art. 11 (`QA-305`), aviso receita física, hash SHA-256 + `410 Gone` no `/familia/:token` e `/passagem/:token`, `collectsCriminalRecord = false`, magic bytes `5 MB`, sanitização `A4`, `RN-09`, cota PF `5/24h`, retenção `30d/7d/0d`, exportação/anonimização Art. 18 e CSV anti-injection (`A14`). |
| **QA Crítico (cenários limite)** | **`87/87`** | **`16,9%`** | Fronteira `CL-17` (`469` vs. `470 bps`), polos zerados (`Diadema`/`Mauá`), unicidade de trial pós-anonimização, `RN-09` nas 5 perguntas pré-plantão (`QA-299..QA-308`), checklist assistido sem autoaprovação, disputa CDC 7d, Plano B `5/24h`, carência `5d`, escalonamento S2 e idempotência. |
| **Implementador (fluxos & UX)** | **`84/84`** | **`16,3%`** | Porta de entrada 3 perfis, massa sintética stress `80` pros determinística (`QA-326`), `Lista | Mapa`, fotos WebP (`-92,3%`), PWA zero-dep, alinhamento pré-plantão 1 toque, roteiro 6 etapas não-clínico, timeline `/familia/:token`, `/passagem/:token`, Painel "Meu Momento" (6 marcos reais), confirmação mútua + avaliação bilateral, grade semanal PJ 7×2 + Multi-Unidade PJ, Risco PJ 7d, `/p/:slug`, Hub `/ceo`, Cockpit `/admin` + Kit A4 PNG e NFSe `LC 116 · 01.05`. |
| **Arquiteto & Decompositor** | **`20/20`** | **`3,9%`** | Contratos SSoT, integridade de estado local, coordenadas macro-regionais `RADAR_POLE_GEO_COORDS`, paridade `carelinkApi` (**`44` rotas**), `qualityMetrics.ts` Zero Drift, requisitos `11/11` em `'detalhado'` e portabilidade Web Standard (`src/server/*`). |
| **Total Combinado** | **`515/515`** | **`100,0%`** | **100% aprovado, zero regressões.** |

---

## 2. Cobertura da Fatia F2-A (`QA-299..QA-308` & `cloudOps.test.ts`)

- **Checklist de 5 Perguntas de Alinhamento Pré-Plantão (`POST /api/plantao/alinhamento`):** seleção de até 5 itens objetivos, confirmação em 1 toque, bloqueio `RN-09` para `cuidador` em itens privativos de Coren e filtro `A4`.
- **Roteiro de Rotina Operacional não-clínico (`POST /api/plantao/roteiro`):** 6 marcos (*Chegada → Rotina da manhã → Alimentação → Descanso → Higiene/conforto → Saída/passagem*), aviso legal obrigatório de receita física e bloqueio de prescrição/dosagem/sinais vitais/`CID-10`/SBAR/SOAP (`CLINICAL_RECORD_TERMS_RE`).
- **Timeline no Modo Família Conectada (`GET /api/familia/acompanhar/:token`, `DELETE /api/plantao/familia-link/:id`):** somente leitura, projeção `A8` sem PII/CID, armazenamento exclusivamente em hash SHA-256 e revogação imediata **`410 Gone`**.

---

## 3. Verificações Estruturais Confirmadas (Gate `E5` Local — `2026-12-21`)

- `JARGON_HITS=0`: zero jargão técnico (`REQ-*`, `RN-09`, `CL-17`, `A4`, `A8`, `DTO`, `bps`, `kill switch`) nas Camadas 1 e 2.
- `NEW_VISUALS_SVG_MERMAID=0`: `docs/index.html`, `docs/apresentacao-ceo.html`, `SpCoverageRadar.tsx`, `ExecutiveChartsSection.tsx`, `PublicFamilyAccompanimentView.tsx` e demais componentes de produto sem `<svg>` novo e sem Mermaid.
- `SERVER_SECRETS_IN_BUNDLE=0` em `dist/` e `DOCS_SECRETS=0` em `docs/`.
- `TS_ANY=0`: zero `: any`, `as any`, `@ts-ignore` ou `@ts-nocheck` em `src/`.
- `EMAIL_LEAK_HITS=0`: nenhum e-mail pessoal real no repositório (`[EMAIL_REDACTADO]`).
- Ergonomia mobile-first (`360px–430px`): alvos `>= 44×44px`, dual-theme Porcelana/Obsidiana (`>= 4,5:1`), `100dvh + pb-safe` e suporte a `prefers-reduced-motion`.

---

## 4. Pendências em Ambiente Remoto (`NÃO EXECUTADO`)

- `git push` remoto, publicação do **GitHub Pages** e execução remota do **GitHub Actions** em `JotaSSInc/CareLink_SP_1`.
- Aplicação das migrations (`0001`, `0002` + futuras **`0003`**, **`0004`**, **`0005`**) e execução da suíte `pgTAP` no **Supabase Pro (`sa-east-1`)**.
- Deploy remoto do **Cloudflare Worker** (`wrangler deploy`), `wrangler secret put` e virada `VITE_DATA_MODE=api`.
- Webhooks reais (Asaas/PIX e Meta WhatsApp Cloud API), emissão real de NFSe e validação em dispositivos físicos.

---

## 5. Critérios Objetivos para Liberar Ida para Produção (Go-Live)

1. Conclusão da **Fatia F2-B (Clínica PJ)** + **Feature Freeze** do Caminho B.
2. Pipeline de CI verde no GitHub Actions (preferencialmente em repositório privado).
3. `tsc --noEmit`, `qaSuite` (`>= 326`), `cloudOps` (`>= 189`) e build estrito (`ALLOW_DEMO_RESET=false`, `SERVER_SECRETS_IN_BUNDLE=0`) aprovados no mesmo SHA.
4. Migrations `0001`–`0006` + seed aplicados no **Supabase Pro (`sa-east-1`)**, `tabela_aberta.sql` limpo e `pgTAP` verde.
5. Bucket privado `evidencias` validado (`TTL <= 180s`, expurgo `30d/7d/0d`).
6. **Cloudflare Worker** publicado com `worker/index.ts`, `wrangler.toml`, JWT Supabase, Cron (`*/5 * * * *`), DNS/TLS, Turnstile e secrets fora do código.
7. Webhooks reais de pagamento e WhatsApp testados com HMAC e idempotência em homologação sintética.
8. Revisão jurídica final (`D4`: Termos, LGPD, DPO, marca INPI), critério Cuidador vs. Coren (`D3`) e aprovação humana explícita (`Trava 7` CMF v3.1.0).


## Plano de Excelência Final — F2-B, F3-A, F3-B, F3-C & Massa Sintética (`QA-309..QA-326` & `R-147a..R-147l`)

- **F2-B:** Cronômetro transparente de furo, check-in/check-out voluntário UTC mútuo sem GPS/CLT (`POST /api/plantao/checkin-voluntario`), cancelamento auditável `<12h` vs `>=12h` (`POST /api/plantao/cancelar`), Dossiê PJ `@media print` + CSV neutralizado `A14` + RDC 502 (`GET /api/pj/dossie-cobertura`) e rota pública somente leitura `/passagem/:token` (`410 Gone` após 12h/revogação).
- **F3-A:** Painel **"Meu Momento"** (`PersonaMomentPanel.tsx`) com Família PF, Jornada de Prestígio Verificado (6 marcos reais + `R$ 0` comissão) e Clínica PJ (resumo 7 dias).
- **F3-B:** `useFocusTrap.ts` (WCAG 2.2 AA), `toastMessages.ts` (microcopy humano em 3 partes, `aria-live`), transições nativas `180ms` com `prefers-reduced-motion`.
- **F3-C:** Testes encadeados E2E, `docs/assets/cadeia-comando-cmf.jpg` otimizado (`1.3M → 72K`, `-94,5%`), `cadeia-comando-cmf.png` (`1.3M → 412K`, `-69,0%`) e zero `<svg>` inline nas novas views.
- **Massa Sintética Aleatória (`src/data/syntheticMassGenerator.ts` · `QA-325..QA-326` & `R-147l`):** pré-carregada no boot (`44` pros, `18` PF, `12` PJ, `33` conversas) + botão 1-clique **Stress Test (`80` pros, `32` PF, `20` PJ, `55` conversas)** em `/admin`, 100% Web Standard, determinístico por seed, zero PII real (`C12`), `RN-09`, `A8` e trava comercial `R$ 25` / `R$ 100`.
