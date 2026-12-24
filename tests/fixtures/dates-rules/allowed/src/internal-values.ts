export function fromText(text: string): number {
  return Date.parse(text);
}

export function epochOf(date: Date): number {
  return date.getTime();
}
