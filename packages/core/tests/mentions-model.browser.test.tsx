import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, numberIn, stringIn, type TlaValue } from "../../../scripts/formal/tla-value.ts";

const { Mentions } = (await import("#/dist/index.js")) as typeof Library;

const where = "the mentions replay";
const typing = await modelGraph("formal/mentions/MentionsTyping.tla.ts");
const history = await modelGraph("formal/mentions/MentionsHistory.tla.ts");
const mention = "@[Jo](j)";

afterEach(() => {
  vi.useRealTimers();
});

function mounted(first: string, isTaken: boolean) {
  const [value, setValue] = createSignal(first);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Mentions
        aria-label="Comment"
        value={value()}
        onChange={(change) => {
          if (isTaken) setValue(change.value);
        }}
        comboboxProps={{ transitionProps: { duration: 0 } }}
      >
        <Mentions.Mention data={[{ id: "j", display: "Jo" }]} />
      </Mentions>
    ),
    host,
  );
  flush();
  const field = host.querySelector("textarea");
  if (field === null) throw new Error(`${where} finds no field.`);
  field.focus();
  const put = (start: number, end: number, text: string, inputType: string) => {
    field.focus();
    field.setRangeText(text, start, end, "end");
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
  };
  return {
    field,
    setValue,
    value,
    put,
    press: (key: string, given: KeyboardEventInit = {}) => {
      field.focus();
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...given }),
      );
    },
    settled: async () => {
      flush();
      await Promise.resolve();
      flush();
      await Promise.resolve();
      flush();
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

type Mounted = ReturnType<typeof mounted>;
type Steps = Readonly<Record<string, (page: Mounted, given: TlaValue) => void>>;

const take = async (steps: Steps, page: Mounted, { action, parameters }: GraphEdge) => {
  const step = steps[action];
  if (step === undefined) throw new Error(`${where} knows no step ${action}.`);
  step(page, parameters[0] ?? "");
  await page.settled();
};

const typingSteps: Steps = {
  type: ({ field, put }, letter) =>
    put(field.selectionStart, field.selectionEnd, stringIn(letter, where), "insertText"),
  erase: ({ field, put }) =>
    put(field.selectionStart - 1, field.selectionStart, "", "deleteContentBackward"),
  moveTo: ({ field }, place) => {
    field.focus();
    field.setSelectionRange(numberIn(place, where), numberIn(place, where));
    field.click();
  },
  choose: ({ press }) => press("Enter"),
  escape: ({ press }) => press("Escape"),
  leave: ({ field }) => field.blur(),
};

const isAfterATrigger = (tokens: string, caret: number) =>
  [...tokens.split(""), ""].some((_, end) => {
    const before = tokens.slice(0, end);
    return before.replaceAll("M", "Jo").length === caret && /(?:^| )@J?$/.test(before);
  });

for (const start of typing.initial) {
  const isTaken = booleanIn(start.vars.isTaken, where);
  test(
    `a Mentions whose app ${isTaken ? "takes" : "refuses"} the edits takes every step of its model: the text and the caret it shows, the value it tells, and whether its list is open`,
    { tags: ["rule:restated-model-mentions-typing-tied"], timeout: 60_000 },
    async () => {
      const valueOf = (tokens: TlaValue) => stringIn(tokens, where).replaceAll("M", mention);
      using page = mounted(valueOf(start.vars.text), isTaken);
      page.field.setSelectionRange(0, 0);
      const trail: string[] = [];
      await takeEveryStep(typing, start, async (edge) => {
        trail.push(edge.label);
        await take(typingSteps, page, edge);
        const { text, caret, suggests } = varsOf(typing, edge.to);
        const shown = stringIn(text, where).replaceAll("M", "Jo");
        const at = numberIn(caret, where);
        expect(
          {
            shown: page.field.value,
            caret: page.field.selectionStart,
            value: page.value(),
            isOpen: document.querySelector('[role="option"]') !== null,
          },
          trail.slice(-12).join(", "),
        ).toEqual({
          shown,
          caret: at,
          value: valueOf(text),
          isOpen: booleanIn(suggests, where) && isAfterATrigger(stringIn(text, where), at),
        });
      });
    },
  );
}

const historySteps: Steps = {
  type: ({ field, put }, text) => put(0, field.value.length, stringIn(text, where), "insertText"),
  choose: ({ field, put }, text) =>
    put(0, field.value.length, stringIn(text, where), "insertFromPaste"),
  pause: () => vi.advanceTimersByTime(1000),
  write: ({ setValue }, text) => setValue(stringIn(text, where)),
  undo: ({ press }) => press("z", { ctrlKey: true }),
  redo: ({ press }) => press("y", { ctrlKey: true }),
};

for (const start of history.initial) {
  test(
    "a Mentions takes every step of the model of its history: the text it shows as you type, choose, undo and redo and the app writes",
    { tags: ["rule:restated-model-mentions-history-tied"], timeout: 60_000 },
    async () => {
      vi.useFakeTimers({ toFake: ["performance"] });
      using page = mounted(stringIn(start.vars.held, where), true);
      const trail: string[] = [];
      await takeEveryStep(history, start, async (edge) => {
        trail.push(edge.label);
        await take(historySteps, page, edge);
        expect(page.field.value, trail.slice(-12).join(", ")).toBe(
          stringIn(varsOf(history, edge.to).held, where),
        );
      });
    },
  );
}
