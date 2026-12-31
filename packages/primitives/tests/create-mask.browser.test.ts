import * as fc from "fast-check";
import { createSignal } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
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
import { flush, mount, record, unmount } from "#/tests/support/browser-harness.ts";
import { attached, button, settled } from "#/tests/support/dom.ts";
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

test("a caret past the value goes to its end when the field takes focus, and when the ref finds the field with focus", async () => {
  const shown = maskedField({ mask: "99-99", alwaysShowMask: true });
  shown.mask.setValue("12");
  shown.input.setSelectionRange(5, 5);
  shown.input.focus();
  await settled();
  expect(shown.input.selectionStart).toBe(3);

  const input = attached(document.createElement("input"));
  input.value = "12-__";
  input.focus();
  input.setSelectionRange(5, 5);
  const mask = mount(() => createMask({ mask: "99-99" }));
  mask.ref(input);
  flush();
  await settled();
  expect([input.value, input.selectionStart]).toEqual(["12-__", 3]);
});

test("setValue with the value the field has puts the caret at its end", () => {
  const { input, mask } = maskedField({ mask: "99-99" });
  input.focus();
  mask.setValue("12");
  input.setSelectionRange(1, 1);

  mask.setValue("12");
  expect([input.value, input.selectionStart]).toEqual(["12-__", 3]);
});

const beforeTheMaskChanges: readonly [string, (field: Field) => HTMLInputElement][] = [
  ["the field held the text of the mask from the start", ({ input }) => input],
  [
    "a composition that wrote nothing ended",
    ({ input }) => {
      input.dispatchEvent(new CompositionEvent("compositionstart"));
      input.dispatchEvent(new CompositionEvent("compositionend"));
      return input;
    },
  ],
  [
    "the ref moved to another field with that text",
    ({ mask }) => {
      const next = attached(document.createElement("input"));
      next.value = "12-34";
      mask.ref(next);
      flush();
      return next;
    },
  ],
];

for (const [what, happens] of beforeTheMaskChanges) {
  test(`once ${what}, a change of the mask changes the text`, () => {
    const [pattern, setPattern] = createSignal("99-99");
    const input = attached(document.createElement("input"));
    input.value = "12-34";
    const mask = mount(() => createMask({ mask: pattern }));
    mask.ref(input);
    flush();
    const now = happens({ input, mask, calls: [], press: () => undefined });

    setPattern("9/999");
    flush();
    expect(now.value).toBe("1/234");
  });
}

test("the paste is the mask's: it prevents the browser's own, and where the field is read-only it writes nothing", () => {
  const { input, mask } = maskedField({ mask: "99-99" });
  const prevented: boolean[] = [];
  input.addEventListener("paste", (event) => prevented.push(event.defaultPrevented));
  pasteInto(input, "12");
  input.readOnly = true;
  pasteInto(input, "34");
  flush();
  expect([prevented, mask.rawValue()]).toEqual([[true, true], "12"]);
});

test("with no callback given, a value typed to its end raises no error", () => {
  const errors: unknown[] = [];
  const caught = (event: ErrorEvent) => errors.push(event.error);
  window.addEventListener("error", caught);
  onTestFinished(() => window.removeEventListener("error", caught));
  const { input, press } = maskedField({
    mask: "9",
    onChangeRaw: undefined,
    onComplete: undefined,
  });

  press("1");
  expect([input.value, errors]).toEqual(["1", []]);
});

test("invalid false takes aria-invalid off the markup, and a field the ref leaves loses the one the mask set", () => {
  const marked = attached(document.createElement("input"));
  marked.setAttribute("aria-invalid", "true");
  mount(() => createMask({ mask: "99", invalid: false })).ref(marked);
  flush();
  expect(marked.hasAttribute("aria-invalid")).toBe(false);

  const { input, mask } = maskedField({ mask: "99", invalid: true });
  const next = attached(document.createElement("input"));
  mask.ref(next);
  flush();
  expect([input, next].map((field) => field.getAttribute("aria-invalid"))).toEqual([null, "true"]);
});

test("a change of the page around a focused field leaves a value that is not complete, with autoClear", async () => {
  const { input, mask, press } = maskedField({ mask: "99-99", autoClear: true });
  input.focus();
  press("1");

  button("added");
  await settled();
  expect([input.value, mask.rawValue()]).toEqual(["1_-__", "1"]);
});

for (const [autoClear, raw] of [
  [true, ""],
  [false, "1"],
] as const) {
  test(`a focused field that is put elsewhere on the page and loses focus holds "${raw}" with autoClear ${autoClear}`, async () => {
    const { input, mask, press } = maskedField({ mask: "99-99", autoClear });
    input.focus();
    press("1");

    const elsewhere = attached(document.createElement("div"));
    elsewhere.append(input);
    await settled();
    expect([document.activeElement === input, mask.rawValue()]).toEqual([false, raw]);
  });
}

test("a paste that brings no clipboard changes nothing, with no error", () => {
  const errors = record(window, "error");
  const { input, calls } = maskedField({ mask: "aaa" });
  const event = new ClipboardEvent("paste", { cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: null });

  input.dispatchEvent(event);
  flush();
  expect([input.value, calls]).toEqual(["", []]);
  expect(errors).toEqual([]);
});

test("text of the markup that has nothing for the mask leaves the field empty", () => {
  const input = attached(document.createElement("input"));
  input.value = "!!";
  const mask = mount(() => createMask({ mask: "aaa" }));
  mask.ref(input);
  flush();

  expect([input.value, mask.rawValue()]).toEqual(["", ""]);
});

test("with autoClear, an unfinished field is empty and told as such at once when another element takes its focus", () => {
  const { input, calls, press } = maskedField({ mask: "99-99", autoClear: true });
  const other = button("other");
  input.focus();
  press("1");
  calls.length = 0;

  other.focus();
  expect([input.value, calls]).toEqual(["", ["change "]]);
});

test("a field without focus keeps its selection at the end of what is written to it, also when that refuses a change", () => {
  const { input, mask } = maskedField({ mask: "99-99", alwaysShowMask: true });
  mask.setValue("12");
  const written = [input.value, input.selectionStart];
  input.value = "12x-__";
  input.dispatchEvent(new InputEvent("input", { inputType: "insertText" }));

  expect(written).toEqual(["12-__", 5]);
  expect([input.value, input.selectionStart]).toEqual(["12-__", 5]);
});

test("with autoClear, an unfinished field that has no focus keeps its value as it is put elsewhere on the page", async () => {
  const { input, mask } = maskedField({ mask: "99-99", autoClear: true });
  mask.setValue("1");
  flush();

  attached(document.createElement("div")).append(input);
  await settled();
  expect(mask.rawValue()).toBe("1");
});

test("an aria-invalid that the page sets on a valid field outlives the mask", () => {
  const input = attached(document.createElement("input"));
  mount(() => createMask({ mask: "99", invalid: false })).ref(input);
  flush();
  input.setAttribute("aria-invalid", "true");

  unmount();
  expect(input.getAttribute("aria-invalid")).toBe("true");
});

test("with autoClear, a field that had focus as the ref found it is empty once it is put elsewhere on the page", async () => {
  const input = attached(document.createElement("input"));
  input.focus();
  const mask = mount(() => createMask({ mask: "99-99", autoClear: true }));
  mask.ref(input);
  flush();
  mask.setValue("1");

  attached(document.createElement("div")).append(input);
  await settled();
  expect(mask.rawValue()).toBe("");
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
