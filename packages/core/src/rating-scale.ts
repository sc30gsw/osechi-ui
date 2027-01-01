export type RatingScale = { readonly count: number; readonly fractions: number };

export function ratingScale(given: RatingScale): RatingScale {
  const fractions = Math.max(1, Math.floor(given.fractions));
  return { count: Math.max(0, Math.floor(given.count)), fractions };
}

export function roundedRating(value: number, { fractions }: RatingScale): number {
  return Math.round(value * fractions) / fractions;
}

const shownDigits = 4;

export function ratingText(rating: number): string {
  return String(Number(rating.toFixed(shownDigits)));
}

/** The rating that a text names, or `undefined` when the scale has no such rating. */
export function ratingOfText(text: string, scale: RatingScale): number | undefined {
  const asked = text.trim() === "" ? Number.NaN : Number(text);
  const rating = roundedRating(asked, scale);
  const isOnTheScale = rating >= 0 && rating <= scale.count;
  return isOnTheScale && ratingText(rating) === ratingText(asked) ? rating : undefined;
}

export function starOf(rating: number): number {
  return Math.max(1, Math.ceil(rating));
}

export function partsOf(star: number, { fractions }: RatingScale): number {
  return star === 1 ? fractions + 1 : fractions;
}

export function ratingAt(star: number, part: number, { fractions }: RatingScale): number {
  return star === 1 ? part / fractions : ((star - 1) * fractions + part + 1) / fractions;
}

export function placeOf(rating: number, { fractions }: RatingScale) {
  if (rating === 0) return { start: 0, width: 1 };
  return { start: filledShareOf(rating) - 1 / fractions, width: 1 / fractions };
}

export function filledShareOf(rating: number): number {
  return rating - starOf(rating) + 1;
}
