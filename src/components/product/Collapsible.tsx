/**
 * Collapsible section — layout-spec.md section 3 ("collapsible sections
 * below"). Built on native <details>/<summary> so it needs no JavaScript and
 * stays keyboard- and screen-reader-accessible for free.
 */
export default function Collapsible({
  title,
  id,
  defaultOpen = false,
  children,
}: {
  title: string;
  id?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="collapsible" id={id} open={defaultOpen}>
      <summary className="collapsible__summary">
        <span className="collapsible__title">{title}</span>
        <span className="collapsible__chevron" aria-hidden="true" />
      </summary>
      <div className="collapsible__body">{children}</div>
    </details>
  );
}
