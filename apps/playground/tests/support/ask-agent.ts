import { realpathSync } from "node:fs";
import { join } from "node:path";
import type { createAgent as CreateAgent } from "../../../../packages/core/src/headless.ts";
import { repositoryRoot } from "../../../../scripts/repository-root.ts";
import type { playwrightPage } from "#/tests/support/e2e-page.ts";

const headless = `/@fs${realpathSync(join(repositoryRoot, "packages/core/dist/headless.js"))}`;

type Page = ReturnType<typeof playwrightPage>;

export function asks(page: Page, label: string, asked: string | readonly string[]) {
  return page.evaluate(
    async ([module, name, value]) => {
      const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
      const agent = await createAgent();
      const { ok } = await agent.act({
        steps: [{ ref: name, action: "setValue", args: [value] }],
      });
      const seen = agent.snapshot().find((entry) => entry.label === name);
      return { ok, value: seen?.value };
    },
    [headless, label, asked] as const,
  );
}
