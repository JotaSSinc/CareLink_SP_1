import { useMemo } from 'react';
import { Bell, Calendar, Heart, Lock, MessageSquare, ShieldCheck, Trash2 } from 'lucide-react';
import { AREAS_CATALOG } from '../data/seedData';
import { CATEGORY_LABELS, formatBRL, LGPD_HEALTH_DATA_NOTICE } from '../lib/carelinkRules';
import { buildEncounterWallet } from '../lib/weeklyScheduleEngine';
import type {
  AvailabilityAlert,
  Conversation,
  PublicProfessionalCard,
} from '../types/carelink';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PwaControls';

interface ContaFamiliaViewProps {
  favoritePros: PublicProfessionalCard[];
  availabilityAlerts: AvailabilityAlert[];
  conversations: Conversation[];
  professionals: PublicProfessionalCard[];
  pfChatsUsed24h: number;
  healthChatConsentAcceptedAtIso: string | null;
  onStartChat?: (pro: PublicProfessionalCard) => void;
  onToggleFavorite?: (profileId: string) => void;
  onRemoveAvailabilityAlert?: (alertId: string) => void;
  onOpenConversation?: (conversationId: string) => void;
  onRevokeHealthConsent?: () => void;
  onOpenPlans?: () => void;
  onOpenExecutiveHub?: () => void;
  onOpenAdminOperations?: () => void;
  onOpenDocsPortal?: () => void;
}

export function ContaFamiliaView({
  favoritePros,
  availabilityAlerts,
  conversations,
  professionals,
  pfChatsUsed24h,
  healthChatConsentAcceptedAtIso,
  onStartChat,
  onToggleFavorite,
  onRemoveAvailabilityAlert,
  onOpenConversation,
  onRevokeHealthConsent,
  onOpenPlans,
  onOpenExecutiveHub,
  onOpenAdminOperations,
  onOpenDocsPortal,
}: ContaFamiliaViewProps) {
  const remainingQuota = Math.max(0, 5 - pfChatsUsed24h);
  const quotaUsedPct = Math.min(100, Math.round((Math.min(5, pfChatsUsed24h) / 5) * 100));
  const quotaNearLimit = remainingQuota <= 1;

  const familyWallets = useMemo(() => {
    return conversations
      .map((conv) => {
        const pro = professionals.find((p) => p.id === conv.profissionalId);
        if (!pro) return null;
        return buildEncounterWallet({
          conversation: conv,
          pro,
          areasCatalog: AREAS_CATALOG,
        });
      })
      .filter((w): w is NonNullable<typeof w> => Boolean(w && w.confirmadoMutuamente));
  }, [conversations, professionals]);

  return (
    <section
      aria-label="Minha conta da família"
      className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] p-5 sm:p-7 space-y-6 carelink-surface"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe6f3] dark:border-[#393346] pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
            Conta da família · uso gratuito
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
            Pessoas guardadas, combinados e privacidade
          </h2>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
            Sem mensalidade para famílias. Você ainda pode iniciar {remainingQuota} de 5 novas conversas hoje.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          <PWAInstallButton compact showFallbackPill />
          {onOpenPlans && (
            <button
              type="button"
              onClick={onOpenPlans}
              className="min-h-[44px] px-4 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-xs font-semibold text-[#5b418b] dark:text-[#ded0f6] hover:bg-[#e5d9fa] dark:hover:bg-[#4d3f69] transition-colors cursor-pointer"
            >
              Ver planos e transparência
            </button>
          )}
        </div>
      </div>

      {/* Preventive Daily Conversation Quota Bar (5/24h · PF Free) */}
      <div
        className={`rounded-2xl p-4 space-y-2 border ${
          quotaNearLimit
            ? 'bg-amber-50/90 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/35'
            : 'bg-[#faf8ff] dark:bg-[#16121f] border-[#ebe6f3] dark:border-[#393346]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#2f2640] dark:text-[#f1eff6]">
            {quotaNearLimit
              ? remainingQuota === 0
                ? 'Limite diário de 5 novas conversas atingido'
                : 'Atenção: resta apenas 1 nova conversa hoje'
              : 'Cota diária gratuita de novas conversas'}
          </span>
          <span
            className={`font-mono font-bold tabular-nums ${
              quotaNearLimit
                ? 'text-amber-800 dark:text-amber-300'
                : 'text-[#64498f] dark:text-[#c8b1ec]'
            }`}
          >
            {Math.min(5, pfChatsUsed24h)}/5 em 24h
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#ebe6f3] dark:bg-[#2c2539] overflow-hidden">
          <div
            style={{ width: `${quotaUsedPct}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              quotaNearLimit ? 'bg-amber-500' : 'bg-[#785daa] dark:bg-[#c8b1ec]'
            }`}
          />
        </div>
        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
          {remainingQuota === 0
            ? 'Conversas já abertas continuam livres. Novas aberturas voltam automaticamente ao completar 24 horas.'
            : 'Suas conversas já iniciadas não descontam da cota diária.'}
        </p>
      </div>

      {/* Favorites + Alerts (flat hairline rhythm, zero nested boxes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Pessoas que você guardou</span>
            </p>
            <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
              {favoritePros.length}
            </span>
          </div>
          {favoritePros.length === 0 ? (
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Toque no coração de qualquer profissional na lista para guardar aqui e comparar depois.
            </p>
          ) : (
            <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border-t border-[#ebe6f3] dark:border-[#393346]">
              {favoritePros.map((pro) => (
                <div
                  key={pro.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={pro.avatarUrl}
                      alt={pro.nomePublico}
                      initials={pro.iniciais}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                        {pro.nomePublico}
                      </p>
                      <p className="text-xs text-[#645b76] dark:text-[#bab3cb] truncate">
                        {CATEGORY_LABELS[pro.categoria]} · ~{pro.tempoRespostaMin} min
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onStartChat && (
                      <button
                        type="button"
                        onClick={() => onStartChat(pro)}
                        className="min-h-[44px] px-4 rounded-full carelink-pastel-cta text-xs font-semibold cursor-pointer"
                      >
                        Conversar
                      </button>
                    )}
                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(pro.id)}
                        aria-label={`Tirar ${pro.nomePublico} dos salvos`}
                        className="w-11 h-11 rounded-full text-[#645b76] hover:bg-[#ffe9e3] dark:hover:bg-[#3a1f1b] hover:text-[#a84532] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 md:border-l md:border-[#ebe6f3] md:dark:border-[#393346] md:pl-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Alertas de vaga aberta</span>
            </p>
            <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
              {availabilityAlerts.length}
            </span>
          </div>
          {availabilityAlerts.length === 0 ? (
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Quando buscar por um dia ou bairro com pouca oferta, toque em &ldquo;Me avise se alguém ficar livre&rdquo;.
            </p>
          ) : (
            <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border-t border-[#ebe6f3] dark:border-[#393346]">
              {availabilityAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-medium text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {alert.label}
                  </span>
                  {onRemoveAvailabilityAlert && (
                    <button
                      type="button"
                      onClick={() => onRemoveAvailabilityAlert(alert.id)}
                      aria-label={`Remover alerta ${alert.label}`}
                      className="min-h-[44px] px-3 rounded-full text-xs font-semibold text-[#645b76] hover:text-[#a84532] cursor-pointer shrink-0"
                    >
                      Remover
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirmed Encounters */}
      <div className="border-t border-[#ebe6f3] dark:border-[#393346] pt-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>Combinados e número do encontro</span>
          </p>
          <span className="font-mono text-xs font-bold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
            {familyWallets.length}
          </span>
        </div>
        {familyWallets.length === 0 ? (
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Assim que você e o profissional confirmarem o turno na conversa, a Carteira do Encontro aparece aqui.
          </p>
        ) : (
          <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border-t border-[#ebe6f3] dark:border-[#393346]">
            {familyWallets.map((wallet) => (
              <div
                key={wallet.conversaId}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {wallet.profissionalNomePublico} · {wallet.areaNome}
                  </p>
                  <p className="text-xs font-mono text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                    Encontro {wallet.codigoEncontro} · {formatBRL(wallet.valorCombinadoBrl)}
                  </p>
                </div>
                {onOpenConversation && (
                  <button
                    type="button"
                    onClick={() => onOpenConversation(wallet.conversaId)}
                    className="min-h-[44px] px-4 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#4d3f69] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Abrir</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy in Everyday Language */}
      <div className="rounded-2xl bg-[#f3edfd]/70 dark:bg-[#272133] p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#2f2640] dark:text-[#f1eff6]">
              Sua privacidade e seus dados
            </p>
            <p className="text-[#5a4e70] dark:text-[#cbc2df] leading-relaxed">
              Seu endereço completo, documentos e conversas ficam só com quem você escolheu combinar o cuidado. Para tirar dúvidas ou pedir remoção de informações:{' '}
              <a
                href={`mailto:${LGPD_HEALTH_DATA_NOTICE.dpoEmail}`}
                className="font-mono font-semibold text-[#5b418b] dark:text-[#decbf9] underline underline-offset-2 hover:text-[#3b2762] dark:hover:text-white"
              >
                {LGPD_HEALTH_DATA_NOTICE.dpoEmail}
              </a>{' '}
              (resposta em até 15 dias).
            </p>
          </div>
        </div>
        {onRevokeHealthConsent && (
          <button
            type="button"
            onClick={onRevokeHealthConsent}
            className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5 hover:border-[#785daa] cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>
              {healthChatConsentAcceptedAtIso
                ? 'Pausar consentimento de dados de cuidado'
                : 'Consentimento de dados pausado'}
            </span>
          </button>
        )}
      </div>

      {/* Layer 3 Governance Strip — Isolated at the bottom of authenticated Account view */}
      {(onOpenExecutiveHub || onOpenAdminOperations || onOpenDocsPortal) && (
        <div className="pt-4 border-t border-[#ebe6f3] dark:border-[#393346] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[#645b76] dark:text-[#bab3cb]">
          <span className="font-semibold text-[#43375a] dark:text-[#d5cce8]">
            Governança interna:
          </span>
          {onOpenExecutiveHub && (
            <button
              type="button"
              onClick={onOpenExecutiveHub}
              className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Hub Executivo (CEO)
            </button>
          )}
          {onOpenAdminOperations && (
            <button
              type="button"
              onClick={onOpenAdminOperations}
              className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Ambiente Técnico · QA &amp; Simulação
            </button>
          )}
          {onOpenDocsPortal && (
            <button
              type="button"
              onClick={onOpenDocsPortal}
              className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Documentação Técnica (/docs)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
