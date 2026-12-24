export function fromText(text: string): number {
  return new Date(text).getTime();
}

export function daysLater(date: Date, days: number): Date {
  const moved = new Date(date.getTime());
  moved.setDate(moved.getDate() + days);
  return moved;
}

export function now(): number {
  return globalThis.Date.now();
}

export function yearOf(date: Date): number {
  const { getFullYear } = date;
  return getFullYear.call(date);
}

export function elsewhere(text: string): number {
  return Date.parse(text);
}
