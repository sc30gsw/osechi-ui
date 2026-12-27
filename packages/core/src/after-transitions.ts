function startPendingTransitions(element: HTMLElement): void {
  getComputedStyle(element).getPropertyValue("display");
}

export function afterAll(moving: readonly Animation[], report: () => void): void {
  if (moving.length === 0) {
    report();
    return;
  }
  void Promise.allSettled(moving.map((animation) => animation.finished)).then(report);
}

export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  if (element) startPendingTransitions(element);
  const moving =
    element?.getAnimations().filter((animation) => animation instanceof CSSTransition) ?? [];
  afterAll(moving, report);
}
