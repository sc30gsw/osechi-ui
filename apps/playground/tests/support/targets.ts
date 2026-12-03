type TargetRole =
  | "button"
  | "checkbox"
  | "dialog"
  | "heading"
  | "link"
  | "region"
  | "tab"
  | "tabpanel"
  | "textbox";

export type Target = { role: TargetRole; name: string } | { text: string };

const nodeNumber = "data-e2e-node";

function numberEveryElement(attribute: string): number {
  let next = 0;
  const visit = (root: Document | ShadowRoot) => {
    for (const element of root.querySelectorAll("*")) {
      element.setAttribute(attribute, String(next));
      next += 1;
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  };
  visit(document);
  return next;
}

function unnumberEveryElement(attribute: string): null {
  const visit = (root: Document | ShadowRoot) => {
    for (const element of root.querySelectorAll("*")) {
      element.removeAttribute(attribute);
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  };
  visit(document);
  return null;
}

function computedStyleOfNumbered([attribute, number, property]: string[]): string {
  const find = (root: Document | ShadowRoot): Element | null => {
    const here = root.querySelector(`[${attribute}="${number}"]`);
    if (here !== null) return here;
    for (const element of root.querySelectorAll("*")) {
      const inside = element.shadowRoot === null ? null : find(element.shadowRoot);
      if (inside !== null) return inside;
    }
    return null;
  };
  const found = find(document);
  if (found === null) {
    throw new Error(
      `no element carries ${attribute}="${number}", so the page replaced the target between finding it and reading its style.`,
    );
  }
  return getComputedStyle(found).getPropertyValue(property);
}

type Evaluates = {
  evaluate(probe: (attribute: string) => number | null, attribute: string): Promise<number | null>;
  evaluate(probe: (request: string[]) => string, request: string[]): Promise<string>;
};

type NumberedTarget = {
  waitFor(options: { state: "attached" }): Promise<unknown>;
  getAttribute(name: string): Promise<string | null>;
};

export async function styleThroughTheNumber(
  page: Evaluates,
  target: NumberedTarget,
  property: string,
): Promise<string> {
  await target.waitFor({ state: "attached" });
  await page.evaluate(numberEveryElement, nodeNumber);
  try {
    const number = await target.getAttribute(nodeNumber);
    if (number === null) throw new Error(`the target carries no ${nodeNumber}.`);
    return await page.evaluate(computedStyleOfNumbered, [nodeNumber, number, property]);
  } finally {
    await page.evaluate(unnumberEveryElement, nodeNumber);
  }
}
