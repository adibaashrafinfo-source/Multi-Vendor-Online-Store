import Link from "next/link";

/**
 * Footer — layout-spec.md section 2.6.
 * Trust badges in our own wording; payment methods as text pills rather than
 * third-party logos (we don't ship bKash/Nagad brand assets).
 */

const TRUST = [
  { title: "Secure payment", body: "Every transaction is encrypted and verified before an order is released." },
  { title: "Buyer protection", body: "Item not as described? Report it within 7 days of delivery for a refund." },
  { title: "Verified sellers", body: "Every store is reviewed and approved by our team before it can list." },
  { title: "Nationwide delivery", body: "Tracked courier delivery, with cash on delivery available countrywide." },
];

const LINKS = [
  { label: "About", href: "/about" },
  { label: "Become a Vendor", href: "/vendor/apply" },
  { label: "Terms", href: "/terms" },
  { label: "Contact", href: "/contact" },
];

const PAYMENT_METHODS = ["bKash", "Nagad", "Cash on Delivery"];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <ul className="footer__trust">
          {TRUST.map((t) => (
            <li key={t.title} className="footer__trust-item">
              <h3 className="footer__trust-title">{t.title}</h3>
              <p className="footer__trust-body">{t.body}</p>
            </li>
          ))}
        </ul>

        <div className="footer__bar">
          <nav className="footer__links" aria-label="Footer">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="footer__link">
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="footer__payments">
            <span className="footer__payments-label">We accept</span>
            {PAYMENT_METHODS.map((m) => (
              <span key={m} className="footer__payment">
                {m}
              </span>
            ))}
          </div>
        </div>

        <p className="footer__legal">
          {/* TODO(brand): replace with the registered trading name. */}
          © {new Date().getFullYear()} Your Marketplace. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
