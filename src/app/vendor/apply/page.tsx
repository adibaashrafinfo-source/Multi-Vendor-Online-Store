"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Vendor self-signup -> POST /api/vendor/apply -> Vendor.status PENDING until
 * an admin approves it from /admin/vendors.
 *
 * Public: src/middleware.ts deliberately excludes this path, otherwise nobody
 * could ever apply. Styling comes from the shared auth/form tokens.
 */

type FieldErrors = Record<string, string[] | undefined>;

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name", required: true, hint: "" },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true, hint: "" },
  {
    name: "password",
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    required: true,
    hint: "At least 8 characters.",
  },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", required: true, hint: "" },
  { name: "storeName", label: "Store name", type: "text", autoComplete: "organization", required: true, hint: "Shown to shoppers on every one of your products." },
  {
    name: "nid",
    label: "NID / trade licence no.",
    type: "text",
    autoComplete: "off",
    required: false,
    hint: "Optional, but it speeds up approval.",
  },
] as const;

export default function VendorApplyPage() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});

    const data = new FormData(e.currentTarget);
    const payload = Object.fromEntries(
      FIELDS.map((f) => [f.name, String(data.get(f.name) ?? "").trim()]).filter(([, v]) => v !== ""),
    );

    try {
      const res = await fetch("/api/vendor/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        // The API answers with either a plain string or a zod flatten().
        if (body.error && typeof body.error === "object" && body.error.fieldErrors) {
          setFieldErrors(body.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof body.error === "string" ? body.error : "Your application could not be submitted.");
        }
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="container auth">
        <div className="auth__card">
          <h1 className="auth__title">Application received</h1>
          <p className="auth__sub">
            An admin will review your store and approve it, usually within a working day. You will be able to log in to the
            vendor portal as soon as it is approved.
          </p>
          <Link className="btn btn--primary auth__submit" href="/">
            Back to shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container auth">
      <div className="auth__card">
        <h1 className="auth__title">Sell on our platform</h1>
        <p className="auth__sub">
          Tell us about your store. Listings go live once an admin approves your application.
        </p>

        <form className="portal-form" onSubmit={submit} noValidate>
          {error ? (
            <p className="portal-form__error" role="alert">
              {error}
            </p>
          ) : null}

          {FIELDS.map((field) => (
            <div className="portal-form__field" key={field.name}>
              <label className="portal-form__label" htmlFor={field.name}>
                {field.label}
                {field.required ? "" : " (optional)"}
              </label>
              <input
                className="portal-form__input"
                id={field.name}
                name={field.name}
                type={field.type}
                autoComplete={field.autoComplete}
                required={field.required}
              />
              {fieldErrors[field.name]?.[0] ? (
                <p className="portal-form__hint is-error">{fieldErrors[field.name]?.[0]}</p>
              ) : field.hint ? (
                <p className="portal-form__hint">{field.hint}</p>
              ) : null}
            </div>
          ))}

          <div className="portal-form__actions">
            <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Apply"}
            </button>
          </div>
        </form>

        <p className="auth__alt">
          Already have a store? <Link href="/login?callbackUrl=%2Fvendor%2Fdashboard">Log in</Link>
        </p>
      </div>
    </main>
  );
}
