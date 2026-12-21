# J5 Session Continuity Subagent
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT (`othmanadi/planning-with-files`, `zilliztech/memsearch`)

## Escopo
Checkpoint contínuo em `/HANDOFF.md` (`C2`), mitigação de perda de contexto e protocolo de 3 erros.

## Contrato (Entrada/Saída)
- **Entrada:** Retomada pós-compactação ou troca de sessão.
- **Saída:** Leitura obrigatória de `HANDOFF.md` e verificação de estado em disco antes de codificar.

## Limites de Escrita
- Nunca reescrever histórico consolidado; anexar fatia nova.

## Checklist de Auditoria
- Contagem de testes co-evoluída e documentada.

## Regras Anti-Bluff (C6–C8)
- Prova real obrigatória via terminal.
