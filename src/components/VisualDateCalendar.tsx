import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface VisualDateCalendarProps {
  selectedDateIso: string;
  onSelectDateIso: (nextIso: string) => void;
  todayIso: string;
  tomorrowIso: string;
}

const WEEKDAY_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

function parseIsoToParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map((n) => Number(n));
  if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
    return { year: y, month: m - 1, day: d };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const yyyy = String(year).padStart(4, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatMonthHeading(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1);
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatFriendlyDate(iso: string, todayIso: string, tomorrowIso: string): string {
  if (!iso) return 'Qualquer dia';
  if (iso === todayIso) return 'Hoje';
  if (iso === tomorrowIso) return 'Amanhã';
  const { year, month, day } = parseIsoToParts(iso);
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(new Date(year, month, day));
}

/**
 * Calendário visual tátil (grade de 7 colunas · WCAG 2.2 AA · zero SVG inline).
 * Substitui input nativo por seleção direta de dia com 1 toque.
 */
export function VisualDateCalendar({
  selectedDateIso,
  onSelectDateIso,
  todayIso,
  tomorrowIso,
}: VisualDateCalendarProps) {
  const todayParts = useMemo(() => parseIsoToParts(todayIso), [todayIso]);
  const initialParts = useMemo(
    () => (selectedDateIso ? parseIsoToParts(selectedDateIso) : todayParts),
    [selectedDateIso, todayParts]
  );

  const [viewYear, setViewYear] = useState<number>(initialParts.year);
  const [viewMonth, setViewMonth] = useState<number>(initialParts.month);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(
    Boolean(selectedDateIso && selectedDateIso !== todayIso && selectedDateIso !== tomorrowIso)
  );

  const isViewingCurrentMonth =
    viewYear === todayParts.year && viewMonth === todayParts.month;

  const monthHeading = useMemo(
    () => formatMonthHeading(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{
      key: string;
      day: number | null;
      iso: string;
      disabled: boolean;
      isToday: boolean;
      isSelected: boolean;
    }> = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({
        key: `pad-${i}`,
        day: null,
        iso: '',
        disabled: true,
        isToday: false,
        isSelected: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      cells.push({
        key: iso,
        day,
        iso,
        disabled: iso < todayIso,
        isToday: iso === todayIso,
        isSelected: iso === selectedDateIso,
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayIso, selectedDateIso]);

  const goPrevMonth = () => {
    if (isViewingCurrentMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isCustomDateSelected =
    Boolean(selectedDateIso) && selectedDateIso !== todayIso && selectedDateIso !== tomorrowIso;

  return (
    <fieldset className="space-y-3 min-w-0">
      <legend className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6]">
        Qual dia você precisa?
      </legend>

      {/* 3 Quick Tactile Presets (.cl-rapidas) */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          aria-pressed={selectedDateIso === todayIso}
          onClick={() => {
            onSelectDateIso(selectedDateIso === todayIso ? '' : todayIso);
            setCalendarOpen(false);
          }}
          className={`min-h-[56px] px-2 py-2.5 rounded-[20px] border flex flex-col items-center justify-center gap-0.5 text-center transition-all cursor-pointer active:scale-[0.98] carelink-spring ${
            selectedDateIso === todayIso
              ? 'bg-[#ece4fc] dark:bg-[#3b304f] border-[#785daa] ring-1 ring-[#785daa] text-[#2f2640] dark:text-white'
              : 'bg-[#fbfaff] dark:bg-[#191522] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
          }`}
        >
          <strong className="text-sm font-semibold leading-tight">Hoje</strong>
          <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
            {todayIso.split('-').reverse().slice(0, 2).join('/')}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={selectedDateIso === tomorrowIso}
          onClick={() => {
            onSelectDateIso(selectedDateIso === tomorrowIso ? '' : tomorrowIso);
            setCalendarOpen(false);
          }}
          className={`min-h-[56px] px-2 py-2.5 rounded-[20px] border flex flex-col items-center justify-center gap-0.5 text-center transition-all cursor-pointer active:scale-[0.98] carelink-spring ${
            selectedDateIso === tomorrowIso
              ? 'bg-[#ece4fc] dark:bg-[#3b304f] border-[#785daa] ring-1 ring-[#785daa] text-[#2f2640] dark:text-white'
              : 'bg-[#fbfaff] dark:bg-[#191522] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
          }`}
        >
          <strong className="text-sm font-semibold leading-tight">Amanhã</strong>
          <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
            {tomorrowIso.split('-').reverse().slice(0, 2).join('/')}
          </span>
        </button>

        <button
          type="button"
          aria-expanded={calendarOpen}
          aria-pressed={calendarOpen || isCustomDateSelected}
          onClick={() => setCalendarOpen((v) => !v)}
          className={`min-h-[56px] px-2 py-2.5 rounded-[20px] border flex flex-col items-center justify-center gap-0.5 text-center transition-all cursor-pointer active:scale-[0.98] carelink-spring ${
            calendarOpen || isCustomDateSelected
              ? 'bg-[#ece4fc] dark:bg-[#3b304f] border-[#785daa] ring-1 ring-[#785daa] text-[#2f2640] dark:text-white'
              : 'bg-[#fbfaff] dark:bg-[#191522] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
          }`}
        >
          <span className="inline-flex items-center gap-1 text-sm font-semibold leading-tight">
            <Calendar className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
            <span>Outro dia</span>
          </span>
          <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb] truncate max-w-full">
            {isCustomDateSelected
              ? formatFriendlyDate(selectedDateIso, todayIso, tomorrowIso)
              : 'Calendário'}
          </span>
        </button>
      </div>

      {/* Selected Date Clear Chip */}
      {selectedDateIso && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => onSelectDateIso('')}
            className="min-h-[36px] px-3.5 py-1 rounded-full bg-[#785daa] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#64498f] transition-colors"
          >
            <span>{formatFriendlyDate(selectedDateIso, todayIso, tomorrowIso)}</span>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span className="text-[#645b76] dark:text-[#bab3cb]">
            Toque para limpar o dia
          </span>
        </div>
      )}

      {/* Visual 7-Column Tactile Month Grid (.cl-dias) */}
      {calendarOpen && (
        <div
          role="region"
          aria-label={`Calendário de ${monthHeading}`}
          className="carelink-panel-enter rounded-[24px] bg-[#fbfaff] dark:bg-[#191522] border border-[#ebe6f3] dark:border-[#393346] p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              disabled={isViewingCurrentMonth}
              aria-label="Mês anterior"
              className="w-11 h-11 rounded-full inline-flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] disabled:opacity-35 disabled:cursor-default cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <strong className="font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6]">
              {monthHeading}
            </strong>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Próximo mês"
              className="w-11 h-11 rounded-full inline-flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map((wd, idx) => (
              <span
                key={`${wd}-${idx}`}
                className="text-xs font-semibold text-[#645b76] dark:text-[#bab3cb] py-1"
              >
                {wd}
              </span>
            ))}

            {calendarCells.map((cell) => {
              if (cell.day === null) {
                return <span key={cell.key} aria-hidden="true" className="h-11" />;
              }
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.disabled}
                  aria-pressed={cell.isSelected}
                  aria-label={`${cell.day} de ${monthHeading}`}
                  onClick={() =>
                    onSelectDateIso(cell.isSelected ? '' : cell.iso)
                  }
                  className={`min-h-[44px] w-full rounded-[14px] text-sm font-semibold tabular-nums transition-all ${
                    cell.isSelected
                      ? 'bg-[#785daa] text-white shadow-sm cursor-pointer'
                      : cell.disabled
                      ? 'opacity-30 text-[#645b76] dark:text-[#bab3cb] cursor-default'
                      : cell.isToday
                      ? 'bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] ring-1 ring-[#785daa]/45 hover:bg-[#ece4fc] cursor-pointer'
                      : 'text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] hover:ring-1 hover:ring-[#785daa] cursor-pointer'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#ebe6f3] dark:border-[#393346]">
            <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
              Toque no dia desejado
            </span>
            <button
              type="button"
              onClick={() => setCalendarOpen(false)}
              className="min-h-[40px] px-4 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:border-[#785daa] cursor-pointer"
            >
              Voltar
            </button>
          </div>
        </div>
      )}
    </fieldset>
  );
}
