export function inputOf(root: Element): HTMLInputElement {
  const input = root.querySelector<HTMLInputElement>('input[role="switch"]');
  if (input === null) throw new Error("The root holds no switch.");
  return input;
}

export const trackOf = (root: Element) => inputOf(root).nextElementSibling as HTMLElement;

export const thumbOf = (root: Element) => trackOf(root).firstElementChild as HTMLElement;

export function distanceFromTheStart(root: Element): number {
  const [track, thumb] = [trackOf(root), thumbOf(root)].map((part) => part.getBoundingClientRect());
  return getComputedStyle(trackOf(root)).direction === "rtl"
    ? track.right - thumb.right
    : thumb.left - track.left;
}
