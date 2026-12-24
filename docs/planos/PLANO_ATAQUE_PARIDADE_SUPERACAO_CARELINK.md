# Plano de Ataque CareLink SP — Paridade Total e Superação Estratégica

- **Criado em:** `2026-12-23`
- **Status:** **EXECUTADO EM TRILHA PADRÃO (`Ondas 1–5 + Polimento Integral Lavanda` concluídos · `570/570` verdes)** — pronto para sincronização GitHub (`show_aistudio_action`)
- **Trilha:** **Trilha Padrão** (`src/**`, `index.html`, `docs/**`, `HANDOFF.md`, `README.md`) · **Trilha Crítica (`TRAVADA`)**
- **Benchmark Auditado:** `https://carelink.cmf-materiais.pages.dev/` (versão refatorada pelo Christian)
- **Verificação Final Pós-Execução (`Gate E5`):** **`570/570`** (`354/354` QA + `216/216` CloudOps, `FAIL=0`)

---

Elevar o CareLink SP para absorver 100% dos ganhos de clareza, acolhimento visual (*Lavanda Acolhedora*) e linguagem cotidiana da versão refatorada pelo Christian — e superá-la combinando simplicidade extrema com nossa arquitetura de produção, privacidade estrutural LGPD, motor completo de escalas semanais, entrevista rápida por vídeo e carteira unificada do encontro, sem perder nenhuma invariante comercial ou de engenharia.

## User Review & Critical Decisions

> [!IMPORTANT]
> As diretrizes centrais deste plano refletem as escolhas confirmadas pelo Responsável na etapa de planejamento. A execução seguirá estritamente em **Trilha Padrão** (mantendo a Trilha Crítica de infraestrutura, Worker, migrações de banco, pacotes e governança intocada) e preserva todas as regras comerciais e de privacidade já validadas.

- **Objetivo Confirmado:** Alcançar paridade completa com cada ganho de experiência da versão do Christian e entregar diferenciais reais que elevam o produto a um patamar superior de confiança, velocidade e conversão.
- **Identidade Visual e Tom de Voz Confirmados:** **Lavanda acolhedora e linguagem cotidiana** — substituição de jargão técnico/startupês por português brasileiro natural, calmo e acessível para pessoas de baixa afinidade digital, com suporte impecável nos modos Claro e Escuro.
- **Prioridade Confirmada:** **Todas as frentes integradas** — executadas em 5 ondas verticais coerentes, mantendo o aplicativo compilando, leve e com 100% dos testes determinísticos verdes ao final.
- **Decisão Recomendada de Tipografia e Ícones (Padrão Sugerido):** Adotar a fonte humanista **Commissioner** (carregada com fallback limpo do sistema) para títulos e leitura confortável em telas móveis, mantendo zero `<svg>` inline nas camadas públicas e usando exclusivamente Canvas/CSS puro para o Escudo Interativo de Privacidade e gráficos visuais.

---

## 1. Overview & Core Concept

### O Que o Produto Passa a Entregar
O CareLink SP deixa de parecer um portal complexo cheio de filtros técnicos e passa a operar como uma **conversa calma e guiada** em três perguntas simples — *quem cuida, em que dia e em que turno* — sem abrir mão da robustez clínica, jurídica e financeira que sustenta operação real em São Paulo e Grande ABC.

### Públicos-Alvo e Papéis (3 Portas Claras)
- **Famílias (PF — Grátis, até 5 novas conversas por 24h):** Pessoas buscando cuidado domiciliar para um familiar, muitas vezes em momento de urgência ou cansaço emocional, precisando de respostas diretas, comparação lado a lado e segurança na chegada do profissional.
- **Profissionais de Enfermagem e Cuidadores (Pro — 60 dias grátis, depois R$ 25/mês fixo e R$ 0 de comissão):** Enfermeiros, técnicos, auxiliares (com conferência privada de Coren-SP) e cuidadores (bloqueados matematicamente de procedimentos privativos de enfermagem) que querem organizar sua semana, receber pedidos completos e ficar com 100% do valor combinado.
- **Clínicas e ILPIs (PJ — R$ 100/mês por unidade, desde o Dia 1):** Coordenadores de escala que precisam montar equipes fixas, convidar em lote, acionar plano de cobertura imediata (*"Faltou alguém hoje"*) e acompanhar múltiplas unidades com recibo fiscal.

### Matriz de Superação: Paridade + 6 Diferenciais Exclusivos
Tudo o que a versão do Christian faz bem será incorporado nativamente — e superado em seis frentes concretas:

| Frente | Ganho da Versão do Christian (Paridade 100%) | Nosso Diferencial para Superar |
| :--- | :--- | :--- |
| **1. Conhecer antes de fechar** | Menciona *"conheça por vídeo"* na promessa e lista entrevistas na agenda. | **Convite de Vídeo-Conhecimento (15 min) em 1 toque** dentro da conversa e do pedido, com janela de horário, lembrete de privacidade e confirmação mútua antes do plantão. |
| **2. Busca sem beco sem saída** | Trilha em 3 passos (*Cuidado → Local → Data e hora*) + comparação lado a lado. | **Cobertura Inteligente + Alerta de Vaga:** quando o filtro exato tem poucos nomes, sugere bairros vizinhos com tempo/distância, explica o encaixe em português simples e cria alerta *"Me avise se alguém ficar livre"* salvo na Conta da Família. |
| **3. Confiança visual em 2 segundos** | Escudo interativo (*Fica guardado* vs. *Aparece na lista*). | **Escudo Interativo em Canvas + Espelho Ao Vivo no Cadastro:** animação fluida sem SVG na entrada **e** no último passo do cadastro, onde o profissional vê CPF/WhatsApp/Coren trancarem atrás do escudo enquanto seu cartão público aparece limpo. |
| **4. Dia do atendimento sem ansiedade** | *"Número do encontro"* exibido para conferência na chegada. | **Carteira do Encontro Unificada:** combina o *Número do encontro* mútuo + nosso Passaporte do Plantão (imagem PNG sem dados privados) + Link ao vivo da Família (revogável em 1 clique) num único cartão de tranquilidade. |
| **5. Valor financeiro transparente** | Página *"Seu trabalho, no seu tempo"* enxuta e direta. | **Visão "Quanto fica no seu bolso"** discreta na página profissional e em *Minha semana*: mostra em reais o total dos turnos confirmados sem comissão (`R$ 0`) comparado ao desconto típico de agências (20%–30%), mantendo o visual sereno. |
| **6. Engenharia de produção real** | Fluxo enxuto de front-end estático. | **Backbone Completo Preservado:** 568 asserções automatizadas (`354 QA + 216 CloudOps`), 18 controles de segurança, multiunidade PJ (`1..50`), recibos fiscais, proteção antifraude no chat, Camada 3 (Admin/CEO/Docs) isolada no rodapé e higiene total de metadados (sem URLs temporárias vazadas). |

---

## 2. User Experience & Visual Design

### Fluxos Principais do Usuário (Zero Parede de Texto)

1. **Entrada e Explicação Visual (*Como funciona* + *Escudo de Privacidade*):**
   - Abertura acolhedora: *"CareLink SP: quem cuida, em que dia e em que turno"* com subtítulo claro (*"Cuidadores e enfermagem para sua família ou clínica. Converse, conheça por vídeo e combine o dia."*).
   - **Cenas Interativas (*Como funciona*):** 4 cenas curtas com botão *Próxima cena* explicando busca, conversa segura, vídeo rápido e encontro confirmado — sem blocos longos de texto.
   - **Escudo Interativo:** alternância imediata entre **"Fica guardado"** (CPF, telefone, sobrenome, número do Coren) e **"Aparece na lista"** (primeiro nome + inicial, bairro, selo verificado e avaliações).

2. **Descoberta Guiada em 3 Passos + Comparação Lado a Lado (Família e Clínica):**
   - **Passo 1 — Cuidado:** cartões táteis dos cuidados mais pedidos (ex.: *Companhia e banho*, *Pós-operatório*, *Curativos e medicação*, *Noite tranquila*) com atalho expansível *"Ver todos os cuidados"*.
   - **Passo 2 — Local:** busca instantânea por bairro ou região de São Paulo e Grande ABC.
   - **Passo 3 — Data e hora:** escolha do dia no calendário rápido + turno (*Dia 7h–19h*, *Noite 19h–7h* ou horário livre com virada de madrugada) filtrando apenas quem realmente atende naquela janela.
   - **Lado a Lado (*Comparar*):** selecionar até 3 profissionais para comparar cuidados, bairros, disponibilidade no dia escolhido, avaliações e faixa de referência em uma grade limpa.

3. **Pedido Estruturado, Vídeo-Conhecimento e Carteira do Encontro:**
   - Em vez de começar uma conversa no escuro, a família ou clínica envia um **Pedido Completo** (*Quando, Bairro, Para quê, Quanto oferece por turno e recado sem dados pessoais*) ou um convite de **Vídeo-Conhecimento de 15 min**.
   - Na conversa, o profissional vê o cartão estruturado do combinado e responde com 1 toque: **Aceitar**, **Propor outro horário/valor** ou **Recusar com educação**.
   - Assim que confirmado, nasce a **Carteira do Encontro** com o **Número do Encontro** (conferido por ambos na porta), acesso rápido ao Passaporte PNG e ao link de acompanhamento para familiares.

4. **Jornada do Profissional (*Guia em 4 Passos* + *Minha Semana*):**
   - **Cadastro Ultraleve em 4 Telas:** (1) *Quais cuidados você oferece?* (com bloqueio gentil e imediato caso cuidador marque cuidado exclusivo de enfermagem), (2) *Onde você atende?* (bairros), (3) *Quando você atende?* (grade visual semanal com atalhos *Seg a sex*, *Sáb e dom*, *Todos os dias* e turnos Dia/Noite/personalizado), (4) *Confira como você aparece* (espelho ao vivo + escudo de privacidade + dados privados mínimos e consentimentos claros).
   - **Minha Semana (Tela Inicial do Profissional):** visão direta de *Entrevistas por vídeo*, *Turnos combinados*, *Dias livres*, edição rápida de horários em 1 toque e resumo discreto do valor integral no bolso.

5. **Hubs Dedicados por Persona (Navegação Máxima de 3 a 4 Itens):**
   - **Família:** `Encontrar` · `Conversas` · `Minha conta` (pessoas guardadas, alertas de vaga aberta, histórico de combinados e controle LGPD em 1 clique).
   - **Profissional:** `Minha semana` · `Conversas` · `Minha ficha` (perfil público, verificação, assinatura com cancelamento em 1 clique e aviso de carência de 5 dias).
   - **Clínica / ILPI (PJ):** `Encontrar` · `Equipes` (listas fixas, convite em lote e botão urgente *"Faltou alguém hoje"*) · `Conversas` · `Conta` (unidades, cobrança transparente Dia 1 e recibos).
   - **Porta de Entrada Unificada (*Entrar*):** 3 portas nítidas (*Sou família*, *Sou profissional*, *Sou clínica ou ILPI*) sem formulários intimidadores.

### Identidade Visual e Tema (*Lavanda Acolhedora*)

- **Direção Estética:** Editorial sereno e acolhedor voltado a cuidado humano — superfícies limpas com leve calor lavanda, zero cara de painel técnico frio, contraste AA/AAA rigoroso para leitura fácil sob luz forte ou em celulares simples.
- **Paleta de Cores e Atmosfera (Modo Claro e Modo Escuro com Paridade Total):**
  - *Modo Claro (Papel Lavanda):* fundo `--background: #fbfaff`, cartões elevados `--surface: #ffffff`, texto principal `--foreground: #2f2640`, texto secundário `--muted-foreground: #645b76`, bordas suaves `--border: #ebe6f3`, ação principal `--primary: #785daa` (hover `--primary-strong: #64498f`), destaque suave `--accent: #f3edfd`, confirmação `--success: #2b7444` sobre `#ddf6e4`, alerta gentil `--warning: #a84532` sobre `#ffe9e3`, turno noite `#f2edfc` / `#e2d6fa` e conversa em `#f6f2fe` com balão próprio `#e4d9fb`.
  - *Modo Escuro (Ameixa Noturna):* fundo `--background: #120f18`, cartões `--surface: #1e1927`, texto principal `--foreground: #f1eff6`, secundário `--muted-foreground: #bab3cb`, bordas `--border: #393346`, ação `--primary: #c8b1ec` (hover `#ded0f6`), confirmação `#6fdd97`, alerta `#ff9d86` e conversa `#191522` com balões `#4d3f69` e `#2b263a`.
- **Tipografia e Hierarquia:**
  - Fonte primária **Commissioner** (humanista, abertura generosa de caracteres e excelente legibilidade para quem tem baixa afinidade digital) combinada com **JetBrains Mono** apenas para códigos numéricos (*Número do encontro*, valores alinhados em `tabular-nums`).
  - Escala fluida: corpo confortável `1.0625rem` (`17px`), títulos de seção `clamp(1.4rem, 1.2rem + 0.7vw, 1.8rem)` e título principal `clamp(2.1rem, 1.35rem + 2.6vw, 3.35rem)`.
- **Ergonomia Mobile-First (`360px–430px`) e Expansão Desktop (`max-w-6xl`):**
  - Todo alvo clicável com mínimo de `44×44px` (`48px` nos botões primários).
  - Barra superior compacta (`<= 56px`) + navegação inferior na zona natural do polegar, respeitando o teto de no máximo `15%` da tela ocupado por elementos fixos e `pb-safe` para telas com gestos.
  - Em telas desktop, expansão fluida em 2–3 colunas com painéis laterais equilibrados (sem prender o usuário numa faixa estreita no meio da tela).

### Feedback Interativo e Movimento
- **Curvas Táteis:** transições elásticas suaves (`cubic-bezier(0.22, 1.12, 0.32, 1)`), compressão tátil ao toque (`active:scale-[0.98]`), respeito absoluto a `prefers-reduced-motion`.
- **Estados Vazios Acolhedores:** nunca deixar tela morta; toda busca sem resultado oferece imediatamente bairros vizinhos, ajuste de turno em 1 toque e botão *"Me avise quando alguém ficar livre"*.
- **Toasts e Rollback Limpo:** ações críticas (salvar pessoa, enviar pedido, aceitar turno, cancelar assinatura) dão resposta visual imediata (`< 100ms`) com proteção contra duplo clique e recuperação limpa se alguma regra de negócio bloquear a ação.

---

## 3. Key Product Decisions & Trade-Offs

### Decisão 1 — Execução em 5 Ondas Verticais (Sem Quebrar o App Existente)
1. `[x]` **Onda 1 — Identidade Lavanda, Linguagem Cotidiana, Navegação por Persona & Escudo Interativo:** tokens claros/escuros (`src/index.css`), tipografia *Commissioner* + `https://carelinksp.com.br/` (`index.html`), cenas *Como funciona* (`ExplainerVideoModal.tsx`), `WelcomeGateView.tsx` e Escudo de Privacidade em Canvas (`PrivacyShieldCanvas.tsx`).
2. `[x]` **Onda 2 — Motor Real de Escala Semanal + Trilha Guiada em 3 Passos + Comparação Lado a Lado:** horários estruturados em `src/lib/weeklyScheduleEngine.ts` (Dia 7h–19h, Noite 19h–7h, personalizado virando a noite), busca guiada por data/hora real e alternativas de bairros vizinhos (`DirectoryView.tsx`) e comparador lado a lado (`ComparisonDrawer.tsx`).
3. `[x]` **Onda 3 — Guia do Profissional em 4 Passos + Minha Semana + Conta da Família:** cadastro leve em 4 passos com espelho ao vivo e escudo (`RegistrationFlowCard.tsx`), tela inicial `MinhaSemanaView.tsx` e hub `ContaFamiliaView.tsx` ligados em `ProfileOnboardingView.tsx`.
4. `[x]` **Onda 4 — Pedido Estruturado, Vídeo-Conhecimento 15 min, Carteira do Encontro & Equipes PJ:** `CarteiraDoEncontroModal.tsx` (*Número do encontro `CL-XXXX`* + Passaporte PNG + Link Família), convite de vídeo 15 min e horário exato em `ChatView.tsx`, banner urgente *"Faltou alguém hoje"* em `PjRosterBatchPanel.tsx` e navegação dinâmica por persona em `App.tsx`.
5. `[x]` **Onda 5 + Polimento Integral Lavanda — Página Profissional Concisa, Carteira 3D, Chat/ProfileDrawer, Suíte `570/570` & Documentação:** `NurseLandingView.tsx` em Lavanda com 3 passos + `<PrivacyShieldCanvas />`, varredura completa das 23 telas/componentes das Camadas 1–2 (`#fbfaff`/`#785daa`), `CarteiraDoEncontroModal.tsx` 3D com inclinação e giro no verso, `ChatView.tsx` & `ProfileDrawer.tsx` polidos com `.carelink-gel-emblem`/`.carelink-gel-soft`, `QA-347..QA-354` (`354/354`) e `R-155a..R-155e` (`216/216`) totalizando **`570/570` (`FAIL=0`)**, auditoria zero-jargão/zero-SVG/zero-segredos e sincronização documental completa.

### Decisão 2 — Zero `<svg>` Inline nas Camadas Públicas (Canvas + CSS Puro + Ícones Padronizados)
- Escudo Interativo de Privacidade, ilustrações das cenas e indicadores visuais construídos com HTML5 Canvas e CSS puro, apoiados pela biblioteca de ícones já instalada.

### Decisão 3 — Performance Real e Carregamento Preguiçoso (*Lazy Chunks*)
- Cada grande tela isolada em blocos carregados sob demanda, com rascunhos salvos com debounce e busca com atualização diferida.

### Decisão 4 — Preservação Absoluta das Invariantes Comerciais, Clínicas e de Trilha Crítica
- Profissional `R$ 25/mês` (`60 dias grátis`, 1 trial por CPF/WhatsApp, `R$ 0` comissão, carência `5d`, cancelamento em 1 clique);
- Clínica/ILPI PJ `R$ 100/mês` por unidade desde o Dia 1 (sem trial);
- Família PF gratuita (cota anti-spam de `5` novas conversas/24h);
- Bloqueio clínico de cuidadores em procedimentos privativos de enfermagem, selo de recomendação objetivo, projeção pública sem PII, chat blindado e Camada 3 isolada no rodapé.

---

## 4. Technical Architecture & Data Strategy

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     SHELL RESPONSIVO (LAVANDA ACOLHEDORA)                  │
│   Navegação por Persona (3–4 itens) · Tema Claro/Escuro · Porta Entrar     │
└───────────────┬────────────────────────────┬───────────────────────────────┘
                │                            │
    ┌───────────▼───────────┐    ┌───────────▼───────────────────────────┐
    │   CAMADA 1 (PÚBLICA)  │    │        CAMADA 2 (ÁREA LOGADA)         │
    │ • Trilha 3 Passos     │    │ • Família: Conta, Guardados, Alertas  │
    │ • Escudo Canvas LGPD  │    │ • Pro: Minha Semana + Guia 4 Passos   │
    │ • Cenas Como Funciona │    │ • PJ: Equipes + "Faltou alguém hoje"  │
    │ • Comparar Lado a Lado│    │ • Conversas + Pedido + Vídeo 15 min   │
    │ • /sou-enfermeiro     │    │ • Carteira do Encontro (Código + PNG) │
    │ • Perfil Público Link │    │ • Assinatura (1 clique / Multi-PJ)    │
    └───────────┬───────────┘    └───────────┬───────────────────────────┘
                │                            │
                └──────────────┬─────────────┘
                               │  Seletores Sanitizados (Zero PII)
┌──────────────────────────────▼─────────────────────────────────────────────┐
│                    MOTOR DE DOMÍNIO PURO (SEM REGRA EM UI)                 │
│ • Motor de Escala Semanal (Dia/Noite/Madrugada · Match real por data/hora) │
│ • FSM de Pedido, Vídeo-Conhecimento (15 min), Acordo & Código do Encontro  │
│ • Regras Clínicas (bloqueio Coren), Selo Verificado, Cota 5/24h & Antifraude│
│ • Cobertura Inteligente (polos vizinhos + alertas) & Cálculo de Economia   │
└──────────────────────────────┬─────────────────────────────────────────────┘
                               │  Contratos Tipados & Rollback Otimista
┌──────────────────────────────▼─────────────────────────────────────────────┐
│             ADAPTADOR DE DADOS & PERSISTÊNCIA (LOCAL ↔ EDGE BFF)           │
│ • Sessão local resiliente (debounce/lazy) ↔ API Cloudflare Worker/Supabase │
│ • Camada 3 Isolada no Rodapé (/admin, /ceo, /docs, Kill Switches & QA)     │
└────────────────────────────────────────────────────────────────────────────┘
```
