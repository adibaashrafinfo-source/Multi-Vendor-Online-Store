"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Quantity stepper + Add to Cart / Buy Now — layout-spec.md section 3.
 * "Add to Cart" is outline, "Buy Now" is filled, side by side.
 *
 * Both post to /api/cart (Prompt 4). Add to Cart stays on the page and
 * refreshes so the header badge updates; Buy Now continues to checkout.
 */
export default function BuyPanel({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const inStock = stock > 0;
  const max = Math.max(1, stock);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const clamp = (n: number) => Math.min(max, Math.max(1, n));
  const working = busy || pending;

  async function post(): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: qty }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not add to cart.");
        return false;
      }
      return true;
    } catch {
      setError("Could not reach the server.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addToCart() {
    if (!(await post())) return;
    setAdded(true);
    // Refresh so the header cart badge picks up the new count.
    startTransition(() => router.refresh());
  }

  async function buyNow() {
    if (!(await post())) return;
    router.push("/checkout");
  }

  return (
    <div className="buypanel">
      <div className="buypanel__qty">
        <span className="buypanel__qty-label" id="qty-label">
          Quantity
        </span>
        <div className="stepper" role="group" aria-labelledby="qty-label">
          <button
            type="button"
            className="stepper__btn"
            onClick={() => setQty((q) => clamp(q - 1))}
            disabled={!inStock || qty <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <input
            className="stepper__input"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={qty}
            disabled={!inStock}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (!Number.isNaN(n)) setQty(clamp(n));
            }}
            aria-label="Quantity"
          />
          <button
            type="button"
            className="stepper__btn"
            onClick={() => setQty((q) => clamp(q + 1))}
            disabled={!inStock || qty >= max}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        {inStock ? (
          <span className="buypanel__stock">{stock} in stock</span>
        ) : (
          <span className="buypanel__stock buypanel__stock--out">Out of stock</span>
        )}
      </div>

      <div className="buypanel__actions">
        <button
          type="button"
          className="btn btn--outline"
          onClick={addToCart}
          disabled={!inStock || working}
        >
          {added && !working ? "Added ✓" : "Add to Cart"}
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={buyNow}
          disabled={!inStock || working}
        >
          Buy Now
        </button>
      </div>

      {error && (
        <p className="buypanel__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
