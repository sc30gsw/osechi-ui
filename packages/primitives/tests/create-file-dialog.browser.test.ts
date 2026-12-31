import * as fc from "fast-check";
import { onCleanup } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createFileDialog, type FileDialogReturn } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { applied } from "#/tests/support/scroll.ts";
import { replaced } from "#/tests/support/replace.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function namesIn(files: FileList | null): string[] | null {
  return files && Array.from(files, ({ name }) => name);
}

function onlyInput(): HTMLInputElement {
  const inputs = document.querySelectorAll<HTMLInputElement>("input[type=file]");
  expect(inputs).toHaveLength(1);
  return inputs[0];
}

test("files the browser itself puts in its input reach files and onChange", async () => {
  const calls: unknown[] = [];
  const { files } = mount(() =>
    createFileDialog({ onChange: (picked) => calls.push(namesIn(picked)) }),
  );

  await userEvent.upload(onlyInput(), [new File(["a"], "a.txt"), new File(["b"], "b.txt")]);
  await applied();
  expect([namesIn(files()), calls]).toEqual([["a.txt", "b.txt"], [["a.txt", "b.txt"]]]);
});

test("reset in a cleanup its own owner runs calls no onChange", () => {
  const calls: unknown[] = [];
  mount(() => {
    const { reset } = createFileDialog({ onChange: (picked) => calls.push(picked) });
    onCleanup(reset);
  });

  unmount();
  expect(calls).toEqual([]);
});

test("its input takes no Tab stop and no place on the page", () => {
  const before = document.body.getBoundingClientRect().height;
  mount(() => createFileDialog());

  expect(document.body.getBoundingClientRect().height).toBe(before);
  onlyInput().focus();
  expect(document.activeElement).toBe(document.body);
});

type Names = string[] | null;
type Model = Tick<Names> & { asking: HTMLInputElement[]; calls: unknown[] };
type Real = Pick<FileDialogReturn, "files" | "open" | "reset"> & {
  asked: HTMLInputElement[];
  calls: unknown[];
};

const answered = (label: string, answer: (input: HTMLInputElement, model: Model) => void) =>
  fc.nat(3).map((pick) =>
    command<Model, Real>(`${label} in open dialog ${pick}`, (model) => {
      const [input] = model.asking.splice(pick % Math.max(1, model.asking.length), 1);
      if (input) answer(input, model);
    }),
  );

const names = fc.array(fc.constantFrom("a.txt", "b.txt"), { minLength: 1, maxLength: 2 });

const commands = [
  fc.constant(
    command<Model, Real>("open", (model, real) => {
      real.open();
      model.asking.push(real.asked[real.asked.length - 1]);
    }),
  ),
  names.chain((picked) =>
    answered(`pick ${picked.join(" and ")}`, (input, model) => {
      const transfer = new DataTransfer();
      for (const name of picked) transfer.items.add(new File([name], name));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      model.staged = picked;
      model.calls.push(picked);
    }),
  ),
  answered("cancel", (input, model) => {
    input.dispatchEvent(new Event("cancel", { bubbles: true }));
    model.calls.push("cancel");
  }),
  fc.constant(
    command<Model, Real>("reset", (model, real) => {
      real.reset();
      model.staged = null;
      model.calls.push(null);
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      expect([namesIn(real.files()), real.calls]).toEqual([model.committed, model.calls]);
    }),
  ),
];

test("for every generated sequence of opens, picks and cancels in any dialog still open, resets and flushes, it agrees with a model of the files picked last", async (context) => {
  const asked: HTMLInputElement[] = [];
  onTestFinished(
    replaced(HTMLInputElement.prototype, "click", function (this: HTMLInputElement) {
      asked.push(this);
    }),
  );
  await assertProperty(
    context,
    fc.property(fc.commands(commands, { maxCommands: 30, size: "medium" }), (sequence) => {
      asked.length = 0;
      const calls: unknown[] = [];
      const dialog = mount(() =>
        createFileDialog({
          onChange: (picked) => calls.push(namesIn(picked)),
          onCancel: () => calls.push("cancel"),
        }),
      );
      const model: Model = { staged: null, committed: null, asking: [], calls: [] };
      fc.modelRun(() => ({ model, real: { ...dialog, asked, calls } }), sequence);
      unmount();
    }),
  );
});

test("with no callback given, a pick reaches files and a cancel leaves them, with no error", async () => {
  const errors: unknown[] = [];
  const caught = (event: ErrorEvent) => errors.push(event.error);
  window.addEventListener("error", caught);
  onTestFinished(() => window.removeEventListener("error", caught));
  const { files } = mount(() => createFileDialog());

  await userEvent.upload(onlyInput(), new File(["a"], "a.txt"));
  await applied();
  onlyInput().dispatchEvent(new Event("cancel"));
  expect([namesIn(files()), errors]).toEqual([["a.txt"], []]);
});

test("a second change event of one input is no second pick", () => {
  const calls: unknown[] = [];
  mount(() => createFileDialog({ onChange: (picked) => calls.push(namesIn(picked)) }));
  const input = onlyInput();

  input.dispatchEvent(new Event("change"));
  input.dispatchEvent(new Event("change"));
  expect(calls).toEqual([[]]);
});

test("open called as the component is made asks an input that stays on the page", () => {
  const asked: HTMLInputElement[] = [];
  onTestFinished(
    replaced(HTMLInputElement.prototype, "click", function (this: HTMLInputElement) {
      asked.push(this);
    }),
  );
  mount(() => createFileDialog().open());

  expect(asked).toEqual([onlyInput()]);
});
