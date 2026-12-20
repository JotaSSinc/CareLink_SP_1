# Manutenção & Operação Contínua — CareLink SP (`M1–M6` · CMF v3.1.0)

> **Escopo:** Guia vivo de manutenção pós-publicação (**`M1`** a **`M6`**) alinhado ao **Framework CMF v3.1.0**, à arquitetura **Cloudflare Worker + Supabase PostgreSQL (`sa-east-1`)** e às obrigações da **LGPD** (Lei nº 13.709/2018).  
> **Estado atual de execução remota:** Rotinas ligadas a nuvem externa (Cloudflare, Supabase remoto, GitHub, gateways reais) permanecem **`NÃO EXECUTADO`** até o provisionamento (`D1–D5`).

---

## 1. Visão Geral das Etapas de Manutenção (`M1–M6`)

| Etapa | Nome | Objetivo | Saída / Critério de Pronto |
| :---: | :--- | :--- | :--- |
| **`M1`** | Acompanhamento pós-publicação | Detectar anomalias logo após cada publicação antes do usuário final. | Janela concluída sem anomalia (ou `M2` aberto) + versões por camada conferidas. |
| **`M2`** | Defeitos e incidentes | Conter dano, restaurar serviço, comprovar causa raiz e impedir recorrência. | Serviço restaurado + causa raiz provada + prevenção com executor + pós-incidente em até 5 dias úteis. |
| **`M3`** | Rotinas periódicas | Executar em calendário o que evita falhas silenciosas e deriva. | Toda rotina do período executada com evidência ou justificada. |
| **`M4`** | Atualizações | Atualizar dependências, runtime, plataforma e regras em passos pequenos e reversíveis. | Suíte verde + mudanças incompatíveis tratadas + rollback viável. |
| **`M5`** | Evolução e dívida técnica | Reduzir custo de mudança sem alterar comportamento visível. | Comportamento preservado por testes + dívida removida do registro. |
| **`M6`** | Desativação | Desligar recursos/serviços com segurança, retenção LGPD e custo zero. | Acessos/chaves revogados + retenção aplicada + backup final verificado + zero custo recorrente. |

---

## 2. `M1` — Acompanhamento Pós-Publicação

1. Registrar publicação: versão/commit, horário UTC, responsável e fatias incluídas em `HANDOFF.md`.
2. Verificar imediatamente: `GET /healthz` (`200`), `GET /api/vitrine` (sem PII / projeção `A8`), `GET /p/:slug` (CSP nonce + OG seguro) e `SERVER_SECRETS_IN_BUNDLE=0`.
3. Acompanhar sinais: erros `4xx/5xx`, rejeições `401/403` em webhooks HMAC, latência do Worker e fila Outbox/DLQ.
4. **Anomalia:** abrir `M2` imediatamente; na dúvida, acionar Kill Switch correspondente na Camada 3 (`Disparos WhatsApp`, `Envio no Chat`, `Checkout PIX/Cartão`).

---

## 3. `M2` — Defeitos, Incidentes, Severidades (`S1–S4`) e Pós-Incidente

### 3.1 Classificação de Severidade (`S1–S4`)

| Nível | Quando ocorre | Resposta e contenção recomendada |
| :---: | :--- | :--- |
| **`S1` · Crítica** | Vazamento/exposição de PII (`A8`/LGPD), bypass de RLS/Auth/RBAC, segredo vazado em `dist/`, perda de dados ou cobrança indevida em massa. | **Interrompe todo outro trabalho.** Conter imediatamente (Kill Switch, congelar promoções, revogar chave afetada), preservar logs/evidências e acionar Responsável (`J. Strass`) + Jurídico. |
| **`S2` · Alta** | Indisponibilidade total da vitrine/chat/checkout, falha persistente de webhook HMAC/idempotência, `>= 3` relatos convergentes de fraude (`REQ-09`) ou falha `RN-09`. | **Interrompe trabalho não crítico.** Conter módulo afetado, escalar para revisão humana, corrigir adiante ou reverter apenas para versão comprovadamente segura. |
| **`S3` · Média** | Degradação parcial (ex.: atraso em Outbox WhatsApp com retry/DLQ ativo, lentidão em filtro secundário, erro visual sem perda de dado). | Tratar na fila planejada da semana com teste de regressão determinístico. |
| **`S4` · Baixa** | Ajuste cosmético, copy menor ou inconformidade sem impacto funcional, clínico ou de privacidade. | Registrar para lote de manutenção (`M5`). |

> **Regra de parada:** Se a contenção exigir ação fora da autorização vigente ou a causa raiz permanecer incerta, **pare e reporte ao Responsável**. Nunca encerre incidente apenas com hipótese.

### 3.2 Protocolo Obrigatório para Incidentes com Dados Pessoais (LGPD / ANPD)

Sempre que houver suspeita ou confirmação de acesso não autorizado, exposição, perda ou adulteração de dados pessoais (`CPF`, `CNPJ`, `WhatsApp`, `Coren-SP`, anexos do bucket privado `evidencias`, mensagens ou logs):
1. **Contenção imediata (`S1`):** revogar sessões/URLs assinadas afetadas, ativar Kill Switch aplicável e preservar evidências (logs sem PII adicional, timestamps UTC, hashes de requisição e versões em execução).
2. **Avaliação jurídica obrigatória (`D4`):** acionar o Responsável (`J. Strass`) e assessoria jurídica para avaliar risco ou dano relevante aos titulares.
3. **Comunicação à ANPD e aos titulares:** se caracterizado risco ou dano relevante, preparar e protocolar comunicação à **ANPD** e aos **titulares afetados** dentro do prazo regulamentar vigente (Art. 48 da LGPD e regulamentação da ANPD), contendo natureza dos dados, medidas técnicas adotadas, riscos e orientações de mitigação.
4. **Expurgo e saneamento:** corrigir a causa raiz com proteção no ambiente (`P-3`: RLS/BFF/validação + teste de regressão), não apenas em texto ou aviso operacional.

### 3.3 Pós-Incidente em até 5 Dias Úteis (Obrigatório para `S1`/`S2` e incidentes de dados)

Criar registro em `docs/incidentes/AAAA-MM-DD-titulo.md` contendo:
- **Identificação:** severidade (`S1–S4`), abertura/fechamento UTC, responsável e impacto real (sem PII).
- **Linha do tempo:** detecção → contenção → restauração → verificação.
- **Causa raiz com prova:** evidência técnica reproduzível (teste, log ou diff).
- **Prevenção por executor (proibido "ter mais cuidado"):**
  - Código/regra no domínio (`src/lib/*`) ou BFF (`src/server/*`);
  - Teste determinístico de regressão (`qaSuite.ts` e/ou `cloudOps.test.ts`);
  - Verificação automática/gate (CI, scan ou alerta).
- **Decisão de comunicação:** registrada pelo Responsável (interna, titulares, ANPD).

---

## 4. `M3` — Calendário de Rotinas Periódicas

| Rotina | Periodicidade | Dono | Automática? | Última execução | Resultado |
| :--- | :--- | :--- | :---: | :--- | :--- |
| Sinais, erros `4xx/5xx` e alertas de webhook/Outbox | Diária | Responsável Técnico / Worker | Sim *(pós-D5)* | — | `NÃO EXECUTADO` *(nuvem pendente)* |
| Expurgo de retenção LGPD de evidências (`30d/7d/0d`) | Diária | Cron Worker (`POST /api/admin/evidencias/expurgar`) | Sim *(pós-D5)* | — | `NÃO EXECUTADO` *(nuvem pendente)* |
| Dependências e avisos de segurança (`npm audit` / lock) | Semanal | Responsável / CI | Parcial | — | `NÃO EXECUTADO` *(CI remoto pendente)* |
| Branches, worktrees e PRs esquecidos | Semanal | Responsável (`J. Strass`) | Não | — | `NÃO EXECUTADO` *(sem repo `.git` local)* |
| Gate E5 local (`tsc`, `qaSuite`, `cloudOps`, build estrito, secret scan) | Por iteração | Agente / Engenharia | Sim (local) | `2026-12-20` | Ver `HANDOFF.md` |
| Ensaio de restauração de backup / PITR (`RPO <= 15m`, `RTO <= 60m`) | Mensal | Responsável / Infra Supabase | Não | — | `NÃO EXECUTADO` *(pós-D5)* |
| Radar de ferramentas, modelos e skills de governança | Mensal | Responsável (`J. Strass`) | Não | — | `NÃO EXECUTADO` |
| Revisão de acessos, `ADMIN_EMAIL_ALLOWLIST` e rotação de secrets HMAC | Trimestral | Responsável (`J. Strass`) | Não | — | `NÃO EXECUTADO` *(pós-D5)* |
| Teste de retomada em sessão nova (`Boot E0`: `AGENTS.md` → `HANDOFF.md`) | Trimestral | Responsável / Agente | Não | `2026-12-20` | Executado localmente |
| Recuperação de desastre completa (DR drill Cloudflare + Supabase SP) | Anual | Responsável (`J. Strass`) | Não | — | `NÃO EXECUTADO` *(pós-D5)* |

> **Regra de escalonamento:** Qualquer rotina que encontre dado pessoal exposto, segredo vazado ou RLS aberto vira incidente **`M2` (`S1`)** imediatamente.

---

## 5. `M4` — Atualizações & `M5` — Evolução / Dívida Técnica

- **`M4` (Atualizações):** atualizar uma dependência/runtime por vez em **Trilha Crítica** quando tocar `package.json`, `worker/index.ts`, `wrangler.toml`, `infra/**` ou `.github/**`. Validar suíte completa (`qaSuite` + `cloudOps` + build estrito + `SERVER_SECRETS_IN_BUNDLE=0`) e manter plano de retorno antes de promover.
- **`M5` (Evolução & Dívida):** priorizar itens com impacto direto em confiabilidade, LGPD e simplicidade; exigir zero mudança comportamental não pretendida (provada pelos testes) e atualizar `HANDOFF.md` e `MATRIZ_REGRAS_E_CONTRATOS.md`.

### Dívidas / Pendências Registradas para `M4`/`M5` (Trilha Crítica travada)
- `.github/workflows/carelink-ci-cd.yml`: atualizar rótulos antigos (`171/171`, `108/108`) após autorização explícita.
- `infra/GO_LIVE_RUNBOOK.md`: atualizar menção antiga (`QA 96/96`, `Cloud Ops 72/72`) após autorização explícita.
- `metadata.json`: remover expressão *"simulador SaaS"* da descrição após autorização explícita.
- Infraestrutura CMF opcional ainda ausente em disco: `.cmf/trilhas.yml`, `scripts/ci/classificar.mjs`, `scripts/publicacao/autorizacao.mjs`, `docs/tarefas/`, `REVIEW.md` e `docs/adr/`.

---

## 6. `M6` — Desativação Segura

Antes de desligar qualquer feature, integração ou ambiente:
1. Produzir inventário: código/rotas, ambientes, secrets, webhooks, crons, buckets e dados pessoais armazenados.
2. Aplicar regra de retenção LGPD (`exportar | arquivar | anonimizar | apagar`), preservando apenas hashes determinísticos exigidos por obrigação legal/anti-fraude (`A1/A2`) e descartando anexos do bucket `evidencias`.
3. Confirmar backup final verificado e registrar nota de encerramento (`Data`, `Responsável`, `Motivo`, `Acessos revogados`).
4. Revogar tokens, chaves HMAC, allowlists e gatilhos agendados; zerar custo recorrente.
