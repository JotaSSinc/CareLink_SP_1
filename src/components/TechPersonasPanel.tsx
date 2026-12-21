import { Database, LogIn, LogOut, ShieldCheck, Shuffle, Users } from 'lucide-react';
import type {
  SyntheticMassPreset,
  SyntheticMassSummary,
} from '../data/syntheticMassGenerator';
import { SUBSCRIPTION_LABELS } from '../lib/carelinkRules';
import type {
  CurrentActor,
  ProfessionalProfile,
  SubscriptionStatus,
  UserRole,
} from '../types/carelink';

interface TechPersonasPanelProps {
  actor: CurrentActor;
  managedPro: ProfessionalProfile | null;
  pfChatsUsed24h: number;
  onSwitchActor: (role: UserRole, proId?: string) => void;
  onUpdateSubscription: (proId: string, status: SubscriptionStatus) => void;
  onToggleSession: () => void;
  onSimulatePjInadimplente: () => void;
  onOpenCheckoutPj: () => void;
  onAdvanceBillingCycle: () => void;
  onPreviewInApp: () => void;
  syntheticMassSummary?: SyntheticMassSummary;
  onGenerateSyntheticMass?: (preset: SyntheticMassPreset) => void;
}

export function TechPersonasPanel({
  actor,
  managedPro,
  pfChatsUsed24h,
  onSwitchActor,
  onUpdateSubscription,
  onToggleSession,
  onSimulatePjInadimplente,
  onOpenCheckoutPj,
  onAdvanceBillingCycle,
  onPreviewInApp,
  syntheticMassSummary,
  onGenerateSyntheticMass,
}: TechPersonasPanelProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-black/[0.06] pb-5">
        <div className="space-y-1 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#820ad1]">
            <Users className="w-3.5 h-3.5" />
            Troca Rápida de Contexto · Sandbox Local
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0d0d12] tracking-[-0.03em]">
            Personas e estados de teste
          </h1>
          <p className="text-xs sm:text-sm text-[#5e5e66]">
            Simule diferentes papéis, status de assinatura, carência e paywall sem expor esses controles na interface de usuários finais.
          </p>
        </div>
        <button
          type="button"
          onClick={onPreviewInApp}
          className="min-h-[42px] px-4 py-2 rounded-full bg-[#0d0d12] text-white text-xs font-semibold hover:bg-[#24242c] cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Ver esta persona no app →
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Personas */}
        <section className="lg:col-span-6 bg-white carelink-surface rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#0d0d12]">
              Persona ativa
            </h2>
            <p className="text-xs text-[#5e5e66]">
              Atualmente: <strong className="text-[#0d0d12]">{actor.nome}</strong> ({actor.role})
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSwitchActor('company_pj')}
              className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs font-semibold border text-left cursor-pointer transition-colors ${
                actor.role === 'company_pj'
                  ? 'bg-[#820ad1] border-[#820ad1] text-white'
                  : 'bg-[#f7f7f9] border-black/[0.06] text-[#0d0d12] hover:border-[#820ad1]/40'
              }`}
            >
              <span className="block font-bold">Empresa PJ</span>
              <span className={actor.role === 'company_pj' ? 'text-[#ecdcf8]' : 'text-[#5e5e66]'}>
                ILPI / Clínica contratante
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchActor('family_pf')}
              className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs font-semibold border text-left cursor-pointer transition-colors ${
                actor.role === 'family_pf'
                  ? 'bg-[#820ad1] border-[#820ad1] text-white'
                  : 'bg-[#f7f7f9] border-black/[0.06] text-[#0d0d12] hover:border-[#820ad1]/40'
              }`}
            >
              <span className="block font-bold">Família PF ({pfChatsUsed24h}/5)</span>
              <span className={actor.role === 'family_pf' ? 'text-[#ecdcf8]' : 'text-[#5e5e66]'}>
                Cota diária gratuita
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchActor('professional', 'pro-1')}
              className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs font-semibold border text-left cursor-pointer transition-colors ${
                actor.role === 'professional' && actor.linkedProfessionalId === 'pro-1'
                  ? 'bg-[#820ad1] border-[#820ad1] text-white'
                  : 'bg-[#f7f7f9] border-black/[0.06] text-[#0d0d12] hover:border-[#820ad1]/40'
              }`}
            >
              <span className="block font-bold">Pro ativa (Mariana)</span>
              <span
                className={
                  actor.role === 'professional' && actor.linkedProfessionalId === 'pro-1'
                    ? 'text-[#ecdcf8]'
                    : 'text-[#5e5e66]'
                }
              >
                Perfil verificado e publicado
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchActor('professional', 'pro-5')}
              className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs font-semibold border text-left cursor-pointer transition-colors ${
                actor.role === 'professional' && actor.linkedProfessionalId === 'pro-5'
                  ? 'bg-red-700 border-red-700 text-white'
                  : 'bg-[#f7f7f9] border-black/[0.06] text-[#0d0d12] hover:border-red-300'
              }`}
            >
              <span className="block font-bold">Pro expirada (Camila)</span>
              <span
                className={
                  actor.role === 'professional' && actor.linkedProfessionalId === 'pro-5'
                    ? 'text-red-100'
                    : 'text-[#5e5e66]'
                }
              >
                Teste de bloqueio e renovação
              </span>
            </button>
          </div>
        </section>

        {/* Assinatura & Paywall */}
        <section className="lg:col-span-6 bg-white carelink-surface rounded-[28px] p-5 sm:p-6 space-y-5">
          {managedPro && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#0d0d12]">
                  Status da assinatura ({managedPro.nomePublico})
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#820ad1]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {SUBSCRIPTION_LABELS[managedPro.assinaturaStatus]}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['trial', 'ativo', 'past_due', 'expirado'] as SubscriptionStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={managedPro.assinaturaStatus === st}
                    onClick={() => onUpdateSubscription(managedPro.id, st)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      managedPro.assinaturaStatus === st
                        ? 'bg-[#820ad1] border-[#820ad1] text-white'
                        : 'bg-[#f7f7f9] border-black/[0.06] text-[#3a3a40] hover:border-[#820ad1]/40'
                    }`}
                  >
                    {SUBSCRIPTION_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-4 border-t border-black/[0.06]">
            <h3 className="font-display text-sm font-bold text-[#0d0d12]">
              Sessão, carência e paywall PJ
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleSession}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-xs font-semibold text-[#0d0d12] hover:bg-[#ececf2] cursor-pointer"
              >
                {actor.sessaoAutenticada ? (
                  <>
                    <LogOut className="w-3.5 h-3.5" />
                    Encerrar sessão demo
                  </>
                ) : (
                  <>
                    <LogIn className="w-3.5 h-3.5" />
                    Restaurar sessão
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={actor.pjAssinaturaAtiva ? onSimulatePjInadimplente : onOpenCheckoutPj}
                className="min-h-[42px] px-4 py-2 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-xs font-semibold text-[#0d0d12] hover:bg-[#ececf2] cursor-pointer"
              >
                {actor.pjAssinaturaAtiva
                  ? 'Simular inadimplência PJ'
                  : 'Ativar plano PJ (R$ 100/mês)'}
              </button>
              <button
                type="button"
                onClick={onAdvanceBillingCycle}
                className="min-h-[42px] px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Simular fim da carência (+6 dias)
              </button>
            </div>
          </div>
        </section>
      </div>

      {syntheticMassSummary && onGenerateSyntheticMass && (
        <section className="bg-white carelink-surface rounded-[28px] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#820ad1]">
              <Database className="w-3.5 h-3.5" />
              <span>Massa Sintética Carregada no App (Zero PII · C12)</span>
            </p>
            <p className="text-xs sm:text-sm text-[#3a3a40] tabular-nums">
              <strong className="text-[#0d0d12]">{syntheticMassSummary.totalProfessionals}</strong> profissionais ·{' '}
              <strong className="text-[#0d0d12]">{syntheticMassSummary.uniqueFamiliesPf}</strong> famílias PF ·{' '}
              <strong className="text-[#0d0d12]">{syntheticMassSummary.uniqueClinicsPj}</strong> clínicas PJ ·{' '}
              <strong className="text-[#0d0d12]">{syntheticMassSummary.totalConversations}</strong> conversas em{' '}
              <strong className="text-[#0d0d12]">{syntheticMassSummary.coveredAreasCount}</strong> bairros.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onGenerateSyntheticMass('padrao')}
              className="min-h-[44px] px-4 rounded-full bg-[#820ad1] hover:bg-[#6807aa] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Sortear nova massa (44 pros)</span>
            </button>
            <button
              type="button"
              onClick={() => onGenerateSyntheticMass('stress')}
              className="min-h-[44px] px-4 rounded-full bg-[#0d0d12] hover:bg-[#24242c] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Stress Test (80 pros)</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
