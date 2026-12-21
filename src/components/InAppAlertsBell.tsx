import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, CheckCheck, FileCheck2, MapPin, MessageSquare, X } from 'lucide-react';
import type { InAppAlertItem } from '../lib/cycleAndOpsEngine';

interface InAppAlertsBellProps {
  alerts: InAppAlertItem[];
  onNavigateTab: (tab: 'explorar' | 'conversas' | 'perfil') => void;
}

const READ_STORAGE_KEY = 'carelink_read_alerts_v1';

function loadReadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-50)));
  } catch {
    // ignore storage quota errors
  }
}

export function InAppAlertsBell({ alerts, onNavigateTab }: InAppAlertsBellProps) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = alerts.filter((a) => !readIds.has(a.id)).length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const markAllRead = () => {
    const next = new Set(readIds);
    for (const a of alerts) next.add(a.id);
    setReadIds(next);
    saveReadIds(next);
  };

  const handleSelectAlert = (item: InAppAlertItem) => {
    const next = new Set(readIds);
    next.add(item.id);
    setReadIds(next);
    saveReadIds(next);
    setOpen(false);
    onNavigateTab(item.targetTab);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          unreadCount > 0
            ? `Alertas (${unreadCount} não lido${unreadCount === 1 ? '' : 's'})`
            : 'Central de alertas'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative w-11 h-11 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-[#f5f5f8] hover:border-[#820ad1]/60 dark:hover:border-[#c084fc] hover:text-[#6807aa] dark:hover:text-[#d8b4fe] inline-flex items-center justify-center carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc]"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#820ad1] text-white font-mono text-[10px] font-bold tabular-nums flex items-center justify-center border-2 border-[#f8f7fa] dark:border-[#06060a]"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Central de alertas"
          className="fixed sm:absolute inset-x-3 sm:inset-x-auto top-16 sm:top-13 sm:right-0 z-50 sm:w-[340px] max-h-[72dvh] flex flex-col rounded-[24px] bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_20px_54px_rgba(13,13,18,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">
                Alertas da sua conta
              </h2>
              <p className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">
                {unreadCount > 0
                  ? `${unreadCount} novidade${unreadCount === 1 ? '' : 's'} para conferir`
                  : 'Tudo atualizado por aqui'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="min-h-[44px] px-2.5 rounded-full text-[11px] font-semibold text-[#6807aa] dark:text-[#d8b4fe] hover:bg-[#f6eefc] dark:hover:bg-[#820ad1]/20 inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Ler tudo</span>
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar alertas"
                onClick={() => setOpen(false)}
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#52525b] dark:text-[#9a9aad] hover:bg-[#f4f3f8] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {alerts.length === 0 ? (
              <p className="p-5 text-xs text-center text-[#52525b] dark:text-[#9a9aad]">
                Nenhum aviso novo no momento. Quando um profissional verificado entrar no seu polo ou houver resposta de proposta, ele aparece aqui.
              </p>
            ) : (
              alerts.map((item) => {
                const isUnread = !readIds.has(item.id);
                const isGrace = item.kind === 'carencia_assinatura';
                const Icon = isGrace
                  ? AlertTriangle
                  : item.kind === 'polo_verificado'
                  ? MapPin
                  : item.kind === 'documento_status'
                  ? FileCheck2
                  : MessageSquare;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAlert(item)}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-[#f4f3f8] dark:hover:bg-white/[0.05] transition-colors cursor-pointer min-h-[44px] ${
                      isGrace
                        ? 'bg-amber-50/75 dark:bg-amber-500/10'
                        : isUnread
                        ? 'bg-[#f6eefc]/45 dark:bg-[#820ad1]/12'
                        : 'bg-white dark:bg-[#101018]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${
                        isGrace
                          ? 'bg-amber-500 text-white'
                          : isUnread
                          ? 'bg-[#820ad1] text-white'
                          : 'bg-[#f4f3f8] dark:bg-white/[0.07] text-[#52525b] dark:text-[#a1a1b2]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-bold text-[#0d0d12] dark:text-white leading-snug break-words">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#52525b] dark:text-[#a1a1b2] leading-relaxed break-words">
                        {item.body}
                      </p>
                      <p className="text-[10px] font-mono text-[#820ad1] dark:text-[#c084fc] pt-0.5">
                        {item.createdAtLabel}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
