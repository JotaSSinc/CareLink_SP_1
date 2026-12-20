import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { carelinkApi } from '../lib/carelinkApi';
import { LGPD_HEALTH_DATA_NOTICE } from '../lib/carelinkRules';
import { buildContextualSupportPrefill } from '../lib/qualityMetrics';
import type { SupportTicketCategory, UserRole } from '../types/carelink';

interface SupportHelpSheetProps {
  open: boolean;
  onClose: () => void;
  actorId?: string;
  actorRole: UserRole;
  actorNome: string;
  regiaoLabel: string;
  contextoTela: string;
  isAuthenticated: boolean;
}

const CATEGORY_OPTIONS: Array<{ value: SupportTicketCategory; label: string }> = [
  { value: 'duvida_geral', label: 'Dúvida geral' },
  { value: 'cadastro_verificacao', label: 'Cadastro e verificação' },
  { value: 'assinatura_cobranca', label: 'Plano e cobrança' },
  { value: 'conversa_plantao', label: 'Conversa ou plantão' },
  { value: 'privacidade_lgpd', label: 'Privacidade e dados' },
];

export function SupportHelpSheet({
  open,
  onClose,
  actorId,
  actorRole,
  actorNome,
  regiaoLabel,
  contextoTela,
  isAuthenticated,
}: SupportHelpSheetProps) {
  const [categoria, setCategoria] = useState<SupportTicketCategory>('duvida_geral');
  const [resumo, setResumo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{
    protocolo: string;
    whatsappSupportUrl: string;
  } | null>(null);

  const prefill = useMemo(
    () =>
      buildContextualSupportPrefill({
        actorId,
        actorRole,
        regiaoLabel,
        contextoTela,
        categoria,
      }),
    [actorId, actorRole, regiaoLabel, contextoTela, categoria]
  );

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleResetAndClose = () => {
    setErrorMessage(null);
    setResult(null);
    setResumo('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const trimmed = resumo.trim();
    if (trimmed.length < 8) {
      setErrorMessage('Descreva brevemente sua dúvida (pelo menos 8 caracteres).');
      return;
    }
    setSubmitting(true);
    try {
      const response = await carelinkApi.createSupportTicket({
        categoria,
        regiaoLabel: prefill.regiaoLabel,
        contextoTela: prefill.contextoTela,
        resumo: trimmed,
        actorNome,
        actorRole,
      });
      if (!response.ok) {
        setErrorMessage(
          response.userMessage || 'Não foi possível enviar sua solicitação agora. Tente novamente.'
        );
        return;
      }
      const protocolo = response.data?.protocolo || `CL-SUP-${String(Date.now()).slice(-6)}`;
      const withProtocol = buildContextualSupportPrefill({
        actorId,
        actorRole,
        regiaoLabel: prefill.regiaoLabel,
        contextoTela: prefill.contextoTela,
        categoria,
        protocolo,
      });
      const whatsappSupportUrl = withProtocol.whatsappDirectUrl;
      setResult({ protocolo, whatsappSupportUrl });
      setResumo('');
    } catch {
      setErrorMessage('Sem conexão no momento. Tente novamente em instantes.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="carelink-support-title"
    >
      <div className="w-full md:max-w-md max-h-[92dvh] md:max-h-none md:h-full bg-white rounded-t-[28px] md:rounded-t-none md:rounded-l-[28px] shadow-2xl flex flex-col overflow-hidden carelink-sheet-enter pb-safe">
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4 border-b border-black/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#f6eefc] text-[#820ad1] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="carelink-support-title"
                className="font-display text-lg font-bold text-[#0d0d12] leading-tight"
              >
                Ajuda e suporte
              </h2>
              <p className="text-xs text-[#4a4a52] mt-0.5 leading-snug">
                Identificador anônimo, perfil e bairro já preenchidos para evitar redigitação.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Fechar ajuda"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#4a4a52] hover:bg-[#f4f4f7] hover:text-[#0d0d12] carelink-spring cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto carelink-slim-scroll px-6 py-5 space-y-5">
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#27272e]">
              <ShieldCheck className="w-4 h-4 text-[#820ad1] shrink-0" />
              <span>Contexto preenchido automaticamente</span>
            </div>
            <dl className="grid grid-cols-1 gap-1.5 text-xs text-[#27272e]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Conta (anônima)</dt>
                <dd className="font-mono font-semibold text-right tabular-nums text-[#0d0d12]">
                  {prefill.accountAnonymousId}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Perfil selecionado</dt>
                <dd className="font-medium text-right">{prefill.roleLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Região / bairro</dt>
                <dd className="font-medium text-right">{prefill.regiaoLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Tela atual</dt>
                <dd className="font-medium text-right">{prefill.contextoTela}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-[#55555e] leading-relaxed pt-1.5 border-t border-black/[0.05]">
              Privacidade protegida: nenhum dado pessoal de terceiros, CPF ou telefone é enviado neste contexto.
            </p>
          </div>

          {result ? (
            <div className="rounded-2xl bg-[#f2fbf5] border border-emerald-200 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0d0d12]">
                    Atendimento registrado
                  </h3>
                  <p className="text-xs text-[#2d3d33] mt-1 leading-relaxed">
                    Protocolo{' '}
                    <span className="font-mono font-semibold text-[#0d0d12] tabular-nums">
                      {result.protocolo}
                    </span>
                    . Você pode continuar no WhatsApp com conta, perfil e bairro já preenchidos.
                  </p>
                </div>
              </div>
              <a
                href={result.whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] px-4 rounded-full bg-[#0d0d12] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#23232c] carelink-spring"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Continuar no WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
              </a>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full min-h-[44px] px-4 rounded-full border border-black/10 text-sm font-semibold text-[#0d0d12] hover:bg-white carelink-spring cursor-pointer"
              >
                Voltar ao aplicativo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="carelink-support-category"
                  className="block text-xs font-semibold text-[#27272e] mb-1.5"
                >
                  Qual é o assunto?
                </label>
                <select
                  id="carelink-support-category"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as SupportTicketCategory)}
                  className="w-full min-h-[48px] px-3.5 rounded-2xl border border-black/15 bg-white text-sm text-[#0d0d12] focus:border-[#820ad1]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {categoria === 'privacidade_lgpd' && (
                <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc]/75 p-3.5 space-y-1.5 text-xs text-[#3a3a40]">
                  <p className="font-bold text-[#350458] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#820ad1] shrink-0" />
                    <span>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}</span>
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                  </p>
                  <p className="text-[11px] font-medium text-[#4e0580]">
                    {LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="carelink-support-summary"
                  className="block text-xs font-semibold text-[#27272e] mb-1.5"
                >
                  Como podemos ajudar?
                </label>
                <textarea
                  id="carelink-support-summary"
                  value={resumo}
                  onChange={(e) => setResumo(e.target.value)}
                  rows={4}
                  maxLength={600}
                  placeholder="Conte de forma breve o que aconteceu ou qual dúvida você tem."
                  className="w-full px-3.5 py-3 rounded-2xl border border-black/15 bg-white text-sm text-[#0d0d12] placeholder:text-[#666670] focus:border-[#820ad1] resize-y"
                  aria-describedby="carelink-support-counter"
                />
                <div className="flex items-center justify-between mt-1.5">
                  <span
                    id="carelink-support-counter"
                    className="text-[11px] text-[#55555e] tabular-nums"
                  >
                    {resumo.trim().length}/600 caracteres
                  </span>
                  {!isAuthenticated && (
                    <span className="text-[11px] text-[#55555e]">
                      Atendimento rápido sem login
                    </span>
                  )}
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900"
                >
                  {errorMessage}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] disabled:opacity-60 carelink-spring cursor-pointer"
                >
                  {submitting ? 'Enviando...' : 'Abrir atendimento'}
                </button>
                <a
                  href={prefill.whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 rounded-full border border-black/12 bg-white text-[#0d0d12] text-xs font-semibold flex items-center justify-center gap-2 hover:border-[#820ad1] hover:text-[#820ad1] carelink-spring"
                >
                  <MessageCircle className="w-4 h-4 text-[#820ad1] shrink-0" />
                  <span>Ir direto para o WhatsApp (contexto pronto)</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                </a>
                <p className="text-[11px] text-[#5e5e66] leading-relaxed pt-1">
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong>{' '}
                  {LGPD_HEALTH_DATA_NOTICE.dpoChannel} · Declaração completa em até{' '}
                  {LGPD_HEALTH_DATA_NOTICE.fullDeclarationDeadlineDays} dias.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
