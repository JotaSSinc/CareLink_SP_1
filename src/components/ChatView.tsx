import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Flag,
  Lock,
  Search,
  Send,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { AREAS_CATALOG } from '../data/seedData';
import {
  buildStructuredShiftProposal,
  canAccessMessageContent,
  canSubmitReviewOnConversation,
  CATEGORY_LABELS,
  checkChatRateLimit,
  REPORT_REASONS,
  sanitizarMensagemChat,
  SHIFT_PROPOSAL_WINDOWS,
} from '../lib/carelinkRules';
import type {
  Conversation,
  CurrentActor,
  ProfessionalProfile,
  ShiftProposalWindow,
  StructuredShiftProposal,
} from '../types/carelink';
import { Avatar } from './Avatar';

interface ChatViewProps {
  actor: CurrentActor;
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onSendMessage: (
    conversaId: string,
    texto: string,
    propostaPlantao?: StructuredShiftProposal
  ) => void;
  onRespondShiftProposal: (
    conversaId: string,
    messageId: string,
    decision: 'aceita' | 'recusada'
  ) => void;
  onSubmitReview: (conversaId: string, nota: number, elogio: string) => void;
  onReportConversation: (conversa: Conversation, motivo: string) => void;
  pfChatsUsed24h: number;
  chatEnabled: boolean;
  rateLimitTimestamps: number[];
  onOpenCheckoutPro: (pro: ProfessionalProfile) => void;
  onOpenCheckoutPj: () => void;
  onRestoreSession: () => void;
}

const SYNTHETIC_BLUR_PREVIEW = [
  {
    id: 'blur-1',
    mine: false,
    author: 'Contato verificado',
    time: '09:14',
    text: 'Olá! Precisamos de cobertura para acompanhamento nesta semana em São Paulo. Você tem disponibilidade?',
  },
  {
    id: 'blur-2',
    mine: true,
    author: 'Você',
    time: '09:18',
    text: 'Sim, tenho disponibilidade nos horários indicados e posso atender na região.',
  },
  {
    id: 'blur-3',
    mine: false,
    author: 'Contato verificado',
    time: '09:22',
    text: 'Perfeito! Podemos alinhar detalhes de rotina, horário de entrada e valor combinado por aqui.',
  },
];

export function ChatView({
  actor,
  professionals,
  conversations,
  selectedConversationId,
  onSelectConversation,
  onSendMessage,
  onRespondShiftProposal,
  onSubmitReview,
  onReportConversation,
  pfChatsUsed24h,
  chatEnabled,
  rateLimitTimestamps,
  onOpenCheckoutPro,
  onOpenCheckoutPj,
  onRestoreSession,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [convSearch, setConvSearch] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewNota, setReviewNota] = useState(5);
  const [reviewElogio, setReviewElogio] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [proposalAreaId, setProposalAreaId] = useState<string>(AREAS_CATALOG[0]?.id || 'sp-zs-moema');
  const [proposalWindow, setProposalWindow] = useState<ShiftProposalWindow>('diurno_12h');
  const [proposalDateIso, setProposalDateIso] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [proposalValue, setProposalValue] = useState<string>('300');
  const [proposalNotes, setProposalNotes] = useState<string>('');
  const [proposalError, setProposalError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Mobile ergonomics: jump straight to the thread when a conversation is opened externally
  useEffect(() => {
    if (selectedConversationId) {
      setMobileShowThread(true);
      setErrorMsg(null);
      setShowReviewForm(false);
      setShowReportForm(false);
      setShowProposalForm(false);
      setProposalError(null);
    }
  }, [selectedConversationId]);

  const linkedPro =
    actor.role === 'professional'
      ? professionals.find((p) => p.id === actor.linkedProfessionalId) || null
      : null;

  const visibleConversations = useMemo(() => {
    const byRole =
      actor.role === 'professional'
        ? conversations.filter((c) => c.profissionalId === actor.linkedProfessionalId)
        : actor.role === 'family_pf'
        ? conversations.filter((c) => c.contratanteTipo === 'family_pf')
        : conversations.filter((c) => c.contratanteTipo === 'company_pj');
    const q = convSearch.trim().toLowerCase();
    if (!q) return byRole;
    return byRole.filter((c) => {
      const pro = professionals.find((p) => p.id === c.profissionalId);
      const title = actor.role === 'professional' ? c.contratanteNome : pro?.nomePublico || '';
      const convAccess = canAccessMessageContent(actor, c, linkedPro);
      const last = convAccess.allowed ? c.mensagens[c.mensagens.length - 1]?.texto || '' : '';
      return `${title} ${last}`.toLowerCase().includes(q);
    });
  }, [actor, conversations, convSearch, linkedPro, professionals]);

  const activeConv =
    visibleConversations.find((c) => c.id === selectedConversationId) ||
    visibleConversations[0] ||
    null;

  const activePro = activeConv
    ? professionals.find((p) => p.id === activeConv.profissionalId) || null
    : null;

  // Centralized RBAC & Paywall guard
  const accessCheck = activeConv
    ? canAccessMessageContent(actor, activeConv, linkedPro)
    : { allowed: true as const };

  const isProPaywallBlocked = accessCheck.reason === 'PAYWALL_PRO';
  const isPjPaywallBlocked = accessCheck.reason === 'PAYWALL_PJ';
  const isUnauthBlocked = accessCheck.reason === 'UNAUTHENTICATED';
  const isPaywallBlocked = !accessCheck.allowed;

  const rateStatus = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);

  // Live A4 anti-contact guard feedback before the user submits
  const liveSanitizeWarning = useMemo(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 4) return null;
    const check = sanitizarMensagemChat(trimmed);
    return check.ok ? null : check.motivo || 'Evite compartilhar telefone, link, Pix ou e-mail no chat.';
  }, [draft]);

  const activeMessageCount = activeConv?.mensagens.length ?? 0;
  useEffect(() => {
    if (!activeConv || isPaywallBlocked) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConv?.id, activeMessageCount, isPaywallBlocked]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || isPaywallBlocked) return;
    if (!chatEnabled) {
      setErrorMsg('Envio temporariamente pausado para manutenção.');
      return;
    }

    const currentRate = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);
    if (!currentRate.allowed) {
      setErrorMsg('Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.');
      return;
    }

    const check = sanitizarMensagemChat(draft);
    if (!check.ok) {
      setErrorMsg(check.motivo || 'Por segurança, evite compartilhar telefone, link ou e-mail.');
      return;
    }

    setErrorMsg(null);
    onSendMessage(activeConv.id, draft.trim());
    setDraft('');
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    const check = canSubmitReviewOnConversation({
      actor,
      conversation: activeConv,
      targetPro: activePro,
      nota: reviewNota,
      elogio: reviewElogio,
    });
    if (!check.ok) {
      setReviewError(check.reason);
      return;
    }
    setReviewError(null);
    onSubmitReview(activeConv.id, check.safeNota, check.sanitizedElogio);
    setReviewElogio('');
    setShowReviewForm(false);
  };

  const handleProposalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || isPaywallBlocked) return;
    if (!chatEnabled) {
      setProposalError('Envio temporariamente pausado para manutenção.');
      return;
    }
    const currentRate = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);
    if (!currentRate.allowed) {
      setProposalError('Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.');
      return;
    }
    const res = buildStructuredShiftProposal({
      areaId: proposalAreaId,
      janela: proposalWindow,
      dataIso: proposalDateIso,
      valorCombinadoBrl: Number(proposalValue),
      observacoes: proposalNotes,
      areasCatalog: AREAS_CATALOG,
    });
    if (!res.ok) {
      setProposalError(res.reason);
      return;
    }
    setProposalError(null);
    onSendMessage(activeConv.id, res.formattedText, res.proposta);
    setProposalNotes('');
    setShowProposalForm(false);
  };

  const pendingCount = activeConv ? Math.max(1, activeConv.mensagens.length) : 1;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0d0d12] tracking-[-0.03em]">
            Conversas
          </h1>
          <p className="text-xs sm:text-sm text-[#5e5e66]">
            {actor.role === 'company_pj' && (
              <>
                {actor.nome} ·{' '}
                <span className={actor.pjAssinaturaAtiva ? 'text-[#0d0d12] font-medium' : 'text-red-700 font-semibold'}>
                  {actor.pjAssinaturaAtiva ? 'Acesso ilimitado ativo' : 'Plano institucional pendente'}
                </span>
              </>
            )}
            {actor.role === 'family_pf' && (
              <span className="tabular-nums">
                {actor.nome} · {Math.max(0, 5 - pfChatsUsed24h)} de 5 novas conversas disponíveis hoje
              </span>
            )}
            {actor.role === 'professional' && linkedPro && (
              <>
                {linkedPro.nomePublico} ·{' '}
                <span className={linkedPro.assinaturaStatus === 'expirado' ? 'text-[#820ad1] font-semibold' : 'text-[#0d0d12] font-medium'}>
                  {linkedPro.assinaturaStatus === 'expirado'
                    ? 'Ative seu plano para responder mensagens'
                    : 'Mensagens liberadas'}
                </span>
              </>
            )}
          </p>
        </div>

        {actor.role === 'company_pj' && !actor.pjAssinaturaAtiva && (
          <button
            type="button"
            onClick={onOpenCheckoutPj}
            className="self-start sm:self-auto px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer"
          >
            Ativar plano PJ · R$ 100/mês
          </button>
        )}
      </div>

      {!chatEnabled && (
        <div
          role="alert"
          className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl px-4 py-3 text-xs"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Envio em manutenção temporária.</strong> Seu histórico autorizado continua visível.
          </div>
        </div>
      )}

      {/* Clean Split Workspace (iMessage / Nubank precision) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
        <aside
          className={`lg:col-span-4 bg-white rounded-[28px] carelink-surface overflow-hidden flex flex-col ${
            mobileShowThread && activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-black/[0.05] space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-[#0d0d12]">Mensagens</span>
              <span className="text-xs font-mono text-[#5e5e66] tabular-nums">
                {visibleConversations.length}
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#73737c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                aria-label="Buscar conversa"
                placeholder="Buscar contato..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-[#f7f7f9] border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white"
              />
            </div>
          </div>

          <div className="divide-y divide-black/[0.05] flex-1 overflow-y-auto">
            {visibleConversations.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5e5e66]">
                Nenhuma conversa iniciada ainda. Escolha um profissional em Explorar.
              </div>
            ) : (
              visibleConversations.map((conv) => {
                const pro = professionals.find((p) => p.id === conv.profissionalId);
                const isSelected = activeConv?.id === conv.id;
                const convAccess = canAccessMessageContent(actor, conv, linkedPro);
                const lastMsg = conv.mensagens[conv.mensagens.length - 1];
                const title =
                  actor.role === 'professional'
                    ? conv.contratanteNome
                    : pro?.nomePublico || 'Profissional';

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      setMobileShowThread(true);
                      setErrorMsg(null);
                      setShowReviewForm(false);
                      setShowReportForm(false);
                    }}
                    className={`w-full text-left p-4 flex items-center gap-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#820ad1]/[0.06]' : 'hover:bg-[#f7f7f9]'
                    }`}
                  >
                    <Avatar
                      src={actor.role === 'professional' ? undefined : pro?.avatarUrl}
                      alt={title}
                      initials={actor.role === 'professional' ? 'PJ' : pro?.iniciais || 'CL'}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0d0d12] truncate">
                          {title}
                        </span>
                        <span className="text-[11px] font-mono text-[#5e5e66] shrink-0 tabular-nums">
                          {lastMsg?.criadoEm.split(' ')[1] || ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#5e5e66] truncate mt-0.5 flex items-center gap-1.5">
                        {!convAccess.allowed ? (
                          <>
                            <Lock className="w-3 h-3 text-[#820ad1] shrink-0" />
                            <span className="truncate">
                              {conv.mensagens.length}{' '}
                              {conv.mensagens.length === 1 ? 'mensagem protegida' : 'mensagens protegidas'}
                            </span>
                          </>
                        ) : (
                          <span className="truncate">{lastMsg?.texto || 'Sem mensagens ainda'}</span>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`lg:col-span-8 bg-white rounded-[28px] carelink-surface flex flex-col overflow-hidden ${
            !mobileShowThread && activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center p-10 text-center text-sm text-[#5e5e66]">
              Selecione uma conversa ao lado para visualizar suas mensagens.
            </div>
          ) : (
            <>
              <div className="px-4 sm:px-6 py-4 border-b border-black/[0.05] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Voltar para lista de conversas"
                    className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#0d0d12] hover:bg-[#f7f7f9] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <Avatar
                    src={actor.role === 'professional' ? undefined : activePro?.avatarUrl}
                    alt={activePro?.nomePublico || 'Contato'}
                    initials={actor.role === 'professional' ? 'PJ' : activePro?.iniciais || 'CL'}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#0d0d12] truncate">
                      {actor.role === 'professional'
                        ? activeConv.contratanteNome
                        : `${activePro?.nomePublico} · ${activePro ? CATEGORY_LABELS[activePro.categoria] : ''}`}
                    </h2>
                    <p className="text-xs text-[#5e5e66] flex items-center gap-1 truncate">
                      <Lock className="w-3 h-3 shrink-0 text-[#820ad1]" />
                      <span className="truncate">Chat protegido · combine horários e valores aqui</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {actor.role !== 'professional' && !isPaywallBlocked && !activeConv.avaliacaoFeita && (
                    <button
                      type="button"
                      onClick={() => setShowReviewForm((v) => !v)}
                      aria-expanded={showReviewForm}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#f7f7f9] text-xs font-semibold text-[#0d0d12] hover:bg-[#820ad1]/10 hover:text-[#6807aa] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Avaliar
                    </button>
                  )}
                  {activeConv.avaliacaoFeita && (
                    <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Avaliada</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowReportForm((v) => !v);
                      setShowReviewForm(false);
                    }}
                    title="Denunciar conversa"
                    aria-label="Denunciar conversa"
                    aria-expanded={showReportForm}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#5e5e66] hover:text-red-700 hover:bg-[#f7f7f9] transition-colors cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showReportForm && (
                <div className="bg-red-50 border-b border-red-200 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-red-950">
                    Reportar comportamento nesta conversa
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-white border border-red-200 rounded-xl"
                    >
                      {REPORT_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        onReportConversation(activeConv, reportReason);
                        setShowReportForm(false);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 whitespace-nowrap cursor-pointer"
                    >
                      Enviar relato
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-white border border-red-200 text-xs text-red-900 whitespace-nowrap cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {showReviewForm && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-[#f6eefc] border-b border-[#d9b8f1] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0d0d12]">
                      Como foi o atendimento?
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewNota(n)}
                          aria-label={`Nota ${n}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-white/70 transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              n <= reviewNota ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewElogio}
                      onChange={(e) => {
                        setReviewElogio(e.target.value);
                        if (reviewError) setReviewError(null);
                      }}
                      placeholder="Conte brevemente sua experiência..."
                      className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] whitespace-nowrap cursor-pointer"
                    >
                      Publicar avaliação
                    </button>
                  </div>
                  {reviewError && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {reviewError}
                    </p>
                  )}
                </form>
              )}

              {isPaywallBlocked ? (
                <div className="relative flex-1 min-h-[380px] bg-[#f7f7f9] overflow-hidden flex items-center justify-center p-5 sm:p-8">
                  {/* Synthetic blurred silhouettes — never exposes restricted conversation content */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 p-5 sm:p-6 space-y-4 blur-md select-none pointer-events-none opacity-80"
                  >
                    {SYNTHETIC_BLUR_PREVIEW.map((item) => (
                      <div
                        key={item.id}
                        className={`flex ${item.mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-[20px] px-4 py-3 space-y-1 ${
                            item.mine
                              ? 'bg-[#820ad1] text-white'
                              : 'bg-white border border-black/[0.06] text-[#0d0d12]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[11px] opacity-75">
                            <span>{item.author}</span>
                            <span className="font-mono">{item.time}</span>
                          </div>
                          <p className="text-sm">{item.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Frosted-Glass Floating Paywall Card */}
                  <div className="relative z-10 w-full max-w-md rounded-[28px] backdrop-blur-xl bg-white/88 border border-black/[0.06] shadow-[0_20px_50px_rgba(13,13,18,0.14)] p-6 sm:p-8 text-center space-y-5">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#820ad1]/10 text-[#820ad1] flex items-center justify-center shadow-[0_0_28px_rgba(130,10,209,0.24)]">
                      <Lock className="w-6 h-6" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] tracking-[-0.02em] text-balance">
                        {isUnauthBlocked
                          ? 'Entre na sua conta para continuar'
                          : isProPaywallBlocked
                          ? `${pendingCount} ${
                              pendingCount === 1
                                ? 'nova oportunidade esperando'
                                : 'novas oportunidades esperando'
                            } sua resposta`
                          : 'Ative seu plano institucional para ler e responder'}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
                        {isUnauthBlocked
                          ? 'Sua sessão foi encerrada. Restaure o acesso para visualizar suas conversas.'
                          : isProPaywallBlocked
                          ? 'Ative seu plano profissional para ler e responder diretamente às famílias e clínicas.'
                          : 'Libere mensagens ilimitadas com profissionais verificados em toda São Paulo.'}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      {isUnauthBlocked ? (
                        <button
                          type="button"
                          onClick={onRestoreSession}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Entrar novamente
                        </button>
                      ) : isProPaywallBlocked && linkedPro ? (
                        <button
                          type="button"
                          onClick={() => onOpenCheckoutPro(linkedPro)}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Desbloquear mensagens · R$ 25/mês
                        </button>
                      ) : isPjPaywallBlocked ? (
                        <button
                          type="button"
                          onClick={onOpenCheckoutPj}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Desbloquear mensagens · R$ 100/mês
                        </button>
                      ) : null}

                      {!isUnauthBlocked && (
                        <p className="text-[11px] text-[#5e5e66]">Cancele quando quiser</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-[#f7f7f9]/65">
                    {activeConv.mensagens.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-center py-12 text-xs text-[#5e5e66]">
                        Envie a primeira mensagem para alinhar horários, bairro e rotina.
                      </div>
                    ) : (
                      activeConv.mensagens.map((msg) => {
                        const isMine =
                          (actor.role === 'professional' && msg.remetente === 'profissional') ||
                          (actor.role !== 'professional' && msg.remetente === 'contratante');
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] px-4 py-2.5 space-y-1 ${
                                isMine
                                  ? 'bg-[#820ad1] text-white rounded-[20px] rounded-br-md'
                                  : 'bg-white border border-black/[0.06] text-[#0d0d12] rounded-[20px] rounded-bl-md'
                              }`}
                            >
                              <div
                                className={`text-[11px] flex items-center justify-between gap-4 ${
                                  isMine ? 'text-[#ecdcf8]' : 'text-[#5e5e66]'
                                }`}
                              >
                                <span className="font-semibold">{msg.autorNome}</span>
                                <span className="font-mono tabular-nums">{msg.criadoEm}</span>
                              </div>
                              {msg.propostaPlantao ? (
                                <div
                                  className={`mt-1 rounded-2xl p-3 space-y-2 text-xs ${
                                    isMine
                                      ? 'bg-white/15 text-white'
                                      : 'bg-[#f6eefc] border border-[#d9b8f1] text-[#0d0d12]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 font-semibold">
                                    <span className="inline-flex items-center gap-1.5">
                                      <CalendarClock className="w-3.5 h-3.5" />
                                      Proposta de plantão
                                    </span>
                                    <span className="font-mono tabular-nums">
                                      R$ {msg.propostaPlantao.valorReferenciaBrl}
                                    </span>
                                  </div>
                                  <p className="font-medium">
                                    {msg.propostaPlantao.janelaLabel} · {msg.propostaPlantao.areaNome}
                                  </p>
                                  <p className="font-mono text-[11px] tabular-nums opacity-90">
                                    Data:{' '}
                                    {msg.propostaPlantao.dataIso.split('-').reverse().join('/')} ·
                                    Acerto direto sem taxa
                                  </p>
                                  {msg.propostaPlantao.observacoes && (
                                    <p className="pt-1 border-t border-current/15 leading-snug">
                                      {msg.propostaPlantao.observacoes}
                                    </p>
                                  )}
                                  <div className="pt-1.5 border-t border-current/15 flex flex-wrap items-center justify-between gap-2">
                                    <span
                                      className={`text-[11px] font-semibold ${
                                        msg.propostaStatus === 'aceita'
                                          ? isMine
                                            ? 'text-emerald-200'
                                            : 'text-emerald-800'
                                          : msg.propostaStatus === 'recusada'
                                          ? isMine
                                            ? 'text-amber-200'
                                            : 'text-red-700'
                                          : isMine
                                          ? 'text-white/85'
                                          : 'text-[#6807aa]'
                                      }`}
                                    >
                                      {msg.propostaStatus === 'aceita'
                                        ? `✓ Disponibilidade confirmada${
                                            msg.propostaRespondidaPor
                                              ? ` por ${msg.propostaRespondidaPor}`
                                              : ''
                                          }`
                                        : msg.propostaStatus === 'recusada'
                                        ? `Horário recusado${
                                            msg.propostaRespondidaPor
                                              ? ` por ${msg.propostaRespondidaPor}`
                                              : ''
                                          }`
                                        : 'Aguardando retorno'}
                                    </span>
                                      {msg.propostaStatus === 'aceita' &&
                                        actor.role !== 'professional' &&
                                        !activeConv.avaliacaoFeita && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setShowReportForm(false);
                                              setShowProposalForm(false);
                                              setShowReviewForm(true);
                                            }}
                                            className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                                              isMine
                                                ? 'bg-white text-[#6807aa] hover:bg-[#f6eefc]'
                                                : 'bg-[#820ad1] text-white hover:bg-[#6807aa]'
                                            }`}
                                          >
                                            Avaliar atendimento
                                          </button>
                                        )}
                                      {!isMine &&
                                        (!msg.propostaStatus || msg.propostaStatus === 'pendente') && (
                                          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                                            <button
                                              type="button"
                                              disabled={!chatEnabled}
                                              onClick={() =>
                                                onRespondShiftProposal(activeConv.id, msg.id, 'aceita')
                                              }
                                              className="min-h-[40px] flex-1 sm:flex-initial px-3.5 py-1.5 rounded-full bg-[#820ad1] text-white text-[11px] font-semibold hover:bg-[#6807aa] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                            >
                                              Confirmar disponibilidade
                                            </button>
                                            <button
                                              type="button"
                                              disabled={!chatEnabled}
                                              onClick={() =>
                                                onRespondShiftProposal(
                                                  activeConv.id,
                                                  msg.id,
                                                  'recusada'
                                                )
                                              }
                                              className="min-h-[40px] flex-1 sm:flex-initial px-3.5 py-1.5 rounded-full bg-white border border-black/[0.1] text-[#3a3a40] text-[11px] font-semibold hover:bg-[#f7f7f9] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                            >
                                              Recusar horário
                                            </button>
                                          </div>
                                        )}
                                    </div>
                                </div>
                              ) : (
                                <p className="text-sm leading-relaxed">{msg.texto}</p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="p-4 border-t border-black/[0.05] bg-white space-y-3">
                    {errorMsg && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 text-xs bg-red-50 border border-red-200 text-red-900 rounded-2xl px-3.5 py-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {!errorMsg && liveSanitizeWarning && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex items-start gap-2.5 text-xs bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl px-3.5 py-2.5"
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                        <span>
                          <strong>Proteção de privacidade ativa:</strong> {liveSanitizeWarning}
                        </span>
                      </div>
                    )}

                    {showProposalForm && (
                      <form
                        onSubmit={handleProposalSubmit}
                        className="rounded-2xl bg-[#f7f7f9] border border-black/[0.08] p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0d0d12] inline-flex items-center gap-1.5">
                            <CalendarClock className="w-4 h-4 text-[#820ad1]" />
                            Proposta de plantão (sem taxa)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowProposalForm(false);
                              setProposalError(null);
                            }}
                            aria-label="Fechar formulário de proposta"
                            className="w-10 h-10 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-white cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <label className="space-y-1 text-[11px] font-semibold text-[#5e5e66]">
                            <span>Bairro</span>
                            <select
                              value={proposalAreaId}
                              onChange={(e) => setProposalAreaId(e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-xs text-[#0d0d12] bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                            >
                              {AREAS_CATALOG.map((area) => (
                                <option key={area.id} value={area.id}>
                                  {area.nome} ({area.zonaLabel})
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-1 text-[11px] font-semibold text-[#5e5e66]">
                            <span>Modalidade</span>
                            <select
                              value={proposalWindow}
                              onChange={(e) =>
                                setProposalWindow(e.target.value as ShiftProposalWindow)
                              }
                              className="w-full min-h-[40px] px-3 py-1.5 text-xs text-[#0d0d12] bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                            >
                              {SHIFT_PROPOSAL_WINDOWS.map((win) => (
                                <option key={win.id} value={win.id}>
                                  {win.label} · {win.horarioResumo}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-1 text-[11px] font-semibold text-[#5e5e66]">
                            <span>Data</span>
                            <input
                              type="date"
                              value={proposalDateIso}
                              onChange={(e) => {
                                setProposalDateIso(e.target.value);
                                if (proposalError) setProposalError(null);
                              }}
                              className="w-full min-h-[40px] px-3 py-1.5 text-xs text-[#0d0d12] bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                            />
                          </label>

                          <label className="space-y-1 text-[11px] font-semibold text-[#5e5e66]">
                            <span>Valor combinado (R$)</span>
                            <input
                              type="number"
                              min={50}
                              max={5000}
                              step={10}
                              value={proposalValue}
                              onChange={(e) => {
                                setProposalValue(e.target.value);
                                if (proposalError) setProposalError(null);
                              }}
                              className="w-full min-h-[40px] px-3 py-1.5 text-xs font-mono tabular-nums text-[#0d0d12] bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                            />
                          </label>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={240}
                            value={proposalNotes}
                            onChange={(e) => {
                              setProposalNotes(e.target.value);
                              if (proposalError) setProposalError(null);
                            }}
                            placeholder="Rotina ou detalhes clínicos (sem telefone, link ou Pix)..."
                            className="flex-1 min-h-[40px] px-3.5 py-2 text-xs bg-white border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                          />
                          <button
                            type="submit"
                            className="min-h-[44px] px-5 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] whitespace-nowrap cursor-pointer"
                          >
                            Enviar proposta
                          </button>
                        </div>

                        {proposalError && (
                          <p role="alert" className="text-xs font-medium text-red-700">
                            {proposalError}
                          </p>
                        )}
                      </form>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!chatEnabled}
                          aria-expanded={showProposalForm}
                          onClick={() => {
                            if (activePro?.areaPrincipalId) {
                              setProposalAreaId(activePro.areaPrincipalId);
                            }
                            setShowProposalForm((v) => !v);
                            setProposalError(null);
                          }}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-full font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            showProposalForm
                              ? 'bg-[#820ad1] text-white'
                              : 'bg-[#f6eefc] text-[#6807aa] hover:bg-[#ecdcf8]'
                          }`}
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>Proposta de plantão</span>
                        </button>
                        {actor.role === 'professional' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Tenho disponibilidade no período informado. Qual é o bairro e o horário de entrada?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#820ad1]/10 hover:text-[#6807aa] transition-colors cursor-pointer"
                            >
                              Confirmar disponibilidade
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Pode detalhar a rotina de cuidados e se há necessidade de procedimento técnico?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#820ad1]/10 hover:text-[#6807aa] transition-colors cursor-pointer"
                            >
                              Detalhar rotina
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Olá! Podemos confirmar horário e turno desejado diretamente por aqui?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#820ad1]/10 hover:text-[#6807aa] transition-colors cursor-pointer"
                            >
                              Confirmar horário
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Pode informar detalhes da rotina esperada e perfil do paciente?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#820ad1]/10 hover:text-[#6807aa] transition-colors cursor-pointer"
                            >
                              Detalhes da rotina
                            </button>
                          </>
                        )}
                      </div>
                      <span className="font-mono text-[#5e5e66] tabular-nums">
                        {draft.length}/1.000 · {rateStatus.remaining}/30 min
                      </span>
                    </div>

                    <form onSubmit={handleSend} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft}
                        maxLength={1050}
                        disabled={!chatEnabled}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={
                          chatEnabled
                            ? 'Combine datas, horários, bairro e valor...'
                            : 'Envio temporariamente pausado...'
                        }
                        className="flex-1 min-h-[44px] px-4 py-2.5 text-sm bg-[#f7f7f9] border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={!chatEnabled}
                        aria-label="Enviar mensagem"
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">Enviar</span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
