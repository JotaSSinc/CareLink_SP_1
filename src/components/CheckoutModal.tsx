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
  computePjPrePaywallLiquidityProof,
  formatBRL,
  validateCheckoutTarget,
} from '../lib/carelinkRules';
import type { PublicProfessionalCard } from '../types/carelink';
import { BrandLogoMark } from './BrandLogo';

export interface CheckoutTarget {
  tipo: 'professional' | 'company_pj';
  nome: string;
  proId?: string;
  valorMensal: number;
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
  onClose: () => void;
  onComplete: (target: CheckoutTarget, result: CheckoutResult) => void;
}

export function CheckoutModal({
  target,
  checkoutEnabled,
  professionals = [],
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

  useEffect(() => {
    if (target) {
      setPhase('idle');
      setSimularRecusa(false);
      setCopiado(false);
      setComprovanteCopiado(false);
      setIdempKey(`idem-${target.tipo}-${Date.now()}`);
      setSelectedPjAreaId(target.areaId || 'sp-zs-moema');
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

  const targetCheck = validateCheckoutTarget(target);
  const nfsePreview = buildNfseReceiptPayload({
    tipo: target.tipo,
    tomadorNome: target.nome,
    valorMensal: target.valorMensal,
    chaveIdempotencia: idempKey || `idem-${target.tipo}`,
    tomadorDocRaw: target.tomadorDocRaw,
  });

  const pixPayload = `00020126580014BR.GOV.BCB.PIX0136carelinksp-demo-${target.tipo}-${target.valorMensal}5204000053039865802BR5913CARELINK SP6009SAO PAULO62070503***6304DEMO`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(pixPayload).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  const handleSubmitPayment = () => {
    if (phase === 'processing' || !checkoutEnabled || !targetCheck.ok) return;
    const activeKey =
      phase === 'error' ? `idem-${target.tipo}-${Date.now()}-retry` : idempKey;
    if (phase === 'error') {
      setIdempKey(activeKey);
    }
    setPhase('processing');
    window.setTimeout(() => {
      if (simularRecusa) {
        setPhase('error');
        onComplete(target, {
          chaveIdempotencia: activeKey,
          metodo,
          status: 'recusado',
        });
      } else {
        setPhase('success');
        onComplete(target, {
          chaveIdempotencia: activeKey,
          metodo,
          status: 'confirmado',
        });
      }
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] sm:p-4"
      onClick={() => phase !== 'processing' && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout de assinatura"
    >
      <div
        className="carelink-sheet-enter w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] overflow-y-auto carelink-surface p-5 sm:p-7 space-y-4 sm:space-y-5 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <BrandLogoMark size="sm" className="mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-[#820ad1]">
                Assinatura recorrente · Sem vínculo CLT
              </p>
              <h2 className="font-display text-xl font-extrabold text-[#0d0d12] tracking-[-0.02em]">
                {phase === 'success'
                  ? 'Assinatura confirmada'
                  : target.tipo === 'company_pj'
                  ? 'Ativar Plano Empresa PJ'
                  : 'Ativar Plano Profissional'}
              </h2>
              <p className="text-xs text-[#5e5e66]">
                {target.nome} · Protocolo <span className="font-mono">{idempKey.slice(0, 18)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={phase === 'processing'}
            aria-label="Fechar checkout"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#5e5e66] hover:bg-[#f7f7f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {phase === 'success' ? (
          <div className="space-y-4 py-1">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-2 text-center">
              <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" />
              <p className="text-sm font-bold text-emerald-950">
                Pagamento confirmado via {metodo.toUpperCase()}
              </p>
              <p className="text-xs text-emerald-900">
                Recursos liberados imediatamente ({formatBRL(target.valorMensal)}/mês).
              </p>
            </div>

            <div className="bg-[#f7f7f9] border border-black/[0.06] rounded-2xl p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-[#0d0d12]">
                {target.tipo === 'company_pj'
                  ? 'Espelho NFSe PJ · São Paulo (simulação)'
                  : 'Espelho de Recibo / RPS (simulação)'}
              </p>
              <div className="flex justify-between gap-2 text-[#3a3a40]">
                <span>Assinante</span>
                <span className="font-medium text-[#0d0d12] text-right break-words min-w-0">{target.nome}</span>
              </div>
              <div className="flex justify-between gap-2 text-[#3a3a40]">
                <span>RPS / Protocolo</span>
                <span className="font-mono text-[#0d0d12]">
                  {nfsePreview.ok ? nfsePreview.rpsNumero : idempKey.slice(-10).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-[#3a3a40]">
                <span>Competência</span>
                <span className="font-mono text-[#0d0d12]">
                  {nfsePreview.ok ? nfsePreview.competencia : new Date().toISOString().slice(0, 7)}
                </span>
              </div>
              {nfsePreview.ok && (
                <>
                  <div className="flex justify-between gap-2 text-[#3a3a40]">
                    <span>Documento</span>
                    <span className="font-mono text-[#0d0d12]">
                      {nfsePreview.tomadorDocMascarado}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-[#3a3a40]">
                    <span>LC 116 / ISS</span>
                    <span className="font-mono text-[#0d0d12]">
                      {nfsePreview.codigoServicoLC116} · ISS {nfsePreview.aliquotaIssPct}% (R${' '}
                      {nfsePreview.valorIssBrl.toFixed(2).replace('.', ',')})
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between gap-2 text-[#3a3a40]">
                <span>Descrição</span>
                <span className="text-right text-[#0d0d12]">Acesso SaaS CareLink SP</span>
              </div>
              <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rps = nfsePreview.ok ? nfsePreview.rpsNumero : idempKey;
                    const comp = nfsePreview.ok ? nfsePreview.competencia : '';
                    const summary = `Comprovante CareLink SP · ${target.nome} · ${formatBRL(target.valorMensal)}/mês · ${rps} (${comp})`;
                    navigator.clipboard?.writeText(summary).catch(() => {});
                    setComprovanteCopiado(true);
                    window.setTimeout(() => setComprovanteCopiado(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
                >
                  {comprovanteCopiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {comprovanteCopiado ? 'Protocolo copiado' : 'Copiar protocolo do recibo'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Concluir e voltar
            </button>
          </div>
        ) : (
          <>
            {!checkoutEnabled && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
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
                <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc]/75 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="checkout-pj-area-select"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#350458]"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#820ad1] shrink-0" />
                      Oferta real verificada na sua região
                    </label>
                    <span className="font-mono text-[10px] font-semibold text-[#6807aa] tabular-nums">
                      Dados reais
                    </span>
                  </div>
                  <select
                    id="checkout-pj-area-select"
                    value={selectedPjAreaId}
                    onChange={(e) => setSelectedPjAreaId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs font-medium bg-white border border-[#d9b8f1] rounded-xl text-[#0d0d12] focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                  >
                    <option value="todas">Toda São Paulo e Grande ABC</option>
                    {AREAS_CATALOG.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.nome} · {area.zonaLabel}
                      </option>
                    ))}
                  </select>
                  <div className="rounded-xl bg-white border border-black/[0.06] p-3 space-y-2">
                    <p className="text-xs font-bold text-[#0d0d12] leading-snug">
                      {pjProof.headline}
                    </p>
                    <p className="text-[11px] text-[#4f4f58] leading-relaxed">
                      {pjProof.subcopy}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-[#f7f7f9] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66]">No polo</p>
                        <p className="font-mono text-sm font-bold text-[#0d0d12] tabular-nums">
                          {pjProof.primaryPoleVerified}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f7f7f9] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66]">Vizinhos</p>
                        <p className="font-mono text-sm font-bold text-[#820ad1] tabular-nums">
                          {pjProof.neighborPolesVerified}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f7f7f9] px-2 py-1.5">
                        <p className="text-[10px] text-[#5e5e66]">Livres 24h</p>
                        <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                          {pjProof.primaryPoleAvailable24h}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="bg-[#f7f7f9] rounded-2xl p-4 space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-[#3a3a40]">Mensalidade</span>
                <span className="font-display text-2xl font-bold text-[#0d0d12] tabular-nums">
                  {formatBRL(target.valorMensal)}
                  <span className="text-xs font-sans font-medium text-[#5e5e66]">/mês</span>
                </span>
              </div>
              <p className="text-[11px] text-[#5e5e66]">
                {target.tipo === 'company_pj'
                  ? 'Acesso institucional desde o 1º dia · zero comissão por turno · cancele em 1 clique'
                  : 'Zero comissão por plantão · cancele em 1 clique quando quiser'}
              </p>
            </div>

            {!targetCheck.ok && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                <div>
                  <strong>Valor de plano inconsistente ({targetCheck.code}).</strong> {targetCheck.reason}
                </div>
              </div>
            )}

            {phase === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3.5 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                <div>
                  <strong>Pagamento recusado pelo gateway simulado.</strong> Nenhum acesso foi desbloqueado. Desmarque a opção de teste ou troque o método para tentar novamente.
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 bg-[#f7f7f9] p-1 rounded-2xl">
              <button
                type="button"
                aria-pressed={metodo === 'pix'}
                onClick={() => {
                  setMetodo('pix');
                  if (phase === 'error') setPhase('idle');
                }}
                className={`flex items-center justify-center gap-1.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  metodo === 'pix'
                    ? 'bg-white text-[#0d0d12] shadow-sm'
                    : 'text-[#5e5e66] hover:text-[#0d0d12]'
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
                    ? 'bg-white text-[#0d0d12] shadow-sm'
                    : 'text-[#5e5e66] hover:text-[#0d0d12]'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Cartão de Crédito
              </button>
            </div>

            {metodo === 'pix' ? (
              <div className="border border-black/[0.06] rounded-2xl p-4 bg-white space-y-2">
                <p className="text-xs font-semibold text-[#0d0d12]">
                  Código PIX Copia e Cola (demonstração)
                </p>
                <p className="font-mono text-[11px] text-[#5e5e66] break-all leading-relaxed bg-[#f7f7f9] rounded-xl p-2.5">
                  {pixPayload}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#820ad1] hover:text-[#6807aa] cursor-pointer"
                >
                  {copiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiado ? 'Código copiado' : 'Copiar código PIX'}
                </button>
              </div>
            ) : (
              <div className="border border-black/[0.06] rounded-2xl p-4 space-y-2 text-xs text-[#3a3a40]">
                <p className="font-semibold text-[#0d0d12]">Tokenização segura (simulação)</p>
                <p className="leading-relaxed">
                  Nenhum número de cartão real é solicitado neste ambiente. O gateway processa a cobrança com validação antifraude automática.
                </p>
              </div>
            )}

            <details className="text-xs text-[#5e5e66] pt-0.5">
              <summary className="cursor-pointer select-none hover:text-[#0d0d12] py-1">
                Opções avançadas de simulação
              </summary>
              <label className="mt-2 flex items-center gap-2 text-xs text-[#5e5e66] bg-[#f7f7f9] rounded-xl p-3 cursor-pointer">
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
                className="w-full min-h-[48px] py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] disabled:opacity-55 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
              <p className="text-[11px] text-[#5e5e66] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Cobrança única protegida · sem taxa duplicada</span>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
