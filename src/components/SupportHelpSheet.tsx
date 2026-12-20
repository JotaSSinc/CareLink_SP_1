import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { carelinkApi } from '../lib/carelinkApi';
import type { SupportTicketCategory, UserRole } from '../types/carelink';

interface SupportHelpSheetProps {
  open: boolean;
  onClose: () => void;
  actorRole: UserRole;
  actorNome: string;
  regiaoLabel: string;
  contextoTela: string;
  isAuthenticated: boolean;
}

const ROLE_LABELS: Record<UserRole, string> = {
  family_pf: 'Família / Paciente',
  company_pj: 'Instituição / Clínica',
  professional: 'Profissional',
};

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
        regiaoLabel,
        contextoTela,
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
      const fallbackMsg = encodeURIComponent(
        `Olá, CareLink SP! Protocolo ${protocolo} | Região: ${regiaoLabel} | Assunto: ${categoria}`
      );
      const whatsappSupportUrl =
        response.data?.whatsappSupportUrl || `https://wa.me/?text=${fallbackMsg}`;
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
      <div
        className="w-full md:max-w-md max-h-[92dvh] md:max-h-none md:h-full bg-white rounded-t-[28px] md:rounded-t-none md:rounded-l-[28px] shadow-2xl flex flex-col overflow-hidden carelink-sheet-enter pb-safe"
      >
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
              <p className="text-xs text-[#4a4a52] mt-0.5">
                Já preenchemos seus dados de contexto para você não repetir informações.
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
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4a4a52]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1]" />
              Contexto preenchido automaticamente
            </div>
            <dl className="grid grid-cols-1 gap-1.5 text-xs text-[#27272e]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Perfil</dt>
                <dd className="font-medium text-right">{ROLE_LABELS[actorRole]}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Região</dt>
                <dd className="font-medium text-right">{regiaoLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#55555e]">Tela atual</dt>
                <dd className="font-medium text-right">{contextoTela}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-[#55555e] leading-relaxed pt-1 border-t border-black/[0.05]">
              Não inclua telefone, e-mail, CPF ou dados de pacientes na descrição.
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
                  <p className="text-xs text-[#2d3d33] mt-1">
                    Protocolo{' '}
                    <span className="font-mono font-semibold text-[#0d0d12] tabular-nums">
                      {result.protocolo}
                    </span>
                    . Você também pode continuar pelo WhatsApp sem redigitar o resumo.
                  </p>
                </div>
              </div>
              <a
                href={result.whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-4 rounded-full bg-[#0d0d12] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#23232c] carelink-spring"
              >
                <MessageCircle className="w-4 h-4" />
                Continuar no WhatsApp
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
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
                  className="w-full min-h-[44px] px-3.5 rounded-2xl border border-black/15 bg-white text-sm text-[#0d0d12] focus:border-[#820ad1]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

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
                      Atendimento sem login no modo local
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] disabled:opacity-60 carelink-spring cursor-pointer"
              >
                {submitting ? 'Enviando...' : 'Abrir atendimento'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
