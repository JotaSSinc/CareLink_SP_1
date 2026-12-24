# Decisões de Negócio, SLAs & Políticas Operacionais — CareLink SP

> **Status:** Base normativa em **Trilha Padrão** (`2026-12-21`). Itens dependentes de parecer jurídico externo, alíquota municipal definitiva ou autorização de **Trilha Crítica** estão explicitamente marcados como **`PENDENTE DE DECISÃO HUMANA`**.

---

## 1. Critério Documental — Cuidador vs. Coren-SP (`D3`)

| Categoria | Comprovação Obrigatória | Escopo Permitido (`RN-09`) | Aprovação |
| :--- | :--- | :--- | :--- |
| **Enfermeiro(a)** | Registro **Coren-SP** ativo + documento de identidade legível (`PDF/JPG/PNG <= 5 MB`) | Plantões gerais e procedimentos privativos de enfermagem | Revisão humana obrigatória (`statusVerificacao: 'pendente'` até aprovação) |
| **Técnico(a) / Auxiliar** | Registro **Coren-SP** ativo + documento legível (`PDF/JPG/PNG <= 5 MB`) | Plantões compatíveis com habilitação técnica Coren-SP | Revisão humana obrigatória |
| **Cuidador(a) de Idosos** | **Certificado de curso** (formação livre/técnica, carga horária sugerida `>= 160h`) **OU** **MEI/experiência comprovada** em cuidados não clínicos | Acompanhamento, higiene, alimentação, mobilidade e rotina domiciliar — **bloqueado em vagas `exigeCoren`** | Revisão humana obrigatória |

- **Regra inegociável:** nenhum documento é enviado para a vitrine pública (`A8`). Anexos residem exclusivamente em armazenamento privado (`TTL <= 180s` na URL assinada).
- **Pendência humana (`D3`):** validar juridicamente a carga horária mínima e lista exata de cursos aceitos para cuidadores.

---

## 2. Antecedentes Criminais — Invariante Vigente (`Conflito Registrado`)

- **Regra ativa no produto:** **`collectsCriminalRecord = false`** — o CareLink SP **não coleta, não exige e não armazena** certidões de antecedentes criminais em nenhuma etapa do cadastro, chat ou vitrine.
- **Conflito aberto para decisão humana:** referência externa (*TST Tema 1*) sugeriu checagem opcional em casos específicos. Qualquer mudança exige parecer jurídico trabalhista e autorização explícita do Responsável antes de alterar `carelinkRules.ts` ou o banco.

---

## 3. Matriz de SLAs Humanos, Moderação & LGPD (`M1–M6`)

| Fluxo | Severidade | Prazo Alvo (SLA) | Regra de Governança |
| :--- | :--- | :--- | :--- |
| **Vazamento de PII / incidente de segurança** | `S1` | Contenção imediata · **ANPD: 3 dias úteis** (Res. CD/ANPD 15/2024) | Prioridade absoluta (`P-7`), kill switch acionável |
| **Denúncia grave em chat / bloqueio preventivo** | `S2` | Triagem inicial em até **4 horas** | Suspensão preventiva automática com `>= 3` denúncias válidas |
| **Pós-incidente interno (lições aprendidas)** | `S1–S2` | Até **5 dias úteis** | Registro auditável (CMF `M2`) |
| **Contestação de avaliação (`REQ-06` / `CL-17`)** | `S3` | Até **48 horas úteis** | Reavaliação humana antes de alterar o selo `CL-17` |
| **Fila Coren-SP e documentos de Cuidador** | `S3` | Até **24 horas úteis** | Checklist assistido no servidor; **nunca auto-aprova** |
| **Contestação / estorno de cobrança** | `S3` | Triagem em **48 horas úteis** | CDC 7d (1ª contratação), cobrança duplicada ou pós-cancelamento |
| **Direitos do Titular LGPD / Declaração completa** | Legal | Até **15 dias** (`LGPD Art. 19, II`) | Exportação JSON, revogação Art. 11, anonimização e DPO |

- **Canal oficial do Encarregado (DPO · Res. CD/ANPD 18/2024):** **`jstracci.inc@gmail.com`** — canal oficial ativo nos rodapés e telas LGPD; revisão jurídica final dos termos e registros antes do Go-Live em **`D4`**.

---

## 4. Política Comercial, Estornos & Multi-Unidade PJ (`LC 116 · 01.05`)

- **Profissional (PF):** **`R$ 25/mês`** fixo (`60 dias` grátis, `1 trial / CPF + WhatsApp`, **`R$ 0` comissão** por plantão).
- **Clínica / ILPI (PJ):** **`R$ 100/mês` por unidade ativa** desde o Dia 1 (sem trial, **`R$ 0` comissão**).
- **Família (PF):** **gratuito** (cota `5` novas conversas por janela de `24h`).
- **Cancelamento e estorno:** cancelamento em **1 clique** preserva saldo de dias já pagos; solicitação de estorno formal é elegível via protocolo auditável (`POST /api/assinatura/disputa`) para:
  1. Arrependimento CDC (**até 7 dias corridos** da 1ª cobrança confirmada);
  2. Cobrança duplicada na mesma competência;
  3. Cobrança indevida após cancelamento confirmado;
  4. Indisponibilidade técnica prolongada comprovada.
- **Gestão Multi-Unidade PJ:** um CNPJ matriz pode cadastrar unidades/polos com papéis **`gestor_matriz`** (faturamento e equipe), **`coordenador_unidade`** (escalas e chat da própria unidade) e **`rh_leitura`** (auditoria sem envio de cobranças).
- **Pendência humana (`D2`/`D4`):** confirmar município emissor, alíquota ISS exata da NFSe (`LC 116 · 01.05`), política final de chargeback Asaas e contratos para redes com 10+ unidades.

---

## 5. Fronteira de Execução (`Trilha Padrão` vs. `Trilha Crítica`)

- **Implementado em Trilha Padrão (local/testável · `505/505` testes):** tipos, regras puras SSoT, rotas BFF Web Standard (`48` + `5` SSR + `2` dinâmicas = `55` endpoints Edge), cliente `carelinkApi.ts` (`44` rotas), mapeamento `supabaseStore.ts`, UI de disputa financeira CDC 7d, UI Multi-Unidade PJ, checklist assistido de Coren/mídia na moderação, **Fatia F2-A**, **Plano de Excelência Final (F2-B · F3-A · F3-B · F3-C)**, **Massa Sintética Aleatória (`44/80` pros · `C12` zero PII)** e PWA instalável zero-dep.
- **Próxima fatia planejada (Caminho B):** **Fatia F2-B (Clínica PJ)** — cronômetro transparente de furo sem falsa garantia de SLA e sem GPS contínuo/CLT + dossiê operacional de cobertura PJ (`@media print` + CSV `A14`, blindado `A8`).
- **TRAVADO em Trilha Crítica (`NÃO EXECUTADO` sem `"Autorizo Trilha Crítica"`):** migrations `0004` e `0005` no Supabase `sa-east-1`, `worker/index.ts`, `.github/**`, `package.json`, `metadata.json`, OTP WhatsApp real, Asaas/NFSe reais, Cloud/DNS/TLS e execução remota de `pgTAP`.
