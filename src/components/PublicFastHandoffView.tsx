import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { BrandWordmark } from './BrandLogo';
import { carelinkApi } from '../lib/carelinkApi';
import { OPERATIONAL_PRESCRIPTION_DISCLAIMER } from '../lib/shiftProtocol';
import type { FastHandoffCard } from '../types/carelink';

interface PublicFastHandoffViewProps {
  token: string;
  onExploreDirectory: () => void;
  initialCard?: FastHandoffCard | null;
}

/**
 * Rota pública somente leitura: /passagem/:token (Fatia F2-B · Onda 10).
 * Exibe cartão operacional de passagem de turno (60s) sem CID, prontuário ou PII.
 * Retorna estado 410 Gone após 12h ou revogação em 1 toque pelo autor.
 */
export function PublicFastHandoffView({
  token,
  onExploreDirectory,
  initialCard = null,
}: PublicFastHandoffViewProps) {
  const [loading, setLoading] = useState<boolean>(!initialCard);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorReason, setErrorReason] = useState<string>('');
  const [card, setCard] = useState<FastHandoffCard | null>(initialCard);

  useEffect(() => {
    if (initialCard) return;
    let cancelled = false;
    const loadCard = async () => {
      setLoading(true);
      const res = await carelinkApi.getFastHandoff(token);
      if (cancelled) return;
      if (res.ok) {
        const loaded = res.data?.card ?? res.data?.cartao ?? res.card ?? res.cartao ?? null;
        if (loaded) {
          if (loaded.revogado || loaded.status === 'revogado') {
            setErrorStatus(410);
            setErrorReason('Este cartão de passagem de turno foi revogado pelo autor.');
            setCard(null);
          } else if (loaded.validoAteMs && Date.now() >= loaded.validoAteMs) {
            setErrorStatus(410);
            setErrorReason('Este cartão de passagem de turno expirou após o limite de 12 horas.');
            setCard(null);
          } else {
            setCard(loaded);
            setErrorStatus(null);
          }
        } else {
          setErrorStatus(404);
          setErrorReason('Cartão de passagem não localizado.');
          setCard(null);
        }
      } else {
        setErrorStatus(res.status || 404);
        setErrorReason(res.userMessage || 'Cartão de passagem não localizado.');
        setCard(null);
      }
      setLoading(false);
    };
    void loadCard();
    return () => {
      cancelled = true;
    };
  }, [token, initialCard]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#09090d] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="w-10 h-10 border-3 border-[#785daa]/20 border-t-[#785daa] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold">Carregando passagem de turno...</p>
        <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-1">
          Conferindo validade de 12 horas e privacidade
        </p>
      </div>
    );
  }

  if (errorStatus === 410) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#09090d] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="max-w-md w-full bg-white dark:bg-[#1e1927] rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold">
            Passagem Expirada ou Revogada
          </h1>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            {errorReason ||
              'Por proteção de dados, cartões rápidos de passagem expiram após 12 horas ou quando encerrados pelo autor.'}
          </p>
          <button
            type="button"
            onClick={onExploreDirectory}
            className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] carelink-spring cursor-pointer"
          >
            Voltar ao CareLink SP
          </button>
        </div>
      </div>
    );
  }

  if (errorStatus === 404 || !card) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#09090d] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="max-w-md w-full bg-white dark:bg-[#1e1927] rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <h1 className="font-display text-xl font-bold">Cartão Não Encontrado</h1>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Verifique se o link foi copiado por completo ou peça um novo cartão ao profissional que encerrou o turno.
          </p>
          <button
            type="button"
            onClick={onExploreDirectory}
            className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] carelink-spring cursor-pointer"
          >
            Ir para o início
          </button>
        </div>
      </div>
    );
  }

  const checklist = card.itensChecklist ?? card.itens ?? [];
  const expiresLabel = card.expiraEmIso
    ? new Date(card.expiraEmIso).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '12h';

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f3edfd] dark:bg-[#09090d] text-[#2f2640] dark:text-white">
      <header className="sticky top-0 z-40 bg-[#f3edfd]/90 dark:bg-[#09090d]/90 backdrop-blur-md border-b border-black/[0.06] dark:border-white/[0.08] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExploreDirectory}
            aria-label="CareLink SP — Ir para a tela inicial"
            className="cursor-pointer min-h-[44px] flex items-center"
          >
            <BrandWordmark size="sm" priority />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#785daa]/20 text-[11px] font-bold text-[#64498f] dark:text-[#ded0f6] font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            <span>Expira às {expiresLabel}</span>
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5 pb-safe">
        <section className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Passagem Rápida de Turno · Somente Leitura
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">
              Resumo operacional de {card.autorNome}
            </h1>
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
              Turno: <strong className="uppercase">{card.turno}</strong> · Região: <strong>{card.bairroReferencia}</strong>
            </p>
          </div>

          <ul className="space-y-2.5" aria-label="Checklist da passagem de turno">
            {checklist.map((item) => (
              <li
                key={item.id}
                className={`rounded-2xl border p-3.5 flex items-center gap-3 text-xs ${
                  item.concluido
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/40 text-emerald-950 dark:text-emerald-100'
                    : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.06] dark:border-white/[0.08] text-[#645b76] dark:text-[#bab3cb]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    item.concluido
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#8e8e98]'
                  }`}
                />
                <span className={item.concluido ? 'font-semibold' : ''}>{item.label}</span>
              </li>
            ))}
          </ul>

          {card.observacoesOperacionais && (
            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#645b76] dark:text-[#bab3cb]">
                Observações operacionais
              </p>
              <p className="text-xs leading-relaxed">{card.observacoesOperacionais}</p>
            </div>
          )}

          <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40 p-4 flex items-start gap-2.5 text-[11px] text-amber-950 dark:text-amber-100 leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
            <p>{OPERATIONAL_PRESCRIPTION_DISCLAIMER}</p>
          </div>

          <button
            type="button"
            onClick={onExploreDirectory}
            className="w-full min-h-[48px] px-6 py-3 rounded-full border border-black/[0.1] dark:border-white/[0.15] text-xs font-semibold hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] carelink-spring cursor-pointer"
          >
            Voltar ao CareLink SP
          </button>
        </section>
      </main>
    </div>
  );
}
