/**
 * Metric card for the Overview page — layout-spec.md section 7
 * ("3–4 metric cards at the top of Overview").
 */
export default function MetricCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "brand";
}) {
  const valueClass = tone === "brand" ? "metric-card__value is-brand" : "metric-card__value";

  return (
    <article className="metric-card">
      <h2 className="metric-card__label">{label}</h2>
      <p className={valueClass}>{value}</p>
      <p className="metric-card__hint">{hint}</p>
    </article>
  );
}
