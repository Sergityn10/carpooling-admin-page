import { fmtNumber } from "./predictionFormat";

interface PredictionRangeBarProps {
  current: number;
  value: number;
  p10: number;
  p90: number;
  className?: string;
  showCaption?: boolean;
}

/**
 * Barra horizontal: rango p10–p90 (banda), previsión (marca) y apuntados
 * actuales (relleno desde 0). "Vamos por 30 de ~120" de un vistazo.
 */
export default function PredictionRangeBar({
  current,
  value,
  p10,
  p90,
  className,
  showCaption = true,
}: PredictionRangeBarProps) {
  const max = Math.max(p90, value, current, 1) * 1.08;
  const pct = (x: number) => `${Math.min(100, Math.max(0, (x / max) * 100))}%`;
  const label = `Apuntados ${current} de una previsión de ${value} (rango ${p10}–${p90})`;

  return (
    <div className={className} title={label}>
      <div
        role="img"
        aria-label={label}
        className="relative h-3 w-full min-w-[120px] rounded-full bg-panel-100"
      >
        {/* Rango p10–p90 */}
        <div
          className="absolute inset-y-0 rounded-full bg-[#257de0]/20 ring-1 ring-inset ring-[#257de0]/40"
          style={{ left: pct(p10), width: `calc(${pct(p90)} - ${pct(p10)})` }}
        />
        {/* Apuntados actuales */}
        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-r-full bg-panel-800"
          style={{ width: pct(current) }}
        />
        {/* Previsión */}
        <div
          className="absolute -top-0.5 h-4 w-0.5 rounded-full bg-[#257de0] ring-2 ring-white"
          style={{ left: `calc(${pct(value)} - 1px)` }}
        />
      </div>
      {showCaption ? (
        <div className="mt-1 flex justify-between gap-2 text-[11px] text-gray-500">
          <span>
            <span className="font-semibold text-gray-800">{fmtNumber(current, 0)}</span> de ~
            {fmtNumber(value, 0)}
          </span>
          <span>
            {fmtNumber(p10, 0)}–{fmtNumber(p90, 0)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
