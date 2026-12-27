export function startPendingTransitions(element: HTMLElement): void {
  getComputedStyle(element).getPropertyValue("display");
}

function runningTransitions(element: HTMLElement | undefined): Animation[] {
  if (element) startPendingTransitions(element);
  return element?.getAnimations?.().filter((animation) => animation instanceof CSSTransition) ?? [];
}

const allFinished = (animations: readonly Animation[]) =>
  Promise.allSettled(animations.map((animation) => animation.finished));

export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  const moving = runningTransitions(element);
  if (moving.length === 0) {
    report();
    return;
  }
  void allFinished(moving).then(report);
}

export function onceStill(element: HTMLElement | undefined, report: () => void): void {
  const moving = runningTransitions(element);
  if (moving.length === 0) report();
  else void allFinished(moving).then(() => onceStill(element, report));
}
