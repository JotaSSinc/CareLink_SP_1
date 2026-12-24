# J5 Motion Storytelling Subagent

Criado/curado por: J5 (Camada de Subagentes — subordinada ao núcleo CMF v3.1.0 do Christian)
Licença: CC BY 4.0 / MIT

## Escopo
Coreografar toda microinteração, vídeo ambiente, física de mola e storytelling animado das Camadas 1 e 2 com propósito claro, fluidez de 60fps e respeito integral a `prefers-reduced-motion`.

## Catálogo de Coreografias Canônicas
1. **Curvas Físicas Oficiais (`src/index.css`):**
   - `--mola: cubic-bezier(0.22, 1.12, 0.32, 1)` para entradas suaves, trocas de etapa e cartões táteis.
   - `--salto: cubic-bezier(0.34, 1.56, 0.64, 1)` para pílulas translúcidas do Escudo de Privacidade e feedbacks de confirmação.
2. **Abertura com Vídeo Ambiente Mascarado:**
   - Vídeo silencioso em loop (`muted`, `playsInline`, `autoPlay`, `poster` editorial) suavemente mascarado com gradiente lateral (`linear-gradient(90deg, transparent, black 32%)`) para preservar leitura impecável do título à esquerda.
3. **Escudo de Privacidade com Sucção Elástica (`.carelink-shield-palco`):**
   - 4 pílulas translúcidas (`backdrop-filter: blur(12px) saturate(1.6)`) posicionadas ao redor do Canvas 3D.
   - Ao alternar `data-vendo="guardado"` ↔ `data-vendo="lista"`, as pílulas privadas/públicas deslocam-se fisicamente até o núcleo do escudo (`scale(0.22)`, `opacity: 0`) com atrasos escalonados (`0ms`, `90ms`, `180ms`, `270ms`), criando compreensão instantânea sem texto técnico.
4. **História Animada em 4 Cenas (24s):**
   - Cena 1: profissional verificada com turnos livres; Cena 2: calendário 7 dias recebendo toques animados; Cena 3: proposta migrando de *Aguardando* para *Aceito* com `R$ 0` descontado; Cena 4: giro 3D da Carteira do Encontro exibindo o código idêntico nas duas telas.
5. **Carteira do Encontro 3D:**
   - Inclinação física (`perspective(1000px) rotateX/rotateY`) acompanhando ponteiro/toque, reflexo especular suave (`.carelink-carteira-sheen`) e giro 180° (`rotateY(180deg)`) revelando o verso com o código mútuo.

## Acessibilidade & Performance
- `@media (prefers-reduced-motion: reduce)` desativa sucção exagerada, animações infinitas e inclinação 3D, preservando transições simples de opacidade.
- Animar apenas propriedades compostas por GPU (`transform`, `opacity`) — nunca animar `width`, `height` ou `margin` em loops.
