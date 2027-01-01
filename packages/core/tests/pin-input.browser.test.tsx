import { type JSX, render } from "@solidjs/web";
import { createEffect, createMemo, createSignal, flush, Loading, onSettled, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { createPinInput, Input, PinInput } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

const heldDown = />\}$/;

async function untilHeard(type: "click" | "keyup", times: number, send: () => Promise<void>) {
  let left = times;
  let done = () => {};
  const all = new Promise<void>((resolve) => {
    done = resolve;
  });
  const hear = () => {
    left -= 1;
    if (left === 0) done();
  };
  window.addEventListener(type, hear, true);
  await send();
  await all;
  window.removeEventListener(type, hear, true);
}

const click = (element: Element, options?: Parameters<typeof userEvent.click>[1]) =>
  untilHeard("click", 1, () => userEvent.click(element, options));

const keyboard = (keys: string) =>
  untilHeard(
    "keyup",
    (keys.match(/\{[^}]+\}|./g) ?? []).filter((key) => !heldDown.test(key)).length,
    () => userEvent.keyboard(keys),
  );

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
  await click(cells()[0]);
  await keyboard("12a4");
  expect([shown(), focused()], "typed").toEqual(["12a4", 3]);
  await keyboard("{ArrowLeft}3");
  expect([shown(), focused()], "corrected").toEqual(["1234", 3]);
  expect(heard, "the calls").toEqual(["1", "12", "12a", "12a4", "complete 12a4", "1234"]);
  await keyboard("{Backspace}{Backspace}");
  expect([shown(), focused()], "deleted").toEqual(["123_", 2]);
  await keyboard("{Shift>}{Tab}{/Shift}");
  expect(focused(), "Shift+Tab").toBe(1);
  await userEvent.keyboard("{Tab}{Tab}{Tab}");
  await expect.poll(focused, { message: "Tab from the last cell" }).toBe(-1);
});

test("a real key replaces the character of a pressed cell, pressed on either side of it, and shortcuts with the letter a cell shows still work", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="avcd" />);
  await click(cells()[2], { position: { x: 3, y: 10 } });
  await keyboard("x");
  expect(shown(), "typed before it").toBe("avxd");
  await click(cells()[2], { position: { x: 34, y: 10 } });
  await keyboard("y");
  expect(shown(), "typed after it").toBe("avyd");
  await click(cells()[0]);
  await keyboard("{Control>}ac{/Control}");
  await click(cells()[1]);
  await keyboard("{Control>}v{/Control}");
  expect(shown(), "copied and pasted as a code").toBe("a___");
});

test("a held code that the app refuses is shown again only after every listener saw the typed character", async () => {
  const seen: string[] = [];
  const { host, cells, shown } = mounted(() => <PinInput value="12" />);
  host.addEventListener("input", (event) => {
    seen.push((event.target as HTMLInputElement).value);
  });
  await click(cells()[2]);
  await keyboard("3");
  await expect.poll(shown).toBe("12__");
  expect(seen).toEqual(["3"]);
});

test("an effect and onSettled of the app that run before the PinInput's own fill and focus its cells", async () => {
  const { shown, focused } = mounted(() => {
    const code = createPinInput();
    createEffect(
      () => true,
      () => code.setValue("12"),
    );
    onSettled(() => code.focus(2));
    return <PinInput controller={code} />;
  });
  await settled();
  expect([shown(), focused()]).toEqual(["12__", 2]);
});

test("a command shows the code the app makes of it, not the one it asked for", async () => {
  const made: { code?: ReturnType<typeof createPinInput> } = {};
  const { shown } = mounted(() => {
    const [value, setValue] = createSignal("12");
    const code = createPinInput({
      value,
      onChange: (next) => setValue(next === "0000" ? "" : next.toUpperCase()),
    });
    made.code = code;
    return <PinInput controller={code} />;
  });
  made.code?.setValue("ab");
  flush();
  await settled();
  expect(shown(), "upper case").toBe("AB__");
  made.code?.setValue("0000");
  flush();
  await settled();
  expect(shown(), "dropped").toBe("____");
});

test("a code that the app clears as it hears of it leaves the cells empty and is not complete", async () => {
  const completed: string[] = [];
  const made: { code?: ReturnType<typeof createPinInput> } = {};
  const { cells, shown } = mounted(() => {
    const code = createPinInput({
      defaultValue: "12",
      onChange: (next) => {
        if (next.startsWith("0000")) code.clear();
      },
      onComplete: (next) => completed.push(next),
    });
    made.code = code;
    return <PinInput controller={code} />;
  });
  made.code?.setValue("0000");
  flush();
  await settled();
  expect([shown(), made.code?.value()], "by a command").toEqual(["____", ""]);
  await click(cells()[0]);
  await keyboard("0000");
  await settled();
  expect([shown(), made.code?.value()], "by keys").toEqual(["____", ""]);
  expect(completed).toEqual([]);
  made.code?.setValue("1234");
  flush();
  await settled();
  expect(completed, "the next whole code").toEqual(["1234"]);
});

test("a code whose onChange throws is forgotten", async () => {
  const heard: string[] = [];
  const made: { code?: ReturnType<typeof createPinInput>; set?: (value: string) => void } = {};
  mounted(() => {
    const [value, setValue] = createSignal("1");
    const code = createPinInput({
      length: 2,
      value,
      onChange: (next) => {
        if (next === "12") throw new Error("refused");
        heard.push(next);
        setValue(next);
      },
      onComplete: (next) => heard.push(`complete ${next}`),
    });
    Object.assign(made, { code, set: setValue });
    return <PinInput controller={code} />;
  });
  expect(() => made.code?.setValue("12")).toThrow("refused");
  made.set?.("");
  flush();
  made.code?.setFieldValue(0, "5");
  flush();
  await settled();
  expect(heard).toEqual(["5"]);
});

test("a command that only moves the focus works while the code still loads", () => {
  const made: { code?: ReturnType<typeof createPinInput> } = {};
  mounted(() => {
    const value = createMemo(() => new Promise<string>(() => {}));
    const code = createPinInput({ value });
    made.code = code;
    return (
      <Loading fallback="Loading">
        <PinInput controller={code} />
      </Loading>
    );
  });
  expect(() => {
    made.code?.focus(0);
    made.code?.focusNext();
    made.code?.focusPrevious();
  }).not.toThrow();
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
  await click(cells()[0]);
  await keyboard("9999");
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

test("a character refused while the next code still loads brings back the code on the page", async () => {
  const [account, setAccount] = createSignal("a");
  const codes: Record<string, string> = { a: "11", b: "22" };
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => void errors.push(event.message);
  window.addEventListener("error", hear);
  const loads: (() => void)[] = [];
  const land = () => {
    for (const each of loads.splice(0)) each();
  };
  const { cells, shown } = mounted(() => {
    const code = createMemo(async () => {
      const asked = account();
      await new Promise<void>((resolve) => loads.push(resolve));
      return codes[asked];
    });
    return (
      <Loading fallback="Waiting">
        <PinInput value={code()} />
      </Loading>
    );
  });
  land();
  await expect.poll(() => cells().length).toBe(4);
  await expect.poll(shown).toBe("11__");
  await click(cells()[2]);
  setAccount("b");
  await keyboard("3");
  await settled();
  expect(shown(), "it loads").toBe("11__");
  land();
  await expect.poll(shown).toBe("22__");
  window.removeEventListener("error", hear);
  expect(errors).toEqual([]);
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
  await keyboard("1234");
  await expect.poll(() => host.textContent).toBe("Thank you");
  await settled();
  window.removeEventListener("error", hear);
  expect(errors).toEqual([]);
});

test("a PinInput with autoFocus leaves the focus where a character typed right after it mounts moved it", async () => {
  const { cells, focused } = mounted(() => <PinInput autoFocus />);
  const [first] = cells();
  first.focus();
  first.value = "1";
  first.dispatchEvent(new InputEvent("input", { bubbles: true }));
  expect(focused()).toBe(1);
  await settled();
  expect(focused()).toBe(1);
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
  await click(host.querySelector("label") as HTMLLabelElement);
  expect(focused()).toBe(0);
});

type SignIn = { readonly code: string };

function whileItsUpdateLoads(taken: (code: string) => SignIn | undefined | "refused") {
  const [signIn, setSignIn] = createSignal<SignIn | undefined>({ code: "" });
  const heard: string[] = [];
  const loads: (() => void)[] = [];
  const page = mounted(() => {
    const checked = createMemo(async () => {
      const code = signIn()?.code ?? "gone";
      await new Promise<void>((resolve) => loads.push(resolve));
      return `Checked ${code}`;
    });
    return (
      <form>
        <Show when={signIn()}>
          {(held) => (
            <PinInput
              name="code"
              value={held().code}
              onChange={(code) => {
                heard.push(code);
                const next = taken(code);
                if (next !== "refused") setSignIn(next);
              }}
              onComplete={(code) => heard.push(`complete ${code}`)}
            />
          )}
        </Show>
        <Loading fallback="Loading">
          <p>{checked()}</p>
        </Loading>
      </form>
    );
  });
  const note = () => page.host.querySelector("p")?.textContent;
  return {
    ...page,
    heard,
    note,
    sent: () => new FormData(page.host.querySelector("form") as HTMLFormElement).get("code"),
    lands: async (told: string) => {
      for (const each of loads.splice(0)) each();
      await expect.poll(note).toBe(told);
    },
  };
}

test("characters typed while the app's update loads are kept, reach the form and complete the code, and a refused one takes none away", async () => {
  const page = whileItsUpdateLoads((code) => (code.includes("9") ? "refused" : { code }));
  await page.lands("Checked ");
  await click(page.cells()[0]);
  await keyboard("123");
  await settled();
  expect(page.note(), "it loads").toBe("Checked ");
  expect([page.shown(), page.focused(), page.sent()], "typed").toEqual(["123_", 3, "123"]);
  await keyboard("-");
  await settled();
  expect([page.shown(), page.focused()], "a character the type refuses").toEqual(["123_", 3]);
  await keyboard("9");
  await settled();
  expect([page.shown(), page.sent()], "a code the app refuses").toEqual(["123_", "123"]);
  await click(page.cells()[3]);
  await keyboard("4{Backspace}");
  await settled();
  expect(page.note(), "it still loads").toBe("Checked ");
  expect([page.shown(), page.focused()], "deleted").toEqual(["123_", 3]);
  await page.lands("Checked 123");
  expect([page.shown(), page.sent()], "loaded").toEqual(["123_", "123"]);
  expect(page.heard).toEqual([
    "1",
    "12",
    "123",
    "123",
    "1239",
    "complete 1239",
    "1234",
    "complete 1234",
    "123",
  ]);
});

test("a change that takes the PinInput off the page once the app's update has loaded raises no error", async () => {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => void errors.push(event.message);
  window.addEventListener("error", hear);
  const page = whileItsUpdateLoads(() => undefined);
  await page.lands("Checked ");
  await click(page.cells()[0]);
  await keyboard("12");
  await settled();
  expect(page.cells(), "it loads").toHaveLength(4);
  await page.lands("Checked gone");
  expect(page.cells(), "loaded").toHaveLength(0);
  window.removeEventListener("error", hear);
  expect(errors).toEqual([]);
});

function keyInOneTask(characters: string) {
  for (const character of characters) {
    const cell = document.activeElement;
    const goesOn = cell?.dispatchEvent(
      new KeyboardEvent("keydown", { key: character, bubbles: true, cancelable: true }),
    );
    if (goesOn) document.execCommand("insertText", false, character);
  }
}

test("keys that come faster than the page answers change the last cell alone, and the code completes once", async () => {
  const page = whileItsUpdateLoads((code) => ({ code }));
  await page.lands("Checked ");
  await click(page.cells()[0]);
  keyInOneTask("1234567");
  await settled();
  expect([page.shown(), page.focused(), page.sent()]).toEqual(["1237", 3, "1237"]);
  expect(page.heard).toEqual(["1", "12", "123", "1234", "complete 1234", "1235", "1236", "1237"]);
});

test("each of several fast characters is asked for alone while the app refuses them, and an accepted one after a refused one is kept", async () => {
  const heard: string[] = [];
  const refusing = mounted(() => <PinInput value="12" onChange={(code) => heard.push(code)} />);
  await click(refusing.cells()[3]);
  keyInOneTask("345");
  await settled();
  expect(heard, "refused by the app").toEqual(["12 3", "12 4", "12 5"]);
  expect(refusing.shown()).toBe("12__");
  const digits = mounted(() => {
    const [code, setCode] = createSignal("");
    return <PinInput type="number" value={code()} onChange={(value) => setCode(value)} />;
  });
  await click(digits.cells()[0]);
  keyInOneTask("ab1");
  await settled();
  expect(digits.shown(), "refused by the type").toBe("1___");
});

test("while the app's update loads, the cell with the focus hides its placeholder", async () => {
  const page = whileItsUpdateLoads((code) => ({ code }));
  await page.lands("Checked ");
  await click(page.cells()[0]);
  await keyboard("1");
  await settled();
  expect(page.note(), "it loads").toBe("Checked ");
  expect(page.focused()).toBe(1);
  expect(page.cells().map(({ placeholder }) => placeholder)).toEqual(["○", "", "○", "○"]);
});

test("text that is being composed stays as the app's update lands", async () => {
  const page = whileItsUpdateLoads((code) => ({ code }));
  await page.lands("Checked ");
  await click(page.cells()[0]);
  await keyboard("1");
  const second = page.cells()[1];
  second.value = "´";
  second.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await page.lands("Checked 1");
  expect(page.shown(), "it landed").toBe("1´__");
  second.value = "e";
  second.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect([page.shown(), page.focused()], "composed").toEqual(["1e__", 2]);
});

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

test("a composed character the app refuses is asked for once", async () => {
  const heard: string[] = [];
  const { cells, shown } = mounted(() => (
    <PinInput value="1" onChange={(code) => heard.push(code)} />
  ));
  const last = cells()[3];
  await click(last);
  last.value = "e";
  last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await settled();
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(heard).toEqual(["1  e"]);
  expect(shown()).toBe("1___");
});

type Composing = { readonly texts: readonly string[]; readonly end: string };

function composeIn(cell: HTMLInputElement, { texts, end }: Composing) {
  for (const text of texts) {
    cell.value = text;
    cell.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  }
  cell.value = end;
  cell.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
}

test.for([
  {
    name: "a word composed in the first cell fills the cells after it",
    given: "",
    index: 0,
    composing: { texts: ["a", "abc"], end: "abc" },
    shown: "abc_",
    heard: ["a", "abc"],
  },
  {
    name: "a word that only the end of a composition brings takes the first cell's place",
    given: "z",
    index: 0,
    composing: { texts: [], end: "abc" },
    shown: "abc_",
    heard: ["abc"],
  },
  {
    name: "a character composed before the one the last cell shows takes its place",
    given: "abcd",
    index: 3,
    composing: { texts: ["ed"], end: "ed" },
    shown: "abce",
    heard: ["abce"],
  },
  {
    name: "a composition that ends in the character the cell shows changes nothing",
    given: "ab",
    index: 1,
    composing: { texts: [], end: "b" },
    shown: "ab__",
    heard: [],
  },
])("$name", async ({ given, index, composing, shown, heard }) => {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => void errors.push(event.message);
  window.addEventListener("error", hear);
  cleanups.push(() => window.removeEventListener("error", hear));
  const told: string[] = [];
  const page = mounted(() => (
    <PinInput defaultValue={given} onChange={(code) => told.push(code)} />
  ));
  await click(page.cells()[index]);
  composeIn(page.cells()[index], composing);
  await settled();
  expect({ shown: page.shown(), heard: told, errors }).toEqual({ shown, heard, errors: [] });
});

test("a key of a composition leaves the code alone", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="ab" />);
  await click(cells()[1]);
  const goesOn = cells()[1].dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Backspace",
      isComposing: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  await settled();
  expect({ goesOn, shown: shown() }).toEqual({ goesOn: true, shown: "ab__" });
});

test("the character that a composition brought is taken again when it is typed over itself without a key", async () => {
  const heard: string[] = [];
  const { cells, focused } = mounted(() => <PinInput onChange={(code) => heard.push(code)} />);
  const [first] = cells();
  await click(first);
  composeIn(first, { texts: ["a"], end: "a" });
  await settled();
  await click(first);
  first.value = "a";
  first.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await settled();
  expect({ heard, focused: focused() }).toEqual({ heard: ["a", "a"], focused: 1 });
});

test("autoFocus takes the focus from what had it as the PinInput comes on the page", async () => {
  const other = document.body.appendChild(document.createElement("button"));
  other.focus();
  const { focused } = mounted(() => <PinInput autoFocus />);
  await settled();
  await settled();
  expect(focused()).toBe(0);
  other.remove();
});

test("text composed on in the last cell changes that cell alone", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="abc" />);
  const last = cells()[3];
  await click(last);
  for (const text of ["d", "de", "def"]) {
    last.value = text;
    last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  }
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(shown()).toBe("abcf");
});

test("text composed on in a cell the focus does not leave changes that cell alone", async () => {
  const { cells, shown } = mounted(() => <PinInput manageFocus={false} defaultValue="12" />);
  const third = cells()[2];
  await click(third);
  for (const text of ["a", "ab", "abc"]) {
    third.value = text;
    third.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  }
  third.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(shown()).toBe("12c_");
});

test("text a composition ends with in the last cell, unlike what it showed, changes that cell alone", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="abc" />);
  const last = cells()[3];
  await click(last);
  last.value = "d e f";
  last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  last.value = "def";
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(shown()).toBe("abcf");
});

test("a refused character at the end of a composition leaves the last cell as it is", async () => {
  const composedInTheLast = async (props: Library.PinInputProps, texts: string[], end: string) => {
    const heard: string[] = [];
    const page = mounted(() => <PinInput {...props} onChange={(code) => heard.push(code)} />);
    const last = page.cells()[3];
    await click(last);
    for (const text of texts) {
      last.value = text;
      last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    }
    last.value = end;
    last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    await settled();
    return { heard, shown: page.shown() };
  };
  expect(
    await composedInTheLast({ defaultValue: "abc" }, ["d", "de", "def"], "def "),
    "a space after a word",
  ).toEqual({ heard: ["abcd", "abce", "abcf"], shown: "abcf" });
  expect(
    await composedInTheLast({ type: "number", defaultValue: "1234" }, ["n", "ni", "nih"], "你好吗"),
    "a word in a code of digits",
  ).toEqual({ heard: [], shown: "1234" });
});

test("the last cell shows its character alone once a composition gives back a refused one", async () => {
  const { cells, shown } = mounted(() => <PinInput defaultValue="abc" />);
  const last = cells()[3];
  await click(last);
  for (const text of ["d", "de", "def", "def "]) {
    last.value = text;
    last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    await settled();
  }
  last.value = "def";
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(shown()).toBe("abcf");
});

test("a character composed right after the composition of the cell before it ended is taken", async () => {
  const heard: string[] = [];
  const { cells, shown } = mounted(() => <PinInput onChange={(code) => heard.push(code)} />);
  const [first, second] = cells();
  await click(first);
  first.value = "a";
  first.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  first.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  second.value = "b";
  second.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await settled();
  expect({ heard, shown: shown() }).toEqual({ heard: ["a", "ab"], shown: "ab__" });
});

test("the input event that follows the end of a composition in some browsers asks for nothing", async () => {
  const heard: string[] = [];
  const [code, setCode] = createSignal("abc");
  const { cells, shown } = mounted(() => (
    <PinInput
      value={code()}
      onChange={(value) => setCode(value)}
      onComplete={(whole) => {
        heard.push(whole);
        setCode("");
      }}
    />
  ));
  const last = cells()[3];
  await click(last);
  last.value = "d";
  last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  last.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await settled();
  expect({ heard, shown: shown() }).toEqual({ heard: ["abcd"], shown: "____" });
});

test("the input event after a composition of several characters asks for the code once", async () => {
  const heard: string[] = [];
  const { cells, shown } = mounted(() => (
    <PinInput defaultValue="abc" onChange={(code) => heard.push(code)} />
  ));
  const last = cells()[3];
  await click(last);
  last.value = "de ";
  last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  last.value = "def";
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  last.dispatchEvent(new InputEvent("input", { bubbles: true }));
  last.value = "g";
  last.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await settled();
  expect({ heard, shown: shown() }).toEqual({ heard: ["abcf", "abcg"], shown: "abcg" });
});

test("text composed on in the last cell of a length that is no whole number changes that cell alone", async () => {
  const { cells, shown } = mounted(() => <PinInput length={4.5} defaultValue="abc" />);
  const last = cells()[3];
  await click(last);
  for (const text of ["d", "de", "def"]) {
    last.value = text;
    last.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  }
  last.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await settled();
  expect(shown()).toBe("abcf");
});

test("text composed on in the last cell on the page changes that cell alone while a new length loads", async () => {
  const composedAsTheLengthGoes = async (
    from: number,
    to: number,
    index: number,
    texts: string[],
  ) => {
    const [asked, setAsked] = createSignal(from);
    const loads: (() => void)[] = [];
    const page = mounted(() => {
      const checked = createMemo(async () => {
        const next = asked();
        if (next !== from) await new Promise<void>((resolve) => loads.push(resolve));
        return next;
      });
      return (
        <Loading fallback="Waiting">
          <PinInput length={asked()} defaultValue="abc" />
          <p>{checked()}</p>
        </Loading>
      );
    });
    await expect.poll(() => page.cells().length).toBe(from);
    const cell = page.cells()[index];
    await click(cell);
    setAsked(to);
    await settled();
    for (const text of texts) {
      cell.value = text;
      cell.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    }
    cell.value = "def";
    cell.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    await settled();
    for (const land of loads) land();
    await expect.poll(() => page.cells().length).toBe(to);
    return page.shown();
  };
  expect(await composedAsTheLengthGoes(4, 6, 3, ["d", "de", "def"]), "to more cells").toBe(
    "abcf__",
  );
  expect(await composedAsTheLengthGoes(6, 4, 5, ["d", "de", "def"]), "to fewer cells").toBe("abc_");
  expect(
    await composedAsTheLengthGoes(6, 4, 5, ["de "]),
    "to fewer cells, with a refused text before the end",
  ).toBe("abc_");
});

test("a cell that a new length removes tells the app nothing while that length loads", async () => {
  const refused = { type: "number", composing: { texts: ["12 3"], end: "12 3" } } as const;
  const onlyItsEnd = { type: /^.+$/, composing: { texts: [], end: "123" } } as const;
  for (const { controlled, type, composing, keys } of [
    { ...refused, controlled: false, keys: ["5", "{Delete}"] },
    { ...refused, controlled: true, keys: ["5", "{Delete}"] },
    { ...onlyItsEnd, controlled: false, keys: [] },
  ]) {
    const heard: string[] = [];
    const [asked, setAsked] = createSignal(6);
    const loads: (() => void)[] = [];
    const page = mounted(() => {
      const checked = createMemo(async () => {
        const next = asked();
        if (next !== 6) await new Promise<void>((resolve) => loads.push(resolve));
        return next;
      });
      return (
        <Loading fallback="Waiting">
          <PinInput
            length={asked()}
            type={type}
            {...(controlled ? { value: "1234" } : { defaultValue: "1234" })}
            onChange={(code) => heard.push(`changed ${code}`)}
            onComplete={(code) => heard.push(`complete ${code}`)}
          />
          <p>{checked()}</p>
        </Loading>
      );
    });
    await expect.poll(() => page.cells().length).toBe(6);
    const fifth = page.cells()[4];
    await click(fifth);
    setAsked(4);
    await settled();
    composeIn(fifth, composing);
    await settled();
    for (const key of keys) await keyboard(key);
    await settled();
    for (const land of loads) land();
    await expect.poll(() => page.cells().length).toBe(4);
    expect(
      { heard, shown: page.shown() },
      `${controlled ? "controlled" : "uncontrolled"} ${type}`,
    ).toEqual({
      heard: [],
      shown: "1234",
    });
  }
});

test("a character stays in the cell it is typed in when the length is no whole number", async () => {
  const { cells, shown } = mounted(() => <PinInput length={4.5} />);
  await click(cells()[2]);
  await keyboard("x");
  await settled();
  expect(shown()).toBe("__x_");
});

test("onComplete finds the whole code in the form, and may move the focus on", async () => {
  const sent: unknown[] = [];
  const { host, cells } = mounted(() => (
    <form>
      <PinInput
        name="code"
        onComplete={() => {
          sent.push(new FormData(host.querySelector("form") as HTMLFormElement).get("code"));
          host.querySelector("button")?.focus();
        }}
      />
      <button type="button">Next</button>
    </form>
  ));
  await click(cells()[1]);
  await keyboard("234");
  await click(cells()[0]);
  await keyboard("1");
  expect({ sent, focused: document.activeElement?.textContent }).toEqual({
    sent: ["1234"],
    focused: "Next",
  });
});

test("an app's own data-cell on an Input, or on what its section holds, leaves the look of the Input", async () => {
  const stylesheet = document.head.appendChild(document.createElement("link"));
  stylesheet.rel = "stylesheet";
  const loaded = new Promise((resolve) => stylesheet.addEventListener("load", resolve));
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  cleanups.push(() => stylesheet.remove());
  await loaded;
  const { host } = mounted(() => (
    <div style={{ width: "300px" }}>
      <Input data-cell="" />
      <Input rightSection={<span data-cell="">3</span>} />
    </div>
  ));
  const looks = [...host.querySelectorAll("input")].map((input) => {
    const { width, fontWeight, textAlign } = getComputedStyle(input);
    return { width, fontWeight, textAlign };
  });
  const look = { width: "300px", fontWeight: "400", textAlign: "start" };
  expect(looks).toEqual([look, look]);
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
