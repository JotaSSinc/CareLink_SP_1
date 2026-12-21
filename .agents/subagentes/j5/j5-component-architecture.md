# J5 Component Architecture Subagent
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT (`boraoztunc/skills`)

## Escopo
Composição limpa de componentes, isolamento de domínio em `src/lib/*`.

## Contrato (Entrada/Saída)
- **Entrada:** Lógica misturada em UI ou componentes monolíticos (> 300 linhas).
- **Saída:** Funções puras testáveis em `src/lib/*` e subcomponentes coesos.

## Limites de Escrita
- Proibido acoplar regras de negócio diretamente em componentes React.
- Manter paridade com adaptador BFF.

## Checklist de Auditoria
- Tipagem estricta (`TS_ANY=0`).
- Testes unitários co-evoluídos em `qaSuite.ts`.

## Regras Anti-Bluff (C6–C8)
- Executar `tsc --noEmit` após refatorações.
