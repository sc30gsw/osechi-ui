import { type JSX, render } from "@solidjs/web";
import { createSignal, createStore, flush, Loading, merge, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const {
  Button,
  Checkbox,
  CloseButton,
  Day,
  IconButton,
  Input,
  InputBase,
  MaskInput,
  JsonInput,
  NativeSelect,
  NumberInput,
  PasswordInput,
  PhoneInput,
  PickerControl,
  PinInput,
  Textarea,
  TextInput,
  UnstyledButton,
} = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function opened(form: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const [open, setOpen] = createSignal(false);
  const dispose = render(
    () => (
      <>
        <button>Open</button>
        <Show when={open()}>
          <div>{form()}</div>
        </Show>
      </>
    ),
    host,
  );
  flush();
  const opener = host.querySelector("button") as HTMLButtonElement;
  opener.focus();
  setOpen(true);
  flush();
  return {
    opener,
    inForm: (selector: string) => host.querySelector(`:scope > div ${selector}`),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const controls: Record<string, readonly [() => JSX.Element, string]> = {
  Button: [() => <Button autofocus>Save</Button>, "button"],
  "Button as a link": [
    () => (
      <Button component="a" href="#save" autofocus>
        Save
      </Button>
    ),
    "a",
  ],
  "Button given a component": [
    () => (
      <Button
        component={(props: JSX.IntrinsicElements["button"]) => <button {...props} />}
        autofocus
      >
        Save
      </Button>
    ),
    "button",
  ],
  Checkbox: [() => <Checkbox label="Agree" autofocus />, "input"],
  CloseButton: [() => <CloseButton aria-label="Close" autofocus />, "button"],
  Day: [() => <Day date="2026-12-24" autofocus />, "button"],
  IconButton: [
    () => (
      <IconButton aria-label="Like" autofocus>
        +
      </IconButton>
    ),
    "button",
  ],
  InputBase: [() => <InputBase label="Name" autofocus />, "input"],
  Input: [() => <Input aria-label="Name" autofocus />, "input"],
  MaskInput: [() => <MaskInput label="Phone" mask="999" autofocus />, "input"],
  "Input as a select": [
    () => (
      <Input component="select" aria-label="City" defaultValue="Nara" autofocus>
        <option>Kobe</option>
        <option>Nara</option>
      </Input>
    ),
    "select",
  ],
  "InputBase as a select": [
    () => (
      <InputBase component="select" label="City" autofocus>
        <option>Kobe</option>
      </InputBase>
    ),
    "select",
  ],
  NativeSelect: [() => <NativeSelect label="Size" data={["s", "m"]} autofocus />, "select"],
  NumberInput: [() => <NumberInput label="Price" autofocus />, "input"],
  PasswordInput: [() => <PasswordInput label="Password" autofocus />, "input"],
  PhoneInput: [() => <PhoneInput label="Phone" autofocus />, 'input[type="tel"]'],
  PickerControl: [() => <PickerControl autofocus>May</PickerControl>, "button"],
  PinInput: [() => <PinInput autoFocus />, "input"],
  JsonInput: [() => <JsonInput label="Settings" autofocus />, "textarea"],
  Textarea: [() => <Textarea label="Note" autosize autofocus />, "textarea"],
  TextInput: [() => <TextInput label="Name" autofocus />, "input"],
  UnstyledButton: [() => <UnstyledButton autofocus>Save</UnstyledButton>, "button"],
};

test.for(Object.entries(controls))(
  "%s with autofocus takes the focus when it comes on a page that has focus elsewhere",
  async ([, [control, selector]]) => {
    using page = opened(control);
    await expect.poll(() => document.activeElement === page.inForm(selector)).toBe(true);
  },
);

test("a control leaves the focus where it is with autofocus false, and when autofocus comes later", async () => {
  const [asks, setAsks] = createSignal(false);
  using page = opened(() => <TextInput label="Name" autofocus={asks()} />);
  expect(document.activeElement).toBe(page.opener);
  setAsks(true);
  flush();
  await new Promise(requestAnimationFrame);
  expect(document.activeElement).toBe(page.opener);
});

test("the ref given to a control still receives it once beside autofocus, though another prop changes", () => {
  const given: Element[] = [];
  const [title, setTitle] = createSignal("First");
  using page = opened(() => (
    <TextInput
      label="Name"
      autofocus
      title={title()}
      ref={(element: Element) => given.push(element)}
    />
  ));
  setTitle("Second");
  flush();
  expect(page.inForm("input")?.getAttribute("title")).toBe("Second");
  setTitle("Third");
  flush();
  expect(given).toEqual([page.inForm("input")]);
});

test("a component given as the root may hand its ref an object that is no element", () => {
  const given: unknown[] = [];
  const Handle = (props: JSX.IntrinsicElements["button"]) => {
    for (const receive of [props.ref as unknown].flat(Infinity)) {
      if (typeof receive === "function") receive({ open: true });
    }
    return <button>Save</button>;
  };
  using page = opened(() => (
    <UnstyledButton
      component={Handle}
      autofocus
      ref={(handle: unknown) => void given.push(handle)}
    />
  ));
  expect(given).toEqual([{ open: true }]);
  expect(document.activeElement).toBe(page.opener);
});

test("a control whose props are still loading takes the focus once they arrive with autofocus", async () => {
  using form = opened(() => {
    const [given] = createStore<{ autofocus?: boolean }>(async () => {
      await Promise.resolve();
      return { autofocus: true };
    }, {});
    return (
      <Loading fallback="Waiting">
        <Input {...merge(given, { "aria-label": "Name" })} />
      </Loading>
    );
  });

  await expect.poll(() => form.inForm("input:focus")).not.toBeNull();
});
