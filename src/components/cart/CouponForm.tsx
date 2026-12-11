"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Coupon code input — layout-spec.md section 4.
 * Applies to the cart itself (not just this page), so the code survives the
 * trip to checkout. Validation happens server-side; this only reports it.
 */
export default function CouponForm({ appliedCode }: { appliedCode: string | null }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();

  const working = busy || pending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cart/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Could not apply that code.");
        return;
      }
      setCode("");
      startTransition(() => router.refresh());
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await fetch("/api/cart/coupon", { method: "DELETE" });
      startTransition(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  if (appliedCode) {
    return (
      <div className="coupon coupon--applied">
        <span className="coupon__tag">{appliedCode}</span>
        <span className="coupon__ok">applied</span>
        <button type="button" className="btn btn--text" onClick={remove} disabled={working}>
          Remove
        </button>
      </div>
    );
  }

  return (
    <form className="coupon" onSubmit={submit}>
      <label htmlFor="coupon-code" className="coupon__label">
        Coupon code
      </label>
      <div className="coupon__row">
        <input
          id="coupon-code"
          className="coupon__input"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter code"
          autoComplete="off"
          disabled={working}
        />
        <button type="submit" className="btn btn--outline" disabled={working || !code.trim()}>
          Apply
        </button>
      </div>
      {error && (
        <p className="coupon__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
