"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Checkout form — layout-spec.md section 5.
 * Step 1 shipping address, step 2 payment method radio cards, then a sticky
 * Place Order button. Posts to /api/checkout, which reads the line items from
 * the cart and the buyer from the session — never from this payload.
 */

const METHODS = [
  { value: "BKASH", label: "bKash", hint: "Pay from your bKash wallet. We verify the transaction before dispatch." },
  { value: "NAGAD", label: "Nagad", hint: "Pay from your Nagad wallet. We verify the transaction before dispatch." },
  { value: "COD", label: "Cash on Delivery", hint: "Pay the courier in cash when your order arrives." },
] as const;

export default function CheckoutForm({
  defaultName,
  totalLabel,
  previewNotice,
}: {
  defaultName: string;
  totalLabel: string;
  /** Set in preview mode (no database): orders can't be placed, so the button is disabled. */
  previewNotice?: string;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<string>("COD");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (previewNotice) {
      setError(previewNotice);
      return;
    }
    setBusy(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const payload = {
      paymentMethod: method,
      shippingName: String(form.get("shippingName") ?? ""),
      shippingPhone: String(form.get("shippingPhone") ?? ""),
      shippingAddress: String(form.get("shippingAddress") ?? ""),
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent("/checkout")}`);
        return;
      }
      if (!res.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "Could not place the order. Please check your details."
        );
        return;
      }
      router.push(`/checkout/confirmation?order=${encodeURIComponent(data.orderId)}`);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="checkout__form" onSubmit={submit}>
      <section className="checkout__step">
        <h2 className="checkout__step-title">
          <span className="checkout__step-num">1</span> Shipping address
        </h2>

        <div className="field">
          <label htmlFor="shippingName">Full name</label>
          <input id="shippingName" name="shippingName" defaultValue={defaultName} required minLength={2} />
        </div>

        <div className="field">
          <label htmlFor="shippingPhone">Phone number</label>
          <input
            id="shippingPhone"
            name="shippingPhone"
            type="tel"
            required
            minLength={6}
            placeholder="01XXXXXXXXX"
          />
        </div>

        <div className="field">
          <label htmlFor="shippingAddress">Full address</label>
          <textarea
            id="shippingAddress"
            name="shippingAddress"
            required
            minLength={5}
            rows={3}
            placeholder="House, road, area, district"
          />
        </div>
        {/* TODO(addresses): layout-spec.md section 5 mentions saved addresses
            for logged-in users. There is no Address model in the schema yet. */}
      </section>

      <section className="checkout__step">
        <h2 className="checkout__step-title">
          <span className="checkout__step-num">2</span> Payment method
        </h2>

        <div className="paymethods" role="radiogroup" aria-label="Payment method">
          {METHODS.map((m) => (
            <label
              key={m.value}
              className={`paymethod${method === m.value ? " paymethod--active" : ""}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={method === m.value}
                onChange={() => setMethod(m.value)}
              />
              <span className="paymethod__body">
                <span className="paymethod__label">{m.label}</span>
                <span className="paymethod__hint">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {method !== "COD" && (
          <p className="checkout__note">
            {/* Matches CLAUDE.md: bKash/Nagad stay manual-verification until
                merchant credentials exist. */}
            Your order is placed now and marked pending verification. We confirm
            the payment manually before dispatch.
          </p>
        )}
      </section>

      {previewNotice && <p className="checkout__note">{previewNotice}</p>}

      {error && !previewNotice && (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      )}

      <div className="checkout__submit">
        <button type="submit" className="btn btn--primary checkout__place" disabled={busy || !!previewNotice}>
          {previewNotice
            ? `Preview only · ${totalLabel}`
            : busy
              ? "Placing order…"
              : `Place Order · ${totalLabel}`}
        </button>
      </div>
    </form>
  );
}
