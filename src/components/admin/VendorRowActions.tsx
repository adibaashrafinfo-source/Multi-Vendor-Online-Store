"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Inline Approve / Reject / Suspend plus an editable commission %, per vendor
 * row — layout-spec.md section 8. Everything goes through
 * PATCH /api/admin/vendors, which re-checks the ADMIN role server-side.
 */

type Status = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

const ACTIONS: Record<Status, { status: Status; label: string; variant: "primary" | "outline" }[]> = {
  PENDING: [
    { status: "APPROVED", label: "Approve", variant: "primary" },
    { status: "REJECTED", label: "Reject", variant: "outline" },
  ],
  APPROVED: [{ status: "SUSPENDED", label: "Suspend", variant: "outline" }],
  REJECTED: [{ status: "APPROVED", label: "Approve", variant: "primary" }],
  SUSPENDED: [{ status: "APPROVED", label: "Reinstate", variant: "primary" }],
};

export default function VendorRowActions({
  vendorId,
  status,
  commissionPct,
  defaultPct,
}: {
  vendorId: string;
  status: Status;
  /** null means "no override — use the platform default". */
  commissionPct: number | null;
  defaultPct: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pct, setPct] = useState(commissionPct === null ? "" : String(commissionPct));

  const saved = commissionPct === null ? "" : String(commissionPct);
  const dirty = pct.trim() !== saved;

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/vendors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : data.error?.fieldErrors?.commissionPct?.[0] ?? "That change could not be saved.",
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

  async function saveCommission(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = pct.trim();
    if (trimmed !== "" && !/^\d{1,3}(\.\d{1,2})?$/.test(trimmed)) {
      setError("Commission must be a number between 0 and 100.");
      return;
    }
    await send({ commissionPct: trimmed === "" ? null : Number(trimmed) });
  }

  return (
    <div className="row-actions">
      <form className="commission-edit" onSubmit={saveCommission}>
        <label className="sr-only" htmlFor={`pct-${vendorId}`}>
          Commission percent
        </label>
        <input
          className="commission-edit__input"
          id={`pct-${vendorId}`}
          value={pct}
          onChange={(e) => setPct(e.target.value)}
          placeholder={defaultPct}
          inputMode="decimal"
          disabled={busy}
          aria-describedby={`pct-hint-${vendorId}`}
        />
        <span className="commission-edit__suffix" aria-hidden="true">
          %
        </span>
        <button className="btn btn--outline btn--small" type="submit" disabled={busy || !dirty}>
          Save
        </button>
        <span className="sr-only" id={`pct-hint-${vendorId}`}>
          Leave empty to use the platform default of {defaultPct} percent
        </span>
      </form>

      <div className="row-actions__buttons">
        {ACTIONS[status].map((action) => (
          <button
            key={action.status}
            className={`btn btn--${action.variant} btn--small`}
            type="button"
            disabled={busy}
            onClick={() => send({ status: action.status })}
          >
            {action.label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="row-actions__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
