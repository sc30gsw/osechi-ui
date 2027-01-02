import type { JSX } from "@solidjs/web";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { Autocomplete, Modal, Select, TimePicker } = await builtLibraries<LibraryExports>();

const isShown = (selector: string) => () =>
  [...document.querySelectorAll<HTMLElement>(selector)].some((element) =>
    element.checkVisibility(),
  );
const timeList = isShown(".osechi-TimePicker-dropdown");
const options = isShown('[role="listbox"]');

const cases: readonly {
  readonly name: string;
  readonly field: () => JSX.Element;
  readonly isOpen: () => boolean;
}[] = [
  {
    name: "a TimePicker",
    field: () => <TimePicker label="Start" withDropdown />,
    isOpen: timeList,
  },
  {
    name: "a Select",
    field: () => <Select label="Start" data={["08:00", "09:00"]} />,
    isOpen: options,
  },
  {
    name: "an Autocomplete",
    field: () => <Autocomplete label="Start" data={["08:00", "09:00"]} />,
    isOpen: options,
  },
];

function inAModal(field: () => JSX.Element) {
  const onClose = vi.fn<() => void>();
  const page = shown(() => (
    <Modal opened onClose={onClose} label="Booking" transitionProps={{ duration: 0 }}>
      {field()}
    </Modal>
  ));
  return { onClose, [Symbol.dispose]: () => page[Symbol.dispose]() };
}

async function pressTheField() {
  const field = () =>
    document.querySelector<HTMLInputElement>('[role="dialog"] input:not([type="hidden"])');
  await expect.poll(field).not.toBeNull();
  await userEvent.click(field() as HTMLInputElement);
}

test.each(cases)(
  "one Escape closes the list of $name in a Modal, and the next one asks the Modal to close",
  async ({ field, isOpen }) => {
    using page = inAModal(field);
    await pressTheField();
    await expect.poll(isOpen).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(isOpen).toBe(false);
    expect(page.onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.onClose.mock.calls.length).toBe(1);
  },
);

test.each([
  { name: "no dropdown", props: {} },
  {
    name: "a dropdown the app holds closed",
    props: { withDropdown: true, popoverProps: { opened: false } },
  },
  { name: "a duration", props: { type: "duration", withDropdown: true } },
  {
    name: "closeOnEscape off",
    props: { withDropdown: true, popoverProps: { closeOnEscape: false } },
  },
] as const)("an Escape in a TimePicker with $name is the Modal's", async ({ props }) => {
  using page = inAModal(() => <TimePicker label="Start" {...props} />);
  await pressTheField();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.onClose.mock.calls.length).toBe(1);
});

test("an Escape asks the app to close the lists of a TimePicker that it holds open, and not the Modal", async () => {
  const onChange = vi.fn<(opened: boolean) => void>();
  using page = inAModal(() => (
    <TimePicker label="Start" withDropdown popoverProps={{ opened: true, onChange }} />
  ));
  await pressTheField();
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(() => onChange.mock.calls).toEqual([[false], [false]]);
  expect(page.onClose).not.toHaveBeenCalled();
});
