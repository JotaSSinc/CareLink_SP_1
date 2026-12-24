# Registro Permanente de Sessões, Conversas e Decisões — CareLink SP

> **Regra de Continuidade (Zero Perda entre Compactações):**
> A janela de chat do AI Studio compacta o histórico automaticamente em sessões longas e os planos da cortina ficam fora da árvore do repositório. Por determinação explícita do Responsável (`2026-12-23`), **todos os planos, decisões de produto, auditorias e checkpoints de conversa devem ser registrados permanentemente em disco** dentro de `docs/planos/`, `docs/sessoes/` e `HANDOFF.md` — sem PII real e sem segredos (`C11`/`C12`) — para subirem integralmente ao GitHub na sincronização.

---

## Política de Sincronização Git (Transparência Zero-Bluff)
- **O que entra no GitHub ao sincronizar:** todo o código do aplicativo (`src/`, `public/`, `index.html`), toda a documentação (`docs/`, incluindo `docs/planos/` e `docs/sessoes/`), arquivos dos agentes (`AGENTS.md`, `.agents/subagentes/j5/*`), `HANDOFF.md`, `README.md` e arquivos de infraestrutura.
- **Limitação técnica real do ambiente:** o container do AI Studio não possui repositório `.git` conectado ao terminal (`git push` via CLI = `NÃO EXECUTADO`), nem exporta automaticamente o transcript bruto de mensagens compactadas anteriormente pela plataforma. A sincronização real com o GitHub ocorre pelo painel **GitHub** do AI Studio, e este log preserva fielmente cada pedido, decisão e entrega a partir da memória em disco.

---

## Linha do Tempo Consolidada da Sessão (`2026-12-22` → `2026-12-23`)

### 1. Sincronização de Documentação, Deck CEO & Staging Worker Live (`2026-12-22`)
- **Pedido do Responsável:** Atualizar documentações e deck do CEO refletindo o staging Worker ativo (`https://carelink-sp-staging.jstracci-inc.workers.dev/`) e preparar envio ao Git.
- **Entregue e verificado:** `docs/apresentacao-ceo.html` (12 slides), `docs/index.html`, `docs/01..06-*.md`, `/ceo`, `/docs`, `HANDOFF.md`, `README.md` sincronizados com `549/549` testes verdes.

### 2. Deck Comercial CMF Studio (10 Slides) & Elevação Visual Cirúrgica Camadas 1–2 (`2026-12-22`)
- **Pedido do Responsável:** Validar e executar duas frentes combinadas:
  1. Novo deck executivo standalone para a tese **"CMF Studio — Operações Autônomas & Fractional AI Officer"** (*Fase 1: The Fix Package 30d 50/50 → Fase 2: Infiltração & Fractional AI Officer MRR nas 4 camadas*), mantendo `docs/apresentacao-ceo.html` intacto.
  2. Elevação visual cirúrgica das Camadas 1 e 2 mantendo 100% das invariantes comerciais e LGPD.
- **Decisões confirmadas pelo Responsável:**
  - Incluir ambas as frentes;
  - Criar novo deck dedicado (`docs/apresentacao-cmf-studio.html`) preservando o anterior intacto;
  - Elevação cirúrgica na UI sem quebrar fluxos.
- **Entregue e verificado:** `docs/apresentacao-cmf-studio.html` (10 slides + simulador JS de Unit Economics/MRR + modal pitch 60s), melhorias na Vitrine, `/sou-enfermeiro`, Chat e Onboarding. Gate E5 verde: **`553/553` (`345` QA + `208` CloudOps, `FAIL=0`)**.

### 3. Hotfix P-7 — Feedback Real de Usuário: Cadastro Pesado e Lento (`2026-12-22`)
- **Relato do Responsável:** *"O usuário reclamou que tem muita informação e é difícil de acompanhar a quantidade de texto na hora de cadastrar, e tá muito lento também."*
- **Causa raiz identificada:** Formulário de cadastro acoplado dentro do painel gerencial monolítico (`ProfileOnboardingView.tsx`), salvando rascunho de forma síncrona a cada tecla e exibindo excesso de blocos informativos abertos simultaneamente.
- **Entregue e verificado:**
  - Extraído `src/components/onboarding/RegistrationFlowCard.tsx` com `React.memo`, leitura única do rascunho, debounce de `400ms` e `useDeferredValue`;
  - Separadas abas **Novo cadastro** vs. **Minha conta**;
  - Recolhidos blocos secundários em revelação progressiva mantendo 100% dos consentimentos obrigatórios LGPD e regras clínicas.
  - Gate E5 verde: **`555/555` (`346/346` QA + `209/209` CloudOps, `FAIL=0`)**.

### 4. Auditoria Completa da Versão Refatorada pelo Christian (`2026-12-23`)
- **Pedido do Responsável:** Inspecionar `https://carelink.cmf-materiais.pages.dev/` (versão refatorada pelo Christian) em modo somente leitura para mapear todos os ganhos e planejar o contra-ataque.
- **Achados técnicos e de UX registrados em disco:**
  - **Identidade visual (*Lavanda Acolhedora*):** Claro (`#fbfaff`, `#ffffff`, tinta `#2f2640` / `#645b76`, ação `#785daa` / `#64498f`, destaque `#f3edfd`, certo `#2b7444`/`#ddf6e4`, espera `#a84532`/`#ffe9e3`, conversa `#f6f2fe`/`#e4d9fb`); Escuro (`#120f18`, `#1e1927`, tinta `#f1eff6`/`#bab3cb`, ação `#c8b1ec`/`#ded0f6`).
  - **Tipografia & Linguagem:** fonte humanista variável `Commissioner`, escala fluida (`1.0625rem` corpo), português cotidiano sem startupês (*"CareLink SP: quem cuida, em que dia e em que turno"*, *"O combinado"*, *"Passagem do turno"*, *"Faltou alguém hoje"*, *"Número do encontro"*).
  - **Fluxos-chave identificados:**
    1. Trilha guiada em 3 passos (`Cuidado → Local → Data e hora`) + Comparação lado a lado (`Comparacao`);
    2. Motor real de escala semanal (`escala`: Dia 7h–19h, Noite 19h–7h, horário livre virando a madrugada, atalhos `Seg a sex` / `Sáb e dom` / `Todos os dias`) + tela inicial profissional `Minha semana`;
    3. Cadastro guiado em 4 passos (`GuiaProfissional`: cuidados → bairros → horários → conferência);
    4. Pedido estruturado (`PedidoPainel` / `PedidoNaConversa`) + código mútuo de chegada (`Carteira` / *"Número do encontro"*);
    5. Escudo interativo de privacidade (*"Fica guardado"* vs. *"Aparece na lista"*) + cenas interativas (`ComoFunciona`);
    6. Hubs dedicados por persona (`ContaFamiliaView`, `EquipesPainel`, `EntrarPainel`, `NurseLandingView` enxuta).
  - **Pontos onde nossa engenharia já supera e pode ampliar vantagem:** 555+ testes automatizados, 18 pontos de segurança, multiunidade PJ (`1..50`) + recibo fiscal NFSe/RPS, higiene de metadados (sem URL `ais-pre-...run.app` em canonical/og), zero `<svg>` inline nas camadas públicas (usando Canvas + CSS), além dos 6 diferenciais desenhados no Plano de Ataque.

### 5. Plano de Ataque & Registro Permanente no Git (`2026-12-23`)
- **Decisões confirmadas pelo Responsável:**
  - **Objetivo:** Trazer 100% dos ganhos do app do Christian para o nosso ambiente e **superar** a implementação dele mantendo todo o nosso processo CMF v3.1.0;
  - **Visual e tom:** **Lavanda acolhedora e linguagem cotidiana**;
  - **Prioridade:** **Todas as frentes integradas** (5 ondas verticais em Trilha Padrão);
  - **Persistência no Git:** Salvar tudo no repositório — aplicativo, arquivos de agentes, planos (`docs/planos/`) e memória de sessões/conversas (`docs/sessoes/`).
- **Artefatos salvos no repositório nesta rodada:**
  - `docs/planos/PLANO_ATAQUE_PARIDADE_SUPERACAO_CARELINK.md` (cópia integral do Plano de Ataque em 5 ondas);
  - `docs/sessoes/LOG_SESSOES_E_DECISOES.md` (este registro permanente);
  - Checkpoint incremental adicionado no topo de `HANDOFF.md`.
- **Próximo passo aguardando confirmação:** Sincronizar com o GitHub pelo painel do AI Studio e iniciar a execução da **Onda 1** (ou de todas as 5 ondas sequenciais) do Plano de Ataque em Trilha Padrão.

### 6. Execução Integral do Plano de Ataque (Ondas 1–5) + Validação Geral & Docs (`2026-12-23`)
- **Pedidos do Responsável:** *"Implementa tudo do plano: Plano de Ataque CareLink SP — Paridade Total e Superação Estratégica"* e *"Depois que terminar. Valida tudo, atualiza todas as documento e push git"*.
- **Entregue e verificado (Trilha Padrão SOMENTE):**
  - **Onda 1:** Paleta *Lavanda Acolhedora* Light/Dark (`src/index.css`), fonte `Commissioner` + URL canônica `https://carelinksp.com.br/` (`index.html`), novo `PrivacyShieldCanvas.tsx` (HTML5 `<canvas>` zero-SVG), `WelcomeGateView.tsx` e `ExplainerVideoModal.tsx` com cenas e escudo interativo.
  - **Onda 2:** Motor puro `weeklyScheduleEngine.ts`, comparador lado a lado `ComparisonDrawer.tsx` e trilha guiada em 3 passos com cobertura inteligente em `DirectoryView.tsx`.
  - **Onda 3:** Guia em 4 passos (`RegistrationFlowCard.tsx` com `escalaSemanal` + `<PrivacyShieldCanvas compact />`), `MinhaSemanaView.tsx` e `ContaFamiliaView.tsx` em `ProfileOnboardingView.tsx`.
  - **Onda 4:** `CarteiraDoEncontroModal.tsx` (código mútuo `CL-XXXX` + Passaporte PNG + Link Família), convite **Vídeo 15 min (R$ 0)** e horários exatos em `ChatView.tsx`, banner urgente *"Faltou alguém hoje"* em `PjRosterBatchPanel.tsx` e navegação dinâmica por persona em `App.tsx`.
  - **Onda 5:** `NurseLandingView.tsx` atualizada com seção `#como-funciona` e `<PrivacyShieldCanvas />`, novos testes **`QA-347..QA-354`** (`354/354`) e **`R-155a..R-155d`** (`213/213`), sincronização de `qualityMetrics.ts`, `HANDOFF.md`, `README.md` e toda a pasta `docs/`.
- **Gate E5 Pós-Edição:** `tsc --noEmit` (`0` erros), **`QA_TOTAL=354 PASS=354 FAIL=0`**, **`CLOUDOPS_TOTAL=213 PASS=213 FAIL=0`** (**`567/567` verdes**), build estrito com `SERVER_SECRETS_IN_BUNDLE=0`, `JARGON_HITS=0`, `NEW_VISUALS_SVG_MERMAID=0` e Trilha Crítica intocada. Sincronização final com GitHub disponibilizada via botão interativo **GitHub** do AI Studio (`git push` via CLI = `NÃO EXECUTADO`).

### 7. Paridade Visual Completa, Apresentação em Tela Cheia & Reels Animados 24s (`2026-12-23`)
- **Pedido do Responsável:** *"O ap. Nao tem a mesma cara, apres estação, e vídeos animações wue foi feita na versão dk chris"*.
- **Entregue e verificado (Trilha Padrão SOMENTE):**
  - **Apresentação em Tela Cheia (`WelcomeGateView.tsx` + `DemoModeBanner.tsx` + `BrandLogo.tsx`):** Substituída a porta estática pela apresentação em tela cheia com vídeo ambiente da enfermeira sob véu Lavanda, controles de pausa/tema/fechar, *"Encontre cuidado perto de você."*, 3 portas assimétricas, miniatura `Como funciona (24s)` + `Ver o vídeo` e botão *"Ver a apresentação"* no topo.
  - **Reels Stories 9:16 Animado em 4 Cenas (`ExplainerVideoModal.tsx` + `src/index.css`):** Player Stories 24s com barras animadas (`carelink-story-bar`), toque/setas para avançar, pausa e alternância para o filme completo em MP4 (`/assets/aistudio/gemini_generated_video_733b87ca_679182d8.mp4`), animando retrato 3D, calendário com ripples de toque (`carelink-tap-ripple`), combinado evoluindo no chat e Carteira do Encontro virando em 3D (`carelink-wallet-flip` com código `08 10`).
  - **Escudo Interativo, Carrossel & Cards Fotográficos (`PrivacyShieldCanvas.tsx`, `CareLinkMotionCarousel.tsx`, `DirectoryView.tsx`, `NurseLandingView.tsx`):** Reflexo especular ao ponteiro no `<canvas>` com 4 etiquetas flutuantes em vidro fosco (`carelink-shield-pill`), carrossel Lavanda sem jargão, 2 cartões fotográficos no Passo 1 da Vitrine (*Cuidado e companhia em casa* vs *Enfermagem com Coren ativo*) e vídeo ambiente na página `/sou-enfermeiro`.
  - **Regressão Co-Evoluída (`R-155a..R-155c`):** Varredura estrita estendida para `ExplainerVideoModal.tsx`, `CareLinkMotionCarousel.tsx`, `DemoModeBanner.tsx` e `BrandLogo.tsx` (`zero <svg> inline`, `JARGON_HITS=0`), preservando **`567/567` (`354/354` QA + `213/213` CloudOps)** e Trilha Crítica intocada (`TRAVADA`).

### 8. Polimento Integral Lavanda Acolhedora, Carteira 3D & Varredura de 23 Componentes (`2026-12-23`)
- **Pedido do Responsável:** *"Ainda nao esta co.pleto ou polished igual o do Chris."*
- **Entregue e verificado (Trilha Padrão SOMENTE):**
  - **Carteira do Encontro 3D (`CarteiraDoEncontroModal.tsx` + `src/index.css`):** Cartão físico tridimensional interativo com inclinação por ponteiro (`perspective(1100px)`), brilho especular dinâmico e giro completo (`flip 180deg`) para o verso por clique/arrasto (corrigido campo de avatar para `pro?.avatarUrl`), mantendo código mútuo, Passaporte PNG e Link da Família.
  - **Polimento de Chat, ProfileDrawer & Identidade (`ChatView.tsx`, `ProfileDrawer.tsx`, `BrandLogo.tsx`, `Avatar.tsx`):** `ProfileDrawer.tsx` atualizado para `#fbfaff`/`#1e1927` com botões `.carelink-gel-soft`/`.carelink-gel-emblem`; `ChatView.tsx` com lista lateral `#f3edfd` + borda `#785daa`, paywall em vidro fosco, balões brancos vs. lavanda `#e4d9fb`, selos menta/coral (`#ddf6e4`/`#ffe9e3`), confirmação de proposta aceita com alto contraste e CTA de envio `.carelink-gel-emblem`.
  - **Varredura Completa em 23 Arquivos de Camadas 1 e 2:** Eliminação de 100% dos hexes pré-Lavanda (`#820ad1`, `#0d0d12`, `#101018`, `#f6eefc`, `#faf9f7`), correção de espaços em `rgba(120,93,170,` nas classes `shadow-[...]` em 9 arquivos e adoção de `.carelink-gel-emblem` nos CTAs primários de `AuthSessionModal`, `CheckoutModal`, `SupportHelpSheet`, `ShiftPassportModal` e `DirectoryView`, mantendo Camada 3 (`/ceo`, `/admin`, `/docs`) isolada.
  - **Regressão Co-Evoluída (`R-155b` & `R-155e`):** Fortalecido `R-155b` e adicionado `R-155e` em `src/server/cloudOps.test.ts` + sincronização de `src/lib/qualityMetrics.ts`, `HANDOFF.md`, `README.md` e `docs/*` para **`354/354` QA + `214/214` CloudOps = `568/568` (`FAIL=0`)**. Trilha Crítica intacta (`TRAVADA`); CLI `git push` e Cutover Cloud (`D1–D5`) permanecem `NÃO EXECUTADO` (sincronização GitHub disponibilizada via botão interativo **GitHub** do AI Studio).
## Checkpoint #9 — Evolução Estrutural de Clareza, Ritmo Visual e De-Cluttering (Trilha Padrão)

- **Motivação:** Feedback direto (*"Ainda tem muito que evoluir"*): apesar da paleta Lavanda e dos recursos implementados, a experiência ainda empilhava múltiplas faixas duplicadas acima da vitrine, tinha controles concorrentes na tela de abertura e caixas aninhadas nas áreas logadas.
- **Evoluções aplicadas (Trilha Padrão exclusivamente):**
  1. **Apresentação Editorial (`src/components/WelcomeGateView.tsx`):** Unificado o gatilho de vídeo/história no herói + adicionada narrativa visual assimétrica em 3 passos (`01` agenda real · `02` vídeo de 15 min · `03` Carteira do Encontro 3D com `R$ 0` comissão) + faixa limpa de regras e valores claros (Família Grátis · Pro `60d` grátis / `R$ 25/mês` · PJ `R$ 100/mês` Dia 1) abaixo do `PrivacyShieldCanvas`.
  2. **História Animada (`src/components/ExplainerVideoModal.tsx`):** Transição limpa por estado na Cena 3 (`Aguardando` -> `Aceito`), contador de cenas (`01/04`), navegação explícita anterior/próxima e todos os alvos táteis `>= 44px`.
  3. **Topo & Vitrine (`src/App.tsx`, `src/components/DirectoryView.tsx`):** Cabeçalho mais leve (botões secundários ghost), `PersonaMomentPanel` recolhível em faixa compacta na aba Explorar (corrigindo padding duplo), trilha guiada em 3 passos ~40% mais compacta com atalhos de cuidado em rolagem horizontal única, remoção da faixa duplicada de filtros e exibição da agenda semanal real (`formatWeeklyScheduleSummary`) direto nos cards de profissionais.
  4. **Chat & Áreas do Usuário (`src/components/ChatView.tsx`, `src/components/MinhaSemanaView.tsx`, `src/components/ContaFamiliaView.tsx`):** Removida barra lateral grossa (`border-l-4`) na lista de conversas, eliminados cartões aninhados em `MinhaSemanaView` e `ContaFamiliaView` (divisórias finas editoriais) e garantidos alvos táteis `>= 44px` em toda a grade semanal e ações de conta.
- **Trilha Crítica:** Intacta (`worker/index.ts`, `wrangler.toml`, `infra/**`, `.github/**`, `package.json`, `metadata.json`, `AGENTS.md`).

## Checkpoint #10 — Reconstrução Visual Editorial, Objetos 3D Táteis, 15 Skills `obra/superpowers` & 3 Novos Skills J5 (`570/570` · 2026-12-23 · Trilha Padrão)

- **Motivação:** Pedido direto para copiar os skills de `obra/superpowers`, criar novos subagentes de curadoria visual para a camada J5 e reconstruir radicalmente o layout público e logado do CareLink SP para atingir e superar o nível de curadoria editorial da versão de referência do Christian.
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. **Camada Superpowers & J5 (`.agents/skills/superpowers/*` + `.agents/subagentes/j5/*`):** Copiados os **15 skills** oficiais do `obra/superpowers` com manifesto `README.md` subordinado ao CMF v3.1.0 (`C4`, `C9`, `C14`, `C19`). Criados **3 novos subagentes J5** (`j5-curadoria-visual.md`, `j5-paridade-benchmark.md`, `j5-motion-storytelling.md`), atualizado `j5-design-unslop.md` para **Lavanda Acolhedora + Commissioner** e atualizado `.agents/subagentes/j5/README.md` (8 subagentes).
  2. **Objetos 3D Táteis Lavanda (`src/assets/o3Assets.ts` + `src/assets/images/o3_*.jpg`):** Geradas 6 peças 3D coesas em porcelana/vidro fosco Lavanda (`familiaCuidado`, `enfermagemCoren`, `clinicaEquipe`, `turnoDia`, `turnoNoite`, `horarioLivre`) com empacotamento estático Vite (zero `<svg>` inline).
  3. **Abertura `100dvh` & Escudo com Física `--salto` (`src/index.css`, `src/components/WelcomeGateView.tsx`, `src/components/PrivacyShieldCanvas.tsx`):** Título Commissioner fluido, 3 portas táteis `.carelink-o3`, curva `--salto` e sucção elástica escalonada (`0ms / 90ms / 180ms / 270ms`, `data-vendo="guardado"|"lista"`) nas 4 pílulas translúcidas do escudo.
  4. **Assistente Progressivo 1-Passo-Por-Vez (`src/components/DirectoryView.tsx`):** Reconstrução completa da busca em assistente focado de 1 etapa aberta por vez (`1. Cuidado` com peças 3D → `2. Onde` com lista limpa de bairros e contagem ao vivo → `3. Quando` com 3 cartões táteis 3D Dia/Noite/Outro horário + botão único `Ver quem atende`), recolhendo numa cápsula resumo editável de 1 linha para colocar os cards fotográficos imediatamente acima da dobra.
  5. **Carteira 3D & Cadastro Guiado (`src/components/CarteiraDoEncontroModal.tsx`, `src/components/onboarding/RegistrationFlowCard.tsx`):** Resumo editorial em divisórias finas na Carteira 3D e emblemas `.carelink-o3` + CTAs `.carelink-gel-emblem` no guia de 4 passos.
  6. **Suíte & Sincronização (`R-156a`, `R-156b`):** Elevada para **`354/354` QA + `216/216` CloudOps = `570/570` (`FAIL=0`)**, mantendo Trilha Crítica intocada (`TRAVADA`).

## Checkpoint #11 — Paridade Editorial Onda 2: Palco Split-Stage com Mapa Vivo, Calendário 7 Colunas, Cards 4:5, Cinema 16:9, Topo Flutuante & Chat Lavanda (`572/572` · 2026-12-23 · Trilha Padrão)

- **Motivação:** Feedback direto exigindo salto definitivo de curadoria visual, respiro e paridade estrutural com a versão de referência do Christian.
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. **Casca Flutuante & Abertura `100dvh` (`src/index.css`, `src/App.tsx`, `src/components/WelcomeGateView.tsx`):** Removida a faixa de demonstração acima do vídeo de abertura e do cabeçalho fixo (movida discretamente para o rodapé); criado cabeçalho flutuante translúcido `.carelink-floating-bar`, abertura `100dvh` limpa em tela cheia e moldura `.carelink-o3-on-dark` para objetos 3D sobre superfícies escuras.
  2. **Mapa Vivo Fixo `stageMode` (`src/components/SpCoverageRadar.tsx`):** Novo modo palco sem cabeçalho de painel, com pílula translúcida de resumo, zoom flutuante e pinos clicáveis de bairros de SP e ABC.
  3. **Vitrine Split-Stage, Calendário Real & Cards 4:5 (`src/components/VisualDateCalendar.tsx`, `src/components/DirectoryView.tsx`):** Palco dividido desktop (`43%` folha progressiva + lista / `57%` mapa fixo) e mobile (mapa fixo no topo + folha branca arredondada deslizando por cima), 2 cartões fotográficos editoriais + 3 atalhos `.carelink-o3` no Passo 1, novo calendário visual de 7 colunas sem `<svg>` no Passo 3, cápsula resumo em 3 segmentos (*Cuidado · Onde · Quando*), cards horizontais de retrato `4:5` (`.carelink-editorial-profile`) com especialidades em `<details>` recolhível e bloco de vídeo widescreen `16:9` abaixo da lista.
  4. **Ficha de Perfil & Chat Sereno (`src/components/ProfileDrawer.tsx`, `src/components/ChatView.tsx`):** Retrato editorial `4:5` + faixa de métricas em divisórias finas (zero pílulas excedentes) na ficha de perfil e canvas de conversa Lavanda suave (`#f6f2fe` / `#191522`) com balões arredondados e barra de envio translúcida.
  5. **Suíte & Sincronização (`R-157a`, `R-157b`):** Elevada para **`354/354` QA + `218/218` CloudOps = `572/572` (`FAIL=0`)**, com Trilha Crítica intacta (`TRAVADA`).

## Checkpoint #12 — Paridade 1:1 com as 7 Telas de Referência: 11 Esculturas 3D Clay Transparentes, Pastel Lavanda, Grade 3×2, Nav Pílula & Chat Unificado (`574/574` · 2026-12-23 · Trilha Padrão)

- **Motivação:** Alinhamento visual 1:1 às 7 capturas móveis de referência enviadas pelo responsável preservando integralmente regras de negócio, tabelas, segurança e governança documental.
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. **11 Recortes 3D Clay Transparentes (`src/assets/clay/*.png` + `src/assets/o3Assets.ts`):** Geradas e recortadas em PNG32 transparente 11 esculturas (`casa_coracao`, `esteto_lavanda`, `clinica_pastel`, `chat_coracao`, `video_celular`, `calendario_coracao`, `banheira`, `cama_posop`, `curativo_gaze`, `vaso_flores`, `seringa_frasco`), exportadas em `CLAY_ICONS` e mapeadas em `O3_ASSETS`.
  2. **Tokens Pastel Lavanda & Abertura Diurna (`src/index.css`, `src/components/WelcomeGateView.tsx`):** `.carelink-o3` convertido para sombra projetada sem moldura quadrada; adicionados `.carelink-pastel-cta`, `.carelink-nav-pill` e `.carelink-clay-card`; hero diurno luminoso fundindo em `#faf8ff` com portas pastel e esculturas flutuantes.
  3. **Vitrine, Chat, Nav Flutuante & Rodapé (`src/components/DirectoryView.tsx`, `src/components/ChatView.tsx`, `src/App.tsx`, `src/components/PwaControls.tsx`):** Faixas dinâmicas de atividade recente, cards fotográficos com esculturas sobrepostas (`-bottom-5 right-1`), grade `3×2` branca de cuidados, seção *Bem recomendados* (`Todos | Cuidadores | Enfermagem`), bloco *Do primeiro oi até o combinado* (3 cards horizontais + *Ver minhas conversas →*), faixa superior *Perfis fictícios | Ver como família ⌄*, nav mobile em cápsula flutuante (`Encontrar | Conversas | Conta`), lista de `Conversas` em card branco único com linha ativa `#f2ecfb` e *Turno combinado*, e rodapé calmo com pílula pastel *Instalar app*.
  4. **Suíte & Sincronização (`R-158a`, `R-158b`):** Elevada para **`354/354` QA + `220/220` CloudOps = `574/574` (`FAIL=0`)**, com 13 arquivos documentais sincronizados e Trilha Crítica intocada (`TRAVADA`).

## Checkpoint #13 — Refino Fino Mobile & Subtelas 1:1 com as 7 Capturas (`574/574` · 2026-12-24 · Trilha Padrão)

- **Motivação:** Eliminar divergências residuais de espaçamento, bordas, peso de CTAs e densidade mobile comparando código real lado a lado com as 7 capturas enviadas (raspagem externa de `carelink.cmf-materiais.pages.dev` não indexada/indisponível via busca web).
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. **`WelcomeGateView.tsx`:** Retrato mais nítido sem névoa sobre o rosto, apenas 2 botões circulares no topo mobile (play/pausa + fechar), 3 portas `rounded-full` sem poluição interna e miniatura standalone ao lado de *Ver o vídeo*.
  2. **`DirectoryView.tsx` + `src/index.css`:** Mapa recolhido por padrão no mobile (acessível pelo botão `Mapa`, fixo no desktop), 2 pílulas de atividade em `#efe9fc` sem borda, Passo 1 aberto em `#faf8ff` com grade `3×2` sem borda e *Ver todos os cuidados* centralizado, esculturas `80–86px` (`-bottom-5 right-1`), pílula `Todos | Cuidadores | Enfermagem` sem borda, cards com `Conversar` pastel + botão circular de vídeo, copy literal de *Do primeiro oi até o combinado* e `.carelink-clay-card` com raio `26px`.
  3. **`Avatar.tsx`, `ChatView.tsx`, `ProfileDrawer.tsx`, `App.tsx`:** Avatares/monogramas circulares `rounded-full` (`#eee8f9`), card de conversas branco sem borda pesada, CTA do `ProfileDrawer` unificado em `.carelink-pastel-cta` e faixa `DemoModeBanner` recolhida para a linha final do rodapé.
- **Verificação:** `QA_TOTAL=354 PASS=354 FAIL=0`, `CLOUDOPS_TOTAL=220 PASS=220 FAIL=0` (`574/574`), `tsc --noEmit` 0 erros, build em `1.57s`, `SERVER_SECRETS_IN_BUNDLE=0`, zero `<svg>` inline/jargão/hexes legados nos 5 componentes auditados. Trilha Crítica intocada (`TRAVADA`). `git` CLI não inicializado no container (`not a git repository`).

## Checkpoint #14 — Superação da Referência: Abertura Calma Pausada, Refino Secundário Lavanda, Agendador Vídeo 15 min & Trilha Completa de Faturamento (`/planos` + `BillingCenterCard` + Simulador MRR) (`580/580` · 2026-12-24 · Trilha Padrão)

- **Motivação:** Evoluir além da referência do Christian ajustando a tela inicial para o retrato limpo pausado com cartão dividido de vídeo no rodapé esquerdo (conforme captura enviada), refinar todas as telas secundárias em *Lavanda Acolhedora*, implementar o agendador rápido de entrevista em vídeo de 15 minutos e estruturar toda a trilha comercial e de faturamento do aplicativo.
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. **Abertura Calma Pausada (`src/components/WelcomeGateView.tsx`):** Retrato diurno pausado por padrão (`useState(false)`), enquadramento equilibrado mobile (`h-[48dvh] max-h-[430px]`) e split 12 colunas com cartão `4:5` no desktop, além de cartão dividido de vídeo no rodapé esquerdo (*"Quem cuida, perto de quem precisa."* + foto + Play) ao lado de **Ver o vídeo**.
  2. **Refino Visual Secundário Lavanda (`ContaFamiliaView.tsx`, `MinhaSemanaView.tsx`, `CheckoutModal.tsx`, `NurseLandingView.tsx`, `PublicSlugProfileView.tsx`, `ProfileOnboardingView.tsx`):** Remoção de bordas pesadas, padronização de CTAs em `.carelink-pastel-cta`, avatares circulares, vídeo pausado por padrão em `/sou-enfermeiro`, impressão de recibo no checkout e links diretos para `/planos`.
  3. **Motor Puro de Faturamento & Página Pública `/planos` (`src/lib/billingJourneyEngine.ts`, `src/components/PlansBillingView.tsx`, `src/App.tsx`):** Novo motor 100% Web Standard (régua de trial `D45/D55/D59/carência 5d`, trilha 4 etapas, projeção MRR/margem e checklist `D1–D5` marcado `NAO_EXECUTADO`), nova rota pública `/planos` comparando PF (Grátis), Pro (60d grátis → R$ 25/mês · R$ 0 comissão) e PJ (R$ 100/mês/unidade Dia 1 com seletor `1..50`), `<EconomyCalculatorCard />`, FAQ e checkout direto.
  4. **Central de Assinatura, Agendador Vídeo 15 min & Simulador MRR (`BillingCenterCard.tsx`, `DirectoryView.tsx`, `ExecutiveHubView.tsx`):** Autoatendimento Pro/PJ na aba *Plano & Dados*, folha Lavanda de agendamento de vídeo 15 min acionada direto pelo botão circular de vídeo nos cards (respeitando cota PF `5/24h` e filtro `A4`), e simulador executivo MRR/margem + checklist `D1–D5` em CSS puro no `/ceo` (*Premissa / Simulação · Gateway Real: NÃO EXECUTADO*).
  5. **Suíte Co-Evoluída & Sincronização Documental (`src/lib/qualityMetrics.ts`, `src/lib/qaSuite.ts`, `src/server/cloudOps.test.ts`, 14 arquivos `docs/` + `HANDOFF.md` + `README.md`):** Adicionados `QA-355..QA-358` e `R-159a..R-159b` → **`358/358` QA + `222/222` CloudOps = `580/580` (`FAIL=0`)**. Trilha Crítica intocada (`TRAVADA`); gateway real Asaas/webhooks produção (`D1–D5`), `pgTAP` remoto e `git push` CLI permanecem `NÃO EXECUTADO`.

## Checkpoint #15 — Retrato Diurno Limpo na Abertura e `/sou-enfermeiro` sem Vídeo Escuro no Fundo (`580/580` · 2026-12-24 · Trilha Padrão)

- **Motivação:** Corrigir a sobreposição do vídeo promocional escuro atrás do título na abertura e em `/sou-enfermeiro` (captura enviada pelo responsável), garantindo contraste legível e reinício limpo do servidor de pré-visualização.
- **Entregas realizadas (Trilha Padrão exclusivamente):**
  1. Gerado e recortado retrato diurno limpo da cuidadora (`src/assets/images/welcome_caregiver_portrait_1798126463704.jpg`), importado estaticamente em `WelcomeGateView.tsx` com degradê suave `#faf8ff` acima do título (`h-[46dvh]`).
  2. Removidos todos os elementos `<video>` de fundo em `WelcomeGateView.tsx` e `NurseLandingView.tsx`; botão circular de Play no topo e em `/sou-enfermeiro` abrem diretamente o modal completo do vídeo.
  3. Co-evoluídos `R-155c` e `R-159a` (`src/server/cloudOps.test.ts`) garantindo zero `<video>` no fundo da abertura e de `/sou-enfermeiro`, mantendo **`358/358` QA + `222/222` CloudOps = `580/580` (`FAIL=0`)** e Trilha Crítica intocada (`TRAVADA`).
