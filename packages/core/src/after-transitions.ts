export function afterTransitions(element: HTMLElement | undefined, report: () => void): void {
  if (element) getComputedStyle(element).getPropertyValue("opacity");
  const moving =
    element
      ?.getAnimations({ subtree: true })
      .filter((animation) => "transitionProperty" in animation) ?? [];
  if (moving.length === 0) {
    report();
    return;
  }
  void Promise.allSettled(moving.map((animation) => animation.finished)).then(report);
}
