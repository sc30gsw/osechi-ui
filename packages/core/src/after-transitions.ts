export function startPendingTransitions(element: HTMLElement): void {
  getComputedStyle(element).getPropertyValue("display");
}

function runningTransitions(element: HTMLElement | undefined): Animation[] {
  if (element) startPendingTransitions(element);
  return element?.getAnimations?.().filter((animation) => animation instanceof CSSTransition) ?? [];
}

export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  const moving = runningTransitions(element);
  if (moving.length === 0) {
    report();
    return;
  }
  void Promise.allSettled(moving.map((animation) => animation.finished)).then(report);
}

export function onceStill(element: HTMLElement | undefined, report: () => void): void {
  if (runningTransitions(element).length === 0) report();
  else afterTransitions(element, () => onceStill(element, report));
}
