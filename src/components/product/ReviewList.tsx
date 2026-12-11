export type ReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  customerName: string;
};

/**
 * Reviews list — layout-spec.md section 3.
 *
 * TODO(schema): the spec asks for review photo thumbnails, but Review has no
 * image relation in prisma/schema.prisma. Add a ReviewImage table (mirroring
 * ProductImage) and render a thumbnail strip per review here.
 */
export default function ReviewList({ reviews }: { reviews: ReviewItem[] }) {
  if (reviews.length === 0) {
    return <p className="muted-note">No reviews yet. Be the first to review this product.</p>;
  }

  return (
    <ul className="reviews">
      {reviews.map((r) => (
        <li key={r.id} className="review">
          <div className="review__head">
            <span className="review__stars" aria-hidden="true">
              {"★".repeat(r.rating)}
              <span className="review__stars-empty">{"★".repeat(5 - r.rating)}</span>
            </span>
            <span className="sr-only">{r.rating} out of 5</span>
            <span className="review__author">{r.customerName}</span>
            <span className="review__date">{r.createdAt}</span>
          </div>
          {r.comment && <p className="review__comment">{r.comment}</p>}
        </li>
      ))}
    </ul>
  );
}
