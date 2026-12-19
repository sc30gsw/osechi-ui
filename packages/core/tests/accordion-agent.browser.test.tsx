import { createComponent, render } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

function lockedAccordion() {
  return createComponent(library.Accordion, {
    disableCollapse: true,
    get children() {
      return ["one", "two"].map((value) =>
        createComponent(library.Accordion.Item, {
          value,
          get children() {
            return [
              createComponent(library.Accordion.Control, { children: `Control ${value}` }),
              createComponent(library.Accordion.Panel, { children: `Panel ${value}` }),
            ];
          },
        }),
      );
    },
  });
}

function expanded(host: HTMLElement): string[] {
  return [...host.querySelectorAll("button[aria-expanded='true']")].map(
    (control) => control.textContent ?? "",
  );
}

test(
  "with disableCollapse, an agent that sets no open item leaves open the item a press opened, and is told its step failed",
  { tags: ["rule:restated-model-accordion-tied"] },
  async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(() => lockedAccordion(), host);
    try {
      host.querySelector<HTMLButtonElement>("button[aria-expanded]")?.click();
      await expect.poll(() => expanded(host)).toEqual(["Control one"]);
      const agent = await createAgent();
      const entry = agent.snapshot().find((each) => each.component === "accordion");
      if (entry === undefined) throw new Error("the agent's snapshot has no accordion.");
      const { ref } = entry;
      const result = await agent.act({ steps: [{ ref, action: "setValue", args: [[]] }] });
      expect({ ok: result.ok, open: expanded(host) }).toEqual({ ok: false, open: ["Control one"] });
    } finally {
      dispose();
      host.remove();
    }
  },
);
