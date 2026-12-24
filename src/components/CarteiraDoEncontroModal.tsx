import { useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  FileBadge,
  MapPin,
  RotateCw,
  ShieldCheck,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';
import type { EncounterWalletSummary, PublicProfessionalCard } from '../types/carelink';

interface CarteiraDoEncontroModalProps {
  open: boolean;
  wallet: EncounterWalletSummary | null;
  pro: PublicProfessionalCard | null;
  onOpenFamilyLink?: () => void;
  onOpenPassport?: () => void;
  onClose: () => void;
}

export function CarteiraDoEncontroModal({
  open,
  wallet,
  pro,
  onOpenFamilyLink,
  onOpenPassport,
  onClose,
}: CarteiraDoEncontroModalProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(open, onClose);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; moved: boolean } | null>(null);

  const [flipped, setFlipped] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState({ rx: 3, ry: -6, lx: 34, ly: 22 });

  if (!open || !wallet) return null;

  const formattedDate = wallet.dataIso.includes('-')
    ? wallet.dataIso.split('-').reverse().join('/')
    : wallet.dataIso;
  const isVideoIntro = wallet.tipoSolicitacao === 'video_conhecimento';

  const portraitSrc =
    pro?.avatarUrl || '/src/assets/images/pro_mariana_s_1797696362280_400w.webp';
  const initials = wallet.profissionalNomePublico
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();

  const avgRating = pro && pro.avaliacoes.length > 0
    ? (
        pro.avaliacoes.reduce((acc, item) => acc + item.nota, 0) / pro.avaliacoes.length
      ).toFixed(1)
    : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 20;
    const rx = (0.5 - py) * 14;
    setTilt({ rx, ry, lx: Math.round(px * 100), ly: Math.round(py * 100) });

    if (dragOriginRef.current && Math.abs(e.clientX - dragOriginRef.current.x) > 22) {
      dragOriginRef.current.moved = true;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = { x: e.clientX, moved: false };
    setDragging(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setDragging(false);
    if (!origin) return;
    const delta = e.clientX - origin.x;
    if (Math.abs(delta) > 36 || !origin.moved) {
      setFlipped((prev) => !prev);
    }
  };

  const handlePointerLeave = () => {
    dragOriginRef.current = null;
    setDragging(false);
    setTilt({ rx: 3, ry: -6, lx: 34, ly: 22 });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="carelink-encounter-wallet-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120f18]/72 backdrop-blur-md p-0 sm:p-4"
    >
      <div
        ref={trapRef}
        onClick={(e) => e.stopPropagation()}
        className="carelink-sheet-enter w-full sm:max-w-[460px] max-h-[94dvh] overflow-y-auto carelink-slim-scroll rounded-t-[30px] sm:rounded-[30px] bg-[#fbfaff] dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 sm:p-6 pb-safe shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Carteira do encontro</span>
            </p>
            <h2
              id="carelink-encounter-wallet-title"
              className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-tight"
            >
              Tudo combinado para a chegada
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar carteira do encontro"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Physical 3D Tilting & Flipping Carteira Card */}
        <div className="space-y-3">
          <div
            ref={cardRef}
            data-dragging={dragging ? 'true' : 'false'}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            role="button"
            tabIndex={0}
            aria-label={
              flipped
                ? 'Carteira mostrando o número do encontro. Toque para ver a foto e conferência.'
                : 'Carteira mostrando foto e conferência. Toque para ver o número do encontro.'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((prev) => !prev);
              }
            }}
            className="carelink-carteira w-full cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] rounded-[28px]"
            style={
              {
                '--rx': `${tilt.rx.toFixed(1)}deg`,
                '--ry': `${tilt.ry.toFixed(1)}deg`,
                '--lx': `${tilt.lx}%`,
                '--ly': `${tilt.ly}%`,
                '--flip': flipped ? '180deg' : '0deg',
              } as React.CSSProperties
            }
          >
            <div className="carelink-carteira-body grid min-h-[228px]">
              {/* 3D Thickness Layers */}
              {[1, 2, 3, 4].map((layer) => (
                <span
                  key={layer}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[28px] bg-[#e6def5] dark:bg-[#393346]"
                  style={{ transform: `translateZ(${2 - layer}px)` }}
                />
              ))}

              {/* FRONT FACE: Photo + Name + Verification + Rating */}
              <div className="carelink-carteira-face col-start-1 row-start-1 rounded-[28px] grid grid-cols-[34%_minmax(0,1fr)] items-center gap-4 p-4 sm:p-5 overflow-hidden relative">
                <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#e4d9fb] dark:bg-[#3b304f] flex items-center justify-center">
                  <img
                    src={portraitSrc}
                    alt={wallet.profissionalNomePublico}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="font-display text-2xl font-bold text-[#64498f] dark:text-[#ded0f6] pointer-events-none select-none">
                    {initials}
                  </span>
                </div>

                <div className="min-w-0 space-y-1.5 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
                    Carteira verificada
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-tight truncate">
                    {wallet.profissionalNomePublico}
                  </p>
                  <p className="text-xs font-medium text-[#645b76] dark:text-[#bab3cb]">
                    {wallet.categoriaLabel}
                    {pro?.statusVerificacao === 'verificado' ? ' · Documento conferido' : ''}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#2f2640] dark:text-[#f1eff6]">
                    {avgRating && (
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#785daa] text-[#785daa] dark:fill-[#c8b1ec] dark:text-[#c8b1ec]" />
                        <span>{avgRating}</span>
                      </span>
                    )}
                    <span className="text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                      {pro?.plantoesConcluidosRede ?? 12} turnos concluídos
                    </span>
                  </div>
                </div>
                <span aria-hidden="true" className="carelink-carteira-sheen" />
              </div>

              {/* BACK FACE: Encounter Code + Mutual Confirmation */}
              <div className="carelink-carteira-face carelink-carteira-back col-start-1 row-start-1 rounded-[28px] p-5 sm:p-6 flex flex-col justify-between overflow-hidden relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64498f] dark:text-[#ded0f6]">
                    Número do encontro
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      wallet.confirmadoMutuamente
                        ? 'bg-[#ddf6e4] dark:bg-[#12391f] text-[#2b7444] dark:text-[#6fdd97]'
                        : 'bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6]'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>
                      {wallet.confirmadoMutuamente ? 'Confirmado' : 'Combinado ativo'}
                    </span>
                  </span>
                </div>

                <div className="py-2 text-center">
                  <p className="font-mono text-4xl sm:text-[42px] font-extrabold tracking-[0.1em] text-[#2f2640] dark:text-[#f1eff6] tabular-nums leading-none">
                    {wallet.codigoEncontro}
                  </p>
                  <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-2 leading-relaxed">
                    Vocês dois veem o mesmo número na tela na hora da chegada.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ebe6f3] dark:border-[#393346] text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  <span>{wallet.profissionalNomePublico}</span>
                  <span className="font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    {formattedDate} · {wallet.horarioLabel}
                  </span>
                </div>
                <span aria-hidden="true" className="carelink-carteira-sheen" />
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => setFlipped((prev) => !prev)}
              className="min-h-[44px] px-4 rounded-full text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{flipped ? 'Virar para foto e selo' : 'Ver o número do encontro'}</span>
            </button>
            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
              Toque ou arraste a carteira para inclinar e virar
            </p>
          </div>
        </div>

        {/* Hairline-Divided Encounter Summary (Zero Nested Card Clutter) */}
        <div className="border-y border-[#ebe6f3] dark:border-[#393346] py-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#2f2640] dark:text-[#f1eff6]">
              {isVideoIntro ? (
                <Video className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
              ) : (
                <CalendarClock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
              )}
              <span>
                <strong>{formattedDate}</strong> · {wallet.horarioLabel}
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
              {isVideoIntro
                ? 'Sem custo'
                : wallet.valorCombinadoBrl > 0
                ? `R$ ${wallet.valorCombinadoBrl}`
                : 'A combinar'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[#645b76] dark:text-[#bab3cb]">
            <MapPin className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
            <span>Bairro de atendimento: {wallet.areaNome}</span>
          </div>
        </div>

        {/* Action shortcuts */}
        <div className="space-y-2">
          {onOpenFamilyLink && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFamilyLink();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-full carelink-gel-emblem text-white text-xs font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Link para família acompanhar</span>
            </button>
          )}
          {onOpenPassport && pro && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPassport();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileBadge className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Passaporte do Plantão (PNG)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
