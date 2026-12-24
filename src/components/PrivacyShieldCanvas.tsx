import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Lock, MapPin, ShieldCheck, Star } from 'lucide-react';

interface PrivacyShieldCanvasProps {
  sampleName?: string;
  sampleNeighborhood?: string;
  sampleCategoryLabel?: string;
  compact?: boolean;
}

const GUARDED_PILLS = [
  { label: 'CPF e Coren', x: '-35%', y: '-34%', delay: '0ms' },
  { label: 'WhatsApp', x: '35%', y: '-24%', delay: '90ms' },
  { label: 'Sobrenome', x: '-31%', y: '25%', delay: '180ms' },
  { label: 'Documento', x: '32%', y: '35%', delay: '270ms' },
] as const;

const PUBLIC_PILLS = [
  { label: 'Primeiro nome', x: '-33%', y: '-33%', delay: '0ms', accent: false },
  { label: 'Bairro', x: '35%', y: '-23%', delay: '90ms', accent: false },
  { label: 'Selo conferido', x: '-28%', y: '26%', delay: '180ms', accent: true },
  { label: 'Avaliações', x: '31%', y: '36%', delay: '270ms', accent: false },
] as const;

/**
 * Interactive pointer-reactive HTML5 Canvas Privacy Shield (zero inline SVG, WCAG AA light/dark)
 * Floating frosted-glass pills pull inside the shield ("Fica guardado") or bloom out ("Aparece na lista").
 */
export function PrivacyShieldCanvas({
  sampleName = 'Juliana F.',
  sampleNeighborhood = 'Moema',
  sampleCategoryLabel = 'Técnica em enfermagem',
  compact = false,
}: PrivacyShieldCanvasProps) {
  const [mode, setMode] = useState<'guarded' | 'public'>('guarded');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const pulseStartRef = useRef<number>(0);

  const triggerPulse = useCallback(() => {
    pulseStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
  }, []);

  const switchMode = useCallback(
    (next: 'guarded' | 'public') => {
      setMode(next);
      triggerPulse();
    },
    [triggerPulse]
  );

  // One-shot demo glimpse on scroll-into-view (respects prefers-reduced-motion)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    let demoTimer: number | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          demoTimer = window.setTimeout(() => {
            setMode('public');
            triggerPulse();
          }, 1250);
        }
      },
      { threshold: 0.65 }
    );
    observer.observe(stage);
    return () => {
      observer.disconnect();
      if (demoTimer) window.clearTimeout(demoTimer);
    };
  }, [triggerPulse]);

  // Interactive Canvas Shield render loop (light/dark, pointer specular light, pulse shockwave)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const width = compact ? 180 : 228;
    const height = compact ? 180 : 228;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    let rafId = 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const drawFrame = (now: number) => {
      const target = pointerTargetRef.current;
      const cur = pointerCurrentRef.current;
      cur.x += (target.x - cur.x) * 0.14;
      cur.y += (target.y - cur.y) * 0.14;

      const isDark =
        typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2 + cur.x * 5;
      const cy = height / 2 + cur.y * 5;

      // Ambient lavender/emerald aura
      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, width * 0.48);
      if (mode === 'guarded') {
        aura.addColorStop(0, isDark ? 'rgba(200, 177, 236, 0.34)' : 'rgba(120,93,170, 0.25)');
        aura.addColorStop(1, 'rgba(120,93,170, 0)');
      } else {
        aura.addColorStop(0, isDark ? 'rgba(111, 221, 151, 0.3)' : 'rgba(43, 116, 68, 0.22)');
        aura.addColorStop(1, 'rgba(43, 116, 68, 0)');
      }
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Pulse ring on toggle / click
      const pulseElapsed = now - pulseStartRef.current;
      if (!reduced && pulseStartRef.current > 0 && pulseElapsed < 650) {
        const progress = pulseElapsed / 650;
        ctx.beginPath();
        ctx.arc(cx, cy, (compact ? 42 : 54) + progress * 44, 0, Math.PI * 2);
        ctx.strokeStyle =
          mode === 'guarded'
            ? `rgba(${isDark ? '200,177,236' : '120,93,170'}, ${1 - progress})`
            : `rgba(${isDark ? '111,221,151' : '43,116,68'}, ${1 - progress})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Shield outer metallic silhouette with pointer specular gradient
      const sw = compact ? 92 : 114;
      const sh = compact ? 108 : 134;
      const topY = cy - sh / 2;

      const traceShield = (inset = 0) => {
        const w = sw - inset * 2;
        const h = sh - inset * 2;
        const y = topY + inset;
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.lineTo(cx + w / 2, y + h * 0.17);
        ctx.quadraticCurveTo(cx + w / 2, y + h * 0.69, cx, y + h);
        ctx.quadraticCurveTo(cx - w / 2, y + h * 0.69, cx - w / 2, y + h * 0.17);
        ctx.closePath();
      };

      traceShield(0);
      const shieldGrad = ctx.createLinearGradient(
        cx - sw * 0.45 + cur.x * 26,
        topY + cur.y * 20,
        cx + sw * 0.55,
        topY + sh
      );
      if (mode === 'guarded') {
        shieldGrad.addColorStop(0, isDark ? '#785daa' : '#9b7fd1');
        shieldGrad.addColorStop(0.5, isDark ? '#4d3f69' : '#785daa');
        shieldGrad.addColorStop(1, isDark ? '#272133' : '#563c82');
      } else {
        shieldGrad.addColorStop(0, isDark ? '#4aa96d' : '#3d995d');
        shieldGrad.addColorStop(0.55, isDark ? '#2b7444' : '#2b7444');
        shieldGrad.addColorStop(1, isDark ? '#183623' : '#1d522f');
      }
      ctx.fillStyle = shieldGrad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle =
        mode === 'guarded'
          ? isDark
            ? '#ded0f6'
            : '#c8b1ec'
          : isDark
          ? '#6fdd97'
          : '#8be0a9';
      ctx.stroke();

      // Inner glass bevel rim
      traceShield(6);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.stroke();

      // Emblem: Lock vs Verified Check
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (mode === 'guarded') {
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 10, Math.PI, 0);
        ctx.stroke();
        const boxW = 28;
        const boxH = 21;
        const bx = cx - boxW / 2;
        const by = cy - 6;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.fillStyle = mode === 'guarded' ? (isDark ? '#4d3f69' : '#64498f') : '#2b7444';
        ctx.beginPath();
        ctx.arc(cx, by + 10.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 2);
        ctx.lineTo(cx - 4, cy + 13);
        ctx.lineTo(cx + 17, cy - 11);
        ctx.stroke();
      }

      const settled =
        Math.abs(target.x - cur.x) < 0.01 &&
        Math.abs(target.y - cur.y) < 0.01 &&
        (pulseStartRef.current === 0 || pulseElapsed >= 650);
      if (!reduced && !settled) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId) rafId = window.requestAnimationFrame(drawFrame);
    };

    const stage = stageRef.current;
    const onPointerMove = (e: PointerEvent) => {
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      pointerTargetRef.current = { x: nx, y: ny };
      kick();
    };
    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
      kick();
    };

    kick();
    stage?.addEventListener('pointermove', onPointerMove, { passive: true });
    stage?.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      stage?.removeEventListener('pointermove', onPointerMove);
      stage?.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [mode, compact]);

  return (
    <section
      aria-label="Como protegemos seus dados pessoais"
      className={`rounded-[26px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] carelink-surface ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-8'
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-6 items-center">
        {/* Left Interactive Floating Pill Stage */}
        <div
          ref={stageRef}
          data-shield-view={mode}
          data-vendo={mode === 'guarded' ? 'guardado' : 'lista'}
          onClick={() => switchMode(mode === 'guarded' ? 'public' : 'guarded')}
          title="Toque no escudo para alternar entre dados guardados e o que aparece na lista"
          className={`carelink-shield-stage relative isolate flex items-center justify-center rounded-[24px] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] cursor-pointer overflow-hidden select-none ${
            compact ? 'h-[16.5rem]' : 'h-[19.5rem] sm:h-[22rem]'
          }`}
        >
          <canvas
            ref={canvasRef}
            aria-label={
              mode === 'guarded'
                ? 'Escudo trancado protegendo CPF, WhatsApp e número do Coren'
                : 'Escudo aberto mostrando apenas o essencial na lista'
            }
            className="relative z-10 pointer-events-none"
          />

          {/* Guarded Glass Pills */}
          <ul aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 m-0 p-0 list-none">
            {GUARDED_PILLS.map((pill) => (
              <li
                key={pill.label}
                style={
                  {
                    '--pill-x': pill.x,
                    '--pill-y': pill.y,
                    '--pill-delay': pill.delay,
                  } as React.CSSProperties
                }
                className="carelink-shield-pill carelink-shield-pill-guarded inline-flex items-center gap-1.5 rounded-full bg-white/88 dark:bg-[#1e1927]/90 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] shadow-[0_10px_24px_-12px_rgba(47,38,64,0.22)] px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-[#645b76] dark:text-[#bab3cb] whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                <span>{pill.label}</span>
              </li>
            ))}
          </ul>

          {/* Public List Glass Pills */}
          <ul aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 m-0 p-0 list-none">
            {PUBLIC_PILLS.map((pill) => (
              <li
                key={pill.label}
                style={
                  {
                    '--pill-x': pill.x,
                    '--pill-y': pill.y,
                    '--pill-delay': pill.delay,
                  } as React.CSSProperties
                }
                className={`carelink-shield-pill carelink-shield-pill-public inline-flex items-center gap-1.5 rounded-full backdrop-blur-md shadow-[0_10px_24px_-12px_rgba(47,38,64,0.2)] px-3 py-1.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap border ${
                  pill.accent
                    ? 'bg-[#f3edfd]/95 dark:bg-[#3b304f]/95 border-[#c8b1ec]/60 text-[#64498f] dark:text-[#ded0f6]'
                    : 'bg-white/90 dark:bg-[#1e1927]/92 border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
                }`}
              >
                {pill.label === 'Bairro' ? (
                  <MapPin className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
                ) : pill.label === 'Avaliações' ? (
                  <Star className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
                )}
                <span>{pill.label}</span>
              </li>
            ))}
          </ul>

          <span className="absolute bottom-2.5 inset-x-3 text-center text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb] pointer-events-none">
            {mode === 'guarded'
              ? 'Toque para ver o que aparece na lista'
              : `Exemplo na lista: ${sampleName} · ${sampleNeighborhood}`}
          </span>
        </div>

        {/* Right Editorial Switch Controls */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Privacidade na prática</span>
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-tight">
              O que é da pessoa fica com ela
            </h2>
            <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Quem cuida entrega os documentos uma vez para conferência. Na busca pública aparece só o necessário para você escolher com calma.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Alternar visualização de privacidade"
            className="grid gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'guarded'}
              onClick={() => switchMode('guarded')}
              className={`min-h-[64px] w-full rounded-2xl px-4 py-3 text-left transition-all cursor-pointer border ${
                mode === 'guarded'
                  ? 'bg-[#f3edfd] dark:bg-[#3b304f] border-[#785daa] dark:border-[#c8b1ec] shadow-sm'
                  : 'bg-[#fbfaff] dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] hover:bg-[#f3edfd]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>Fica guardado</span>
                </strong>
                <span className="text-[11px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                  Nunca vai para a lista
                </span>
              </div>
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                CPF, WhatsApp, telefone, número do Coren e sobrenome completo.
              </p>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'public'}
              onClick={() => switchMode('public')}
              className={`min-h-[64px] w-full rounded-2xl px-4 py-3 text-left transition-all cursor-pointer border ${
                mode === 'public'
                  ? 'bg-[#ddf6e4]/65 dark:bg-[#1f3b2c]/70 border-[#2b7444] dark:border-[#6fdd97] shadow-sm'
                  : 'bg-[#fbfaff] dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] hover:bg-[#f3edfd]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97]" />
                  <span>Aparece na lista</span>
                </strong>
                <span className="text-[11px] font-semibold text-[#2b7444] dark:text-[#6fdd97]">
                  {sampleName} · {sampleNeighborhood}
                </span>
              </div>
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                Primeiro nome + inicial, {sampleCategoryLabel}, bairro e avaliações reais.
              </p>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
