# Manifesto J5 · Camada de Subagentes & Curadoria
Criado/curado por: J5 (Camada de Subagentes — subordinada ao núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT

## Escopo
Subagentes especializados de design, curadoria editorial, paridade de benchmark, motion storytelling, UX writing, arquitetura de componentes, prompt master e continuidade de sessão, operando estritamente em **Trilha Padrão** subordinados ao SSoT do CMF v3.1.0.

## Catálogo Ativo da Camada J5 (8 Subagentes)
| # | Subagente | Arquivo | Foco Principal |
| :--- | :--- | :--- | :--- |
| 1 | **Design Unslop** | `j5-design-unslop.md` | Eliminação de IA-slop e disciplina **Lavanda Acolhedora + Commissioner** |
| 2 | **Curadoria Visual** *(Novo)* | `j5-curadoria-visual.md` | 1 decisão por passo, busca progressiva recolhível, peças 3D `.carelink-o3` e zero ruído |
| 3 | **Paridade Benchmark** *(Novo)* | `j5-paridade-benchmark.md` | Auditoria lado a lado com a referência do Christian + 6 diferenciais CareLink SP |
| 4 | **Motion Storytelling** *(Novo)* | `j5-motion-storytelling.md` | Vídeo mascarado, mola `--salto` nas pílulas do escudo, Stories 24s e Carteira 3D |
| 5 | **UX Writing & A11y** | `j5-ux-writing-a11y.md` | Microcopy humano, `JARGON_HITS=0`, WCAG 2.2 AA (`>= 44px`, `:focus-visible`) |
| 6 | **Component Architecture** | `j5-component-architecture.md` | Funções puras SSoT, anti-monólito e tipagem estrita (`TS_ANY=0`) |
| 7 | **Prompt Master Gemini** | `j5-prompt-master-gemini.md` | Contexto compacto anti-429 e zero desperdício |
| 8 | **Session Continuity** | `j5-session-continuity.md` | Continuidade fiel em `/HANDOFF.md` e `/docs/sessoes/LOG_SESSOES_E_DECISOES.md` |

## Integração com `obra/superpowers` (15 Skills)
Os 15 skills de engenharia de `obra/superpowers` estão instalados e documentados com subordinação explícita ao CMF v3.1.0 em `/.agents/skills/superpowers/README.md`.

## Limites de Escrita & Anti-Bluff (`C6`–`C9`, `C14`, `C19`)
- Proibido alterar Trilha Crítica (`worker/index.ts`, `wrangler.toml`, `.github/**`, `infra/**`, `scripts/**`, `.cmf/**`, `package.json`, `metadata.json`, `AGENTS.md`).
- Respeitar `C9` (1 escritor por arquivo) e `C19` (sem enxame externo autônomo).
- Nunca declarar sucesso sem executar o Portão `E5` completo (`tsc`, `qaSuite`, `cloudOps.test.ts`, `build` seguro) e apresentar stdout literal.
