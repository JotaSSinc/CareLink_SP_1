# AGENTS.md — CareLink SP (Constituição Canônica de Agentes · CMF v3.1.0)

> **Escopo:** Instruções operacionais obrigatórias para qualquer agente de engenharia (`Codex`, `Claude Code`, `Gemini`, IDE copilots) que atue neste repositório.

---

## 1. Boot Obrigatório (`E0` — Leia Antes de Editar Qualquer Arquivo)

Antes de propor planos ou modificar código, execute a leitura canônica em disco nesta ordem:
1. `/HANDOFF.md` — Estado vivo da última fatia, métricas reais e travas abertas.
2. `/docs/governanca/INDEX.md` — Mapa de governança e tabela Single Source of Truth.
3. `/docs/governanca/FRAMEWORK_CMF_CANONICO.md` — Cópia integral do CMF v3.1.0 (`P-1..P-8`, `C1..C20`, `E0..E9`, 7 Travas).
4. `/docs/governanca/FLUXO_AGENTES_CMF.md` — Ciclo `E0 → E6`, papéis do enxame e regras Anti-Drift.
5. `/docs/governanca/MATRIZ_REGRAS_E_CONTRATOS.md` — Rastreabilidade 1:1 (`REQ-01..REQ-11`, `A1..A18`, BFF, testes).
6. `/docs/governanca/CHECKLIST_ITERACAO_E_CORTE_CLOUD.md` — Gate de iteração (`E5`) e playbook de corte Cloud.

---

## 2. Arquitetura Alvo Inegociável

- **Runtime único de produção:** **Cloudflare Worker** (SSR de `/p/:slug`, BFF API em `src/server/*` e Cron de Outbox/LGPD).
- **Banco de Dados & Storage:** **Supabase PostgreSQL (`sa-east-1`)** com RLS estrito (`api`/`app`) + bucket privado `evidencias` com URL assinada (`TTL <= 180s`) + PITR (`RPO <= 15m`, `RTO <= 60m`).
- **Proibições absolutas:** ❌ Firebase, ❌ VPS dedicada, ❌ n8n, ❌ Redis separado, ❌ segredos de servidor expostos em `VITE_*` ou em `dist/`.
- **Contratos de Ambiente (`/.env.example`):** Segredos server-side (`SUPABASE_SERVICE_ROLE_KEY`, `WHATSAPP_CLOUD_API_TOKEN`, `PAYMENT_GATEWAY_SECRET_KEY`, `PAYMENT_WEBHOOK_HMAC_SECRET`, `OUTBOX_CRON_SECRET`) permanecem exclusivamente no runtime do Worker.

---

## 3. Single Source of Truth (Dono de Cada Camada)

| Camada | Arquivo Canônico | Regra |
| :--- | :--- | :--- |
| Tipos e projeções (`A8`) | `src/types/carelink.ts` | Proibido criar tipos paralelos em UI. |
| Motor de domínio & LGPD | `src/lib/carelinkRules.ts` | UI nunca duplica CPF, Coren-SP, `A4`, Billing ou LGPD. |
| Motores Radar Vivo, Protocolo & Ciclo | `src/lib/{careMatchEngine,shiftPassport,shiftProtocol,cycleAndOpsEngine}.ts` | CareMatch (`RN-09`/score 0–100), Mapa esquemático HTML5 Canvas 10 polos (`SpCoverageRadar.tsx`), Passaporte PNG (`A8`/`CL-17`), `plantoesConcluidosRede`, Acordo + Checklist de passagem + Confirmação Mútua + Plano B (`5/24h`), Grade semanal PJ 7×2 + Lote PJ, Central de Alertas vivos/carência/cota PF (`InAppAlertsBell.tsx`), recibos RPS/NFSe (`LC 116 · 01.05`), janela de contestação 30d (`REQ-06`), `/p/:slug` (`A8`), Banners humanos e Rascunhos sem PII. |
| Entrypoint Cloudflare Worker & Deploy *(Trilha Crítica)* | `worker/index.ts` + `wrangler.toml` | Entrypoint oficial (`fetch` + cron `*/5 * * * *`), verificação JWT Web Crypto fail-closed e binding `ASSETS` SPA. |
| Adapter Persistência Supabase | `src/server/supabaseStore.ts` | REST/RLS com JWT do usuário, `service_role` isolado em rotas server-side e URL assinada (`TTL <= 180s`). |
| Roteador HTTP Edge (BFF) | `src/server/workerRouter.ts` | Ponto único de despacho Web `Request -> Response` (`31` rotas: `30` em `ROUTE_ALLOWED_METHODS` + `/p/:slug`; `24` expostas em `carelinkApi.ts`). |
| Contratos BFF / SSR / Cron | `src/server/workerAdapter.ts` | Espelha toda regra crítica no servidor. |
| Webhooks, Outbox & Billing FSM | `src/server/webhooks.ts` | Idempotência, HMAC, DLQ e NFSe LC 116 `01.05`. |
| Primitivas Edge & Segurança | `src/server/security.ts` | JWT Web Crypto, magic bytes, CSP nonce, rate limit, anti-poluição JSON, PII scrub. |
| Requisitos (`11/11`) & Seeds | `src/data/seedData.ts` | Dados sintéticos somente; proibido PII real (`C12`). |
| Manutenção Contínua (`M1–M6`) | `docs/manutencao.md` | Calendário de rotinas, severidades `S1–S4`, pós-incidente 5 dias úteis e protocolo ANPD/LGPD. |
| Métricas Executivas Unificadas (Zero Drift) | `src/lib/qualityMetrics.ts` | Single Source of Truth dos gráficos CSS e contadores unificados (`384/384`) entre `OperationsView` e `DocsPortalView`. |
| Suites de Verificação | `src/lib/qaSuite.ts` + `src/server/cloudOps.test.ts` | Toda regra alterada exige teste determinístico co-evoluído (`248/248` + `136/136` = `384/384`). |

---

## 4. Fronteira de Trilhas e Travas

- **Trilha Padrão (`src/**`, `docs/**`, `HANDOFF.md`, `AGENTS.md`):** Execução contínua em fatias verticais (`E0 → E6`) com validação completa antes de reportar conclusão.
- **Trilha Crítica (TRAVADA por padrão):** `.github/**`, `worker/index.ts`, `wrangler.toml`, `infra/supabase/migrations/**`, `infra/scripts/**`, `metadata.json`, `package.json` (scripts de deploy) e ações em nuvem externa (Cloudflare/Supabase). Exige o comando explícito **`"Autorizo Trilha Crítica"`**.

---

## 5. Identidade Visual & Interface do Cliente

- Seguir o padrão editorial **"Quiet Luxury + Nubank Pulse"** (`#F7F7F9`, `#FFFFFF`, `#0D0D12`, `#820AD1`, `Plus Jakarta Sans` / `DM Sans` / `JetBrains Mono`).
- Proibido exibir jargão técnico, tags de QA/requisitos (`REQ-*`, `A4`) ou botões de operação/simulador na vitrine pública (Camada 1) ou na área do usuário (Camada 2). O acesso à Camada 3 ocorre exclusivamente pelo link discreto no rodapé **`Ambiente Técnico · QA & Simulação`** ou pelas rotas `/admin`, `/dev` e `/engenharia`.

---

## 6. Gate Obrigatório de Verificação (`E5` — Após a Última Edição)

```bash
npx tsc --noEmit \
&& npx tsx -e "import { runQaSuite } from './src/lib/qaSuite.ts'; const res = runQaSuite(); const failed = res.filter(r => !r.passou); console.log('QA_TOTAL=' + res.length + ' PASS=' + (res.length - failed.length) + ' FAIL=' + failed.length); if (failed.length) { process.exit(1); }" \
&& npx tsx src/server/cloudOps.test.ts \
&& ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build \
&& echo "SERVER_SECRETS_IN_BUNDLE=$(grep -rnE 'SERVICE_ROLE|SUPABASE_SERVICE|PAYMENT_GATEWAY_SECRET_KEY|PAYMENT_WEBHOOK_HMAC_SECRET|WHATSAPP_CLOUD_API_TOKEN|OUTBOX_CRON_SECRET|ASAAS_API_KEY|WHATSAPP_TOKEN' dist/ | wc -l)"
```

- **Regra Zero-Bluff (`C6–C8`):** Nunca relate métrica antiga após editar arquivo. Qualquer integração sem runtime conectado (Supabase remoto, Cloudflare Worker em nuvem, webhooks reais, Git) deve ser marcada explicitamente como **`NÃO EXECUTADO`**.
