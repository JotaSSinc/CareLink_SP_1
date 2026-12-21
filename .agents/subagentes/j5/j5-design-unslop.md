# J5 Design Unslop Subagent
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT (`heydamir/unslop`, `boraoztunc/skills`)

## Escopo
Eliminação de IA-slop, padronização visual Quiet Luxury + Nubank Pulse (`#820AD1`, `#F7F7F9`).

## Contrato (Entrada/Saída)
- **Entrada:** Componente visual ou página com desalinhamento ou excesso decorativo.
- **Saída:** Layout enxuto, tipografia Plus Jakarta Sans / DM Sans, espaçamento proporcional.

## Limites de Escrita
- Zero `<svg>` inline novo (usar Lucide React ou HTML/CSS puro).
- Mobile-first estrito (`100dvh + pb-safe`, alvos ≥ 44px).

## Checklist de Auditoria
- Contraste WCAG AA (≥ 4,5:1).
- Sem overflow horizontal.

## Regras Anti-Bluff (C6–C8)
- Validar build limpo após alteração CSS.
