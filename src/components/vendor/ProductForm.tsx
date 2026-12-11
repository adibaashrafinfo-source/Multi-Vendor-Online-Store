"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Add-product form. POSTs JSON to /api/products, which takes vendorId from
 * the session — this form never sends one.
 *
 * Images are entered as URLs: either a path already served by this site
 * (/uploads/...) or an absolute https URL. There is no upload endpoint yet
 * (TODO: POST /api/uploads writing into /public/uploads, then swap the
 * textarea for a file input).
 */

type FieldErrors = Record<string, string[] | undefined>;

export default function ProductForm({
  categories,
}: {
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});

    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const compareAt = text("compareAtPrice");
    const categoryId = text("categoryId");

    const payload = {
      title: text("title"),
      description: text("description"),
      // Number() at the boundary only; the API re-validates and hands a fixed
      // 2-decimal string to Prisma Decimal.
      price: Number(text("price")),
      ...(compareAt ? { compareAtPrice: Number(compareAt) } : {}),
      stock: Number(text("stock") || "0"),
      ...(categoryId ? { categoryId } : {}),
      images: text("images")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401 || res.status === 403) {
        setError(typeof data.error === "string" ? data.error : "Your vendor account cannot add products yet.");
        return;
      }
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save the product.");
        }
        return;
      }

      router.push("/vendor/products");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: string) => fieldErrors[name]?.[0];

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="title">
          Product title
        </label>
        <input className="portal-form__input" id="title" name="title" required minLength={3} />
        {fieldError("title") ? <p className="portal-form__hint is-error">{fieldError("title")}</p> : null}
      </div>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="description">
          Description
        </label>
        <textarea className="portal-form__input" id="description" name="description" rows={5} required minLength={10} />
        {fieldError("description") ? (
          <p className="portal-form__hint is-error">{fieldError("description")}</p>
        ) : null}
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="price">
            Price (BDT)
          </label>
          <input
            className="portal-form__input"
            id="price"
            name="price"
            type="number"
            min="1"
            step="0.01"
            required
          />
          {fieldError("price") ? <p className="portal-form__hint is-error">{fieldError("price")}</p> : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="compareAtPrice">
            Was price (optional)
          </label>
          <input className="portal-form__input" id="compareAtPrice" name="compareAtPrice" type="number" min="1" step="0.01" />
          <p className="portal-form__hint">Higher than the price — shows a deal badge and a struck-through was-price.</p>
          {fieldError("compareAtPrice") ? (
            <p className="portal-form__hint is-error">{fieldError("compareAtPrice")}</p>
          ) : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="stock">
            Stock
          </label>
          <input className="portal-form__input" id="stock" name="stock" type="number" min="0" step="1" defaultValue={0} required />
          {fieldError("stock") ? <p className="portal-form__hint is-error">{fieldError("stock")}</p> : null}
        </div>
      </div>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="categoryId">
          Category
        </label>
        <select className="portal-form__input" id="categoryId" name="categoryId" defaultValue="">
          <option value="">Uncategorised</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {fieldError("categoryId") ? <p className="portal-form__hint is-error">{fieldError("categoryId")}</p> : null}
      </div>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="images">
          Image URLs
        </label>
        <textarea
          className="portal-form__input"
          id="images"
          name="images"
          rows={4}
          required
          placeholder={"/uploads/photos/my-product-1.webp\nhttps://example.com/my-product-2.jpg"}
        />
        <p className="portal-form__hint">
          One per line, first is the main image. File upload is not built yet, so paste a path already on this site or a full
          https URL.
        </p>
        {fieldError("images") ? <p className="portal-form__hint is-error">{fieldError("images")}</p> : null}
      </div>

      <div className="portal-form__actions">
        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </button>
        <button className="btn btn--outline" type="button" onClick={() => router.push("/vendor/products")} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
