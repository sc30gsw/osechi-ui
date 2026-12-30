import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { createTagsInput, TagsInput } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/tags-input/TagsInput.tla.ts");
const where = "the tags input replay";

const heldIn = (held: TlaValue) => {
  const written = stringIn(held, where);
  return written === "none" ? [] : written.split("");
};

const wait = () => new Promise<void>((done) => queueMicrotask(done));

const textIn = (typed: TlaValue) => (typed === "none" ? "" : stringIn(typed, where));

function mountedIn(start: Vars) {
  const [value, setValue] = createSignal<readonly string[]>(heldIn(start.held));
  let told = "";
  const store = createTagsInput({
    value,
    maxTags: 2,
    allowDuplicates: booleanIn(start.allows, where),
    isValidTag: (tag) => !tag.includes("?"),
    onChange: (next) => {
      if (booleanIn(start.takes, where)) setValue(next);
    },
    onSearchChange: (text) => {
      told = text;
    },
  });
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <TagsInput
        clearable
        openOnFocus={false}
        acceptValueOnBlur={booleanIn(start.accepts, where)}
        comboboxProps={{ transitionProps: { duration: 0 } }}
        data={["a", "b", { value: "none", label: "none", disabled: true }]}
        filter={({ options }) => options}
        store={store}
      />
    ),
    host,
  );
  flush();
  const field = host.querySelector('[role="combobox"]') as HTMLInputElement;
  const send = (key: string) =>
    field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const edit = (text: string) => {
    field.value = text;
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  };
  const steps: Readonly<Record<string, (given: TlaValue) => void>> = {
    type: (word) => edit(stringIn(word, where)),
    endTheTag: () => edit(`${field.value},`),
    mendTheLast: () => edit(field.value.replace("?,?", "?,b")),
    enter: () => send("Enter"),
    pasteOverTheText: (text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", stringIn(text, where));
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: clipboardData });
      field.select();
      field.dispatchEvent(event);
    },
    choose: (option) =>
      [...document.querySelectorAll<HTMLElement>('[role="option"]')]
        .find(({ textContent }) => textContent === stringIn(option, where))
        ?.click(),
    erase: () => send("Backspace"),
    removeTheFirst: () => host.querySelector<HTMLElement>('[aria-label^="Remove "]')?.click(),
    press: () => field.click(),
    escape: () => send("Escape"),
    leave: () => field.blur(),
    clear: () => host.querySelector<HTMLElement>(".osechi-InputClearButton-root")?.click(),
    write: (next) => setValue(heldIn(next)),
  };
  return {
    take: async ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`${where} knows no step ${action}.`);
      field.focus();
      step(parameters[0] ?? "");
      flush();
      await wait();
      return {
        opened: field.getAttribute("aria-expanded") === "true",
        pills: [...host.querySelectorAll(".osechi-TagsInput-pill")].map(
          ({ textContent }) => textContent,
        ),
        sends: host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
        shows: field.value,
        told,
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const settingsOf = ({ allows, accepts, takes }: Vars) =>
  `allowDuplicates ${booleanIn(allows, where)}, acceptValueOnBlur ${booleanIn(accepts, where)} and an app that ${booleanIn(takes, where) ? "takes" : "refuses"} each change`;

for (const start of graph.initial) {
  test(
    `a TagsInput takes every step of its model with ${settingsOf(start.vars)}: its pills, what it sends, shows and tells, and whether it is open`,
    { tags: ["rule:restated-model-tags-input-tied"], timeout: 60_000 },
    async () => {
      using tagsInput = mountedIn(start.vars);
      const trail: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        trail.push(edge.label);
        const { opened, held, typed } = varsOf(graph, edge.to);
        expect(await tagsInput.take(edge), trail.slice(-12).join(", ")).toEqual({
          opened,
          pills: heldIn(held),
          sends: heldIn(held).join(","),
          shows: textIn(typed),
          told: textIn(typed),
        });
      });
    },
  );
}
