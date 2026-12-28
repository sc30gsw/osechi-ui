import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Button, CloseButton, IconButton, NativeSelect, Pagination, PinInput, Textarea, TextInput } =
  await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function shown(form: () => JSX.Element, selector: string) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(form, host);
  onTestFinished(async () => {
    await userEvent.unhover(host);
    dispose();
    host.remove();
  });
  flush();
  return host.querySelector(selector) as HTMLElement;
}

const press = (element: HTMLElement) => userEvent.click(element, { force: true });

test.each<[string, () => JSX.Element, string]>([
  ["TextInput", () => <TextInput label="Name" disabled />, "input"],
  ["Textarea", () => <Textarea label="Note" disabled />, "textarea"],
  ["NativeSelect", () => <NativeSelect label="Size" data={["S"]} disabled />, "select"],
  ["PinInput", () => <PinInput aria-label="Code" disabled />, "input"],
  ["Button", () => <Button disabled>Save</Button>, "button"],
  ["IconButton", () => <IconButton aria-label="Save" disabled />, "button"],
  ["CloseButton", () => <CloseButton aria-label="Close" disabled />, "button"],
  ["Pagination", () => <Pagination total={3} disabled />, '[aria-label="Next page"]'],
  [
    "Pagination.Control",
    () => (
      <Pagination.Root total={3}>
        <Pagination.Control disabled>1</Pagination.Control>
      </Pagination.Root>
    ),
    "button",
  ],
  [
    "Pagination.Control that is a link",
    () => (
      <Pagination.Root total={3}>
        <Pagination.Control component="a" href="#one" disabled>
          1
        </Pagination.Control>
      </Pagination.Root>
    ),
    "a",
  ],
])("a press on a disabled %s does not press the row that holds it", async (_, field, selector) => {
  let presses = 0;
  const element = shown(() => <div onClick={() => presses++}>{field()}</div>, selector);
  await press(element);
  expect(presses).toBe(0);
  const { left, top, width, height } = element.getBoundingClientRect();
  expect(element.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(
    true,
  );
});

test("a double click on the next control that reaches the last page presses the row that holds it once", async () => {
  let presses = 0;
  const next = shown(
    () => (
      <div onClick={() => presses++}>
        <Pagination total={2} />
      </div>
    ),
    '[aria-label="Next page"]',
  );
  await userEvent.dblClick(next, { force: true });
  await expect.poll(() => next.matches(":disabled")).toBe(true);
  expect(presses).toBe(1);
});

test("the pointer over a disabled field shows that it takes no text", async () => {
  const entered: string[] = [];
  const field = shown(
    () => <TextInput label="Name" disabled onMouseEnter={() => entered.push("in")} />,
    "input",
  );
  await userEvent.hover(field, { force: true });
  expect(getComputedStyle(field).cursor).toBe("not-allowed");
  expect(entered).toEqual(["in"]);
});
