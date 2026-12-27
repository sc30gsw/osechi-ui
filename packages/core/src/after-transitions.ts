export function transitionsOf(
  element: HTMLElement | undefined,
  properties?: readonly string[],
): CSSTransition[] {
  if (element === undefined) return [];
  getComputedStyle(element).getPropertyValue("display");
  return element
    .getAnimations()
    .filter(
      (animation): animation is CSSTransition =>
        "transitionProperty" in animation &&
        (properties?.includes(String(animation.transitionProperty)) ?? true),
    );
}

export function afterAll(moving: readonly Animation[], report: () => void): void {
  if (moving.length === 0) {
    report();
    return;
  }
  void Promise.allSettled(moving.map((animation) => animation.finished)).then(report);
}

export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  afterAll(transitionsOf(element), report);
}
