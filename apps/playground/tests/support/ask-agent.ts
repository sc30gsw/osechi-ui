import { realpathSync } from "node:fs";
import { join } from "node:path";
import type { createAgent as CreateAgent } from "../../../../packages/core/src/headless.ts";
import { repositoryRoot } from "../../../../scripts/repository-root.ts";
import type { playwrightPage } from "#/tests/support/e2e-page.ts";

const headless = `/@fs${realpathSync(join(repositoryRoot, "packages/core/dist/headless.js"))}`;

type Page = ReturnType<typeof playwrightPage>;

export function asks(page: Page, label: string, asked: number | string | readonly string[]) {
  return acts(page, label, "setValue", [asked]);
}

export function asksToClear(page: Page, label: string) {
  return acts(page, label, "clear");
}

export function asksToCheck(page: Page, label: string, checked: boolean) {
  return acts(page, label, "setChecked", [checked]);
}

export async function asksToPress(page: Page, label: string) {
  return (await acts(page, label, "press")).ok;
}

function acts(
  page: Page,
  label: string,
  asked: "setValue" | "setChecked" | "clear" | "press",
  given?: readonly unknown[],
) {
  return page.evaluate(
    async ([module, name, action, args]) => {
      const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
      const agent = await createAgent();
      const { ok } = await agent.act({
        steps: [{ ref: name, action, ...(args && { args: [...args] }) }],
      });
      const fields = agent.snapshot().filter(({ component }) => component !== "popover");
      const seen =
        fields.find((entry) => entry.label === name) ??
        fields.find((entry) => entry.label?.startsWith(`${name} `));
      return { ok, value: seen?.value, checked: seen?.checked };
    },
    [headless, label, asked, given] as const,
  );
}
