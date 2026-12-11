"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Payout actions — layout-spec.md section 8 / CLAUDE.md payout rules.
 *
 * "Create payout" batches a vendor's delivered, un-paid-out OrderItems
 * (POST /api/admin/payouts). "Mark paid" records the transaction reference
 * (PATCH) — that reference is the audit trail, so the API requires it.
 */

const METHODS = ["bKash", "Nagad", "Bank transfer"] as const;

function useAdminPost() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(method: "POST" | "PATCH", payload: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/payouts", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : (data.error?.fieldErrors?.reference?.[0] ?? "That action could not be completed."),
        );
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, send };
}

export function CreatePayoutButton({ vendorId, amountLabel }: { vendorId: string; amountLabel: string }) {
  const { busy, error, send } = useAdminPost();

  return (
    <div className="row-actions">
      <button
        className="btn btn--primary btn--small"
        type="button"
        disabled={busy}
        onClick={() => send("POST", { vendorId })}
      >
        {busy ? "Creating…" : `Create payout (${amountLabel})`}
      </button>
      {error ? (
        <p className="row-actions__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function MarkPaidForm({ payoutId }: { payoutId: string }) {
  const { busy, error, setError, send } = useAdminPost();
  const [reference, setReference] = useState("");
  const [method, setMethod] = useState<string>(METHODS[0]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = reference.trim();
    if (trimmed.length < 3) {
      // The API enforces this too; checking here saves a round trip.
      setError("Enter the transaction reference from bKash, Nagad or the bank.");
      return;
    }
    const ok = await send("PATCH", { payoutId, reference: trimmed, method });
    if (ok) setReference("");
  }

  return (
    <form className="mark-paid" onSubmit={submit}>
      <label className="sr-only" htmlFor={`ref-${payoutId}`}>
        Transaction reference
      </label>
      <input
        className="mark-paid__input"
        id={`ref-${payoutId}`}
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Transaction reference"
        disabled={busy}
      />
      <label className="sr-only" htmlFor={`method-${payoutId}`}>
        Payment method
      </label>
      <select
        className="mark-paid__select"
        id={`method-${payoutId}`}
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        disabled={busy}
      >
        {METHODS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <button className="btn btn--primary btn--small" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Mark paid"}
      </button>
      {error ? (
        <p className="row-actions__error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
