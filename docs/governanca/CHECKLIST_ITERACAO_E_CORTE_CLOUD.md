# Checklist de Gate por Iteração & Playbook de Corte Cloud (Cloudflare + Supabase)

> **Regra de ouro:** Nenhum agente encerra uma iteração sem rodar a Seção 1 na íntegra após a última edição. Nenhum agente executa a Seção 2 (Trilha Crítica) sem autorização explícita do Responsável (`J. Strass`).

---

## 1. Gate Obrigatório de Toda Iteração (Trilha Padrão — `E5`)

Execute todos os itens abaixo **após a última modificação de arquivo**:

### 1.1 Ferramentas da Plataforma
- [ ] `compile_applet` → `Build succeeded - the applet is compiled`
- [ ] `lint_applet` (`tsc --noEmit`) → `0` erros

### 1.2 Comando Único de Verificação de Domínio, CloudOps, Build Prod e Segredos
```bash
npx tsx -e "import { runQaSuite } from './src/lib/qaSuite.ts'; const res = runQaSuite(); const failed = res.filter(r => !r.passou); console.log('QA_TOTAL=' + res.length + ' PASS=' + (res.length - failed.length) + ' FAIL=' + failed.length); if (failed.length) { console.error(JSON.stringify(failed, null, 2)); process.exit(1); }" \
&& npx tsx src/server/cloudOps.test.ts \
&& ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build \
&& echo "SERVER_SECRETS_IN_BUNDLE=$(grep -rnE 'SERVICE_ROLE|SUPABASE_SERVICE|ASAAS_API_KEY|WHATSAPP_TOKEN' dist/ | wc -l)"
```

### 1.3 Critérios de Aprovação (Todos Obrigatórios)
- [ ] `QA_TOTAL >= 324` e `FAIL=0`
- [ ] `CLOUDOPS_TOTAL >= 178` e `FAIL=0`
- [ ] `ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build` com exit code `0`
- [ ] `SERVER_SECRETS_IN_BUNDLE=0`
- [ ] `restart_dev_server` executado + `curl -s -o /dev/null -w "LOCAL_ROOT=%{http_code}\n" http://localhost:3000/` retorna `LOCAL_ROOT=200`
- [ ] `/HANDOFF.md` atualizado com os números exatos desta execução

---

## 2. Playbook Ordenado de Corte para Cloud (Trilha Crítica — Somente com Autorização)

Quando `11/11` requisitos estiverem `'detalhado'` e o Responsável liberar o corte para produção:

### Fase A — Decisões Obrigatórias de Go-Live (`D1..D4` — Confirmar com Responsável)
| ID | Decisão | Padrão Recomendado (`infra/GO_LIVE_RUNBOOK.md`) |
| :---: | :--- | :--- |
| **D1** | Domínio oficial & DNS Cloudflare | `carelinksp.com.br` (proxy Cloudflare ativado + SSL Full Strict) |
| **D2** | Projeto Supabase PostgreSQL (região SP `sa-east-1`) | Instância com PITR ativo (`RPO <= 15 min`, `RTO <= 60 min`) + bucket privado `evidencias` |
| **D3** | Credenciais de Integração (Secrets no Cloudflare Worker) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_SECRET`, `WHATSAPP_TOKEN`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `CRON_SECRET`, `TURNSTILE_SECRET_KEY`, `ALLOW_DEMO_RESET=false` |
| **D4** | Repositório Git & CI/CD | Inicializar/sincronizar repositório Git e autorizar correção do workflow CI |

### Fase B — Saneamento de Trilha Crítica (Antes do Primeiro Deploy)
1. **Sincronizar CI & Runbook (Trilha Crítica):**
   - Atualizar pisos nominais em `.github/workflows/carelink-ci-cd.yml` e `infra/GO_LIVE_RUNBOOK.md` para `QA 324/324` + `CloudOps 178/178` (`502/502`) e checar alinhamento com `infra/supabase/checks/tabela_aberta.sql`.
2. **Rodar guardião de destino:**
   - Executar `infra/scripts/guard-destino.sh` para certificar ausência de dependências fora da arquitetura (Firebase, n8n, Redis).

### Fase C — Banco de Dados Supabase (Ordem Estrita)
1. Aplicar migrações em ordem:
   - `infra/supabase/migrations/0001_carelink_sp_init.sql`
   - `infra/supabase/migrations/0002_carelink_edicao3_unified.sql`
   - `infra/supabase/migrations/0003_fatias_35_36_37.sql`
   - `infra/supabase/migrations/0004_ondas_3_5_consent_planob.sql` *(especificação em `/HANDOFF.md`: tabelas `app.lgpd_consentimentos` e `app.plano_b_acionamentos` com RLS estrito)*
   - `infra/supabase/migrations/0005_f2a_familia_rotina_unidades.sql` *(especificação em `/HANDOFF.md`: `app.familia_links.roteiro_etapas`, `app.plantao_alinhamentos`, `app.plantao_roteiros`, `app.pj_unidades` e `app.assinatura_disputas` com RLS estrito)*
2. Aplicar catálogo oficial:
   - `infra/supabase/seed/0001_catalogos_edicao3.sql`
3. Executar verificação de segurança SQL:
   - `infra/supabase/checks/tabela_aberta.sql` (0 tabelas abertas a `anon`)
   - `infra/supabase/tests/0001_matriz_acesso.test.sql` (matriz RLS 100% verde)
4. Validar backup/PITR:
   - `infra/scripts/backup-verify.sh` (`pitrEnabled=true`, `RPO <= 15 min`, `RTO <= 60 min`)

### Fase D — Cloudflare Worker (SSR + BFF + Cron)
1. Validar entrypoint **`worker/index.ts`** *(Trilha Crítica)* conectando o roteador Cloudflare (`src/server/workerRouter.ts`, `45` rotas `ROUTE_ALLOWED_METHODS` + `5` rotas SSR `/`, `/p/:slug`, `/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro` + `2` dinâmicas `GET /api/familia/acompanhar/:token` e `DELETE /api/plantao/familia-link/:id`) aos handlers em `src/server/workerAdapter.ts`, `src/server/webhooks.ts`, `src/server/supabaseStore.ts` e `src/server/security.ts`.
2. Validar **`wrangler.toml`** *(Trilha Crítica)* com:
   - Assets estáticos gerados por `dist/`
   - Cron trigger `*/5 * * * *` apontando para `handleScheduledOutboxTick`
   - Cron diário de retenção LGPD apontando para `handleEvidenceRetentionPurgeRequest`
3. Configurar todos os segredos via `wrangler secret put` (nunca em `.env` commitado) + confirmar `ALLOW_DEMO_RESET=false`.
4. Configurar DNS Cloudflare com SSL **Full Strict** e executar smoke test real em staging/produção:
   - `GET /healthz` → `200 OK`
   - `GET /api/vitrine` → sem PII (`A8`)
   - `GET /cuidador-idosos/moema` & `GET /p/:slug` (SSR) → HTML com Schema.org/meta sem PII (`A8`)
   - Webhook Asaas assinado → idempotente (`200`) + rejeição de assinatura inválida (`401`)
   - Webhook Meta challenge + POST HMAC → validado
   - Upload de evidência inválida (magic bytes adulterados) → bloqueado (`400`)

---

## 3. Regra de Bloqueio de Produção

Se qualquer item abaixo for verdadeiro, o Go-Live está **BLOQUEADO**:
- `SERVER_SECRETS_IN_BUNDLE > 0`
- `ALLOW_DEMO_RESET=true` em staging ou produção
- Qualquer tabela com PII acessível pela role `anon` no Supabase
- Falha na checagem de `evaluateContingencyReadiness` (`pitrEnabled=false` ou `rpoMinutes > 15` ou `rtoMinutes > 60`)
- Qualquer falha em `qaSuite.ts` ou `cloudOps.test.ts`
