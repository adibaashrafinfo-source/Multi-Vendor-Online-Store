import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toMinor, formatTaka } from "@/lib/money";
import Footer from "@/components/home/Footer";
import { isDemoMode } from "@/lib/demo";

// Order confirmation — design/layout-spec.md section 6.
export const dynamic = "force-dynamic";

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: { order?: string };
}) {
  // Preview mode places no orders, so there is never one to confirm.
  if (isDemoMode) notFound();

  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const orderId = searchParams.order;
  if (!orderId) notFound();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { vendor: { select: { storeName: true } } } } },
  });

  // An order is only ever visible to the account that placed it.
  const customerId = (session.user as { id?: string }).id;
  if (!order || order.customerId !== customerId) notFound();

  const vendorCount = new Set(order.items.map((i) => i.vendorId)).size;

  return (
    <>
      <main className="container confirm">
        <div className="confirm__badge" aria-hidden="true">✓</div>
        <h1 className="confirm__title">Thank you — your order is placed</h1>
        <p className="confirm__sub">
          We have emailed a copy to you. Your order number is{" "}
          <strong className="confirm__order-no">{order.id}</strong>.
        </p>

        <dl className="confirm__facts">
          <div className="confirm__fact">
            <dt>Total</dt>
            <dd>{formatTaka(toMinor(order.total))}</dd>
          </div>
          <div className="confirm__fact">
            <dt>Payment</dt>
            <dd>
              {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
              <span className="confirm__pending"> · pending verification</span>
            </dd>
          </div>
          <div className="confirm__fact">
            <dt>Estimated delivery</dt>
            <dd>3–5 days</dd>
          </div>
          <div className="confirm__fact">
            <dt>Shipping to</dt>
            <dd>
              {order.shippingName}, {order.shippingPhone}
            </dd>
          </div>
        </dl>

        <p className="muted-note">
          {vendorCount === 1
            ? "Your items ship from one seller."
            : `Your items ship separately from ${vendorCount} sellers.`}
        </p>

        <div className="confirm__actions">
          {/* TODO(tracking): /orders is built in a later prompt (section 6). */}
          <Link href="/orders" className="btn btn--outline">
            Track Order
          </Link>
          <Link href="/" className="btn btn--primary">
            Continue shopping
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
