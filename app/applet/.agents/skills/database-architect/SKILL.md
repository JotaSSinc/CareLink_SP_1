---
name: database-architect
description: Projetar um backend relacional enxuto, performático, em Terceira Forma Normal (3FN), seguro por padrão (RLS + LGPD) e fácil de explicar para a diretoria (CEO). Subordinado ao CMF v3.1.0.
---

# SKILL: DATABASE ARCHITECT & MODELAGEM OLTP (POSTGRESQL / SUPABASE) — CARELINK SP

> **Subordinação Metodológica:** CMF v3.1.0 · Single Source of Truth (`/docs/governanca/INDEX.md` e `/HANDOFF.md`).  
> **Objetivo:** Projetar um backend relacional enxuto, performático, em Terceira Forma Normal (3FN), seguro por padrão (RLS + LGPD) e fácil de explicar para a diretoria (CEO). Zero tabelas desnecessárias, zero over-engineering.

---

## 1. PRINCÍPIOS INEGOCIÁVEIS DE MODELAGEM

1. **Separação OLTP vs. Analítico:**
   * Tabelas principais atendem exclusivamente transações reais do app (cadastro, conversa, proposta, diário, assinatura).
   * KPIs do Hub do CEO são servidos por *Views* ou consultas agregadas leves — nunca duplique dados de negócio em tabelas extras só para gerar gráfico.

2. **Terceira Forma Normal (3FN) na Prática:**
   * Cada entidade real vira **1 tabela clara** (`accounts`, `professional_profiles`, `conversations`, `proposals`, `shift_logs`, `billing_customers`, `subscriptions`, `invoices`, `webhook_events`).
   * Sem colunas multivaloradas em texto separado por vírgula; sem dados derivados duplicados que possam dessincronizar (ex.: não grave `total_plantoes` no perfil se isso vem de `shift_logs`).

3. **Integridade no Próprio Banco (Database-First):**
   * Regras de domínio vivem em `CHECK`, `UNIQUE`, `NOT NULL` e `FOREIGN KEY` — nunca confiadas apenas ao front-end.
   * Exemplo: `UNIQUE (provider_event_id)` para idempotência de webhooks de pagamento; `CHECK (status IN ('trialing', 'active', 'past_due', 'canceled'))`.

4. **Convenções de Nomenclatura e Tipos (Padrão PostgreSQL):**
   * `snake_case` sempre; tabelas no plural (`proposals`, `invoices`).
   * Chave primária: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()` (ou `bigint GENERATED ALWAYS AS IDENTITY` para logs internos de alto volume).
   * Dinheiro: **sempre `integer` em centavos** (ex.: `2500` para `R$ 25,00`) ou `numeric(12,2)`. Proibido `float`/`double`.
   * Datas/Horas: **sempre `timestamptz` em UTC**.
   * Colunas de auditoria mínimas em tabelas de negócio: `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`.
   * `NULL` vs `NOT NULL`: toda coluna nasce `NOT NULL` por padrão; `NULL` só existe quando a ausência do dado tem significado real de negócio (ex.: `canceled_at`).

---

## 2. SCHEMA ENXUTO RECOMENDADO (CARELINK SP)

Apenas as tabelas essenciais para sustentar 100% da operação e do faturamento:

| Tabela | Propósito Simples (Visão CEO) | Relações & Travas Principais |
| :--- | :--- | :--- |
| **`accounts`** | Identidade de quem acessa (Família PF, Profissional, Clínica/ILPI PJ). | `id`, `role`, `document_hash` (único p/ evitar fraude de trial), `phone_hash`, `created_at`. |
| **`professional_profiles`** | Vitrine pública verificada (`A8`) do cuidador/enfermeiro. | `account_id` (PK/FK), `display_name`, `has_coren_verified`, `rating_bps`, `reviews_count`, `bio_public`. |
| **`conversations`** | Canal protegido (`A4`) entre contratante e profissional. | `id`, `client_account_id`, `pro_account_id`, `created_at`. Regra de cota PF (`5/24h`) validada no BFF/RPC. |
| **`proposals`** | Proposta comercial de plantão (valor sem comissão). | `id`, `conversation_id`, `shift_date`, `shift_period`, `amount_cents`, `status` (`waiting`/`accepted`/`completed`/`canceled`). |
| **`shift_logs`** | Diário e confirmação na chegada (pareamento `08 10`). | `id`, `proposal_id` (FK), `pairing_code`, `checked_in_at`, `checked_out_at`. |
| **`billing_customers`** | Vínculo com gateway de pagamento (nunca exposto no front). | `account_id` (PK/FK), `provider`, `external_customer_id`. |
| **`subscriptions`** | Plano atual e ciclo de vida (`R$ 25` PF / `R$ 100` PJ). | `id`, `account_id`, `plan_code`, `status` (`trialing`/`active`/`past_due`/`canceled`), `trial_ends_at`, `grace_ends_at` (5 dias), `canceled_at`. |
| **`invoices`** | Faturas geradas e pagas. | `id`, `subscription_id`, `amount_cents`, `status`, `due_at`, `paid_at`. |
| **`webhook_events`** | Trava de segurança e idempotência de cobrança. | `provider_event_id` (UNIQUE), `event_type`, `processed_at`. |

---

## 3. SEGURANÇA, LGPD E PERFORMANCE NA BORDA

1. **RLS (Row Level Security) Obrigatório:**
   * Ative `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` em todas as tabelas.
   * **Nunca** exponha `accounts`, `billing_customers`, `invoices` ou documentos literais em políticas públicas.
   * Vitrine pública consulta apenas *View* ou projeção `A8` (sem CPF, telefone, Coren literal ou sobrenome completo).

2. **Soft Delete com Critério:**
   * Use `deleted_at timestamptz` apenas onde houver exigência legal/financeira (propostas, faturas, contas).
   * Para dados sensíveis de LGPD, prefira anonimização efetiva ou expurgo agendado (retenção de evidências: 30d verificado, 7d rejeitado, 0d anonimizado).

3. **Performance e Índices:**
   * Chaves estrangeiras sempre indexadas (`idx_<table>_<fk>`).
   * Índices parciais para filtros frequentes (ex.: `WHERE status = 'active'`).
   * View pública materializada ou RPCs com `search_path = ''` estrito e `security definer`.
