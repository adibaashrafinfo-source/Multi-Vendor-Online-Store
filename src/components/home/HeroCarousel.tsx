"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/**
 * Hero banner carousel — layout-spec.md section 2.1 (3–5 slides, auto-rotate).
 *
 * TODO(content): slides are placeholders. There is no Banner model in
 * prisma/schema.prisma yet, so copy and links live here for now. When banners
 * become editable, add the model and pass slides in as a prop instead.
 *
 * Tone note: slides lean on black/charcoal/tint surfaces, never a full-bleed
 * orange fill — layout-spec.md's "Color usage rule" keeps orange as accent.
 */

type Slide = {
  id: string;
  eyebrow: string;
  headline: string;
  body: string;
  ctaLabel: string;
  href: string;
  tone: "dark" | "charcoal" | "tint";
};

const SLIDES: Slide[] = [
  {
    id: "new-season",
    eyebrow: "New season",
    headline: "Thousands of deals, one cart",
    body: "Buy from hundreds of independent sellers and check out just once.",
    ctaLabel: "Shop the deals",
    href: "#main-grid",
    tone: "dark",
  },
  {
    id: "flash",
    eyebrow: "Today only",
    headline: "Flash deals refreshed daily",
    body: "Limited stock at reduced prices — when the timer ends, the price goes back.",
    ctaLabel: "See flash deals",
    href: "#flash-deals",
    tone: "charcoal",
  },
  {
    id: "cod",
    eyebrow: "Pay your way",
    headline: "bKash, Nagad or cash on delivery",
    body: "Pay when it suits you. Every order is covered by our buyer protection.",
    ctaLabel: "How it works",
    href: "/about",
    tone: "tint",
  },
  {
    id: "vendor",
    eyebrow: "For sellers",
    headline: "Open your store this week",
    body: "List your products, reach new customers and get paid on a clear schedule.",
    ctaLabel: "Start selling",
    href: "/vendor/apply",
    tone: "dark",
  },
];

const ROTATE_MS = 6000;

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((next: number) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [paused]);

  // Respect users who have asked for reduced motion: stop auto-rotation.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setPaused(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const slide = SLIDES[index];

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={`hero__slide hero__slide--${slide.tone}`}>
        <p className="hero__eyebrow">{slide.eyebrow}</p>
        <h2 className="hero__headline">{slide.headline}</h2>
        <p className="hero__body">{slide.body}</p>
        <Link href={slide.href} className="btn btn--primary">
          {slide.ctaLabel}
        </Link>
      </div>

      <button
        type="button"
        className="hero__arrow hero__arrow--prev"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
      >
        ‹
      </button>
      <button
        type="button"
        className="hero__arrow hero__arrow--next"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
      >
        ›
      </button>

      <div className="hero__dots" role="tablist" aria-label="Choose slide">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={s.headline}
            className={`hero__dot${i === index ? " hero__dot--active" : ""}`}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}
