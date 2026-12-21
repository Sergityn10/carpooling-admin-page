import { useEffect, useRef, useState } from "react";
import type { HorizonAccuracy } from "../types/predictions.types";
import { HORIZON_LABELS, fmtNumber, fmtPct } from "./predictionFormat";

/**
 * Error medio absoluto (MAE) por horizonte: una sola serie → un solo tono,
 * sin leyenda. Línea de referencia discontinua con el MAE global. Tooltip
 * por barra (ratón y teclado) y vista de tabla para accesibilidad.
 */

const SERIES = "#257de0"; // slot 1 de la paleta categórica de referencia
const SERIES_HOVER = "#1b64b8";
const TEXT_PRIMARY = "#111827"; // gray-900
const TEXT_SECONDARY = "#6b7280"; // gray-500
const GRID = "#eef1f7"; // panel-100
const AXIS = "#d8ddea"; // panel-200

const HEIGHT = 240;
const M = { top: 24, right: 16, bottom: 40, left: 40 };
const BAR_MAX = 24;

function niceMax(x: number) {
  if (x <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(x));
  const f = x / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.max(320, Math.round(entry.contentRect.width)));
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Barra vertical con el extremo de datos redondeado (4px) y base cuadrada. */
function barPath(x: number, y: number, w: number, h: number, r = 4) {
  const rr = Math.min(r, w / 2, h);
  return [
    `M${x},${y + h}`,
    `V${y + rr}`,
    `Q${x},${y} ${x + rr},${y}`,
    `H${x + w - rr}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `V${y + h}`,
    "Z",
  ].join(" ");
}

export default function HorizonErrorChart({
  data,
  overallMae,
}: {
  data: HorizonAccuracy[];
  overallMae: number | null;
}) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const innerW = width - M.left - M.right;
  const innerH = HEIGHT - M.top - M.bottom;
  const maxVal = niceMax(
    Math.max(overallMae ?? 0, ...data.map((d) => d.mae ?? 0)) * 1.1,
  );
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxVal);
  const band = innerW / Math.max(1, data.length);
  const barW = Math.min(BAR_MAX, band * 0.5);
  const y = (v: number) => M.top + innerH - (v / maxVal) * innerH;
  const activeItem = active !== null ? data[active] : null;

  const summary = data
    .map(
      (d) =>
        `${HORIZON_LABELS[d.bucket]}: ${d.n ? `MAE ${fmtNumber(d.mae)}` : "sin datos"}`,
    )
    .join("; ");

  return (
    <div className="space-y-2">
      <div ref={wrapRef} className="relative w-full">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Error medio absoluto por horizonte de predicción. ${summary}.`}
          className="block"
        >
          {/* Rejilla y eje Y */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={M.left}
                x2={width - M.right}
                y1={y(t)}
                y2={y(t)}
                stroke={t === 0 ? AXIS : GRID}
                strokeWidth={1}
              />
              <text
                x={M.left - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                fontSize={11}
                fill={TEXT_SECONDARY}
                className="tabular-nums"
              >
                {fmtNumber(t, maxVal < 4 ? 1 : 0)}
              </text>
            </g>
          ))}

          {/* Barras */}
          {data.map((d, i) => {
            const cx = M.left + band * i + band / 2;
            const has = d.n > 0 && d.mae !== null;
            const top = has ? y(d.mae!) : y(0);
            const h = has ? y(0) - top : 0;
            return (
              <g key={d.bucket}>
                {has && h > 0 ? (
                  <path
                    d={barPath(cx - barW / 2, top, barW, h)}
                    fill={active === i ? SERIES_HOVER : SERIES}
                  />
                ) : null}
                <text
                  x={cx}
                  y={has ? top - 6 : y(0) - 6}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={has ? 600 : 400}
                  fill={has ? TEXT_PRIMARY : TEXT_SECONDARY}
                  className="tabular-nums"
                >
                  {has ? fmtNumber(d.mae) : "sin datos"}
                </text>
                <text
                  x={cx}
                  y={HEIGHT - M.bottom + 16}
                  textAnchor="middle"
                  fontSize={11}
                  fill={TEXT_SECONDARY}
                >
                  {HORIZON_LABELS[d.bucket]}
                </text>
                <text
                  x={cx}
                  y={HEIGHT - M.bottom + 30}
                  textAnchor="middle"
                  fontSize={10}
                  fill={TEXT_SECONDARY}
                >
                  n = {d.n}
                </text>
                {/* Zona de interacción: toda la banda, mayor que la barra */}
                <rect
                  x={M.left + band * i}
                  y={M.top}
                  width={band}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${HORIZON_LABELS[d.bucket]}: ${
                    has
                      ? `MAE ${fmtNumber(d.mae)}, WAPE ${fmtPct(d.wape)}, cobertura ${fmtPct(d.coverage)}, ${d.n} previsiones`
                      : "sin datos"
                  }`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="cursor-default outline-none focus-visible:stroke-panel-800"
                />
              </g>
            );
          })}

          {/* Referencia: MAE global (encima de las barras) */}
          {overallMae !== null ? (
            <g pointerEvents="none">
              <line
                x1={M.left}
                x2={width - M.right}
                y1={y(overallMae)}
                y2={y(overallMae)}
                stroke={TEXT_SECONDARY}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text
                x={width - M.right}
                y={y(overallMae) - 6}
                textAnchor="end"
                fontSize={11}
                fill={TEXT_SECONDARY}
              >
                MAE global {fmtNumber(overallMae)}
              </text>
            </g>
          ) : null}
        </svg>

        {/* Tooltip */}
        {activeItem ? (
          <div
            className="pointer-events-none absolute z-10 w-48 -translate-x-1/2 rounded-lg border border-panel-200 bg-white px-3 py-2 text-xs shadow-lg"
            style={{
              left: Math.min(
                Math.max(M.left + band * active! + band / 2, 96),
                width - 96,
              ),
              top: 4,
            }}
          >
            <div className="font-semibold text-gray-900">
              Faltan {HORIZON_LABELS[activeItem.bucket]}
            </div>
            {activeItem.n ? (
              <dl className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-gray-600">
                <dt>MAE</dt>
                <dd className="text-right font-semibold tabular-nums text-gray-900">
                  {fmtNumber(activeItem.mae)}
                </dd>
                <dt>WAPE</dt>
                <dd className="text-right tabular-nums text-gray-900">
                  {fmtPct(activeItem.wape)}
                </dd>
                <dt>Cobertura</dt>
                <dd className="text-right tabular-nums text-gray-900">
                  {fmtPct(activeItem.coverage)}
                </dd>
                <dt>Sesgo</dt>
                <dd className="text-right tabular-nums text-gray-900">
                  {activeItem.bias !== null && activeItem.bias > 0 ? "+" : ""}
                  {fmtNumber(activeItem.bias)}
                </dd>
                <dt>Previsiones</dt>
                <dd className="text-right tabular-nums text-gray-900">{activeItem.n}</dd>
              </dl>
            ) : (
              <div className="mt-1 text-gray-500">Sin previsiones en este tramo.</div>
            )}
          </div>
        ) : null}
      </div>

      <details className="text-xs text-gray-600">
        <summary className="cursor-pointer select-none font-medium text-gray-700">
          Ver como tabla
        </summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-gray-500">
              <th className="py-1 font-medium">Horizonte</th>
              <th className="py-1 text-right font-medium">MAE</th>
              <th className="py-1 text-right font-medium">WAPE</th>
              <th className="py-1 text-right font-medium">Cobertura</th>
              <th className="py-1 text-right font-medium">Sesgo</th>
              <th className="py-1 text-right font-medium">n</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {data.map((d) => (
              <tr key={d.bucket} className="border-t border-panel-100">
                <td className="py-1">{HORIZON_LABELS[d.bucket]}</td>
                <td className="py-1 text-right">{fmtNumber(d.mae)}</td>
                <td className="py-1 text-right">{fmtPct(d.wape)}</td>
                <td className="py-1 text-right">{fmtPct(d.coverage)}</td>
                <td className="py-1 text-right">{fmtNumber(d.bias)}</td>
                <td className="py-1 text-right">{d.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
