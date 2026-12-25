import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  SyntheticMassPreset,
  SyntheticMassSummary,
} from '../data/syntheticMassGenerator';
import { SUBSCRIPTION_LABELS } from '../lib/carelinkRules';
import {
  clearAnonymousErrorLogs,
  exportAnonymousErrorLogJson,
  getAnonymousErrorLogs,
  summarizeAnonymousErrorLogs,
  type ErrorLogSource,
} from '../lib/errorLog';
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
  const [errorSourceFilter, setErrorSourceFilter] = useState<'todas' | ErrorLogSource>('todas');
  const [errorRefreshTick, setErrorRefreshTick] = useState(0);
  const [exportStatusMessage, setExportStatusMessage] = useState<string | null>(null);

  const errorEntries = useMemo(() => {
    void errorRefreshTick;
    return getAnonymousErrorLogs();
  }, [errorRefreshTick]);

  const errorSummary = useMemo(
    () => summarizeAnonymousErrorLogs(errorEntries),
    [errorEntries]
  );

  const filteredErrorEntries = useMemo(
    () =>
      errorSourceFilter === 'todas'
        ? errorEntries
        : errorEntries.filter((entry) => entry.source === errorSourceFilter),
    [errorEntries, errorSourceFilter]
  );

  const handleExportErrorJson = (): void => {
    const payload = exportAnonymousErrorLogJson(filteredErrorEntries);
    if (typeof document === 'undefined') return;
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carelink-sp-erros-anonimos-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportStatusMessage('Relatório JSON higienizado exportado (zero PII).');
  };

  const handleClearErrors = (): void => {
    clearAnonymousErrorLogs();
    setExportStatusMessage('Fila local de erros anônimos limpa.');
    setErrorRefreshTick((n) => n + 1);
  };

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

      {/* Auditoria de Fila Anônima de Erros (Camada 3 · #FAF9FC Boardroom Claro · Zero PII) */}
      <section
        aria-labelledby="anon-error-audit-heading"
        className="bg-[#FAF9FC] border border-[#ebe6f3] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b418b]">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Observabilidade Local · Zero PII · Sandbox</span>
            </p>
            <h2
              id="anon-error-audit-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#2f2640] tracking-[-0.02em]"
            >
              Auditoria de erros anônimos
            </h2>
            <p className="text-xs sm:text-sm text-[#645b76] max-w-2xl">
              Registra apenas referência curta, origem, rota e mensagem higienizada — sem CPF, e-mail, telefone ou stack trace. Deduplicação automática de 30s (buffer circular de até 50 itens).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setExportStatusMessage(null);
                setErrorRefreshTick((n) => n + 1);
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[#ebe6f3] bg-white hover:bg-[#f3edfd] text-[#2f2640] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={handleExportErrorJson}
              disabled={filteredErrorEntries.length === 0}
              className="min-h-[44px] px-4 rounded-xl border border-[#ebe6f3] bg-white hover:bg-[#f3edfd] disabled:opacity-50 text-[#2f2640] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar JSON (sem PII)</span>
            </button>
            <button
              type="button"
              onClick={handleClearErrors}
              disabled={errorEntries.length === 0}
              className="min-h-[44px] px-4 rounded-xl border border-[#ebe6f3] bg-white hover:bg-[#ffe9e3] hover:text-[#a84532] disabled:opacity-50 text-[#645b76] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpar fila</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-[#ebe6f3] rounded-2xl p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-[#645b76]">Ocorrências totais</p>
            <p className="font-display text-xl font-bold text-[#2f2640] tabular-nums">
              {errorSummary.totalOccurrences}
            </p>
          </div>
          <div className="bg-white border border-[#ebe6f3] rounded-2xl p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-[#645b76]">Origem: Rota</p>
            <p className="font-display text-xl font-bold text-[#2f2640] tabular-nums">
              {errorSummary.bySource.rota}
            </p>
          </div>
          <div className="bg-white border border-[#ebe6f3] rounded-2xl p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-[#645b76]">Origem: Interface</p>
            <p className="font-display text-xl font-bold text-[#2f2640] tabular-nums">
              {errorSummary.bySource.interface}
            </p>
          </div>
          <div className="bg-white border border-[#ebe6f3] rounded-2xl p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-[#645b76]">Origem: Adaptador</p>
            <p className="font-display text-xl font-bold text-[#2f2640] tabular-nums">
              {errorSummary.bySource.adaptador}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar erros por origem">
          {(
            [
              { id: 'todas', label: 'Todas' },
              { id: 'rota', label: 'Rota' },
              { id: 'interface', label: 'Interface' },
              { id: 'adaptador', label: 'Adaptador' },
            ] as const
          ).map((item) => {
            const active = errorSourceFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setErrorSourceFilter(item.id)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] cursor-pointer ${
                  active
                    ? 'bg-[#2f2640] border-[#2f2640] text-white'
                    : 'bg-white border-[#ebe6f3] text-[#43375a] hover:bg-[#f3edfd]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {exportStatusMessage && (
            <span role="status" aria-live="polite" className="text-xs font-medium text-[#2b7444] ml-1">
              {exportStatusMessage}
            </span>
          )}
        </div>

        <div className="bg-white border border-[#ebe6f3] rounded-2xl overflow-hidden">
          {filteredErrorEntries.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs sm:text-sm text-[#645b76]">
              Nenhum erro anônimo registrado neste filtro. A fila local permanece limpa.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#ebe6f3] bg-[#FAF9FC] text-[#645b76]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Ref.</th>
                    <th className="py-3 px-4 font-semibold">Origem</th>
                    <th className="py-3 px-4 font-semibold">Rota</th>
                    <th className="py-3 px-4 font-semibold">Mensagem higienizada</th>
                    <th className="py-3 px-4 font-semibold text-right">Qtd.</th>
                    <th className="py-3 px-4 font-semibold text-right">Horário (UTC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebe6f3]">
                  {filteredErrorEntries.map((entry) => (
                    <tr key={`${entry.refId}-${entry.timestampIso}`} className="hover:bg-[#FAF9FC]">
                      <td className="py-3 px-4 font-mono font-semibold text-[#5b418b] whitespace-nowrap tabular-nums">
                        {entry.refId}
                      </td>
                      <td className="py-3 px-4 text-[#2f2640] whitespace-nowrap capitalize">
                        {entry.source}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#645b76] whitespace-nowrap">
                        {entry.routeKey}
                      </td>
                      <td className="py-3 px-4 text-[#2f2640] max-w-md truncate">
                        {entry.message}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#2f2640] tabular-nums">
                        {entry.occurrences}×
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#645b76] whitespace-nowrap tabular-nums">
                        {entry.timestampIso.slice(0, 19).replace('T', ' ')}Z
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
