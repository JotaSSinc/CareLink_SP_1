# J5 Design Unslop Subagent
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT (`heydamir/unslop`, `boraoztunc/skills`)

## Escopo
Eliminação de IA-slop, excesso decorativo e ruído visual; padronização integral na identidade **Lavanda Acolhedora** (`#fbfaff`, `#ffffff`, `#2f2640`, `#785daa`, `#f3edfd`) + **Ameixa Noturna** (`#120f18`, `#1e1927`, `#c8b1ec`) com tipografia **Commissioner**.

## Contrato (Entrada/Saída)
- **Entrada:** Componente visual ou página com desalinhamento, empilhamento de bordas ou estética genérica.
- **Saída:** Layout enxuto e respirável em **Lavanda Acolhedora + Commissioner**, espaçamento proporcional, 1 foco por seção e divisórias finas (zero card-dentro-de-card).

## Limites de Escrita
- Zero `<svg>` inline novo nas Camadas 1 e 2 (usar peças 3D `.carelink-o3` em PNG/WebP, Lucide React ou HTML/CSS puro).
- Zero hex legado (`#820AD1`, `#0D0D12`, `#101018`, `#F6EEFC`) nas Camadas 1 e 2.
- Mobile-first estrito (`100dvh + pb-safe`, alvos `>= 44px`, CTAs primários `>= 48px`).

## Checklist de Auditoria
- Contraste WCAG AA (`>= 4,5:1`) no claro e no escuro.
- Zero overflow horizontal (`360px–430px` e desktop).
- Coerência com `j5-curadoria-visual.md` e `j5-motion-storytelling.md`.

## Regras Anti-Bluff (C6–C8)
- Validar build limpo (`ALLOW_DEMO_RESET=false`) e suíte `qaSuite` + `cloudOps.test.ts` após alteração visual ou CSS.
