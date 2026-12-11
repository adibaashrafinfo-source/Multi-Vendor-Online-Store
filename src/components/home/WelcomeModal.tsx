"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Optional gamified entrance modal — layout-spec.md section 2, closing note.
 * One time per browser session, dismissible, mounted on the homepage only so
 * it can never sit in front of cart or checkout.
 *
 * TODO(coupon): there is no Coupon model in prisma/schema.prisma, so the code
 * below is a placeholder and is not redeemable at checkout yet. Add the model
 * (code, percent, expiry, usage cap) before advertising this for real.
 */

const SESSION_KEY = "welcome-offer-seen";
const PLACEHOLDER_CODE = "WELCOME10";

export default function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      return; // storage blocked (private mode) — don't nag on every render
    }
    const id = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(id);
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  // Escape to close + focus the close button when it opens.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal__backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        ref={dialogRef}
      >
        <button
          type="button"
          className="modal__close"
          onClick={dismiss}
          aria-label="Close offer"
          ref={closeRef}
        >
          ×
        </button>

        <p className="modal__eyebrow">Welcome gift</p>
        <h2 className="modal__title" id="welcome-title">
          {revealed ? "Here is your code" : "Open your welcome offer"}
        </h2>

        {!revealed ? (
          <>
            <p className="modal__body">
              A discount on your first order is waiting behind this envelope.
            </p>
            <button
              type="button"
              className="btn btn--primary modal__cta"
              onClick={() => setRevealed(true)}
            >
              Reveal my offer
            </button>
          </>
        ) : (
          <>
            <p className="modal__body">
              Enter this at checkout to take 10% off your first order.
            </p>
            <p className="modal__code">{PLACEHOLDER_CODE}</p>
            <button
              type="button"
              className="btn btn--primary modal__cta"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(PLACEHOLDER_CODE);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "Copied" : "Copy code"}
            </button>
          </>
        )}

        <button type="button" className="btn btn--text modal__dismiss" onClick={dismiss}>
          No thanks
        </button>
      </div>
    </div>
  );
}
