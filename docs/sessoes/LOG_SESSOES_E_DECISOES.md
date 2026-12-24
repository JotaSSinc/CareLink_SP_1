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
