# Fluxo Operacional Multi-Agente — CareLink SP (CMF v3.1.0)

> **Objetivo:** Garantir que cada iteração — na mesma sessão ou em uma nova instância — siga um fluxo determinístico, auditável e imune a perda de contexto ("drift").

---

## 1. Máquina de Estados da Iteração (`E0 → E6`)

```text
[E0: Boot & Auditoria]
   │  Lê HANDOFF.md + docs/governanca/INDEX.md + FRAMEWORK_CMF_CANONICO.md + código real em disco.
   │  Classifica Trilha (Padrão vs Crítica). NÃO altera arquivos.
   ▼
[E1: Decomposição em Fatias Verticais]
   │  Define objetivo da fatia (REQ-XX), contratos afetados, critérios de aceite e plano de testes.
   ▼
[E2: Implementação Controlada]
   │  1. Tipos (src/types) -> 2. Regras Puras (src/lib) -> 3. Paridade BFF (src/server)
   │  -> 4. UI/Fluxos (src/components + src/App.tsx) -> 5. Promoção REQ (seedData.ts).
   ▼
[E3: Revisão de Segurança, LGPD & Invariantes]
   │  Audita A1..A18 (PII zero em projeção pública, bypasses de chat/moderação, segredos, RBAC).
   ▼
[E4: QA Automatizado & Paridade CloudOps]
   │  Adiciona testes de borda e regressão em qaSuite.ts e cloudOps.test.ts.
   │  Se falhar -> aciona Corretor Auto-Fix (máx. 3 ciclos; acima disso escala ao Responsável).
   ▼
[E5: Gatekeeper & Evidência Real]
   │  Executa TODOS os gates pós-última edição (compile, tsc, QA, CloudOps, build prod,
   │  secret scan em dist/, restart dev server e HTTP 200 local).
   ▼
[E6: Handoff & Fechamento CMF Seção 8]
      Atualiza /HANDOFF.md com números verificados e entrega relatório padronizado.
```

---

## 2. Enxame de 6 Agentes: Papéis, Entradas e Fronteiras

Mesmo quando operado por uma única instância de LLM, o trabalho deve respeitar a separação de chapéus abaixo:

| Agente | Missão Principal | Pode Editar | Critério de Saída (Definition of Done) |
| :--- | :--- | :--- | :--- |
| **1. Arquiteto & Decompositor** | Ler `E0`, definir fatias verticais, travar contratos TS/BFF e proteger a arquitetura alvo. | `docs/**`, `src/types/**` | Fatia sem ambiguidade, trilha classificada e zero desvio de Cloudflare + Supabase. |
| **2. Implementador** | Codificar domínio puro (`carelinkRules.ts`), espelho BFF (`workerAdapter.ts`) e UI conectada. | `src/**` (Trilha Padrão) | Regras determinísticas no domínio, espelhadas no BFF e plugadas na UI sem lógica duplicada. |
| **3. Validador Segurança & LGPD** | Caçar vazamento de PII (`A8`), bypass de filtro de chat (`A4`), escalada RBAC, XSS/CSV injection e segredos. | Nenhum (apenas aponta bloqueios; Implementador/Corretor aplica) | Zero PII em `PublicProfessionalCard`/SSR, zero segredos em `dist/`, trilha auditável intacta. |
| **4. Corretor Auto-Fix** | Resolver erros de TypeScript, falhas em `qaSuite`/`cloudOps` ou vulnerabilidades apontadas. | `src/**` (somente escopo do erro) | Erro eliminado sem relaxar testes, sem `any` indevido e sem `// @ts-ignore` (máx. 3 tentativas). |
| **5. QA Crítico** | Criar testes adversariais (casos felizes, limites, abuso, LGPD, idempotência e regressão). | `src/lib/qaSuite.ts`, `src/server/cloudOps.test.ts` | 100% dos novos requisitos cobertos com casos negativos e positivos executados com `FAIL=0`. |
| **6. Gatekeeper** | Rodar bateria completa de verificação pós-última edição, atualizar `/HANDOFF.md` e assinar entrega. | `/HANDOFF.md` | Todas as evidências reais registradas; itens não executados marcados como `NÃO EXECUTADO`. |

---

## 3. Protocolo Anti-Drift (6 Regras Invioláveis)

Estas regras existem para impedir que o time de agentes se perca entre iterações:

1. **Regra do Zero-Blefe:** Nunca declarar "testes passaram", "build OK" ou "seguro" sem ter rodado o comando **após a última modificação de arquivo**. Se não rodou, escreva literalmente `NÃO EXECUTADO`.
2. **Regra da Leitura Antes da Suposição:** Antes de citar função, rota, coluna SQL ou número de testes, confira o arquivo real em disco. Nunca confie em memória de conversas anteriores.
3. **Regra da Paridade Domínio ↔ BFF:** Toda regra de negócio crítica criada ou alterada em `src/lib/carelinkRules.ts` DEVE ter espelho de contrato/validação em `src/server/workerAdapter.ts` (ou `webhooks.ts`) na mesma fatia. O frontend nunca é barreira única de segurança.
4. **Regra da Promoção Atômica de Requisito:** Um `REQ-XX` em `src/data/seedData.ts` só pode mudar de `'escopo'` para `'detalhado'` na mesma fatia em que: (a) a regra existe no domínio, (b) existe no BFF, (c) está acessível na UI (quando aplicável) e (d) possui testes verdes em `qaSuite.ts` e `cloudOps.test.ts`.
5. **Regra da Fronteira de Trilha Crítica:** Se um achado exigir edição em `.github/**`, `infra/supabase/migrations/**`, `infra/scripts/**` ou deploy externo, **pare a edição daquele arquivo**, registre o achado em `/HANDOFF.md` e peça autorização explícita ao Responsável.
6. **Regra do Handoff Obrigatório:** Nenhuma fatia é considerada concluída até que `/HANDOFF.md` reflita os números reais verificados (total QA, total CloudOps, build, achados abertos e próximo passo exato).

---

## 4. Protocolo de Pausa, Troca de Instância e Retomada

### Ao pausar ou encerrar uma iteração:
1. Confirme que não há arquivos semi-editados quebrando `tsc --noEmit`.
2. Atualize `/HANDOFF.md` com timestamp, fatia concluída, resultados exatos dos comandos e travas abertas.
3. Liste no máximo 2–3 opções objetivas para o próximo passo autorizado.

### Ao retomar em uma nova janela ou máquina:
Prompt padrão recomendado para o Responsável (`J. Strass`):
> `"Execute E0 lendo /HANDOFF.md e /docs/governanca/INDEX.md sem alterar arquivos. Confirme métricas atuais, travas abertas e se está pronto para a próxima fatia."`

---

## 5. Política de Escalonamento e Rollback

| Situação | Ação Obrigatória do Agente |
| :--- | :--- |
| **3 falhas consecutivas** de compile/lint/teste na mesma fatia | Parar alterações, reportar causa raiz em 1 frase e propor correção cirúrgica antes de continuar. |
| **Conflito de escopo** (ex.: alguém sugerir Firebase, n8n ou VPS) | Bloquear imediatamente citando `infra/GO_LIVE_RUNBOOK.md` e `docs/governanca/INDEX.md`. |
| **Achado em Trilha Crítica** (ex.: bug no workflow CI ou migração SQL) | Documentar arquivo + linha exata em `/HANDOFF.md` e aguardar `"Autorizo Trilha Crítica em <arquivo>"`. |
| **Regressão de segurança/PII** detectada no Gate (`E5`) | Bloquear entrega; corrigir antes de atualizar `HANDOFF.md` ou reiniciar o servidor. |

---

## 6. Padrão de Entrega Final (CMF Seção 8)

Toda entrega de engenharia ao Responsável deve conter exatamente estas 6 seções em português objetivo:
1. **Cabeçalho de Estado** (`Etapa`, `Trilha`, `Modo`, `Ação Externa`)
2. **Diagnóstico / Entrega Direta**
3. **Evidências Verificadas vs. Não Verificadas**
4. **Plano / Alterações em Fatias Verticais**
5. **Travas, Riscos e Achados Abertos**
6. **Handoff & Próximo Passo Autorizado**
