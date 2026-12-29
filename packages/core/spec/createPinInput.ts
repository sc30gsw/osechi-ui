import { action, createSignal, flush, onSettled } from "solid-js";
import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createPinInput"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

const libraryOf = ({ exports }: Rendered) => exports as unknown as typeof Library;

function holding(rendered: Rendered, options: Library.PinInputOptions = {}) {
  const calls: string[] = [];
  const code = rendered.inside(() =>
    libraryOf(rendered).createPinInput({
      onChange: (value) => void calls.push(`change ${value}`),
      onComplete: (value) => void calls.push(`complete ${value}`),
      ...options,
    }),
  );
  flush();
  return {
    ...code,
    calls: () => calls.splice(0),
    run: async (command: () => void) => {
      command();
      await new Promise((resolve) => setTimeout(resolve));
    },
  };
}

export const createPinInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createPinInput.options.defaults",
      says: "with no options it holds four empty cells, none with the focus, and knows no input",
      about: "export createPinInput",
      fixture: target,
      assert: (rendered) => {
        const code = holding(rendered);
        expect(code.length(), "length").toBe(4);
        expect(code.value(), "value").toBe("");
        expect(code.fieldValues(), "fieldValues").toEqual(["", "", "", ""]);
        expect(code.focusedIndex(), "focusedIndex").toBe(-1);
        expect(code.isComplete(), "isComplete").toBe(false);
        expect(code.getInputNode(0), "getInputNode").toBeNull();
      },
      status: "holds",
    },
    {
      id: "createPinInput.set-value.length",
      says: "setValue fills the cells from the first, leaves out what is past the length and takes a space as an empty cell, and clear empties them",
      about: "export createPinInput",
      fixture: target,
      assert: async (rendered) => {
        const code = holding(rendered, { defaultValue: "12" });
        await code.run(() => code.setValue("a cde"));
        expect(code.fieldValues(), "too long").toEqual(["a", "", "c", "d"]);
        expect(code.value(), "the gap").toBe("a cd");
        await code.run(() => code.clear());
        expect(code.value(), "cleared").toBe("");
        expect(code.calls(), "calls").toEqual(["change a cd", "change "]);
      },
      status: "holds",
    },
    {
      id: "createPinInput.set-field-value.one",
      says: "setFieldValue puts the first character of a text in one cell or empties it, sees the call before it in the same handler, and does nothing for a place with no cell",
      about: "export createPinInput",
      fixture: target,
      assert: async (rendered) => {
        const code = holding(rendered);
        await code.run(() => {
          code.setFieldValue(1, "xyz");
          code.setFieldValue(3, "z");
        });
        expect(code.value(), "two cells").toBe(" x z");
        await code.run(() => code.setFieldValue(3, ""));
        expect(code.value(), "emptied").toBe(" x");
        code.calls();
        await code.run(() => code.setFieldValue(-1, "q"));
        await code.run(() => code.setFieldValue(4, "q"));
        expect(code.calls(), "no cell").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createPinInput.on-complete.once",
      says: "onComplete follows onChange once every cell is filled, and comes again only after a cell was empty",
      about: "export createPinInput",
      fixture: target,
      assert: async (rendered) => {
        const code = holding(rendered, { length: 2 });
        await code.run(() => code.setValue("ab"));
        expect(code.isComplete(), "isComplete").toBe(true);
        await code.run(() => code.setValue("cd"));
        await code.run(() => code.clear());
        await code.run(() => code.setValue("ef"));
        expect(code.calls(), "calls").toEqual([
          "change ab",
          "complete ab",
          "change cd",
          "change ",
          "change ef",
          "complete ef",
        ]);
      },
      status: "holds",
    },
    {
      id: "createPinInput.commands.together",
      says: "commands of one handler, of an effect and of an action build on each other, and a code they fill is told complete once, as it is at the end",
      about: "export createPinInput",
      fixture: target,
      assert: async (rendered) => {
        const code = holding(rendered, { length: 2 });
        const fill = () => {
          code.setValue("ab");
          code.clear();
          code.setFieldValue(0, "1");
          code.setFieldValue(1, "2");
          code.setFieldValue(1, "3");
        };
        const told = ["change ab", "change ", "change 1", "change 12", "change 13", "complete 13"];
        await code.run(fill);
        expect(code.value(), "a handler").toBe("13");
        expect(code.calls(), "a handler").toEqual(told);
        await code.run(code.clear);
        code.calls();
        await code.run(() => rendered.inside(() => onSettled(fill)));
        expect(code.value(), "an effect").toBe("13");
        expect(code.calls(), "an effect").toEqual(told);
        await code.run(code.clear);
        code.calls();
        const later = action(function* () {
          yield Promise.resolve();
          fill();
        });
        await later();
        await code.run(() => {});
        expect(code.value(), "an action").toBe("13");
        expect(code.calls(), "an action").toEqual(told);
      },
      status: "holds",
    },
    {
      id: "createPinInput.value.controlled",
      says: "a given value wins over a command until the app takes it, and an accessor of the length changes the cells",
      about: "export createPinInput",
      fixture: target,
      assert: async (rendered) => {
        const [value, setValue] = createSignal("12");
        const [length, setLength] = createSignal(4);
        const code = holding(rendered, { value, length });
        await code.run(() => code.setValue("99"));
        expect(code.value(), "refused").toBe("12");
        expect(code.calls(), "asked").toEqual(["change 99"]);
        setValue("99");
        setLength(3);
        flush();
        expect(code.fieldValues(), "taken").toEqual(["9", "9", ""]);
        expect(code.length(), "length").toBe(3);
      },
      status: "holds",
    },
  ],
};
