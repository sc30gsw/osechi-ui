import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";

const { OsechiProvider, PhoneInput } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const still = { transitionProps: { duration: 0 } } as const;

function mounted(view: () => JSX.Element) {
  const gate = openSolidDiagnosticsGate({ exclusive: true });
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <OsechiProvider>{view()}</OsechiProvider>, host);
  onTestFinished(() => {
    dispose();
    host.remove();
    expect(gate.finishDescribed()).toEqual([]);
  });
  flush();
  const input = host.querySelector<HTMLInputElement>('input[type="tel"]');
  const button = host.querySelector<HTMLButtonElement>('button[role="combobox"]');
  if (input === null || button === null) throw new Error("The page holds no PhoneInput.");
  return { host, input, button };
}

const optionNames = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].map(
    (option) => option.textContent,
  );

const optionOf = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((option) =>
    option.textContent.startsWith(name),
  );

const isOpen = (button: HTMLElement) => button.getAttribute("aria-expanded") === "true";

test("each digit typed is written in the format of the country, and the app hears the number, its text and its country", async () => {
  const onChange = vi.fn<NonNullable<Library.PhoneInputProps["onChange"]>>();
  const { input } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="us" onChange={onChange} />
  ));
  expect(input.value).toBe("+1 ");
  await userEvent.click(input);
  await userEvent.keyboard("{End}20a25551234");
  expect(input.value).toBe("+1 (202) 555-1234");
  expect(onChange).toHaveBeenCalledTimes(10);
  expect(onChange).toHaveBeenLastCalledWith("+12025551234", {
    formattedValue: "+1 (202) 555-1234",
    country: expect.objectContaining({ iso2: "us", dialCode: "1" }),
  });
});

test("Backspace and Delete erase the digit past a mark, and the caret stays beside its digit", async () => {
  const { input } = mounted(() => <PhoneInput label="Phone" defaultValue="+12025551234" />);
  input.focus();
  input.setSelectionRange(9, 9);
  await userEvent.keyboard("{Backspace}");
  expect([input.value, input.selectionStart]).toEqual(["+1 (205) 551-234", 6]);
  await userEvent.keyboard("2");
  expect([input.value, input.selectionStart]).toEqual(["+1 (202) 555-1234", 7]);
  await userEvent.keyboard("{Delete}");
  expect([input.value, input.selectionStart]).toEqual(["+1 (202) 551-234", 7]);
});

test("erasing selected marks alone erases no digit", async () => {
  const { input } = mounted(() => <PhoneInput label="Phone" defaultValue="+12025551234" />);
  input.focus();
  for (const [from, to] of [
    [7, 9],
    [7, 8],
  ] as const) {
    for (const key of ["{Backspace}", "{Delete}"]) {
      input.setSelectionRange(from, to);
      await userEvent.keyboard(key);
      expect([input.value, input.selectionStart], `${key} ${from}-${to}`).toEqual([
        "+1 (202) 555-1234",
        7,
      ]);
    }
  }
});

test("a press beside the countries leaves the focus in the search field", async () => {
  const { button } = mounted(() => (
    <PhoneInput
      label="Phone"
      onlyCountries={["us", "jp"]}
      preferredCountries={["us"]}
      nothingFoundMessage="None"
      comboboxProps={still}
    />
  ));
  await userEvent.click(button);
  await vi.waitFor(() => expect(document.activeElement).toHaveAttribute("placeholder"));
  const search = document.activeElement as HTMLInputElement;
  await userEvent.keyboard("zz");
  await userEvent.click(
    await vi.waitFor(() => {
      const message = document.querySelector<HTMLElement>('[class*="ComboboxEmpty-root"]');
      if (message === null) throw new Error("There is no message.");
      return message;
    }),
  );
  expect(document.activeElement).toBe(search);
  await userEvent.dblClick(search);
  expect([search.selectionStart, search.selectionEnd]).toEqual([0, 2]);
});

test("a press on another country keeps the digits, gives the field the focus and puts the caret after the dial code", async () => {
  const onChange = vi.fn();
  const onCountryChange = vi.fn();
  const { input, button } = mounted(() => (
    <PhoneInput
      label="Phone"
      defaultValue="+12025551234"
      comboboxProps={still}
      onChange={onChange}
      onCountryChange={onCountryChange}
    />
  ));
  expect(button.getAttribute("aria-label")).toBe("United States");
  await userEvent.click(button);
  await vi.waitFor(() => expect(document.activeElement).toHaveAttribute("placeholder"));
  await userEvent.click(optionOf("Germany") as HTMLElement);
  expect(input.value).toBe("+49 2025 551234");
  await expect.poll(() => isOpen(button)).toBe(false);
  expect(document.activeElement).toBe(input);
  expect(input.selectionStart).toBe(4);
  expect(button.getAttribute("aria-label")).toBe("Germany");
  expect(onCountryChange.mock.calls.map(([{ iso2 }]) => iso2)).toEqual(["de"]);
  expect(onChange.mock.calls.map(([value]) => value)).toEqual(["+492025551234"]);
});

test("the keys open the countries on the chosen one, search them and choose, and Escape gives the button the focus back", async () => {
  const { input, button } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="fr" comboboxProps={still} />
  ));
  button.focus();
  await userEvent.keyboard("{ArrowDown}");
  await vi.waitFor(() => expect(document.activeElement).toHaveAttribute("placeholder"));
  const search = document.activeElement as HTMLInputElement;
  await vi.waitFor(() =>
    expect(document.getElementById(search.getAttribute("aria-activedescendant") ?? "")).toBe(
      optionOf("France"),
    ),
  );
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(document.activeElement).toBe(button));
  expect(isOpen(button)).toBe(false);

  await userEvent.keyboard("{ArrowDown}");
  await vi.waitFor(() => expect(document.activeElement).toBe(search));
  await userEvent.keyboard("+81");
  await vi.waitFor(() => expect(optionNames()[0]).toBe("Japan+81"));
  await atRest();
  await userEvent.keyboard("{Enter}");
  expect(input.value).toBe("+81 ");
  expect(document.activeElement).toBe(input);
  await userEvent.keyboard("9012345678");
  expect(input.value).toBe("+81 90 1234 5678");
});

test("without a search the button keeps the focus and its keys choose the country", async () => {
  const { input, button } = mounted(() => (
    <PhoneInput
      label="Phone"
      defaultCountry="us"
      onlyCountries={["us", "ca", "jp"]}
      searchable={false}
      comboboxProps={still}
    />
  ));
  await userEvent.click(button);
  await atRest();
  expect(document.activeElement).toBe(button);
  expect(optionNames()).toEqual(["United States+1", "Canada+1", "Japan+81"]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(input.value).toBe("+81 ");
});

test("an edit that the app does not take goes, with the country it chose", async () => {
  const onCountryChange = vi.fn();
  const { input, button } = mounted(() => (
    <PhoneInput
      label="Phone"
      value="+12025551234"
      withCountryAutoDetect
      onCountryChange={onCountryChange}
    />
  ));
  await userEvent.click(input);
  await userEvent.keyboard("{End}{Backspace}");
  await atRest();
  expect(input.value).toBe("+1 (202) 555-1234");
  await userEvent.fill(input, "+447911123456");
  await atRest();
  expect(input.value).toBe("+1 (202) 555-1234");
  expect(button.getAttribute("aria-label")).toBe("United States");
  expect(onCountryChange.mock.calls.map(([{ iso2 }]) => iso2)).toEqual(["gb", "us"]);
});

test("a value the app writes chooses its country and tells it once, and an edit the app takes stays", async () => {
  const onCountryChange = vi.fn();
  const [value, setValue] = createSignal("");
  const { input, button } = mounted(() => (
    <PhoneInput
      label="Phone"
      value={value()}
      onChange={(next) => setValue(next)}
      onCountryChange={onCountryChange}
    />
  ));
  expect([input.value, button.getAttribute("aria-label")]).toEqual(["", "Select country"]);
  setValue("+12045551234");
  await atRest();
  expect(input.value).toBe("+1 (204) 555-1234");
  expect(onCountryChange.mock.calls.map(([{ iso2 }]) => iso2)).toEqual(["ca"]);
  await userEvent.click(input);
  await userEvent.keyboard("{End}{Backspace}");
  await atRest();
  expect([input.value, value()]).toEqual(["+1 (204) 555-123", "+1204555123"]);
  setValue("");
  await atRest();
  expect([input.value, button.getAttribute("aria-label")]).toEqual(["", "Canada"]);
  expect(onCountryChange).toHaveBeenCalledTimes(1);
});

test("a national value has no dial code, and a country chosen later gives it one", async () => {
  const onChange = vi.fn();
  const { input, button } = mounted(() => (
    <PhoneInput
      label="Phone"
      valueFormat="national"
      defaultValue="2025551234"
      comboboxProps={still}
      onChange={onChange}
    />
  ));
  expect(input.value).toBe("2025551234");
  await userEvent.click(button);
  await userEvent.click(optionOf("United States") as HTMLElement);
  expect(input.value).toBe("+1 (202) 555-1234");
  expect(onChange).toHaveBeenLastCalledWith("2025551234", {
    formattedValue: "+1 (202) 555-1234",
    country: expect.objectContaining({ iso2: "us" }),
  });
});

test("without international the field hides the dial code and drops a pasted one", async () => {
  const onChange = vi.fn();
  const { input } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="gb" international={false} onChange={onChange} />
  ));
  expect(input.value).toBe("");
  await userEvent.fill(input, "+44 7911 123456");
  expect(input.value).toBe("7911 123456");
  await userEvent.fill(input, "07911 123457");
  expect(input.value).toBe("7911 123457");
  expect(onChange).toHaveBeenLastCalledWith("+447911123457", expect.anything());
});

test("an x starts an extension, which the value keeps", async () => {
  const onChange = vi.fn();
  const { input } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="us" withExtension onChange={onChange} />
  ));
  expect(input.inputMode).toBe("text");
  await userEvent.click(input);
  await userEvent.keyboard("{End}2025551234x12");
  expect(input.value).toBe("+1 (202) 555-1234 x12");
  expect(onChange).toHaveBeenLastCalledWith("+12025551234x12", {
    formattedValue: "+1 (202) 555-1234 x12",
    country: expect.objectContaining({ iso2: "us" }),
    extension: "12",
  });
});

test("a reset of the form brings the first number and its country back", async () => {
  const { host, input, button } = mounted(() => (
    <form>
      <PhoneInput label="Phone" name="phone" defaultValue="+12025551234" withCountryAutoDetect />
    </form>
  ));
  await userEvent.fill(input, "+81 9012345678");
  expect(button.getAttribute("aria-label")).toBe("Japan");
  host.querySelector("form")?.reset();
  await expect.poll(() => input.value).toBe("+1 (202) 555-1234");
  expect(button.getAttribute("aria-label")).toBe("United States");
});

test("a country that leaves the list gives its place to the first one", async () => {
  const onCountryChange = vi.fn();
  const [only, setOnly] = createSignal<readonly string[]>(["us", "jp"]);
  const { button } = mounted(() => (
    <PhoneInput
      label="Phone"
      defaultCountry="us"
      onlyCountries={only()}
      onCountryChange={onCountryChange}
    />
  ));
  setOnly(["jp", "fr"]);
  await atRest();
  expect(button.getAttribute("aria-label")).toBe("Japan");
  expect(onCountryChange.mock.calls.map(([{ iso2 }]) => iso2)).toEqual(["jp"]);
});

test.each(["disabled", "readonly"] as const)("%s keeps the countries closed", async (state) => {
  const { input, button } = mounted(() => (
    <PhoneInput label="Phone" defaultValue="+12025551234" {...{ [state]: true }} />
  ));
  expect(button.disabled).toBe(true);
  await userEvent.click(button, { force: true });
  await atRest();
  expect(isOpen(button)).toBe(false);
  expect(input.value).toBe("+1 (202) 555-1234");
});

test("the browser fills in a national number, whose prefix goes", async () => {
  const { input } = mounted(() => <PhoneInput label="Phone" defaultCountry="gb" />);
  input.value = "07911123456";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await atRest();
  expect(input.value).toBe("+44 7911 123456");
});

test("Enter chooses the country that is marked, also when another one came before it while the list is open", async () => {
  const onCountryChange = vi.fn<NonNullable<Library.PhoneInputProps["onCountryChange"]>>();
  const [preferred, setPreferred] = createSignal<string[]>([]);
  const { button } = mounted(() => (
    <PhoneInput
      label="Phone"
      defaultCountry="us"
      onlyCountries={["jp", "us", "vn"]}
      preferredCountries={preferred()}
      onCountryChange={onCountryChange}
      comboboxProps={still}
    />
  ));
  await userEvent.click(button);
  await atRest();
  setPreferred(["vn"]);
  flush();
  await atRest();
  await userEvent.keyboard("{Enter}");
  await atRest();
  expect(button.textContent).toBe("US");
  expect(onCountryChange).not.toHaveBeenCalled();
});

test("a list with no country, no search and no message shows no empty box", async () => {
  const { button } = mounted(() => (
    <PhoneInput label="Phone" onlyCountries={["xx"]} searchable={false} comboboxProps={still} />
  ));
  await userEvent.click(button);
  await atRest();
  const dropdown = document.querySelector<HTMLElement>(".osechi-PhoneInput-dropdown");
  expect([isOpen(button), dropdown?.checkVisibility()]).toEqual([true, false]);
});

test("the countries that a search left out stay out of view while the list closes, and are back when it opens again", async () => {
  const { button } = mounted(() => <PhoneInput label="Phone" defaultCountry="us" />);
  await userEvent.click(button);
  await atRest();
  await userEvent.keyboard("viet");
  await atRest();
  expect(optionNames()).toHaveLength(1);
  const visible = () =>
    [...document.querySelectorAll('[role="option"]')].filter((option) => option.checkVisibility());
  const drawn: number[] = [];
  const look = () => {
    drawn.push(visible().length);
    frame = requestAnimationFrame(look);
  };
  let frame = requestAnimationFrame(look);
  onTestFinished(() => cancelAnimationFrame(frame));
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(visible()).toEqual([]));
  expect(Math.max(...drawn)).toBe(1);
  await userEvent.click(button);
  await atRest();
  expect(visible().length).toBeGreaterThan(200);
});

test("after a search that was given up, ArrowDown marks the chosen country again and Enter keeps it", async () => {
  const onCountryChange = vi.fn<NonNullable<Library.PhoneInputProps["onCountryChange"]>>();
  const { button } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="us" onCountryChange={onCountryChange} />
  ));
  await userEvent.click(button);
  await atRest();
  await userEvent.keyboard("viet{Escape}");
  await vi.waitFor(() => expect(document.activeElement).toBe(button));
  await userEvent.keyboard("{ArrowDown}");
  await vi.waitFor(() => expect(document.activeElement).toHaveAttribute("placeholder"));
  await atRest();
  expect(document.activeElement).toHaveValue("");
  const marked = document.activeElement?.getAttribute("aria-activedescendant") ?? "";
  expect(document.getElementById(marked)?.textContent).toBe("United States+1");
  await userEvent.keyboard("{Enter}");
  expect(button.textContent).toBe("US");
  expect(onCountryChange).not.toHaveBeenCalled();
});

test("a letter on the closed country button goes to the next country after the chosen one", async () => {
  const { button } = mounted(() => (
    <PhoneInput label="Phone" defaultCountry="us" onlyCountries={["ua", "us", "uy"]} />
  ));
  button.focus();
  await userEvent.keyboard("u");
  await vi.waitFor(() => expect(document.activeElement).toHaveAttribute("placeholder"));
  await atRest();
  const marked = document.activeElement?.getAttribute("aria-activedescendant") ?? "";
  expect(document.getElementById(marked)?.textContent).toBe("Uruguay+598");
});
