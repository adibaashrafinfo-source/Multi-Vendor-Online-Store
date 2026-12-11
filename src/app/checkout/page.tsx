import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCart, summariseCart } from "@/lib/cart";
import { formatTaka } from "@/lib/money";
import CheckoutForm from "@/components/cart/CheckoutForm";
import Footer from "@/components/home/Footer";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";

// Checkout — design/layout-spec.md section 5.
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  // Preview mode (no DATABASE_URL) has no accounts, so the sign-in step is
  // skipped and the form is shown disabled with a "preview only" notice.
  const session = isDemoMode ? null : await getServerSession(authOptions);

  // Order.customerId is required, so an order always belongs to an account.
  // Guests can fill a cart; they sign in at this last step and come straight back.
  if (!isDemoMode && !session?.user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/checkout")}`);
  }

  const cart = await getCart();
  const totals = summariseCart(cart);

  if (totals.groups.length === 0) {
    return (
      <>
        <main className="container cart cart--empty">
          <h1 className="cart__title">Checkout</h1>
          <p className="muted-note">Your cart is empty, so there is nothing to check out.</p>
          <Link href="/" className="btn btn--primary">
            Start shopping
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <main className="container checkout">
        <h1 className="cart__title">Checkout</h1>

        <div className="cart__layout">
          <CheckoutForm
            defaultName={session?.user?.name ?? ""}
            totalLabel={formatTaka(totals.totalMinor)}
            previewNotice={isDemoMode ? DEMO_NOTICE : undefined}
          />

          <aside className="summary">
            <h2 className="summary__title">Order summary</h2>

            {/* Items stay grouped by vendor here too, per section 5. */}
            {totals.groups.map((group) => (
              <div key={group.vendorId} className="summary__group">
                <p className="summary__group-head">Ships from: {group.storeName}</p>
                <ul className="summary__items">
                  {group.lines.map((line) => (
                    <li key={line.itemId} className="summary__item">
                      <span className="summary__item-title">
                        {line.title} <span className="summary__item-qty">× {line.quantity}</span>
                      </span>
                      <span className="summary__item-total">{formatTaka(line.lineTotalMinor)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <dl className="summary__rows">
              <div className="summary__row">
                <dt>Subtotal</dt>
                <dd>{formatTaka(totals.subtotalMinor)}</dd>
              </div>
              {totals.discountMinor > 0 && (
                <div className="summary__row summary__row--discount">
                  <dt>Discount{totals.couponCode ? ` (${totals.couponCode})` : ""}</dt>
                  <dd>−{formatTaka(totals.discountMinor)}</dd>
                </div>
              )}
              <div className="summary__row">
                <dt>Delivery fee</dt>
                <dd>{formatTaka(totals.deliveryFeeMinor)}</dd>
              </div>
              <div className="summary__row summary__row--total">
                <dt>Total</dt>
                <dd>{formatTaka(totals.totalMinor)}</dd>
              </div>
            </dl>

            <p className="summary__back">
              <Link href="/cart">Edit cart</Link>
            </p>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}
