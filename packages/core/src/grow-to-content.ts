export function growToContent(panel: HTMLElement | undefined, variable: `--${string}`): void {
  if (!panel?.hasAttribute("data-starting-style")) return;
  panel.style.setProperty(variable, `${panel.scrollHeight}px`);
}
