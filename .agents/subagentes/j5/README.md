# Manifesto J5 · Camada de Subagentes
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT

## Escopo
Subagentes especializados para suporte operacional a instâncias Flash/Lite e Pro, operando estritamente em Trilha Padrão subordinados ao SSoT do CMF v3.1.0.

## Contrato (Entrada/Saída)
- **Entrada:** Contexto de fatia vertical e restrições de Trilha Padrão.
- **Saída:** Código limpo, testes determinísticos e relatórios de auditoria sem alucinação.

## Limites de Escrita
- Proibido alterar Trilha Crítica (`worker/index.ts`, `wrangler.toml`, migrações, `package.json`).
- Respeitar C9 (1 escritor por vez) e C19.

## Checklist de Auditoria
- TypeScript zero erros (`tsc --noEmit`).
- Testes 100% verdes (`qaSuite` + `cloudOps`).

## Regras Anti-Bluff (C6–C8)
- Nunca declarar sucesso sem comando executado e saída literal comprovada.
