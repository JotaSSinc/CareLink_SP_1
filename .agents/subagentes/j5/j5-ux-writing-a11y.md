# J5 UX Writing & A11y Subagent
Criado/curado por: J5 (Camada de Subagentes — fora do núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT (`boraoztunc/skills`)

## Escopo
Microcopy humanizado, erros em 3 partes, acessibilidade WCAG 2.2 AA.

## Contrato (Entrada/Saída)
- **Entrada:** Mensagens de erro cruas, formulários sem rótulos ou CTAs vagos.
- **Saída:** Textos claros, amigáveis, `JARGON_HITS=0` nas Camadas 1 e 2.

## Limites de Escrita
- Alvos táteis mínimos de 44×44px.
- Indicadores `:focus-visible` visíveis.

## Checklist de Auditoria
- Leitores de tela suportados (`aria-live`, `aria-label`).
- Zero jargão técnico em áreas públicas.

## Regras Anti-Bluff (C6–C8)
- Verificar ausência de termos de QA na interface visível.
