import { createSignal, flush, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createPinInput, PinInput } = library;

const cells = () => [...document.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')];

function codeOnPage(options?: Library.PinInputOptions) {
  const [onPage, setOnPage] = createSignal(true);
  let code!: Library.PinInputController;
  const Page = () => {
    code = createPinInput(options);
    return (
      <Show when={onPage()}>
        <PinInput controller={code} aria-label="Code" />
      </Show>
    );
  };
  const page = shown(() => <Page />);
  return { ...page, code, setOnPage };
}

test("a controller tells the length, the cells and whether the code is complete, and gives the input of each cell", () => {
  using page = codeOnPage({ length: 3 });
  const { code, setOnPage } = page;
  expect([code.length(), code.isComplete()]).toEqual([3, false]);
  expect([0, 2].map(code.getInputNode)).toEqual([cells()[0], cells()[2]]);
  expect(code.getInputNode(3)).toBeNull();
  code.setValue("123");
  flush();
  expect([code.value(), code.isComplete()]).toEqual(["123", true]);
  setOnPage(false);
  flush();
  expect(code.getInputNode(0)).toBeNull();
});

test("setFieldValue fills and empties one cell, and does nothing for a place that has no cell", () => {
  const onChange = vi.fn();
  using page = codeOnPage({ length: 3, onChange });
  const { code } = page;
  code.setFieldValue(1, "5");
  flush();
  expect(code.fieldValues()).toEqual(["", "5", ""]);
  code.setFieldValue(1, "");
  flush();
  expect(code.fieldValues()).toEqual(["", "", ""]);
  onChange.mockClear();
  code.setFieldValue(3, "5");
  code.setFieldValue(-1, "5");
  flush();
  expect(onChange).not.toHaveBeenCalled();
});

test("focus for a place that has no cell leaves the focus where it is, and focusedIndex follows the cell with the focus", () => {
  using page = codeOnPage({ length: 3 });
  const { code } = page;
  expect(code.focusedIndex()).toBe(-1);
  code.focus(1);
  flush();
  expect([
    code.focusedIndex(),
    cells().indexOf(document.activeElement as HTMLInputElement),
  ]).toEqual([1, 1]);
  code.focus(3);
  flush();
  expect([
    code.focusedIndex(),
    cells().indexOf(document.activeElement as HTMLInputElement),
  ]).toEqual([1, 1]);
});

test("a controller starts with defaultValue, and a value of the app asks it for each change", () => {
  using held = codeOnPage({ length: 3, defaultValue: "12" });
  expect(held.code.fieldValues()).toEqual(["1", "2", ""]);

  const onChange = vi.fn();
  using asked = codeOnPage({ length: 3, value: "12", onChange });
  asked.code.setValue("345");
  flush();
  expect(onChange.mock.calls).toEqual([["345"]]);
  expect(asked.code.value()).toBe("12");
});

test("focusedIndex is -1 once a shorter length takes the cell with the focus away", () => {
  const [length, setLength] = createSignal(3);
  using page = codeOnPage({
    get length() {
      return length();
    },
  });
  page.code.focus(2);
  flush();
  expect(page.code.focusedIndex()).toBe(2);
  setLength(2);
  flush();
  expect([cells().length, page.code.focusedIndex()]).toEqual([2, -1]);
});
