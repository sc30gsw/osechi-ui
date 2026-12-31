export function startPendingTransitions(element: HTMLElement): void {
  getComputedStyle(element).getPropertyValue("display");
}

export function transitionsOf(
  element: HTMLElement | undefined,
  properties?: readonly string[],
): CSSTransition[] {
  if (element === undefined) return [];
  startPendingTransitions(element);
  const animations = element.getAnimations?.() ?? [];
  return animations.filter(
    (animation): animation is CSSTransition =>
      "transitionProperty" in animation &&
      (properties?.includes(String(animation.transitionProperty)) ?? true),
  );
}

const allFinished = (animations: readonly Animation[]) =>
  Promise.allSettled(animations.map((animation) => animation.finished));

export function afterAll(moving: readonly Animation[], report: () => void): void {
  if (moving.length === 0) report();
  else void allFinished(moving).then(report);
}

export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  afterAll(transitionsOf(element), report);
}

export function onceStill(element: HTMLElement | undefined, report: () => void): void {
  const moving = transitionsOf(element);
  if (moving.length === 0) report();
  else void allFinished(moving).then(() => onceStill(element, report));
}
