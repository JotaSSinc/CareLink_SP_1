import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandWordmark } from './BrandLogo';
import { carelinkApi } from '../lib/carelinkApi';
import { OPERATIONAL_PRESCRIPTION_DISCLAIMER } from '../lib/shiftProtocol';
import type { FamilyShareLink, PublicFamilyShareView } from '../types/carelink';

interface PublicFamilyAccompanimentViewProps {
  token: string;
  onExploreDirectory: () => void;
  initialData?: PublicFamilyShareView | null;
  sandboxLink?: FamilyShareLink | null;
}

export function PublicFamilyAccompanimentView({
  token,
  onExploreDirectory,
  initialData = null,
  sandboxLink = null,
}: PublicFamilyAccompanimentViewProps) {
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [data, setData] = useState<PublicFamilyShareView | null>(initialData);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    const fetchAccompaniment = async () => {
      setLoading(true);
      const res = await carelinkApi.getFamilyShareAccompaniment(token, sandboxLink);
      if (cancelled) return;
      if (res.ok && res.data.familyShare) {
        setData(res.data.familyShare);
        setErrorStatus(null);
      } else {
        setErrorStatus(res.status || 404);
        setData(null);
      }
      setLoading(false);
    };
    void fetchAccompaniment();
    return () => {
      cancelled = true;
    };
  }, [token, initialData, sandboxLink]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#120f18] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="w-10 h-10 border-3 border-[#785daa]/20 border-t-[#785daa] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#2f2640] dark:text-white">Carregando acompanhamento do plantão...</p>
        <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-1">Verificando segurança e link temporário da família</p>
      </div>
    );
  }

  if (errorStatus === 410 || (data && (data.status === 'expirado' || data.status === 'revogado'))) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#120f18] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="max-w-md w-full bg-white dark:bg-[#1e1927] rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#2f2640] dark:text-white">
            Link de Acompanhamento Expirado ou Revogado
          </h2>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Por política estrita de privacidade da LGPD Saúde, os links temporários de acompanhamento familiar expiram após o plantão ou quando revogados pelo titular.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] carelink-spring cursor-pointer"
            >
              Conhecer o CareLink SP · Encontrar profissionais
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (errorStatus === 404 || !data) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f3edfd] dark:bg-[#120f18] p-6 text-center text-[#2f2640] dark:text-white">
        <div className="max-w-md w-full bg-white dark:bg-[#1e1927] rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#2f2640] dark:text-white">Link Não Encontrado</h2>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Este link de acompanhamento não foi localizado. Verifique se o endereço foi digitado corretamente.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] carelink-spring cursor-pointer"
            >
              Ir para a Vitrine de Profissionais
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f3edfd] dark:bg-[#120f18] text-[#2f2640] dark:text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#f3edfd]/90 dark:bg-[#120f18]/90 backdrop-blur-md border-b border-black/[0.06] dark:border-white/[0.08] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExploreDirectory}
            aria-label="CareLink SP — Ir para a tela inicial"
            className="min-h-[44px] flex items-center cursor-pointer"
          >
            <BrandWordmark size="sm" priority />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
            <span>Modo Família Conectada · Ao Vivo</span>
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Welcome Hero Card */}
        <div className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Acompanhamento do Plantão
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] dark:text-white tracking-tight">
              Rotina em Andamento com {data.profissionalPrimeiroNome}
            </h1>
            <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Acesso seguro e em tempo real para a família acompanhar o plantão com tranquilidade e transparência.
            </p>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.07] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Profissional
              </span>
              <p className="font-bold text-sm text-[#2f2640] dark:text-white">
                {data.profissionalPrimeiroNome}
              </p>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                {data.categoriaLabel} · {data.verificado ? 'Verificado ✓' : 'Em revisão'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.07] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Turno &amp; Horário
              </span>
              <p className="font-bold text-sm text-[#2f2640] dark:text-white">{data.turnoLabel}</p>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Data: {data.plantaoData}</p>
            </div>

            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.07] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Região
              </span>
              <p className="font-bold text-sm text-[#2f2640] dark:text-white">{data.areaNome}</p>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">São Paulo / Região</p>
            </div>
          </div>

          {/* Checkin Banner */}
          {data.checkinHorario ? (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 p-4 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div className="text-xs text-emerald-950 dark:text-emerald-100">
                <p className="font-bold">Check-in operacional confirmado às {data.checkinHorario}</p>
                <p className="opacity-90">O profissional iniciou o turno pontualmente no horário combinado.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#f3edfd]/70 dark:bg-[#785daa]/15 border border-[#785daa]/15 dark:border-[#c8b1ec]/25 p-4 flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
              <div className="text-xs text-[#2f2640] dark:text-white">
                <p className="font-bold">Turno agendado e confirmado</p>
                <p className="text-[#645b76] dark:text-[#bab3cb]">O check-in presencial será registrado no início do turno.</p>
              </div>
            </div>
          )}
        </div>

        {/* Non-Clinical Operational Routine Timeline (Fatia F2-A) */}
        {data.roteiroEtapas && data.roteiroEtapas.length > 0 && (() => {
          const completedCount = data.roteiroEtapas.filter((s) => s.concluido).length;
          const totalCount = data.roteiroEtapas.length;
          return (
            <section
              aria-label="Roteiro de rotina operacional"
              className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#2f2640] dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                    Roteiro de Rotina do Plantão
                  </h2>
                  <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                    Apenas marcos operacionais combinados · leitura ao vivo
                  </p>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums px-3 py-1 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]">
                  {completedCount}/{totalCount} etapas
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#f1f1f5] dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#785daa] dark:bg-[#c8b1ec] transition-all duration-300"
                  style={{ width: `${Math.round((completedCount / totalCount) * 100)}%` }}
                />
              </div>

              <ol className="space-y-2.5">
                {data.roteiroEtapas.map((step) => (
                  <li
                    key={step.id}
                    className={`rounded-2xl border p-3.5 flex items-start justify-between gap-3 ${
                      step.concluido
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/40'
                        : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.05] dark:border-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 rounded-full shrink-0 mt-0.5 flex items-center justify-center text-xs font-bold ${
                          step.concluido
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-[#2f2640] border border-black/15 dark:border-white/20 text-[#645b76]'
                        }`}
                      >
                        {step.concluido ? '✓' : '·'}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <p
                          className={`text-xs font-semibold ${
                            step.concluido
                              ? 'text-emerald-950 dark:text-emerald-100'
                              : 'text-[#2f2640] dark:text-white'
                          }`}
                        >
                          {step.label}
                        </p>
                        {step.notaOperacional && (
                          <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-snug">
                            {step.notaOperacional}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#645b76] dark:text-[#bab3cb] shrink-0">
                      {step.concluido && step.concluidoEmIso
                        ? `✓ ${step.concluidoEmIso.slice(11, 16)}`
                        : step.horarioPrevisto}
                    </span>
                  </li>
                ))}
              </ol>

              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] bg-[#fafafa] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] rounded-xl px-3.5 py-2.5 leading-relaxed">
                {data.avisoReceitaMedica || OPERATIONAL_PRESCRIPTION_DISCLAIMER}
              </p>
            </section>
          );
        })()}

        {/* Operational Routine Timeline */}
        <div className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
            <h2 className="font-display text-lg font-bold text-[#2f2640] dark:text-white flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              Atualizações de Rotina e Cuidados
            </h2>
            <span className="font-mono text-xs font-bold text-[#645b76] dark:text-[#bab3cb] tabular-nums">
              {data.diarioEntradas.length} registro(s)
            </span>
          </div>

          {data.diarioEntradas.length === 0 ? (
            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.07] p-6 text-center space-y-1.5">
              <p className="text-xs font-semibold text-[#2f2640] dark:text-white">
                Nenhum registro operacional adicionado ainda
              </p>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                Conforme o plantão avança, atualizações de rotina (alimentação, hidratação, conforto) aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.diarioEntradas.map((entry: { id: string; criadoEmIso: string; resumoOperacional: string }) => (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.07] p-4 flex items-start gap-3"
                >
                  <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#ded0f6] bg-[#f3edfd] dark:bg-[#785daa]/20 px-2.5 py-1 rounded-lg shrink-0">
                    {entry.criadoEmIso.slice(11, 16)}
                  </span>
                  <div className="text-xs text-[#2f2640] dark:text-white space-y-0.5">
                    <p className="font-medium leading-relaxed">{entry.resumoOperacional}</p>
                    <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Registro de rotina operacional</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LGPD Banner */}
          <div className="rounded-2xl bg-[#fafafa] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
            <div className="text-[11px] text-[#645b76] dark:text-[#bab3cb] space-y-1 leading-relaxed">
              <p className="font-semibold text-[#2f2640] dark:text-white">{data.lgpdNotice}</p>
              <p>
                {data.avisoReceitaMedica || OPERATIONAL_PRESCRIPTION_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center pt-2 pb-safe">
          <button
            type="button"
            onClick={onExploreDirectory}
            className="min-h-[48px] px-8 py-3 rounded-full bg-[#2f2640] dark:bg-[#785daa] text-white text-xs font-bold hover:bg-[#2f2640] dark:hover:bg-[#64498f] carelink-spring cursor-pointer"
          >
            Conhecer o CareLink SP · Encontrar outros profissionais
          </button>
        </div>
      </main>
    </div>
  );
}
