import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  cleanups,
  click,
  composeIn,
  keyboard,
  mounted,
  settled,
} from "#/tests/pin-input-pages.tsx";

const { PinInput } = (await import("#/dist/index.js")) as typeof Library;

test("a handler the app gives a cell hears the end of a composition before the code changes", async () => {
  const heard: string[] = [];
  const { cells } = mounted(() => (
    <PinInput
      getInputProps={() => ({
        onCompositionEnd: (event) => heard.push(`composed ${event.currentTarget.value}`),
      })}
      onChange={(code) => heard.push(code)}
    />
  ));
  composeIn(cells()[0], { texts: [], end: "a" });
  await settled();
  expect(heard).toEqual(["composed a", "a"]);
});

test("a cell that takes the focus from a script selects its character", () => {
  const { cells } = mounted(() => <PinInput defaultValue="12" />);
  const second = cells()[1];
  second.focus();
  expect([second.selectionStart, second.selectionEnd]).toEqual([0, 1]);
});

test("a paste that brings no data leaves the code and raises no error", async () => {
  const errors: unknown[] = [];
  const failed = (event: ErrorEvent) => void errors.push(event.error);
  window.addEventListener("error", failed);
  cleanups.push(() => window.removeEventListener("error", failed));
  const { cells, shown } = mounted(() => <PinInput defaultValue="12" type={/^.+$/} />);
  cells()[2].dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true }));
  await settled();
  expect(errors).toEqual([]);
  expect(shown()).toBe("12__");
});

test("a cell hears each handler the app gives it, and has no attribute for what only the library reads", async () => {
  const heard: string[] = [];
  const hear = ({ type }: Event) => void heard.push(type);
  const { cells } = mounted(() => (
    <PinInput
      getInputProps={() => ({
        onBlur: hear,
        onFocus: hear,
        onInput: hear,
        onKeyDown: hear,
        onPaste: hear,
      })}
      length={1}
    />
  ));
  const [cell] = cells();
  await click(cell);
  await keyboard("1");
  cell.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true }));
  cell.blur();
  expect(heard).toEqual(["focus", "keydown", "input", "paste", "blur"]);
  expect(cell.getAttributeNames().toSorted()).toEqual([
    "aria-label",
    "autocomplete",
    "class",
    "data-variant",
    "id",
    "inputmode",
    "placeholder",
    "type",
    "value",
  ]);
});

test("a handler the app gives a cell keeps the code from a key and a paste by preventing their default", async () => {
  const keep = (event: Event) => event.preventDefault();
  const { cells, shown } = mounted(() => (
    <PinInput defaultValue="12" getInputProps={() => ({ onKeyDown: keep, onPaste: keep })} />
  ));
  const [, second] = cells();
  await click(second);
  await keyboard("{Backspace}");
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "89");
  second.dispatchEvent(
    new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }),
  );
  await settled();
  expect(shown()).toBe("12__");
});
