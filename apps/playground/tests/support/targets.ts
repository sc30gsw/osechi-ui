import type { Browser } from "@e2e-dev/web";

type TargetRole =
  | "button"
  | "checkbox"
  | "dialog"
  | "heading"
  | "link"
  | "list"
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

async function computedStyleOfNumbered([attribute, number, property]: string[]): Promise<string> {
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
  await Promise.allSettled(
    found
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.finished),
  );
  return getComputedStyle(found).getPropertyValue(property);
}

type Evaluates = {
  evaluate(probe: (attribute: string) => number | null, attribute: string): Promise<number | null>;
  evaluate<Result>(probe: (request: string[]) => Result, request: string[]): Promise<Result>;
};

type NumberedTarget = {
  waitFor(options: { state: "attached" }): Promise<unknown>;
  getAttribute(name: string): Promise<string | null>;
};

export async function evaluateThroughTheNumber<Result>(
  page: Evaluates,
  target: NumberedTarget,
  probe: (request: string[]) => Result,
  values: readonly string[] = [],
): Promise<Result> {
  await target.waitFor({ state: "attached" });
  await page.evaluate(numberEveryElement, nodeNumber);
  try {
    const number = await target.getAttribute(nodeNumber);
    if (number === null) throw new Error(`the target carries no ${nodeNumber}.`);
    return await page.evaluate(probe, [nodeNumber, number, ...values]);
  } finally {
    await page.evaluate(unnumberEveryElement, nodeNumber);
  }
}

function probeTheNumbered<Result>(
  probe: (elements: Element[], values: string[]) => Result,
  [attribute, count, ...rest]: string[],
): Result {
  const find = (root: Document | ShadowRoot, number: string): Element | null => {
    const here = root.querySelector(`[${attribute}="${number}"]`);
    if (here !== null) return here;
    for (const element of root.querySelectorAll("*")) {
      const inside = element.shadowRoot === null ? null : find(element.shadowRoot, number);
      if (inside !== null) return inside;
    }
    return null;
  };
  const elements = rest.slice(0, Number(count)).map((number) => {
    const found = find(document, number);
    if (found === null) throw new Error(`no element carries ${attribute}="${number}".`);
    return found;
  });
  return probe(elements, rest.slice(Number(count)));
}

type Json = Awaited<ReturnType<Browser["evaluate"]>>;

export async function evaluateThroughTheNumbers<Result extends Json>(
  page: Browser,
  targets: readonly NumberedTarget[],
  probe: (elements: Element[], values: string[]) => Result,
  values: readonly string[] = [],
): Promise<Result> {
  await Promise.all(targets.map((target) => target.waitFor({ state: "attached" })));
  await page.evaluate(numberEveryElement, nodeNumber);
  try {
    const numbers: string[] = [];
    for (const target of targets) {
      const number = await target.getAttribute(nodeNumber);
      if (number === null) throw new Error(`a target carries no ${nodeNumber}.`);
      numbers.push(number);
    }
    return await page.evaluate<Result, string[]>(
      `(request) => (${probeTheNumbered.toString()})(${probe.toString()}, request)`,
      [nodeNumber, String(numbers.length), ...numbers, ...values],
    );
  } finally {
    await page.evaluate(unnumberEveryElement, nodeNumber);
  }
}

export async function styleThroughTheNumber(
  page: Evaluates,
  target: NumberedTarget,
  property: string,
): Promise<string> {
  return await evaluateThroughTheNumber(page, target, computedStyleOfNumbered, [property]);
}
