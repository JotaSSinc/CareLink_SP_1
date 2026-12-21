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
import type { PublicFamilyShareView } from '../types/carelink';

interface PublicFamilyAccompanimentViewProps {
  token: string;
  onExploreDirectory: () => void;
  initialData?: PublicFamilyShareView | null;
}

export function PublicFamilyAccompanimentView({
  token,
  onExploreDirectory,
  initialData = null,
}: PublicFamilyAccompanimentViewProps) {
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [data, setData] = useState<PublicFamilyShareView | null>(initialData);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    const fetchAccompaniment = async () => {
      setLoading(true);
      const res = await carelinkApi.getFamilyShareAccompaniment(token);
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
  }, [token, initialData]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f7f7f9] p-6 text-center text-[#0d0d12]">
        <div className="w-10 h-10 border-3 border-[#820ad1]/20 border-t-[#820ad1] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#0d0d12]">Carregando acompanhamento do plantão...</p>
        <p className="text-xs text-[#5e5e66] mt-1">Verificando segurança e link temporário da família</p>
      </div>
    );
  }

  if (errorStatus === 410 || (data && (data.status === 'expirado' || data.status === 'revogado'))) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f7f7f9] p-6 text-center text-[#0d0d12]">
        <div className="max-w-md w-full bg-white rounded-[28px] border border-black/[0.08] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0d0d12]">
            Link de Acompanhamento Expirado ou Revogado
          </h2>
          <p className="text-xs text-[#5e5e66] leading-relaxed">
            Por política estrita de privacidade da LGPD Saúde, os links temporários de acompanhamento familiar expiram após o plantão ou quando revogados pelo titular.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-xs font-bold hover:bg-[#6807aa] carelink-spring cursor-pointer"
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
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#f7f7f9] p-6 text-center text-[#0d0d12]">
        <div className="max-w-md w-full bg-white rounded-[28px] border border-black/[0.08] shadow-[0_8px_30px_rgba(13,13,18,0.06)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0d0d12]">Link Não Encontrado</h2>
          <p className="text-xs text-[#5e5e66] leading-relaxed">
            Este link de acompanhamento não foi localizado. Verifique se o endereço foi digitado corretamente.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-xs font-bold hover:bg-[#6807aa] carelink-spring cursor-pointer"
            >
              Ir para a Vitrine de Profissionais
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f7f7f9] text-[#0d0d12]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 backdrop-blur-md border-b border-black/[0.06] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExploreDirectory}
            aria-label="CareLink SP — Ir para a tela inicial"
            className="cursor-pointer"
          >
            <BrandWordmark size="sm" priority />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-900">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>Modo Família Conectada · Ao Vivo</span>
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Welcome Hero Card */}
        <div className="rounded-[28px] bg-white border border-black/[0.08] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#820ad1]">
              Acompanhamento do Plantão
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0d0d12] tracking-tight">
              Rotina em Andamento com {data.profissionalPrimeiroNome}
            </h1>
            <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
              Acesso seguro e em tempo real para a família acompanhar o plantão com tranquilidade e transparência.
            </p>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#5e5e66] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#820ad1]" />
                Profissional
              </span>
              <p className="font-bold text-sm text-[#0d0d12]">
                {data.profissionalPrimeiroNome}
              </p>
              <p className="text-[11px] text-[#5e5e66]">
                {data.categoriaLabel} · {data.verificado ? 'Verificado ✓' : 'Em revisão'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#5e5e66] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#820ad1]" />
                Turno &amp; Horário
              </span>
              <p className="font-bold text-sm text-[#0d0d12]">{data.turnoLabel}</p>
              <p className="text-[11px] text-[#5e5e66]">Data: {data.plantaoData}</p>
            </div>

            <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-3.5 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#5e5e66] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#820ad1]" />
                Região
              </span>
              <p className="font-bold text-sm text-[#0d0d12]">{data.areaNome}</p>
              <p className="text-[11px] text-[#5e5e66]">São Paulo / Região</p>
            </div>
          </div>

          {/* Checkin Banner */}
          {data.checkinHorario ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div className="text-xs text-emerald-950">
                <p className="font-bold">Check-in operacional confirmado às {data.checkinHorario}</p>
                <p className="opacity-90">O profissional iniciou o turno pontualmente no horário combinado.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#f6eefc]/70 border border-[#820ad1]/15 p-4 flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#820ad1] shrink-0" />
              <div className="text-xs text-[#0d0d12]">
                <p className="font-bold">Turno agendado e confirmado</p>
                <p className="text-[#5e5e66]">O check-in presencial será registrado no início do turno.</p>
              </div>
            </div>
          )}
        </div>

        {/* Operational Routine Timeline */}
        <div className="rounded-[28px] bg-white border border-black/[0.08] shadow-[0_8px_30px_rgba(13,13,18,0.04)] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
            <h2 className="font-display text-lg font-bold text-[#0d0d12] flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#820ad1]" />
              Atualizações de Rotina e Cuidados
            </h2>
            <span className="font-mono text-xs font-bold text-[#5e5e66] tabular-nums">
              {data.diarioEntradas.length} registro(s)
            </span>
          </div>

          {data.diarioEntradas.length === 0 ? (
            <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-6 text-center space-y-1.5">
              <p className="text-xs font-semibold text-[#0d0d12]">
                Nenhum registro operacional adicionado ainda
              </p>
              <p className="text-[11px] text-[#5e5e66]">
                Conforme o plantão avança, atualizações de rotina (alimentação, hidratação, bem-estar) aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.diarioEntradas.map((entry: { id: string; criadoEmIso: string; resumoOperacional: string }) => (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-4 flex items-start gap-3"
                >
                  <span className="font-mono text-xs font-bold text-[#820ad1] bg-[#f6eefc] px-2.5 py-1 rounded-lg shrink-0">
                    {entry.criadoEmIso.slice(11, 16)}
                  </span>
                  <div className="text-xs text-[#0d0d12] space-y-0.5">
                    <p className="font-medium leading-relaxed">{entry.resumoOperacional}</p>
                    <p className="text-[10px] text-[#5e5e66]">Registro de rotina operacional</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LGPD Banner */}
          <div className="rounded-2xl bg-[#fafafa] border border-black/[0.06] p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#820ad1] shrink-0 mt-0.5" />
            <div className="text-[11px] text-[#5e5e66] space-y-1 leading-relaxed">
              <p className="font-semibold text-[#0d0d12]">{data.lgpdNotice}</p>
              <p>
                Este cartão temporário de acompanhamento é de uso exclusivo da família e não substitui a supervisão clínica ou acompanhamento médico.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onExploreDirectory}
            className="min-h-[48px] px-8 py-3 rounded-full bg-[#0d0d12] text-white text-xs font-bold hover:bg-[#27272e] carelink-spring cursor-pointer"
          >
            Conhecer o CareLink SP · Encontrar outros profissionais
          </button>
        </div>
      </main>
    </div>
  );
}
