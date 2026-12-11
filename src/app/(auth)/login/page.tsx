"use client";

import { signIn } from "next-auth/react";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

/**
 * Sign in. Every value here comes from globals.css tokens — the page used to
 * carry inline padding/gap/colour literals.
 *
 * Honours ?callbackUrl= so the links that send people here (the vendor
 * portal notice, checkout, "Track Order") return them to where they were.
 */

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl");
  // Only ever return to a path on this site, never to an absolute URL
  // supplied in the query string.
  const safeCallback = callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      setError(
        res.error === "VENDOR_NOT_APPROVED"
          ? "Your vendor application is still pending admin approval."
          : "Invalid email or password.",
      );
      setBusy(false);
      return;
    }
    router.push(safeCallback);
    router.refresh();
  }

  return (
    <div className="auth__card">
      <h1 className="auth__title">Log in</h1>
      <p className="auth__sub">Use the email and password for your account.</p>

      <form className="portal-form" onSubmit={submit}>
        {error ? (
          <p className="portal-form__error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="email">
            Email
          </label>
          <input
            className="portal-form__input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="password">
            Password
          </label>
          <input
            className="portal-form__input"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="portal-form__actions">
          <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Log in"}
          </button>
        </div>
      </form>

      <p className="auth__alt">
        Want to sell here? <Link href="/vendor/apply">Apply for a store</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="container auth">
      <Suspense fallback={<div className="auth__card" />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
