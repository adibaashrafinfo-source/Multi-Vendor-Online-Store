/**
 * Star rating + review count. The count links down to the reviews section,
 * per layout-spec.md section 3 ("click scrolls to reviews section").
 */
export default function RatingSummary({
  rating,
  reviewCount,
}: {
  rating: number | null;
  reviewCount: number;
}) {
  if (reviewCount === 0 || rating === null) {
    return <p className="rating rating--none">No reviews yet</p>;
  }
  const rounded = Math.round(rating);

  return (
    <p className="rating">
      <span className="rating__stars" aria-hidden="true">
        {"★".repeat(rounded)}
        <span className="rating__stars-empty">{"★".repeat(5 - rounded)}</span>
      </span>
      <span className="rating__value">{rating.toFixed(1)}</span>
      <a href="#reviews" className="rating__link">
        {reviewCount === 1 ? "1 review" : `${reviewCount} reviews`}
      </a>
    </p>
  );
}
