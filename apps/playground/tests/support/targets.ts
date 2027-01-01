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

function probeTheNumbered<Result>(
  probe: (elements: Element[], values: string[]) => Result | Promise<Result>,
  [attribute, count, ...rest]: string[],
): Result | Promise<Result> {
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
    if (found === null) {
      throw new Error(
        `no element carries ${attribute}="${number}", so the page replaced the target between finding it and reading it.`,
      );
    }
    return found;
  });
  return probe(elements, rest.slice(Number(count)));
}

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

type NumberedTarget = {
  first(): { waitFor(options: { state: "attached" }): Promise<unknown> };
  count(): Promise<number>;
  getAttribute(name: string): Promise<string | null>;
};

async function waitForTheOnlyOne(target: NumberedTarget): Promise<void> {
  await target.first().waitFor({ state: "attached" });
  const count = await target.count();
  if (count > 1) throw new Error(`a target names ${count} elements. Name the one to read.`);
}

export async function evaluateThroughTheNumbers<Result extends Json>(
  page: Browser,
  targets: readonly NumberedTarget[],
  probe: (elements: Element[], values: string[]) => Result | Promise<Result>,
  values: readonly string[] = [],
): Promise<Result> {
  await Promise.all(targets.map(waitForTheOnlyOne));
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

async function settledStylesOf([element]: Element[], properties: string[]): Promise<string[]> {
  await Promise.allSettled(
    element
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.finished),
  );
  const style = getComputedStyle(element);
  return properties.map((property) => style.getPropertyValue(property));
}

export async function stylesThroughTheNumber(
  page: Browser,
  target: NumberedTarget,
  properties: readonly string[],
): Promise<string[]> {
  return await evaluateThroughTheNumbers(page, [target], settledStylesOf, properties);
}

export async function styleThroughTheNumber(
  page: Browser,
  target: NumberedTarget,
  property: string,
): Promise<string> {
  const [value = ""] = await stylesThroughTheNumber(page, target, [property]);
  return value;
}
