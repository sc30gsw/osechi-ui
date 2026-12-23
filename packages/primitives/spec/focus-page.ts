export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export function placed<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  parent: ParentNode = document.body,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  parent.append(element);
  return element;
}

export function shadowIn(parent?: ParentNode): { host: HTMLDivElement; root: ShadowRoot } {
  const host = placed("div", parent);
  return { host, root: host.attachShadow({ mode: "open" }) };
}

export function framePage(): { frame: HTMLIFrameElement; body: HTMLElement } {
  const frame = placed("iframe");
  if (!frame.contentDocument) throw new Error("the frame has no document");
  return { frame, body: frame.contentDocument.body };
}

export function stopsFocusEvents(element: Element): void {
  for (const type of ["focusin", "focusout"]) {
    element.addEventListener(type, (event) => event.stopPropagation());
  }
}

export function withNoFocusout(run: () => void): void {
  const silence = (event: Event) => event.stopImmediatePropagation();
  window.addEventListener("focusout", silence, true);
  try {
    run();
  } finally {
    window.removeEventListener("focusout", silence, true);
  }
}
