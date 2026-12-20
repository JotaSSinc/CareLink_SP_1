# CareLink SP

Diretório SaaS B2B2C que conecta **Famílias (PF)**, **Clínicas e ILPIs (PJ)** e **Profissionais de Enfermagem e Cuidados** em São Paulo e Grande ABC — com **zero comissão por plantão**, verificação documental (**Coren-SP** / documentação de cuidador), **Radar SP por bairro e turno** e **privacidade por desenho (LGPD)**.

> **Portal Executivo Web (GitHub Pages):** **[Abrir documentação navegável do CareLink SP](https://jotassinc.github.io/CareLink_SP_1/docs/)** *(também acessível pela raiz [`jotassinc.github.io/CareLink_SP_1`](https://jotassinc.github.io/CareLink_SP_1/) ou pela rota interna `/docs` no app)*.
>
> **Estado atual do repositório:** Front-end funcional e validado (Fatia 19 · `11/11` requisitos detalhados), **suíte de QA `171/171`**, **suíte CloudOps `108/108`**, arquitetura de **3 camadas separadas** (Pública, Área do Usuário e Ambiente Técnico/QA), CI Gate corrigido e entrypoint Cloudflare Worker (`worker/index.ts` + `wrangler.toml`) + contratos BFF/SQL prontos em disco. Ainda sem banco/gateways remotos conectados (execução atual em sandbox local via `localStorage`).

---

## Proposta de Valor e Público-Alvo

| Público | Papel no CareLink SP | Modelo Comercial Implementado |
| :--- | :--- | :--- |
| **Famílias (PF)** | Buscam profissionais verificados para cuidados domiciliares, pós-operatório ou acompanhamento. | **Gratuito**, com cota anti-spam de **5 novas conversas por 24h**. |
| **Clínicas / ILPIs (PJ)** | Contratam enfermeiros, técnicos, auxiliares e cuidadores por turno e gerenciam conversas e favoritos. | **R$ 100/mês** (sem trial gratuito; cobrança desde o dia 1). |
| **Profissionais** | Criam perfil público blindado pela LGPD, recebem propostas estruturadas e negociam 100% do valor do plantão. | **60 dias grátis** (1 trial por CPF/WhatsApp), depois **R$ 25/mês** fixo e **R$ 0 comissão por plantão**. |

---

## Portal Web da Documentação (GitHub Pages & `/docs`)

Para leitura executiva pelo CEO (sem abrir arquivos `.md` crus), a documentação agora possui **duas portas web prontas**:

1. **No GitHub Pages (página pública do repositório):** **[https://jotassinc.github.io/CareLink_SP_1/docs/](https://jotassinc.github.io/CareLink_SP_1/docs/)** ([`docs/index.html`](docs/index.html) + `docs/.nojekyll` + redirecionamento automático da raiz `index.html`) — portal standalone com KPIs executivos, busca instantânea, gráfico de QA (`171/171` + `108/108`), diagrama visual das 3 camadas, checklist interativo de deploy e botão **Imprimir / PDF**.
2. **Direto dentro do app CareLink SP:** acesse a rota **`/docs`** (ou `/documentacao`, ou clique em **Documentação** no rodapé) — interface JSX estruturada sob demanda (*lazy chunk*), com zero nomes de segredos de servidor expostos no bundle do cliente.

---

## Índice de Documentação (`docs/`)

| Documento | Descrição |
| :--- | :--- |
| [`docs/index.html`](docs/index.html) | **Portal Web Executivo & Técnico** pronto para **GitHub Pages** (navegação visual, busca, checklist e PDF). |
| [`docs/01-visao-executiva-ceo.md`](docs/01-visao-executiva-ceo.md) | Resumo executivo para o CEO: problema, modelo de negócio, diferenciais, jornadas e prontidão atual vs. fase de backend. |
| [`docs/02-regras-de-negocio.md`](docs/02-regras-de-negocio.md) | Mapeamento exaustivo das regras implementadas: onboarding/Coren, busca/Radar SP, chat blindado, planos/trial/carência/paywall e personas. |
| [`docs/03-arquitetura-e-fluxos.md`](docs/03-arquitetura-e-fluxos.md) | Estrutura de módulos, gerenciamento de estado, separação em 3 camadas, Ambiente Técnico/QA e pontos de acoplamento do backend real. |
| [`docs/04-lgpd-seguranca-e-privacidade.md`](docs/04-lgpd-seguranca-e-privacidade.md) | Privacidade por desenho (`PublicProfessionalCard` / `A8`), Art. 18 LGPD, cofre privado `evidencias`, controles de segurança e isolamento de sandbox. |
| [`docs/05-qa-e-criterios-de-qualidade.md`](docs/05-qa-e-criterios-de-qualidade.md) | Detalhamento das suítes automatizadas (`171/171` QA + `108/108` CloudOps), pendências técnicas/travas conhecidas e critérios de Go-Live. |
| [`docs/06-roadmap-backend-e-deploy.md`](docs/06-roadmap-backend-e-deploy.md) | Checklist objetivo para a próxima fase: Git, CLI, Supabase Pro (`sa-east-1`), Cloudflare Worker, Auth, Asaas/PIX, WhatsApp Cloud API e DNS/TLS. |

### Documentos de Governança e Infraestrutura já existentes

- [`AGENTS.md`](AGENTS.md) — Constituição operacional do repositório, Single Source of Truth e fronteira de Trilhas (`Padrão` vs. `Crítica`).
- [`HANDOFF.md`](HANDOFF.md) — Estado vivo da última fatia executada (Fatia 19), métricas verificadas e pendências abertas.
- [`infra/GO_LIVE_RUNBOOK.md`](infra/GO_LIVE_RUNBOOK.md) — Runbook técnico de pré-voo, cutover, PITR/RPO/RTO e pendências humanas `D1–D5`.
- [`docs/governanca/`](docs/governanca/INDEX.md) — Matriz de rastreabilidade (`REQ-01..REQ-11`, `A1..A18`), checklist de iteração e método CMF v3.1.0.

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
# 1. Suíte de domínio, UX e LGPD (171 asserções)
npx tsx -e "import { runQaSuite } from './src/lib/qaSuite.ts'; const res = runQaSuite(); const f = res.filter(r => !r.passou); console.log('QA_TOTAL=' + res.length + ' PASS=' + (res.length - f.length) + ' FAIL=' + f.length); if (f.length) process.exit(1);"

# 2. Suíte CloudOps / BFF / Webhooks / Segurança Edge (108 asserções)
npx tsx src/server/cloudOps.test.ts

# 3. Build estrito sem reset de demo e checagem de segredos no bundle
ALLOW_DEMO_RESET=false VITE_ALLOW_DEMO_RESET=false npm run build
```

---

## Rotas e Pontos de Entrada no App

- `/` — Vitrine pública (`Explorar`), seletor de jornada (Família / Clínica PJ / Profissional), Radar SP, filtros, comparador e vídeo oficial `16:9`.
- `/sou-enfermeiro` — Landing page focada em conversão de profissionais (`60 dias grátis`, zero comissão por plantão e vídeo oficial `16:9`).
- `/p/:slug` — Contrato SSR de perfil público blindado (`A8` / LGPD) modelado em `src/server/workerRouter.ts` e `src/server/workerAdapter.ts`.
- `/docs` e `/documentacao` (ou link discreto **`Documentação`** no rodapé) — Portal executivo e técnico navegável direto dentro do app.
- `/admin`, `/dev`, `/engenharia` (ou link discreto **`Ambiente Técnico · QA & Simulação`** no rodapé) — Console isolado com **Operação & QA**, **Simulador SaaS** e **Personas & Estados**.

---

## Status de Versionamento e Handoff para GitHub

- Repositório sincronizado em **`JotaSSInc/CareLink_SP_1`**, com **GitHub Pages** ativo em [`https://jotassinc.github.io/CareLink_SP_1/docs/`](https://jotassinc.github.io/CareLink_SP_1/docs/) e mídia pública enxugada em `3,1 MB` (`zero` segredos em `dist/`).
- Pipeline de CI configurado em [`.github/workflows/carelink-ci-cd.yml`](.github/workflows/carelink-ci-cd.yml) com fallback seguro de instalação (`npm ci` quando houver lockfile ou `npm install --no-audit --no-fund`), verificação de tipos, scan estático, invariantes SQL, `QA 171/171`, `CloudOps 108/108` e build estrito (`ALLOW_DEMO_RESET=false`).
- Consulte o passo a passo completo de infraestrutura e corte para produção em [`docs/06-roadmap-backend-e-deploy.md`](docs/06-roadmap-backend-e-deploy.md).
