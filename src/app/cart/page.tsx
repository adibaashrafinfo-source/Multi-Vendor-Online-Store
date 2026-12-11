import Link from "next/link";
import { getCart, summariseCart } from "@/lib/cart";
import { formatTaka } from "@/lib/money";
import CartLineControls from "@/components/cart/CartLineControls";
import CouponForm from "@/components/cart/CouponForm";
import Footer from "@/components/home/Footer";

// Cart — design/layout-spec.md section 4.
// Line items grouped by vendor under "Ships from: <Store Name>", each group
// with its own subtotal; summary is a sticky bottom bar on mobile and a
// sidebar on desktop.
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = await getCart();
  const totals = summariseCart(cart);

  if (totals.groups.length === 0) {
    return (
      <>
        <main className="container cart cart--empty">
          <h1 className="cart__title">Your cart</h1>
          <p className="muted-note">Your cart is empty.</p>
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
      <main className="container cart">
        <h1 className="cart__title">
          Your cart <span className="cart__count">({totals.itemCount} items)</span>
        </h1>

        <div className="cart__layout">
          <div className="cart__groups">
            {totals.groups.map((group) => (
              <section key={group.vendorId} className="vgroup">
                <header className="vgroup__head">
                  <h2 className="vgroup__title">
                    Ships from:{" "}
                    <Link href={`/store/${group.storeSlug}`} className="vgroup__store">
                      {group.storeName}
                    </Link>
                  </h2>
                  <span className="vgroup__subtotal">
                    Subtotal {formatTaka(group.subtotalMinor)}
                  </span>
                </header>

                <ul className="vgroup__lines">
                  {group.lines.map((line) => (
                    <li key={line.itemId} className="cartline">
                      <Link href={`/product/${line.slug}`} className="cartline__thumb">
                        {line.imageUrl ? (
                          <img src={line.imageUrl} alt="" loading="lazy" />
                        ) : (
                          <span className="cartline__thumb-empty" aria-hidden="true" />
                        )}
                      </Link>

                      <div className="cartline__body">
                        <Link href={`/product/${line.slug}`} className="cartline__title">
                          {line.title}
                        </Link>
                        {/* TODO(variants): show the chosen variant here once a
                            variant model exists (layout-spec.md section 4). */}
                        <p className="cartline__unit">
                          {formatTaka(line.unitPriceMinor)}
                          {line.compareAtMinor !== null && (
                            <del className="cartline__was">{formatTaka(line.compareAtMinor)}</del>
                          )}
                          <span className="cartline__each"> each</span>
                        </p>
                        <CartLineControls
                          productId={line.productId}
                          quantity={line.quantity}
                          stock={line.stock}
                        />
                      </div>

                      <p className="cartline__total">{formatTaka(line.lineTotalMinor)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <aside className="summary">
            <h2 className="summary__title">Order summary</h2>

            <CouponForm appliedCode={totals.couponCode} />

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
                <dt>Delivery</dt>
                <dd>
                  {totals.deliveryFeeMinor === 0
                    ? "Calculated at checkout"
                    : formatTaka(totals.deliveryFeeMinor)}
                </dd>
              </div>
              <div className="summary__row summary__row--total">
                <dt>Total</dt>
                <dd>{formatTaka(totals.totalMinor)}</dd>
              </div>
            </dl>

            <Link href="/checkout" className="btn btn--primary summary__cta">
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}
