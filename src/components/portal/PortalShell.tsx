import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Sidebar-and-content shell shared by the vendor portal (layout-spec.md
 * section 7) and the admin panel (section 8). Both specs describe the same
 * frame — left sidebar nav, content area — so it lives in one place.
 *
 * Deliberately not a route-group layout.tsx: /vendor/apply is a public signup
 * page that must not get portal chrome, and a server layout cannot read the
 * pathname to opt out.
 */

export type PortalNavItem = {
  key: string;
  label: string;
  href: string;
  /** Rendered as plain text with a "Soon" marker — for a nav entry the spec lists but nothing serves yet. */
  upcoming?: boolean;
};

export default function PortalShell({
  eyebrow,
  heading,
  nav,
  active,
  title,
  actions,
  children,
}: {
  eyebrow: string;
  heading: string;
  nav: readonly PortalNavItem[];
  active: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="container portal-shell">
      <aside className="portal-shell__sidebar">
        <p className="portal-shell__eyebrow">{eyebrow}</p>
        <p className="portal-shell__store">{heading}</p>
        <nav className="portal-nav" aria-label={eyebrow}>
          {nav.map((item) => {
            if (item.upcoming) {
              return (
                <span key={item.key} className="portal-nav__link is-upcoming">
                  {item.label}
                  <span className="portal-nav__soon">Soon</span>
                </span>
              );
            }
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={isActive ? "portal-nav__link is-active" : "portal-nav__link"}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="portal-shell__main">
        <header className="portal-shell__header">
          <h1 className="portal-shell__title">{title}</h1>
          {actions ? <div className="portal-shell__actions">{actions}</div> : null}
        </header>
        {children}
      </div>
    </main>
  );
}
