export async function watchOpening(
  find: () => HTMLElement | undefined,
  forMs = 6000,
): Promise<string> {
  const started = performance.now();
  const at = () => Math.round(performance.now() - started);
  const frames: number[] = [];
  let watching = true;
  const count = () => {
    frames.push(at());
    if (watching) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  const seen: string[] = [];
  let last = "";
  let shownAt = -1;
  while (at() < forMs && shownAt < 0) {
    const dialog = find();
    if (dialog !== undefined) {
      const style = getComputedStyle(dialog);
      const root = getComputedStyle(dialog.parentElement as HTMLElement);
      const state = JSON.stringify({
        data: dialog
          .getAttributeNames()
          .filter((name) => /^(data-(open|closed|starting|ending|hidden)|hidden|inert)/.test(name)),
        atStart: style.opacity === "0",
        shown: style.opacity === "1",
        duration: style.transitionDuration,
        property: style.transitionProperty,
        modal: ["--modal-in-opacity", "--modal-out-opacity", "--modal-enter-duration"].map((name) =>
          root.getPropertyValue(name),
        ),
        animations: dialog
          .getAnimations()
          .map((each) => [
            (each as CSSTransition).transitionProperty,
            each.playState,
            each.pending,
            Number(each.currentTime) > 0,
          ]),
      });
      if (state !== last) {
        seen.push(
          `${at()}ms, ${frames.length} frames, timeline ${Math.round(Number(document.timeline.currentTime))}: ${state}`,
        );
        last = state;
      }
      if (style.opacity === "1" && !dialog.hasAttribute("data-starting-style")) shownAt = at();
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  watching = false;
  const gaps = frames.map((ms, index) => ms - (frames[index - 1] ?? 0));
  return `shown at ${shownAt}ms after ${frames.length} frames, longest gap ${Math.max(0, ...gaps)}ms, ${document.visibilityState}\n  ${seen.join("\n  ")}`;
}
