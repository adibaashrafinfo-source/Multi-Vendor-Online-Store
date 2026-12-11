"use client";

import { useState } from "react";

/**
 * Image gallery — layout-spec.md section 3, left column.
 * Main image plus a thumbnail strip below it. Client-side only because
 * selecting a thumbnail is local UI state.
 */
export default function ProductGallery({
  images,
  title,
}: {
  images: { id: string; url: string }[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="gallery">
      <div className="gallery__main">
        {current ? (
          <img src={current.url} alt={title} />
        ) : (
          <span className="gallery__placeholder" aria-hidden="true">
            No image
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="gallery__thumbs" role="group" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              className={`gallery__thumb${i === active ? " gallery__thumb--active" : ""}`}
              aria-label={`View image ${i + 1} of ${images.length}`}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
            >
              <img src={img.url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
