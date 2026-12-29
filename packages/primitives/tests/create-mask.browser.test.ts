import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
} from "../../../scripts/formal/tla-value.ts";
import { pasteInto } from "#/spec/paste.ts";
import { createMask, type MaskOptions } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { attached, settled } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function maskedField(options: MaskOptions) {
  const input = attached(document.createElement("input"));
  const calls: string[] = [];
  const mask = mount(() =>
    createMask({
      onChangeRaw: (raw) => calls.push(`change ${raw}`),
      onComplete: (_shown, raw) => calls.push(`complete ${raw}`),
      ...options,
    }),
  );
  mask.ref(input);
  flush();
  const press = (key: string, init: KeyboardEventInit = {}) => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true, ...init }));
  };
  return { input, calls, mask, press };
}

type Field = ReturnType<typeof maskedField>;

function browserErases(input: HTMLInputElement, from: number, inputType: string): void {
  input.setRangeText("", from, input.selectionEnd ?? from, "end");
  input.dispatchEvent(new InputEvent("input", { inputType }));
}

test("a phone number typed on the keyboard, corrected and undone, stays in its mask", async () => {
  const { input, calls, mask } = maskedField({ mask: "(999) 999-9999" });
  input.focus();

  await userEvent.keyboard("555x1234567");
  await userEvent.keyboard("{Backspace}8{Control>}z{/Control}");
  flush();
  expect([input.value, mask.value(), mask.rawValue(), mask.isComplete()]).toEqual([
    "(555) 123-456_",
    "(555) 123-456_",
    "555123456",
    false,
  ]);
  expect(calls.filter((call) => call.startsWith("complete"))).toEqual([
    "complete 5551234567",
    "complete 5551234568",
  ]);
});

type Model = Tick<string> & { undo: string[]; redo: string[]; calls: string[] };

const slots = 4;

function moveTo(model: Model, raw: string): void {
  if (raw === model.staged) return;
  model.calls.push(`change ${raw}`);
  if (raw.length === slots && model.staged.length < slots) model.calls.push(`complete ${raw}`);
  model.staged = raw;
}

function editTo(model: Model, raw: string): void {
  if (raw === model.staged) return;
  model.undo.push(model.staged);
  model.redo = [];
  moveTo(model, raw);
}

function turn(model: Model, from: string[], to: string[]): void {
  const raw = from.pop();
  if (raw === undefined) return;
  to.push(model.staged);
  moveTo(model, raw);
}

const pasteOf = (text: string) =>
  command<Model, Field>(`paste "${text}"`, (model, { input }) => {
    pasteInto(input, text);
    editTo(model, (model.staged + text.replace(/[x-]/g, "")).slice(0, slots));
  });

const flushed = flushCommand<Model, Field>((model, { mask, calls }) => {
  expect(mask.rawValue(), "the raw value after the flush").toBe(model.committed);
  expect(mask.isComplete(), "completeness").toBe(model.committed.length === slots);
  expect(calls, "every call so far").toEqual(model.calls);
});

const commands = [
  fc.constantFrom("1", "2", "x").map((key) =>
    command<Model, Field>(`press ${key}`, (model, { press }) => {
      press(key);
      if (key !== "x" && model.staged.length < slots) editTo(model, model.staged + key);
    }),
  ),
  fc.stringMatching(/^[12x-]{0,5}$/).map(pasteOf),
  fc.constant(
    command<Model, Field>("press Backspace", (model, { press }) => {
      press("Backspace");
      editTo(model, model.staged.slice(0, -1));
    }),
  ),
  fc.constant(
    command<Model, Field>("undo", (model, { press }) => {
      press("z", { ctrlKey: true });
      turn(model, model.undo, model.redo);
    }),
  ),
  fc.constant(
    command<Model, Field>("redo", (model, { press }) => {
      press("Z", { ctrlKey: true, shiftKey: true });
      turn(model, model.redo, model.undo);
    }),
  ),
  fc.constant(
    command<Model, Field>("reset", (model, { mask }) => {
      mask.reset();
      moveTo(model, "");
      Object.assign(model, { undo: [], redo: [] });
    }),
  ),
  fc.constant(flushed),
];

function agreesWithTheModel(sequence: Iterable<fc.Command<Model, Field>>): void {
  const real = maskedField({ mask: "99-99" });
  real.input.focus();
  fc.modelRun(
    () => ({ model: { staged: "", committed: "", undo: [], redo: [], calls: [] }, real }),
    sequence,
  );
  unmount();
  real.input.remove();
}

test("a paste of one digit into an empty field, then a flush, agrees with the model", () => {
  agreesWithTheModel([pasteOf("2"), flushed]);
});

test("for every generated sequence of keys, pastes, undos, redos, resets and flushes, it agrees with a model of the raw value and its history", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.commands(commands, { maxCommands: 30, size: "medium" }), (sequence) => {
      agreesWithTheModel(sequence);
    }),
  );
});

const editing = await modelGraph("formal/mask/MaskEdit.tla.ts");
const inEditing = "the mask edit replay";

function editingIn(id: string): { raw: string; caret: readonly number[] } {
  const { raw, start, end } = varsOf(editing, id);
  return {
    raw: stringIn(raw, inEditing),
    caret: [numberIn(start, inEditing), numberIn(end, inEditing)],
  };
}

const editSteps: Readonly<
  Record<string, (field: Field, parameters: readonly TlaValue[]) => void | Promise<void>>
> = {
  typeChar: ({ press }, [char]) => press(stringIn(char, inEditing)),
  paste: ({ input }) => pasteInto(input, "12"),
  backspace: ({ press }) => press("Backspace"),
  deleteKey: ({ press }) => press("Delete"),
  eraseToStart: ({ press }) => press("Backspace", { ctrlKey: true }),
  cut: ({ input }) => browserErases(input, input.selectionStart ?? 0, "deleteByCut"),
  phoneBackspace: ({ input }) =>
    browserErases(input, (input.selectionStart ?? 0) - 1, "deleteContentBackward"),
  arrowRight: () => userEvent.keyboard("{ArrowRight}"),
  arrowLeft: () => userEvent.keyboard("{ArrowLeft}"),
  click: ({ input }) => void input.dispatchEvent(new MouseEvent("mouseup")),
};

test(
  "every step the mask edit model takes, from each value, caret and selection, leaves a real field with the model's value and caret, and calls onChangeRaw where the value changes",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    const field = maskedField({ mask: ["(", /1/, "-", /[12]/] });
    const { input, mask, calls, press } = field;
    input.focus();
    await settled();
    const wrong: string[] = [];
    for (const from of editing.states.keys()) {
      const start = editingIn(from);
      for (const { label, action, parameters, to } of editing.out.get(from) ?? []) {
        mask.reset();
        press("1");
        press("Backspace");
        pasteInto(input, start.raw);
        input.setSelectionRange(start.caret[0], start.caret[1]);
        calls.length = 0;
        const step = editSteps[action];
        if (step === undefined) throw new Error(`the page takes no step ${label}.`);
        await step(field, parameters);
        flush();
        const got = {
          raw: mask.rawValue(),
          caret: [input.selectionStart, input.selectionEnd],
          told: calls.some((call) => call.startsWith("change")),
        };
        const end = editingIn(to);
        const expected = { ...end, told: end.raw !== start.raw };
        if (JSON.stringify(got) !== JSON.stringify(expected)) {
          wrong.push(`${JSON.stringify(start)} ${label}: ${JSON.stringify(got)}`);
        }
      }
    }
    expect(editing.states.size).toBe(75);
    expect(wrong).toEqual([]);
  },
);

const history = await modelGraph("formal/mask/MaskHistory.tla.ts");
const inHistory = "the mask history replay";

const historySteps: Readonly<
  Record<string, (field: Field, parameters: readonly TlaValue[]) => void>
> = {
  type: ({ press }, [char]) => press(String(numberIn(char, inHistory))),
  backspace: ({ press }) => press("Backspace"),
  undo: ({ press }) => press("z", { metaKey: true }),
  redo: ({ press }) => press("y", { metaKey: true }),
  focus: ({ input }) => input.focus(),
  blur: ({ input }) => input.blur(),
  reset: ({ mask }) => mask.reset(),
};

const toldAs: Readonly<Record<string, readonly string[]>> = {
  none: [],
  change: ["change"],
  complete: ["change", "complete"],
};

function lastIn(entries: TlaValue): string | undefined {
  if (!Array.isArray(entries)) throw new Error(`${inHistory}: the model holds no history.`);
  const last = entries.at(-1);
  return last === undefined ? undefined : numbersIn(last, inHistory).join("");
}

function redoThenUndo({ mask, press }: Field): string[] {
  return ["y", "z"].map((key) => {
    press(key, { ctrlKey: true });
    flush();
    return mask.rawValue();
  });
}

async function historyMismatch(start: string, from: string, edge: GraphEdge): Promise<string[]> {
  const clears = booleanIn(varsOf(history, start).clears, inHistory);
  const field = maskedField({ mask: "99", tokens: { "9": /[12]/ }, autoClear: clears });
  for (const { label, action, parameters } of [...pathBetween(history, start, from), edge]) {
    field.calls.length = 0;
    const step = historySteps[action];
    if (step === undefined) throw new Error(`the page takes no step ${label}.`);
    step(field, parameters);
    await Promise.resolve();
  }
  flush();
  const got = {
    raw: field.mask.rawValue(),
    focused: document.activeElement === field.input,
    told: field.calls.map((call) => call.split(" ")[0]),
    redoThenUndo: redoThenUndo(field),
  };
  unmount();
  field.input.remove();
  const to = varsOf(history, edge.to);
  const raw = numbersIn(to.raw, inHistory).join("");
  const redone = lastIn(to.redone);
  const expected = {
    raw,
    focused: booleanIn(to.focused, inHistory),
    told: toldAs[stringIn(to.called, inHistory)],
    redoThenUndo: redone === undefined ? [raw, lastIn(to.undone) ?? raw] : [redone, raw],
  };
  return JSON.stringify(got) === JSON.stringify(expected)
    ? []
    : [`from ${keyOf(varsOf(history, from))}, ${edge.label}: ${JSON.stringify(got)}`];
}

for (const start of history.initial) {
  const clears = booleanIn(start.vars.clears, inHistory);
  test(
    `every step the mask history model takes with autoClear ${clears} leaves a real field with the model's value, focus and history and makes the model's calls`,
    { tags: ["rule:restated-model-mask-tied"] },
    async () => {
      const steps = reachedFrom(history, start.id).flatMap((from) =>
        (history.out.get(from) ?? []).map((edge) => ({ from, edge })),
      );
      expect(steps).not.toEqual([]);
      const wrong: string[] = [];
      for (const { from, edge } of steps)
        wrong.push(...(await historyMismatch(start.id, from, edge)));
      expect(wrong).toEqual([]);
    },
  );
}
