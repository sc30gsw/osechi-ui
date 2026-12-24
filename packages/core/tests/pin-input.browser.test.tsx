import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { Input, PinInput } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const cells = () => [...host.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')];
  return {
    host,
    cells,
    shown: () =>
      cells()
        .map(({ value }) => value || "_")
        .join(""),
    focused: () => cells().findIndex((cell) => cell === document.activeElement),
  };
}

test("real keys type a code across the cells, correct it and leave by Tab", async () => {
  const heard: string[] = [];
  const { cells, shown, focused } = mounted(() => (
    <PinInput
      onChange={(code) => heard.push(code)}
      onComplete={(code) => heard.push(`complete ${code}`)}
    />
  ));
  await userEvent.click(cells()[0]);
  await userEvent.keyboard("12a4");
  expect([shown(), focused()], "typed").toEqual(["12a4", 3]);
  await userEvent.keyboard("{ArrowLeft}3");
  expect([shown(), focused()], "corrected").toEqual(["1234", 3]);
  expect(heard, "the calls").toEqual(["1", "12", "12a", "12a4", "complete 12a4", "1234"]);
  await userEvent.keyboard("{Backspace}{Backspace}");
  expect([shown(), focused()], "deleted").toEqual(["123_", 2]);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(focused(), "Shift+Tab").toBe(1);
  await userEvent.keyboard("{Tab}{Tab}{Tab}");
  expect(focused(), "Tab from the last cell").toBe(-1);
});

test("a real key replaces the character of a pressed cell, pressed on either side of it, and shortcuts with the letter a cell shows still work", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="avcd" />);
  await userEvent.click(cells()[2], { position: { x: 3, y: 10 } });
  await userEvent.keyboard("x");
  expect(shown(), "typed before it").toBe("avxd");
  await userEvent.click(cells()[2], { position: { x: 34, y: 10 } });
  await userEvent.keyboard("y");
  expect(shown(), "typed after it").toBe("avyd");
  await userEvent.click(cells()[0]);
  await userEvent.keyboard("{Control>}ac{/Control}");
  await userEvent.click(cells()[1]);
  await userEvent.keyboard("{Control>}v{/Control}");
  expect(shown(), "copied and pasted as a code").toBe("a___");
});

test("a held code that the app refuses is shown again only after every listener saw the typed character", async () => {
  const seen: string[] = [];
  const { host, cells, shown } = mounted(() => <PinInput value="12" />);
  host.addEventListener("input", (event) => {
    seen.push((event.target as HTMLInputElement).value);
  });
  await userEvent.click(cells()[2]);
  await userEvent.keyboard("3");
  await expect.poll(shown).toBe("12__");
  expect(seen).toEqual(["3"]);
});

test("a PinInput takes the props of a form's field, and shows its error", async () => {
  const made: { form?: ReturnType<typeof codeForm> } = {};
  const codeForm = () =>
    createForm({
      initialValues: { code: "" },
      validate: { code: (code: string) => (code === "1234" ? null : "Wrong code") },
    });
  const { cells, shown } = mounted(() => {
    const form = (made.form = codeForm());
    const field = form.getInputProps("code");
    return <PinInput value={field.value} onChange={field.onChange} error={Boolean(field.error)} />;
  });
  await userEvent.click(cells()[0]);
  await userEvent.keyboard("9999");
  expect(made.form?.getValues().code, "the value").toBe("9999");
  made.form?.validate();
  await expect.poll(() => cells()[0].getAttribute("aria-invalid")).toBe("true");
  made.form?.setFieldValue("code", "");
  flush();
  await expect.poll(shown).toBe("____");
});

test("a code from an async source shows once it arrives, and the next one replaces it", async () => {
  const [account, setAccount] = createSignal("a");
  const codes: Record<string, string> = { a: "1111", b: "22" };
  const { cells, shown } = mounted(() => {
    const code = createMemo(async () => {
      const asked = account();
      await settled();
      return codes[asked];
    });
    return (
      <Loading fallback="Waiting">
        <PinInput value={code()} />
      </Loading>
    );
  });
  await expect.poll(() => cells().length).toBe(4);
  await expect.poll(shown).toBe("1111");
  setAccount("b");
  await expect.poll(shown).toBe("22__");
});

test("a PinInput that goes away in the middle of a change raises nothing", async () => {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => void errors.push(event.message);
  window.addEventListener("error", hear);
  const [asks, setAsks] = createSignal(true);
  const { host, cells } = mounted(() => (
    <Show when={asks()} fallback="Thank you">
      <PinInput autoFocus onComplete={() => setAsks(false)} />
    </Show>
  ));
  await expect.poll(() => document.activeElement === cells()[0]).toBe(true);
  await userEvent.keyboard("1234");
  await settled();
  expect(host.textContent).toBe("Thank you");
  window.removeEventListener("error", hear);
  expect(errors).toEqual([]);
});

test("a filler that writes each cell in one go fills them all", async () => {
  const heard: string[] = [];
  const { cells, shown } = mounted(() => <PinInput onComplete={(code) => heard.push(code)} />);
  for (const [index, cell] of cells().entries()) {
    cell.value = String(index + 1);
    cell.dispatchEvent(new InputEvent("input", { bubbles: true }));
  }
  expect(shown()).toBe("1234");
  expect(heard).toEqual(["1234"]);
});

test("a press on the label of an Input.Wrapper gives the first cell the focus", async () => {
  const { host, focused } = mounted(() => (
    <Input.Wrapper label="Code">
      <PinInput />
    </Input.Wrapper>
  ));
  await userEvent.click(host.querySelector("label") as HTMLLabelElement);
  expect(focused()).toBe(0);
});
