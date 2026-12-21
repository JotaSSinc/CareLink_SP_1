import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, QrCode, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import {
  buildPassportPayload,
  buildPassportWhatsAppText,
  renderDigitalShiftBadgeCanvas,
  renderPassportToCanvas,
} from '../lib/shiftPassport';
import { getRuntimePublicOrigin } from '../lib/cycleAndOpsEngine';
import type { PublicProfessionalCard } from '../types/carelink';
import { BrandLogoMark, CARELINK_BRAND_LOGO_SRC } from './BrandLogo';

interface ShiftPassportModalProps {
  profile: PublicProfessionalCard | null;
  open: boolean;
  onClose: () => void;
  onTrackShare?: () => void;
}

export function ShiftPassportModal({
  profile,
  open,
  onClose,
  onTrackShare,
}: ShiftPassportModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState<'passaporte' | 'cracha'>('passaporte');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const payload = useMemo(() => {
    if (!profile) return null;
    return buildPassportPayload(profile, { origin: getRuntimePublicOrigin() });
  }, [profile]);

  const whatsAppText = useMemo(
    () => (payload ? buildPassportWhatsAppText(payload) : ''),
    [payload]
  );

  const [brandLogoImg, setBrandLogoImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open || brandLogoImg) return;
    let active = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (active) setBrandLogoImg(img);
    };
    img.src = CARELINK_BRAND_LOGO_SRC;
    return () => {
      active = false;
    };
  }, [open, brandLogoImg]);

  useEffect(() => {
    if (!open || !payload || !canvasRef.current) return;
    if (activeTab === 'passaporte') {
      renderPassportToCanvas(canvasRef.current, payload, brandLogoImg);
    } else {
      const rel = profile?.confiabilidadeEscala;
      renderDigitalShiftBadgeCanvas(
        canvasRef.current,
        {
          nomePublico: payload.nomePublico,
          iniciais: payload.iniciais,
          categoria: payload.categoria,
          categoriaLabel: payload.categoriaLabel,
          verificado: payload.verificacaoStatus === 'verificado',
          verificacaoLabel: payload.verificacaoLabel,
          confiabilidadeEscala: rel
            ? {
                bps: rel.status === 'em_construcao' ? null : rel.bps,
                percentLabel: rel.pctFormatted,
                emConstrucao: rel.status === 'em_construcao',
              }
            : null,
          slug: payload.slugLimpo,
          urlPublica: payload.urlPublica,
          plantoesConcluidosRede: payload.plantoesConcluidosRede,
        },
        brandLogoImg
      );
    }
  }, [open, payload, brandLogoImg, activeTab, profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !profile || !payload) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDownloading(true);
    setDownloadStatus(null);
    if (activeTab === 'passaporte') {
      renderPassportToCanvas(canvas, payload, brandLogoImg);
    } else {
      const rel = profile.confiabilidadeEscala;
      renderDigitalShiftBadgeCanvas(
        canvas,
        {
          nomePublico: payload.nomePublico,
          iniciais: payload.iniciais,
          categoria: payload.categoria,
          categoriaLabel: payload.categoriaLabel,
          verificado: payload.verificacaoStatus === 'verificado',
          verificacaoLabel: payload.verificacaoLabel,
          confiabilidadeEscala: rel
            ? {
                bps: rel.status === 'em_construcao' ? null : rel.bps,
                percentLabel: rel.pctFormatted,
                emConstrucao: rel.status === 'em_construcao',
              }
            : null,
          slug: payload.slugLimpo,
          urlPublica: payload.urlPublica,
          plantoesConcluidosRede: payload.plantoesConcluidosRede,
        },
        brandLogoImg
      );
    }
    canvas.toBlob(
      (blob) => {
        setDownloading(false);
        if (!blob) {
          setDownloadStatus('Não foi possível gerar a imagem agora. Tente novamente.');
          return;
        }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download =
          activeTab === 'passaporte'
            ? `passaporte-carelink-${payload.slugLimpo}.png`
            : `cracha-plantao-carelink-${payload.slugLimpo}.png`;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        window.setTimeout(() => URL.revokeObjectURL(url), 2500);
        setDownloadStatus(
          activeTab === 'passaporte'
            ? 'Passaporte PNG (1080×1350) baixado com sucesso.'
            : 'Crachá de Plantão PNG (1080×1350 com QR Code) baixado com sucesso.'
        );
        onTrackShare?.();
      },
      'image/png',
      1
    );
  };

  const handleCopyWhatsApp = () => {
    navigator.clipboard?.writeText(whatsAppText).catch(() => {});
    setCopiedWhatsApp(true);
    onTrackShare?.();
    window.setTimeout(() => setCopiedWhatsApp(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Passaporte e Crachá CareLink de ${payload.nomePublico}`}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#0d0d12]/60 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="carelink-sheet-enter w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_24px_64px_rgba(13,13,18,0.28)] pb-safe overscroll-contain"
      >
        <div className="px-4 sm:px-7 py-3.5 sm:py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1] dark:text-[#c084fc] leading-tight">
                {activeTab === 'passaporte' ? 'Cartão Digital Verificável · 1080×1350' : 'Crachá de Plantão com QR Code · 1080×1350'}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] dark:text-white leading-tight tracking-tight break-words">
                {activeTab === 'passaporte' ? 'Passaporte CareLink' : 'Crachá de Plantão'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="px-4 sm:px-7 pt-2.5 flex gap-2 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FAFAFC] dark:bg-[#0c0c12]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('passaporte');
              setDownloadStatus(null);
            }}
            className={`min-h-[44px] px-4 py-2 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 ${
              activeTab === 'passaporte'
                ? 'border-[#820ad1] dark:border-[#c084fc] text-[#820ad1] dark:text-[#d8b4fe] bg-white dark:bg-[#101018] shadow-xs'
                : 'border-transparent text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Passaporte (Feed & WhatsApp)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('cracha');
              setDownloadStatus(null);
            }}
            className={`min-h-[44px] px-4 py-2 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 ${
              activeTab === 'cracha'
                ? 'border-[#820ad1] dark:border-[#c084fc] text-[#820ad1] dark:text-[#d8b4fe] bg-white dark:bg-[#101018] shadow-xs'
                : 'border-transparent text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Crachá de Plantão</span>
          </button>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Live HTML5 Canvas Preview (Zero SVG) */}
          <div className="md:col-span-6 flex justify-center">
            <div className="w-full max-w-[320px] rounded-[24px] overflow-hidden border border-black/[0.08] dark:border-white/[0.1] shadow-[0_14px_36px_rgba(13,13,18,0.12)] bg-[#f7f7f9] dark:bg-[#161622]">
              <canvas
                ref={canvasRef}
                aria-label={`Prévia do Passaporte CareLink de ${payload.nomePublico}`}
                className="w-full h-auto block"
              />
            </div>
          </div>

          {/* Actions & Privacy Summary */}
          <div className="md:col-span-6 space-y-4">
            <div className="rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0d0d12] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc]" />
                <span>Somente dados públicos no cartão</span>
              </div>
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
                {activeTab === 'passaporte'
                  ? 'O Passaporte exibe seu nome público, bairros, turnos, especialidades e status real de verificação — sem expor CPF, WhatsApp pessoal, e-mail ou número literal do Coren.'
                  : 'O Crachá Digital inclui QR Code escaneável direto para seu perfil público e selo de confiabilidade de escala — ideal para levar ao plantão ou fixar no crachá físico.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white">
                  {payload.verificacaoLabel}
                </span>
                {payload.seloDestaque && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#820ad1]/40 text-[#6807aa] dark:text-[#d8b4fe]">
                    <Sparkles className="w-3 h-3" />
                    Destaque ativo
                  </span>
                )}
                {activeTab === 'cracha' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5F3FF] dark:bg-[#820ad1]/20 border border-[#DDD6FE] dark:border-[#820ad1]/40 text-[#5B21B6] dark:text-[#d8b4fe]">
                    <QrCode className="w-3 h-3" />
                    QR Code Ativo
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPng}
                className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>
                  {downloading
                    ? 'Gerando imagem...'
                    : activeTab === 'passaporte'
                    ? 'Baixar Passaporte (PNG 1080×1350)'
                    : 'Baixar Crachá de Plantão (PNG 1080×1350)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#0d0d12] text-white text-sm font-semibold hover:bg-[#23232f] active:scale-[0.98] carelink-spring inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedWhatsApp ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Texto copiado para WhatsApp!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar texto p/ WhatsApp / Status</span>
                  </>
                )}
              </button>
            </div>

            {downloadStatus && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-2.5"
              >
                {downloadStatus}
              </p>
            )}

            <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#161622] p-3.5 space-y-1">
              <p className="text-[11px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2]">
                Prévia da mensagem pronta
              </p>
              <p className="text-xs text-[#3a3a40] dark:text-[#e4e4ec] whitespace-pre-line leading-relaxed break-words">
                {whatsAppText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
