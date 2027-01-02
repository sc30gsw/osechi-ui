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

const {
  Button,
  CloseButton,
  IconButton,
  JsonInput,
  MaskInput,
  NativeSelect,
  NumberInput,
  PasswordInput,
  PhoneInput,
  PinInput,
  Textarea,
  TextInput,
} = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const { NavLink } = await builtLibraries<LibraryExports>();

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

const { Pagination } = await builtLibraries<LibraryExports>();

const press = (element: HTMLElement) => userEvent.click(element, { force: true });

test.each<[string, () => JSX.Element, string]>([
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
  ["TextInput", () => <TextInput label="Name" disabled />, "input"],
  ["JsonInput", () => <JsonInput label="Settings" disabled />, "textarea"],
  ["Textarea", () => <Textarea label="Note" disabled />, "textarea"],
  ["MaskInput", () => <MaskInput label="Phone" mask="999" disabled />, "input"],
  ["NativeSelect", () => <NativeSelect label="Size" data={["S"]} disabled />, "select"],
  ["NumberInput", () => <NumberInput label="Price" disabled />, "input"],
  ["PasswordInput", () => <PasswordInput label="Password" disabled />, "input"],
  ["PhoneInput", () => <PhoneInput label="Phone" disabled />, "input"],
  ["the country button of PhoneInput", () => <PhoneInput label="Phone" disabled />, "button"],
  ["PinInput", () => <PinInput aria-label="Code" disabled />, "input"],
  ["Button", () => <Button disabled>Save</Button>, "button"],
  ["IconButton", () => <IconButton aria-label="Save" disabled />, "button"],
  ["CloseButton", () => <CloseButton aria-label="Close" disabled />, "button"],
  ["NavLink", () => <NavLink label="Home" href="#home" disabled />, "a"],
  [
    "NavLink with nested links",
    () => (
      <NavLink label="Home" disabled>
        <NavLink label="Kitchen" />
      </NavLink>
    ),
    "button",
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

test("a disabled Pagination.Control that is a link keeps every button of the mouse from its address and from a listener on the page", () => {
  const heard: string[] = [];
  const listener = (event: Event) => heard.push(event.type);
  for (const type of ["click", "auxclick"]) window.addEventListener(type, listener);
  onTestFinished(() => {
    for (const type of ["click", "auxclick"]) window.removeEventListener(type, listener);
  });
  const link = shown(
    () => (
      <Pagination.Root total={3}>
        <Pagination.Control component="a" href="#one" disabled>
          1
        </Pagination.Control>
      </Pagination.Root>
    ),
    "a",
  );
  const press = (type: string, button: number) => {
    const event = new MouseEvent(type, { bubbles: true, button, cancelable: true });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect([press("click", 0), press("auxclick", 1)], "prevented").toEqual([true, true]);
  expect(heard, "what the page hears").toEqual([]);
});

test("a component of the app's own that calls the ref it is given draws each edge of a Pagination", () => {
  const given: string[] = [];
  const Edge = (props: { ref: (element: HTMLAnchorElement) => void; children?: JSX.Element }) => (
    <a href="#page" ref={(element) => props.ref(element)}>
      {props.children}
    </a>
  );
  const ref = (element: HTMLElement) => given.push(element.tagName);
  shown(
    () => (
      <Pagination.Root total={3}>
        <Pagination.First component={Edge} ref={ref} />
        <Pagination.Previous component={Edge} ref={ref} />
        <Pagination.Next component={Edge} ref={ref} />
        <Pagination.Last component={Edge} ref={ref} />
      </Pagination.Root>
    ),
    "a",
  );
  expect(given).toEqual(["A", "A", "A", "A"]);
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

test("a disabled NavLink keeps every button of the mouse from its address and from a listener on the page", async () => {
  const heard: string[] = [];
  const listener = (event: Event) => heard.push(event.type);
  for (const type of ["click", "auxclick"]) window.addEventListener(type, listener);
  onTestFinished(() => {
    for (const type of ["click", "auxclick"]) window.removeEventListener(type, listener);
  });
  const link = shown(() => <NavLink label="Home" href="#disabled" disabled />, "a");
  const press = (type: string, button: number) => {
    const event = new MouseEvent(type, { bubbles: true, button, cancelable: true });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect([press("click", 0), press("auxclick", 1)], "prevented").toEqual([true, true]);
  expect(heard, "what the page hears").toEqual([]);
});

test("a component of the app's own that calls the ref it is given draws a NavLink", () => {
  const given: string[] = [];
  const link = shown(
    () => (
      <NavLink
        label="Home"
        ref={(element: HTMLElement) => given.push(element.tagName)}
        component={(props: {
          ref: (element: HTMLAnchorElement) => void;
          children?: JSX.Element;
        }) => (
          <a href="#home" ref={(element) => props.ref(element)}>
            {props.children}
          </a>
        )}
      />
    ),
    "a",
  );
  expect(link.textContent).toBe("Home");
  expect(given).toEqual(["A"]);
});
