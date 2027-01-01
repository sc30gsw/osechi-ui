import axe from "axe-core";
import { accessibilityRules } from "#/tests/support/accessibility-rules.ts";
import { wcag2AAndAATags } from "#/tests/support/browser-gates.ts";
import { colorContrastRule } from "#/tests/support/contrast-exceptions.ts";

const leftOut = "data-left-out-of-contrast";

export async function violationsIn(host: Element): Promise<axe.Result[]> {
  const marked = [host, ...host.querySelectorAll("*")].filter(
    (element) => !element.matches(colorContrastRule.selector),
  );
  for (const element of marked) element.setAttribute(leftOut, "");
  axe.configure({
    rules: [
      ...accessibilityRules.filter(({ id }) => id !== colorContrastRule.id),
      { id: colorContrastRule.id, selector: `*:not([${leftOut}])` },
    ],
  });
  try {
    const { violations } = await axe.run(host, {
      runOnly: { type: "tag", values: wcag2AAndAATags },
    });
    return violations;
  } finally {
    axe.reset();
    for (const element of marked) element.removeAttribute(leftOut);
  }
}
