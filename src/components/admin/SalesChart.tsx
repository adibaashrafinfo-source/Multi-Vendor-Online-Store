import { formatTaka } from "@/lib/money";

/**
 * "A simple sales-over-time chart" — layout-spec.md section 8.
 *
 * Hand-drawn SVG rather than a charting library: CLAUDE.md says not to add
 * packages without asking, and a 14-bar column chart does not need one.
 * Values arrive as integer minor units and are only formatted for display.
 */

export type SalesPoint = { date: Date; totalMinor: number };

const VIEW_W = 1000;
const VIEW_H = 260;
const PAD_BOTTOM = 34;
const PAD_TOP = 10;

export default function SalesChart({ points }: { points: SalesPoint[] }) {
  const max = Math.max(...points.map((p) => p.totalMinor), 1);
  const plotH = VIEW_H - PAD_BOTTOM - PAD_TOP;
  const slot = VIEW_W / points.length;
  const barW = slot * 0.6;

  const total = points.reduce((sum, p) => sum + p.totalMinor, 0);
  const label = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;

  return (
    <figure className="sales-chart">
      <svg
        className="sales-chart__svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Daily sales for the last ${points.length} days, ${formatTaka(total)} in total. Busiest day ${formatTaka(max)}.`}
      >
        {/* baseline */}
        <line className="sales-chart__axis" x1={0} y1={VIEW_H - PAD_BOTTOM} x2={VIEW_W} y2={VIEW_H - PAD_BOTTOM} />
        {points.map((p, i) => {
          const h = Math.max((p.totalMinor / max) * plotH, p.totalMinor > 0 ? 2 : 0);
          const x = i * slot + (slot - barW) / 2;
          const y = VIEW_H - PAD_BOTTOM - h;
          return (
            <g key={p.date.toISOString()}>
              <rect className="sales-chart__bar" x={x} y={y} width={barW} height={h} rx={2}>
                <title>{`${label(p.date)}: ${formatTaka(p.totalMinor)}`}</title>
              </rect>
              <text className="sales-chart__tick" x={i * slot + slot / 2} y={VIEW_H - PAD_BOTTOM + 22} textAnchor="middle">
                {label(p.date)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sales-chart__caption">
        {formatTaka(total)} over the last {points.length} days &middot; busiest day {formatTaka(max)}
      </figcaption>
    </figure>
  );
}
