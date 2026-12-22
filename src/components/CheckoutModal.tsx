import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AREAS_CATALOG } from '../data/seedData';
import {
  buildNfseReceiptPayload,
  computePjAgencySavingsSummary,
  computePjPrePaywallLiquidityProof,
  formatBRL,
  MAX_PJ_BILLABLE_UNITS,
  validateCheckoutTarget,
} from '../lib/carelinkRules';
import type { Conversation, PublicProfessionalCard } from '../types/carelink';
import { BrandLogoMark } from './BrandLogo';

export interface CheckoutTarget {
  tipo: 'professional' | 'company_pj';
  nome: string;
  proId?: string;
  valorMensal: number;
  unidadesAtivas?: number;
  tomadorDocRaw?: string;
  areaId?: string;
}

export interface CheckoutResult {
  chaveIdempotencia: string;
  metodo: 'pix' | 'cartao';
  status: 'confirmado' | 'recusado';
}

interface CheckoutModalProps {
  target: CheckoutTarget | null;
  checkoutEnabled: boolean;
  professionals?: PublicProfessionalCard[];
  conversations?: Conversation[];
  onClose: () => void;
  onComplete: (target: CheckoutTarget, result: CheckoutResult) => void;
}

export function CheckoutModal({
  target,
  checkoutEnabled,
  professionals = [],
  conversations = [],
  onClose,
  onComplete,
}: CheckoutModalProps) {
  const [metodo, setMetodo] = useState<'pix' | 'cartao'>('pix');
  const [copiado, setCopiado] = useState(false);
  const [comprovanteCopiado, setComprovanteCopiado] = useState(false);
  const [simularRecusa, setSimularRecusa] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'processing' | 'error' | 'success'>('idle');
  const [idempKey, setIdempKey] = useState('');
  const [selectedPjAreaId, setSelectedPjAreaId] = useState<string>('sp-zs-moema');
  const [pjUnitsOverride, setPjUnitsOverride] = useState<number | null>(null);

  useEffect(() => {
    if (target) {
      setPhase('idle');
      setSimularRecusa(false);
      setCopiado(false);
      setComprovanteCopiado(false);
      setIdempKey(`idem-${target.tipo}-${Date.now()}`);
      setSelectedPjAreaId(target.areaId || 'sp-zs-moema');
      setPjUnitsOverride(null);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'processing') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, phase, onClose]);

  if (!target) return null;

  const activeUnits =
    target.tipo === 'company_pj'
      ? Math.max(1, Math.min(MAX_PJ_BILLABLE_UNITS, pjUnitsOverride ?? target.unidadesAtivas ?? 1))
      : 1;
  const effectiveValorMensal =
    target.tipo === 'company_pj'
      ? activeUnits * 100
      : target.valorMensal;
  const effectiveTarget: CheckoutTarget =
    target.tipo === 'company_pj'
      ? { ...target, valorMensal: effectiveValorMensal, unidadesAtivas: activeUnits }
      : target;

  const pjSavings =
    effectiveTarget.tipo === 'company_pj'
      ? computePjAgencySavingsSummary({
          activeUnitsCount: activeUnits,
          conversations,
        })
      : null;

  const targetCheck = validateCheckoutTarget(effectiveTarget);
  const nfsePreview = buildNfseReceiptPayload({
    tipo: effectiveTarget.tipo,
    tomadorNome: effectiveTarget.nome,
    valorMensal: effectiveTarget.valorMensal,
    chaveIdempotencia: idempKey || `idem-${effectiveTarget.tipo}`,
    tomadorDocRaw: effectiveTarget.tomadorDocRaw,
    unidadesAtivas: effectiveTarget.unidadesAtivas,
  });

  const pixPayload = `00020126580014BR.GOV.BCB.PIX0136carelinksp-demo-${effectiveTarget.tipo}-${effectiveTarget.valorMensal}5204000053039865802BR5913CARELINK SP6009SAO PAULO62070503***6304DEMO`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(pixPayload).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  const handleSubmitPayment = () => {
    if (phase === 'processing' || !checkoutEnabled || !targetCheck.ok) return;
    const activeKey =
      phase === 'error' ? `idem-${effectiveTarget.tipo}-${Date.now()}-retry` : idempKey;
    if (phase === 'error') {
      setIdempKey(activeKey);
    }
    setPhase('processing');
    window.setTimeout(() => {
      if (simularRecusa) {
        setPhase('error');
        onComplete(effectiveTarget, {
          chaveIdempotencia: activeKey,
          metodo,
          status: 'recusado',
        });
      } else {
        setPhase('success');
        onComplete(effectiveTarget, {
          chaveIdempotencia: activeKey,
          metodo,
          status: 'confirmado',
        });
      }
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4"
      onClick={() => phase !== 'processing' && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout de assinatura"
    >
      <div
        className="carelink-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#101018] rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] overflow-y-auto carelink-surface p-5 sm:p-7 space-y-4 sm:space-y-5 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <BrandLogoMark size="sm" className="mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-[#820ad1] dark:text-[#c084fc]">
                Assinatura recorrente · Sem vínculo CLT
              </p>
              <h2 className="font-display text-xl font-extrabold text-[#0d0d12] dark:text-white tracking-[-0.02em]">
                {phase === 'success'
                  ? 'Assinatura confirmada'
                  : target.tipo === 'company_pj'
                  ? 'Ativar Plano Empresa PJ'
                  : 'Ativar Plano Profissional'}
              </h2>
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                {target.nome} · Protocolo <span className="font-mono">{idempKey.slice(0, 18)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={phase === 'processing'}
            aria-label="Fechar checkout"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {phase === 'success' ? (
          <div className="space-y-4 py-1">
            <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-2xl p-5 space-y-2 text-center">
              <CheckCircle2 className="w-9 h-9 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                Pagamento confirmado via {metodo.toUpperCase()}
              </p>
              <p className="text-xs text-emerald-900 dark:text-emerald-300/90">
                Recursos liberados imediatamente ({formatBRL(effectiveTarget.valorMensal)}/mês
                {effectiveTarget.tipo === 'company_pj' && activeUnits > 1 ? ` · ${activeUnits} unidades` : ''}).
              </p>
            </div>

            <div className="bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#0d0d12] dark:text-white">
                {effectiveTarget.tipo === 'company_pj'
                  ? 'Espelho NFSe PJ · São Paulo (simulação)'
                  : 'Espelho de Recibo / RPS (simulação)'}
              </p>
              <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                <span>Assinante</span>
                <span className="font-medium text-[#0d0d12] dark:text-white text-right break-words min-w-0">{effectiveTarget.nome}</span>
              </div>
              {effectiveTarget.tipo === 'company_pj' && (
                <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                  <span>Unidades ativas</span>
                  <span className="font-mono text-[#0d0d12] dark:text-white tabular-nums">
                    {activeUnits} × R$ 100/mês
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                <span>RPS / Protocolo</span>
                <span className="font-mono text-[#0d0d12] dark:text-white">
                  {nfsePreview.ok ? nfsePreview.rpsNumero : idempKey.slice(-10).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                <span>Competência</span>
                <span className="font-mono text-[#0d0d12] dark:text-white">
                  {nfsePreview.ok ? nfsePreview.competencia : new Date().toISOString().slice(0, 7)}
                </span>
              </div>
              {nfsePreview.ok && (
                <>
                  <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                    <span>Documento</span>
                    <span className="font-mono text-[#0d0d12] dark:text-white">
                      {nfsePreview.tomadorDocMascarado}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                    <span>LC 116 / ISS</span>
                    <span className="font-mono text-[#0d0d12] dark:text-white">
                      {nfsePreview.codigoServicoLC116} · ISS {nfsePreview.aliquotaIssPct}% (R${' '}
                      {nfsePreview.valorIssBrl.toFixed(2).replace('.', ',')})
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between gap-2 text-[#3a3a40] dark:text-[#a1a1b2]">
                <span>Descrição</span>
                <span className="text-right text-[#0d0d12] dark:text-white">Acesso SaaS CareLink SP</span>
              </div>
              <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rps = nfsePreview.ok ? nfsePreview.rpsNumero : idempKey;
                    const comp = nfsePreview.ok ? nfsePreview.competencia : '';
                    const unitsNote = effectiveTarget.tipo === 'company_pj' ? ` · ${activeUnits} unid.` : '';
                    const summary = `Comprovante CareLink SP · ${effectiveTarget.nome} · ${formatBRL(effectiveTarget.valorMensal)}/mês${unitsNote} · ${rps} (${comp})`;
                    navigator.clipboard?.writeText(summary).catch(() => {});
                    setComprovanteCopiado(true);
                    window.setTimeout(() => setComprovanteCopiado(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
                >
                  {comprovanteCopiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {comprovanteCopiado ? 'Protocolo copiado' : 'Copiar protocolo do recibo'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#9520e8] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Concluir e voltar
            </button>
          </div>
        ) : (
          <>
            {!checkoutEnabled && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-950 dark:text-amber-200 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                <div>
                  <strong>Checkout em manutenção temporária.</strong>{' '}
                  Novas cobranças estão pausadas temporariamente pela equipe em Operação.
                </div>
              </div>
            )}

            {target.tipo === 'company_pj' && professionals.length > 0 && (() => {
              const pjProof = computePjPrePaywallLiquidityProof({
                professionals,
                areaId: selectedPjAreaId,
                areasCatalog: AREAS_CATALOG,
              });
              return (
                <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-[#f6eefc]/75 dark:bg-[#820ad1]/12 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="checkout-pj-area-select"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#350458] dark:text-[#e9d5ff]"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                      Oferta real verificada na sua região
                    </label>
                    <span className="font-mono text-[10px] font-semibold text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
                      Dados reais
                    </span>
                  </div>
                  <select
                    id="checkout-pj-area-select"
                    value={selectedPjAreaId}
                    onChange={(e) => setSelectedPjAreaId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs font-medium bg-white dark:bg-[#161622] border border-[#d9b8f1] dark:border-white/[0.1] rounded-xl text-[#0d0d12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                  >
                    <option value="todas">Toda São Paulo e Grande ABC</option>
                    {AREAS_CATALOG.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.nome} · {area.zonaLabel}
                      </option>
                    ))}
                  </select>
                  <div className="rounded-xl bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.08] p-3 space-y-2">
                    <p className="text-xs font-bold text-[#0d0d12] dark:text-white leading-snug">
                      {pjProof.headline}
                    </p>
                    <p className="text-[11px] text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                      {pjProof.subcopy}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-[#f4f3f8] dark:bg-[#161622] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">No polo</p>
                        <p className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                          {pjProof.primaryPoleVerified}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f4f3f8] dark:bg-[#161622] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Vizinhos</p>
                        <p className="font-mono text-sm font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                          {pjProof.neighborPolesVerified}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f4f3f8] dark:bg-[#161622] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Livres 24h</p>
                        <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {pjProof.primaryPoleAvailable24h}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.06] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-[#3a3a40] dark:text-[#d4d4e0]">Mensalidade</span>
                <span className="font-display text-2xl font-bold text-[#0d0d12] dark:text-white tabular-nums">
                  {formatBRL(effectiveTarget.valorMensal)}
                  <span className="text-xs font-sans font-medium text-[#5e5e66] dark:text-[#a1a1b2]">/mês</span>
                </span>
              </div>
              {effectiveTarget.tipo === 'company_pj' && (
                <div className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#3a3a40] dark:text-[#d4d4e0]">
                      Unidades ativas (R$ 100/unid · até {MAX_PJ_BILLABLE_UNITS})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Diminuir unidades"
                        disabled={activeUnits <= 1 || phase === 'processing'}
                        onClick={() => {
                          setPjUnitsOverride(Math.max(1, activeUnits - 1));
                          if (phase === 'error') setPhase('idle');
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#101018] text-sm font-bold text-[#0d0d12] dark:text-white disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                        {activeUnits}
                      </span>
                      <button
                        type="button"
                        aria-label="Adicionar unidade"
                        disabled={activeUnits >= MAX_PJ_BILLABLE_UNITS || phase === 'processing'}
                        onClick={() => {
                          setPjUnitsOverride(Math.min(MAX_PJ_BILLABLE_UNITS, activeUnits + 1));
                          if (phase === 'error') setPhase('idle');
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#101018] text-sm font-bold text-[#0d0d12] dark:text-white disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[1, 3, 5, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={phase === 'processing'}
                        aria-pressed={activeUnits === preset}
                        onClick={() => {
                          setPjUnitsOverride(preset);
                          if (phase === 'error') setPhase('idle');
                        }}
                        className={`min-h-[36px] px-2.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          activeUnits === preset
                            ? 'bg-[#820ad1] border-[#820ad1] text-white'
                            : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:border-[#820ad1]/40'
                        }`}
                      >
                        {preset} {preset === 1 ? 'unidade' : 'unidades'}
                      </button>
                    ))}
                  </div>
                  {pjSavings && (
                    <div className="rounded-xl bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.08] px-3 py-2 space-y-0.5">
                      <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        {pjSavings.headline}
                      </p>
                      <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2] leading-snug">
                        {pjSavings.subcopy}
                      </p>
                    </div>
                  )}
                </div>
              )}
              <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                {effectiveTarget.tipo === 'company_pj'
                  ? 'Acesso institucional desde o 1º dia · zero comissão por turno · cancele em 1 clique'
                  : 'Zero comissão por plantão · cancele em 1 clique quando quiser'}
              </p>
            </div>

            {!targetCheck.ok && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                <div>
                  <strong>Valor de plano inconsistente ({targetCheck.code}).</strong> {targetCheck.reason}
                </div>
              </div>
            )}

            {phase === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                <div>
                  <strong>Pagamento recusado pelo gateway simulado.</strong> Nenhum acesso foi desbloqueado. Desmarque a opção de teste ou troque o método para tentar novamente.
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 bg-[#f4f3f8] dark:bg-[#161622] p-1 rounded-2xl">
              <button
                type="button"
                aria-pressed={metodo === 'pix'}
                onClick={() => {
                  setMetodo('pix');
                  if (phase === 'error') setPhase('idle');
                }}
                className={`flex items-center justify-center gap-1.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  metodo === 'pix'
                    ? 'bg-white dark:bg-[#232334] text-[#0d0d12] dark:text-white shadow-sm'
                    : 'text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                PIX Recorrente
              </button>
              <button
                type="button"
                aria-pressed={metodo === 'cartao'}
                onClick={() => {
                  setMetodo('cartao');
                  if (phase === 'error') setPhase('idle');
                }}
                className={`flex items-center justify-center gap-1.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  metodo === 'cartao'
                    ? 'bg-white dark:bg-[#232334] text-[#0d0d12] dark:text-white shadow-sm'
                    : 'text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Cartão de Crédito
              </button>
            </div>

            {metodo === 'pix' ? (
              <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-4 bg-white dark:bg-[#161622] space-y-2">
                <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                  Código PIX Copia e Cola (demonstração)
                </p>
                <p className="font-mono text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] break-all leading-relaxed bg-[#f4f3f8] dark:bg-[#101018] rounded-xl p-2.5">
                  {pixPayload}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:text-[#6807aa] dark:hover:text-[#e9d5ff] cursor-pointer"
                >
                  {copiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiado ? 'Código copiado' : 'Copiar código PIX'}
                </button>
              </div>
            ) : (
              <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-4 bg-white dark:bg-[#161622] space-y-2 text-xs text-[#3a3a40] dark:text-[#d4d4e0]">
                <p className="font-semibold text-[#0d0d12] dark:text-white">Tokenização segura (simulação)</p>
                <p className="leading-relaxed">
                  Nenhum número de cartão real é solicitado neste ambiente. O gateway processa a cobrança com validação antifraude automática.
                </p>
              </div>
            )}

            <details className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] pt-0.5">
              <summary className="cursor-pointer select-none hover:text-[#0d0d12] dark:hover:text-white py-1">
                Opções avançadas de simulação
              </summary>
              <label className="mt-2 flex items-center gap-2 text-xs text-[#5e5e66] dark:text-[#a1a1b2] bg-[#f4f3f8] dark:bg-[#161622] rounded-xl p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simularRecusa}
                  onChange={(e) => {
                    setSimularRecusa(e.target.checked);
                    if (phase === 'error') setPhase('idle');
                  }}
                  className="accent-[#820ad1]"
                />
                <span>Simular recusa do gateway (testar erro e retry sem desbloqueio)</span>
              </label>
            </details>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={handleSubmitPayment}
                disabled={phase === 'processing' || !checkoutEnabled || !targetCheck.ok}
                className="w-full min-h-[48px] py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#9520e8] disabled:opacity-55 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_20px_rgba(130,10,209,0.28)]"
              >
                {phase === 'processing' && <Loader2 className="w-4 h-4 animate-spin" />}
                {phase === 'processing'
                  ? 'Confirmando no gateway...'
                  : !checkoutEnabled
                  ? 'Checkout pausado'
                  : phase === 'error'
                  ? 'Tentar novamente'
                  : 'Confirmar assinatura simulada'}
              </button>
              <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Cobrança única protegida · sem taxa duplicada</span>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
