/**
 * Money helpers.
 *
 * CLAUDE.md: Decimal in the DB, Number(...) at the read boundary, never float
 * math on money. Everything between those two points is done here in integer
 * minor units (poisha), so repeated adds and percentage splits cannot drift.
 */

/** Decimal | string | number -> integer minor units. */
export function toMinor(value: unknown): number {
  return Math.round(Number(value) * 100);
}

/** Integer minor units -> a Number safe to hand to Prisma Decimal / display. */
export function fromMinor(minor: number): number {
  return minor / 100;
}

/** Format for display, e.g. 1450 -> "৳1450". */
export function formatTaka(minor: number): string {
  return `৳${(minor / 100).toFixed(minor % 100 === 0 ? 0 : 2)}`;
}
