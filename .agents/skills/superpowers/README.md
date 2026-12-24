# Superpowers Skills — Catálogo Adaptado ao CareLink SP (Subordinado ao CMF v3.1.0)

> **Origem:** `https://github.com/obra/superpowers` (licença MIT · 15 skills oficiais copiadas integralmente para consulta e operação local).
> **Regra de Subordinação Inegociável (`C4`, `C9`, `C14`, `C19`):** Todo conteúdo deste diretório é **ferramenta metodológica subordinada ao CMF v3.1.0** e às travas do CareLink SP. Em caso de conflito, prevalecem sempre:
> - **Trilha Crítica Travada (`C14`):** Nenhuma skill autoriza edição de `worker/index.ts`, `wrangler.toml`, `.github/**`, `infra/**`, `scripts/**`, `.cmf/**`, `package.json`, `metadata.json` ou `AGENTS.md` sem `"Autorizo Trilha Crítica"`.
> - **Escrita Segura (`C9`) & Sem Enxame Autônomo (`C19`):** Skills de paralelismo (`dispatching-parallel-agents`, `subagent-driven-development`) operam apenas como decomposição disciplinada dentro da Trilha Padrão com 1 escritor por arquivo em disco, sem disparar agentes externos não autorizados.
> - **Provas Reais (`C6`–`C8`):** `verification-before-completion` reforça o Portão `E5` do CareLink SP (`tsc`, `qaSuite`, `cloudOps.test.ts`, `build` seguro com `ALLOW_DEMO_RESET=false`, zero segredos e zero `<svg>` inline).

## Índice Completo dos 15 Skills

| # | Skill | Arquivo | Uso no CareLink SP (Trilha Padrão) |
| :--- | :--- | :--- | :--- |
| 1 | `using-superpowers` | `using-superpowers/SKILL.md` | Roteamento disciplinado antes de agir |
| 2 | `brainstorming` | `brainstorming/SKILL.md` | Descoberta e recorte de UX/arquitetura em `E1` |
| 3 | `writing-plans` | `writing-plans/SKILL.md` | Planos de fatias verticais testáveis em `E2`–`E3` |
| 4 | `executing-plans` | `executing-plans/SKILL.md` | Execução incremental por ondas sem drift |
| 5 | `test-driven-development` | `test-driven-development/SKILL.md` | Asserções determinísticas em `qaSuite.ts` e `cloudOps.test.ts` |
| 6 | `systematic-debugging` | `systematic-debugging/SKILL.md` | Isolamento de causa raiz antes de qualquer patch |
| 7 | `verification-before-completion` | `verification-before-completion/SKILL.md` | Prova literal do Portão `E5` antes de declarar concluído |
| 8 | `requesting-code-review` | `requesting-code-review/SKILL.md` | Pacote objetivo para auditoria `E6` / Check Master |
| 9 | `receiving-code-review` | `receiving-code-review/SKILL.md` | Triagem técnica rigorosa de achados `S1`–`S4` |
| 10 | `subagent-driven-development` | `subagent-driven-development/SKILL.md` | Decomposição por papel J5 respeitando `C9` e `C19` |
| 11 | `dispatching-parallel-agents` | `dispatching-parallel-agents/SKILL.md` | Leituras/análises independentes sem conflito de escrita |
| 12 | `using-git-worktrees` | `using-git-worktrees/SKILL.md` | Referência de isolamento local (somente se Git ativo) |
| 13 | `finishing-a-development-branch` | `finishing-a-development-branch/SKILL.md` | Checklist final de fechamento e handoff `E9` |
| 14 | `writing-skills` | `writing-skills/SKILL.md` | Padrão para criar e evoluir novos subagentes J5 |
| 15 | `diagnosing-superpowers` | `diagnosing-superpowers/SKILL.md` | Diagnóstico de aderência das skills no fluxo |

## Integração com a Camada J5
Combine estas 15 skills de engenharia com os 8 subagentes de curadoria visual, paridade, motion e acessibilidade em `/.agents/subagentes/j5/README.md`.
