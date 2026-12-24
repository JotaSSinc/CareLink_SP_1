# CareLink SP

Diretório SaaS B2B2C que conecta **Famílias (PF)**, **Clínicas e ILPIs (PJ)** e **Profissionais de Enfermagem e Cuidados** em São Paulo e Grande ABC — com **zero comissão por plantão**, verificação documental (**Coren-SP** / documentação de cuidador), **CareMatch Engine explicável**, **Radar Vivo SP & ABC (10 polos)**, **Passaporte PNG sem PII**, **Protocolo de Acordo + Confirmação Mútua + Plano B**, **Escalas em Lote PJ**, página pública **`/p/:slug` blindada (`A8`)** e **privacidade por desenho (LGPD)**.

> **Apresentação Executiva CEO (12 Slides):** **[Abrir apresentação standalone](https://jotassinc.github.io/CareLink_SP_1/docs/apresentacao-ceo.html)** ([`docs/apresentacao-ceo.html`](docs/apresentacao-ceo.html)) · **Deck CMF Studio · The Fix & MRR (10 Slides):** **[Abrir tese comercial](https://jotassinc.github.io/CareLink_SP_1/docs/apresentacao-cmf-studio.html)** ([`docs/apresentacao-cmf-studio.html`](docs/apresentacao-cmf-studio.html)) · **Portal Executivo Web:** **[Abrir documentação navegável](https://jotassinc.github.io/CareLink_SP_1/docs/)** · **Staging Worker Live:** **[`carelink-sp-staging.jstracci-inc.workers.dev`](https://carelink-sp-staging.jstracci-inc.workers.dev/)** · **Plano de Ataque & Memória:** [`docs/planos/`](docs/planos/PLANO_ATAQUE_PARIDADE_SUPERACAO_CARELINK.md) · [`docs/sessoes/`](docs/sessoes/LOG_SESSOES_E_DECISOES.md)
>
> **Estado atual do repositório:** Front-end, contratos BFF, **Ondas 1–5 + Polimento Integral Lavanda Acolhedora (Carteira 3D interativa · Chat & ProfileDrawer polidos · 23 telas/componentes das Camadas 1–2 em Lavanda pura · Busca Guiada 3 Passos · Comparador · Guia 4 Passos · Escala Semanal · Vídeo 15 min · Alerta PJ Urgente)**, **Faturamento Multiunidade PJ (`1..50` unidades)** e **Certificação de Segurança em 18 Pontos** validados (**Massa Sintética Aleatória `44/80` pros pré-carregada** + **F2-B · F3-A · F3-B · F3-C** + **Dossiê CMF & Seed Graphiti** · `11/11` requisitos em `detalhado`), **suíte de QA `358/358`**, **suíte CloudOps `222/222`** (**`580/580` testes verdes, `FAIL=0`**), **`56` endpoints HTTP Edge** (`49` em `ROUTE_ALLOWED_METHODS` + `5` rotas SSR [`/`, `/p/:slug`, `/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro`] + `2` dinâmicas [`GET /api/familia/acompanhar/:token`, `GET /api/plantao/passagem/:token`]; **`45` client-callable em `carelinkApi.ts`**), **migrations SQL `0001–0007`**, **PWA zero-dep** (`manifest.webmanifest` + `sw.js` + 4 ícones PNG), identidade visual **Lavanda Acolhedora** (Claro/Escuro com paridade completa), arquitetura de **3 camadas separadas**, JWT Web Crypto + Supabase REST/RLS adapter (`src/server/supabaseStore.ts`) e **Cloudflare Worker Staging publicado em [`carelink-sp-staging.jstracci-inc.workers.dev`](https://carelink-sp-staging.jstracci-inc.workers.dev/)**. Promoção para produção definitiva (`app.carelinksp.com.br`), webhooks reais Asaas/Meta e sincronização final no Git aguardam Go-Live.

---

## Proposta de Valor e Público-Alvo

| Público | Papel no CareLink SP | Modelo Comercial Implementado |
| :--- | :--- | :--- |
| **Famílias (PF)** | Buscam profissionais verificados para cuidados domiciliares, pós-operatório ou acompanhamento. | **Gratuito**, com cota anti-spam de **5 novas conversas por 24h**. |
| **Clínicas / ILPIs (PJ)** | Contratam enfermeiros, técnicos, auxiliares e cuidadores por turno e gerenciam conversas e favoritos. | **R$ 100/mês** (sem trial gratuito; cobrança desde o dia 1). |
| **Profissionais** | Criam perfil público blindado pela LGPD, recebem propostas estruturadas e negociam 100% do valor do plantão. | **60 dias grátis** (1 trial por CPF/WhatsApp), depois **R$ 25/mês** fixo e **R$ 0 comissão por plantão**. |

---

## Portal Web & Apresentação CEO (GitHub Pages & `/docs`)

Para leitura executiva pelo CEO (sem abrir arquivos `.md` crus), a documentação possui **três portas web prontas**:

1. **Apresentação Executiva CEO (12 Slides, zero SVG):** **[`docs/apresentacao-ceo.html`](docs/apresentacao-ceo.html)** (`https://jotassinc.github.io/CareLink_SP_1/docs/apresentacao-ceo.html`) — deck standalone offline mobile-first com Modo Slide, Modo Corrido, PDF limpo, **Slide 08 de Certificação de Segurança (18 Pontos)**, Calculadora de Ciclo JS puro e Governança de IP **JSSINC × Christian**.
2. **Portal Web no GitHub Pages & `/docs/index.html`:** **[https://jotassinc.github.io/CareLink_SP_1/docs/](https://jotassinc.github.io/CareLink_SP_1/docs/)** ([`docs/index.html`](docs/index.html) + `docs/.nojekyll`, também servido em `/docs/apresentacao-ceo.html` no próprio app) — portal standalone com KPIs executivos, busca instantânea, cobertura real (`358/358` QA + `222/222` CloudOps = **`580/580`**), **Capítulo 08 (CMF Studio)**, **Capítulo 09 (Certificação 18 Pontos)**, gráficos CSS puros e botão **Imprimir / PDF**.
3. **Direto dentro do app CareLink SP:** acesse a rota **`/docs`** (ou `/documentacao`, ou clique em **Documentação** no rodapé) — interface JSX estruturada sob demanda (*lazy chunk*), com zero nomes de segredos de servidor expostos no bundle do cliente.

---

## Índice de Documentação (`docs/`)

| Documento | Descrição |
| :--- | :--- |
| [`docs/apresentacao-cmf-studio.html`](docs/apresentacao-cmf-studio.html) | **Deck CMF Studio — Operações Autônomas & Fractional AI Officer (10 Slides)** — standalone Quiet Luxury, tese *The Fix 50/50 → MRR*, 4 camadas interativas, Simulador de Unit Economics/ARR e Modal de Pitch 60s. |
| [`docs/apresentacao-ceo.html`](docs/apresentacao-ceo.html) | **Apresentação Executiva CEO (12 Slides)** — standalone offline, zero SVG/Mermaid, Modo Corrido, PDF limpo, Certificação 18 Pontos e Calculadora de Ciclo. |
| [`docs/index.html`](docs/index.html) | **Portal Web Executivo & Técnico** pronto para **GitHub Pages** (Capítulos 01–09, incluindo CMF Studio e Certificação 18 Pontos). |
| [`docs/RELATORIO_AVALIACAO_CMF_E_MEMORIA_GRAPHITI.md`](docs/RELATORIO_AVALIACAO_CMF_E_MEMORIA_GRAPHITI.md) | **Dossiê de Avaliação CMF v3.1.0, Agentes (Gemini/Codex/Claude) & Sequência Graphiti** — autoria Jonatan × CMF, performance do método e plano em nuvem. |
| [`docs/graphiti-memory-seed.json`](docs/graphiti-memory-seed.json) | **Seed JSON Graphiti (`cmf-carelink-sp`)** — 8 episódios canônicos sanitizados (`C12`, zero PII/segredos) prontos para ingestão MCP `add_memory`. |
| [`docs/01-visao-executiva-ceo.md`](docs/01-visao-executiva-ceo.md) | Resumo executivo para o CEO: problema, modelo de negócio, diferenciais (incl. CareMatch & Radar 10 polos), jornadas e prontidão atual vs. fase de backend. |
| [`docs/02-regras-de-negocio.md`](docs/02-regras-de-negocio.md) | Mapeamento exaustivo das regras implementadas: onboarding/Coren, CareMatch (`RN-09`), Radar 10 polos, Passaporte PNG, Acordo + Plano B, chat blindado `A4`, planos e personas. |
| [`docs/03-arquitetura-e-fluxos.md`](docs/03-arquitetura-e-fluxos.md) | Estrutura de módulos, gerenciamento de estado, separação em 3 camadas, Ambiente Técnico/QA e pontos de acoplamento do backend real. |
| [`docs/04-lgpd-seguranca-e-privacidade.md`](docs/04-lgpd-seguranca-e-privacidade.md) | Privacidade por desenho (`PublicProfessionalCard` / `A8`), Passaporte PNG sem PII, Art. 18 LGPD, cofre privado `evidencias`, controles de segurança e isolamento de sandbox. |
| [`docs/05-qa-e-criterios-de-qualidade.md`](docs/05-qa-e-criterios-de-qualidade.md) | Detalhamento das suítes automatizadas (`358/358` QA + `222/222` CloudOps = **`580/580`**), massa sintética (`44`/`80` pros), certificação 18 pontos e critérios de Go-Live. |
| [`docs/06-roadmap-backend-e-deploy.md`](docs/06-roadmap-backend-e-deploy.md) | Checklist objetivo para a próxima fase: Feature Freeze, Git, CLI, Supabase Pro (`sa-east-1`), Cloudflare Worker, Auth, Asaas/PIX, WhatsApp Cloud API e DNS/TLS. |
| [`docs/manutencao.md`](docs/manutencao.md) | Guia vivo `M1–M6` (CMF v3.1.0): calendário de rotinas periódicas, severidades `S1–S4`, pós-incidente em 5 dias úteis e protocolo ANPD/LGPD. |
| [`docs/governanca/DECISOES_NEGOCIO_E_SLAS.md`](docs/governanca/DECISOES_NEGOCIO_E_SLAS.md) | Política D3 (Cuidador vs. Coren-SP), conflito de antecedentes criminais (`false`), matriz de SLAs humanos/LGPD e fronteira de Trilhas. |

### Documentos de Governança e Infraestrutura já existentes

- [`AGENTS.md`](AGENTS.md) — Constituição operacional do repositório, Single Source of Truth e fronteira de Trilhas (`Padrão` vs. `Crítica`).
- [`HANDOFF.md`](HANDOFF.md) — Estado vivo da última fatia executada (**Polimento Integral Lavanda Acolhedora & Ondas 1–5 · `580/580`**), métricas verificadas (**`580/580`**), checklist SQL/RLS e pendências abertas.
- [`infra/GO_LIVE_RUNBOOK.md`](infra/GO_LIVE_RUNBOOK.md) — Runbook técnico de pré-voo, cutover, PITR/RPO/RTO e pendências humanas `D1–D5` *(Trilha Crítica — congelado)*.
- [`docs/governanca/`](docs/governanca/INDEX.md) — Matriz de rastreabilidade (`REQ-01..REQ-11`, `A1..A18`, **`49` rotas + `5` SSR + `2` dinâmicas = `56` endpoints Edge**), checklist de iteração e método CMF v3.1.0.

---

## Como Executar Localmente (Sandbox de Desenvolvimento)

```bash
npm install
npm run dev          # Vite dev server na porta 3000
npm run lint         # Verificação TypeScript (tsc --noEmit)
npm run build        # Build de produção em dist/
```

### Suítes de Verificação Automatizadas

```bash
# 1. Suíte de domínio, UX e LGPD (354 asserções)
npx tsx -e "import { runQaSuite } from './src/lib/qaSuite.ts'; const res = runQaSuite(); const f = res.filter(r => !r.passou); console.log('QA_TOTAL=' + res.length + ' PASS=' + (res.length - f.length) + ' FAIL=' + f.length); if (f.length) process.exit(1);"

# 2. Suíte CloudOps / BFF / Webhooks / Segurança Edge (214 asserções)
npx tsx src/server/cloudOps.test.ts

# 3. Build estrito sem reset de demo e checagem de segredos no bundle
ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build
```

---

## Rotas e Pontos de Entrada no App

- `/` — Tela inicial em 3 perfis (`WelcomeGateView.tsx`) na primeira visita e Vitrine pública limpa (`Explorar`) com **toggle `Lista | Mapa`**, **4 Clusters Âncora**, **CareMatch Engine**, **Radar Vivo SP & ABC (10 polos)**, **Multi-Unidade & Lote PJ** e vídeo oficial `16:9`.
- `/sou-enfermeiro` — Landing page focada em conversão de profissionais (`60 dias grátis`, zero comissão por plantão, **Calculadora de Economia Anual** e vídeo oficial `16:9`).
- `/p/:slug`, `?p=:slug` e `#/p/:slug` — Página pública dedicada de conversão WhatsApp/Passaporte (`PublicSlugProfileView.tsx`) com URL base dinâmica (`getPublicProfileUrl`) + contrato SSR blindado (`A8` / LGPD).
- `/familia/:token`, `?familia=:token` e `#/familia/:token` — **Modo Família Conectada** (`PublicFamilyAccompanimentView.tsx`): timeline operacional **somente leitura** com as 6 etapas do plantão, aviso legal de receita física, zero prontuário/sinais vitais/CID/PII e revogação em 1 toque (`410 Gone`).
- `/ceo`, `/executivo`, `/governanca` — **Hub Executivo** isolado na Camada 3 (`ExecutiveHubView.tsx`).
- `/docs` e `/documentacao` (ou link discreto **`Documentação`** no rodapé) — Portal executivo e técnico navegável direto dentro do app.
- `/admin`, `/dev`, `/engenharia` (ou link discreto **`Ambiente Técnico · QA & Simulação`** no rodapé) — Console isolado com **Operação & QA**, **Gerador de Massa Sintética Aleatória (`44 pros` padrão / `80 pros` Stress Test · `18/32` PF · `12/20` PJ · zero PII real)**, **Checklist Assistido**, **Kit A4 PNG**, **Simulador SaaS** e **Personas & Estados**.

---

## Status de Versionamento e Handoff para GitHub

- Repositório alvo **`JotaSSInc/CareLink_SP_1`**, com **GitHub Pages** em [`https://jotassinc.github.io/CareLink_SP_1/docs/`](https://jotassinc.github.io/CareLink_SP_1/docs/) e apresentação CEO em [`docs/apresentacao-ceo.html`](docs/apresentacao-ceo.html); mídia pública enxugada em `3,1 MB` (`zero` segredos em `dist/`).
- Pipeline de CI configurado em [`.github/workflows/carelink-ci-cd.yml`](.github/workflows/carelink-ci-cd.yml) (validação remota pendente de sincronização no GitHub).
- Consulte o passo a passo completo de infraestrutura e corte para produção em [`docs/06-roadmap-backend-e-deploy.md`](docs/06-roadmap-backend-e-deploy.md).

---

## Cadeia de Comando e Orquestração (CMF v3.1.0)

![Cadeia de Comando CMF v3.1.0](docs/assets/cadeia-comando-cmf.jpg)

> *Representação conceitual J5 subordinada ao CMF v3.1.0 do Christian: na escrita em disco prevalecem `C9` (1 escritor por vez) e `C19` (sem enxame autônomo sem autorização). Contratos completos em [`AGENTS.md`](AGENTS.md) e estado vivo em [`HANDOFF.md`](HANDOFF.md).*

```mermaid
flowchart TD
    A["1. Você (Estratégia)"] --> B["2. Orquestrador Master (Gemini)"]
    B --> C["3. Check Master (Modo CMF · Somente Leitura)"]
    C --> D["4. Executor AI Studio"]
    D --> E["5 Subagentes J5 (Fatias Isoladas · ZERG IT)"]
```

| Camada | Papéis Operacionais (8) | Governança & Referência |
| :--- | :--- | :--- |
| **Comando & Auditoria (3)** | `Orquestrador Master` · `Check Master` *(somente leitura)* · `Executor AI Studio` *(Trilha Padrão, 1 arquivo por vez)* | [`AGENTS.md`](AGENTS.md#11-papéis-operacionais--contratos-j5-8-papéis--subordinados-ao-cmf-v310) |
| **Subagentes Modulares J5 (5)** | `j5-design-unslop.md` · `j5-ux-writing-a11y.md` · `j5-component-architecture.md` · `j5-prompt-master-gemini.md` · `j5-session-continuity.md` | [`.agents/subagentes/j5/README.md`](.agents/subagentes/j5/README.md) · [`HANDOFF.md`](HANDOFF.md) |

*Gatilho operacional:* `ZERG [FATIA]` aciona execução atômica em Trilha Padrão com verificação obrigatória no Gate `E5`.
