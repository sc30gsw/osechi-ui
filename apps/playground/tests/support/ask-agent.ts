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

export function answerTo(page: Page, label: string, value: string) {
  return page.evaluate(
    async ([module, ref, asked]) => {
      const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
      const agent = await createAgent();
      const { ok, values } = await agent.act({
        steps: [{ ref, action: "setValue", args: [asked] }],
      });
      const errors = agent
        .snapshot()
        .filter((entry) => entry.component === "field" && entry.offPage !== true)
        .flatMap((entry) => entry.errors ?? []);
      return { ok, told: Object.values(values), errors };
    },
    [headless, label, value] as const,
  );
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
      const seen = agent
        .snapshot()
        .find((entry) => entry.label === name && entry.component !== "popover");
      return { ok, value: seen?.value, checked: seen?.checked };
    },
    [headless, label, asked, given] as const,
  );
}
