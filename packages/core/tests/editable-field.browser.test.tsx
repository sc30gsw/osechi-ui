import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createEditable, Editable } = library;

const field = () => document.querySelector<HTMLInputElement>("input:not([type=hidden])");
const keyDown = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  field()?.dispatchEvent(event);
  return event;
};

test.each([
  [{ "aria-label": "Drinks" }],
  [{ "aria-labelledby": "drink-label", "aria-describedby": "drink-hint" }],
])("the field of an Editable takes its name and its description: %o", (names) => {
  using _ = shown(() => (
    <>
      <p id="drink-label">Drink</p>
      <p id="drink-hint">Hot or cold</p>
      <Editable {...names} defaultEditing defaultValue="Tea" />
    </>
  ));
  for (const [name, given] of Object.entries(names)) {
    expect(field()?.getAttribute(name)).toBe(given);
  }
});

test("an Editable.Input calls the handlers of the app for what is typed and for each key", async () => {
  const heard: string[] = [];
  using _ = shown(() => (
    <Editable aria-label="Drink" defaultEditing defaultValue="Tea">
      <Editable.Preview />
      <Editable.Input
        onInput={(event) => heard.push(`typed ${event.currentTarget.value}`)}
        onKeyDown={(event) => heard.push(`key ${event.key}`)}
      />
    </Editable>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{End}s{Enter}");
  expect(heard).toEqual(["key End", "key s", "typed Teas", "key Enter"]);
});

test.each<[string, KeyboardEventInit]>([
  ["isComposing", { isComposing: true }],
  ["the key code 229, as Safari sends the Enter that ends a composition", { keyCode: 229 }],
])("Enter and Escape of a composition, marked by %s, leave the edit alone", async (_, init) => {
  const ended = vi.fn();
  using _page = shown(() => (
    <Editable aria-label="Drink" defaultEditing defaultValue="Tea" onEditingChange={ended} />
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  for (const key of ["Enter", "Escape"]) expect(keyDown(key, init).defaultPrevented).toBe(false);
  expect(ended).not.toHaveBeenCalled();
});

test("Enter that submits an edit, and Escape that cancels one, do nothing else on the page", async () => {
  const sent = vi.fn((event: Event) => event.preventDefault());
  using _ = shown(() => (
    <form onSubmit={sent}>
      <Editable aria-label="Drink" defaultEditing defaultValue="Tea" activationMode="none" />
      <button type="submit">Send</button>
    </form>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Enter}");
  await expect.poll(field).toBeNull();
  expect(sent).not.toHaveBeenCalled();
});

test.each(["Enter", "Escape"])("%s that ends an edit is taken from the browser", async (key) => {
  using _ = shown(() => <Editable aria-label="Drink" defaultEditing defaultValue="Tea" />);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  expect(keyDown(key).defaultPrevented).toBe(true);
  await expect.poll(field).toBeNull();
});

test("Enter in an Editable.Textarea starts a line, and Ctrl+Enter submits", async () => {
  const committed = vi.fn();
  using _ = shown(() => (
    <Editable aria-label="Drink" defaultEditing defaultValue="Tea" onValueCommit={committed}>
      <Editable.Preview />
      <Editable.Textarea />
    </Editable>
  ));
  const area = () => document.querySelector("textarea");
  await expect.poll(() => document.activeElement === area()).toBe(true);
  await userEvent.keyboard("{ArrowDown}{End}{Enter}");
  expect(area()?.value).toBe("Tea\n");
  expect(committed).not.toHaveBeenCalled();
  await userEvent.keyboard("{Control>}{Enter}{/Control}");
  await expect.poll(() => committed.mock.calls).toEqual([["Tea\n"]]);
});

test("an Editable.Input calls the handlers of the app as a composition starts and ends", () => {
  const heard: string[] = [];
  using _ = shown(() => (
    <Editable aria-label="Drink" defaultEditing defaultValue="Tea">
      <Editable.Preview />
      <Editable.Input
        onCompositionStart={() => heard.push("start")}
        onCompositionEnd={() => heard.push("end")}
      />
    </Editable>
  ));
  for (const type of ["compositionstart", "compositionend"]) {
    field()?.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
  }
  expect(heard).toEqual(["start", "end"]);
});

test("onEditingChange finds the page as it is after the change when the focus starts and ends an edit", async () => {
  const seen: [boolean, boolean][] = [];
  using page = shown(() => (
    <>
      <button type="button" data-testid="before">
        Before
      </button>
      <Editable
        aria-label="Drink"
        defaultValue="Tea"
        onEditingChange={(editing) => seen.push([editing, Boolean(field())])}
      />
      <button type="button" data-testid="after">
        After
      </button>
    </>
  ));
  page.get("before").focus();
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Tab}");
  await expect.poll(field).toBeNull();
  expect(seen).toEqual([
    [true, true],
    [false, false],
  ]);
});

test("the end of an edit that no preview can start again gives the focus to the first part that takes it", async () => {
  using page = shown(() => (
    <Editable aria-label="Drink" defaultEditing defaultValue="Tea" activationMode="none">
      <Editable.Preview />
      <Editable.Input />
      <button type="button" disabled>
        Off
      </button>
      <button type="button" data-testid="first">
        First
      </button>
      <button type="button">Second</button>
    </Editable>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(page.get("first"));
});

test("the commands of a controller whose owner is gone call nothing", () => {
  const called = vi.fn();
  let controller!: ReturnType<typeof createEditable>;
  const Page = () => {
    controller = createEditable({
      defaultEditing: true,
      onChange: called,
      onEditingChange: called,
      onValueCommit: called,
    });
    return <Editable aria-label="Drink" controller={controller} />;
  };
  {
    using _ = shown(() => <Page />);
  }
  called.mockClear();
  controller.setValue("Milk");
  controller.submit();
  flush();
  expect(called).not.toHaveBeenCalled();
});

test.each([
  [undefined, "Tea"],
  [true, "Tea"],
  [false, ""],
])("an edit with selectOnFocus={%s} starts with %j selected", async (selectOnFocus, selected) => {
  using page = shown(() => (
    <Editable
      aria-label="Drink"
      data-testid="target"
      defaultValue="Tea"
      selectOnFocus={selectOnFocus}
    />
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  const { value, selectionStart, selectionEnd } = field() as HTMLInputElement;
  expect(value.slice(selectionStart ?? 0, selectionEnd ?? 0)).toBe(selected);
});

test("a press between the parts of an Editable keeps the edit, and a press outside it ends the edit", async () => {
  const committed = vi.fn();
  using page = shown(() => (
    <>
      <Editable aria-label="Drink" defaultEditing defaultValue="Tea" onValueCommit={committed}>
        <Editable.Preview />
        <Editable.Input />
        <p data-testid="inside">Press me</p>
      </Editable>
      <p data-testid="outside">Or me</p>
    </>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.click(page.get("inside"));
  expect(document.activeElement).toBe(field());
  expect(committed).not.toHaveBeenCalled();
  await userEvent.click(page.get("outside"));
  await expect.poll(field).toBeNull();
  expect(committed.mock.calls).toEqual([["Tea"]]);
});

test("a controller without handlers starts empty, is submitted and is cancelled", async () => {
  let controller!: ReturnType<typeof createEditable>;
  const Page = () => {
    controller = createEditable();
    return <Editable aria-label="Drink" controller={controller} />;
  };
  using _ = shown(() => <Page />);
  expect([controller.value(), controller.selectOnFocus()]).toEqual(["", true]);
  controller.edit();
  controller.setValue("Tea");
  controller.submit();
  await expect.poll(() => controller.value()).toBe("Tea");
  controller.edit();
  controller.setValue("Milk");
  controller.cancel();
  await expect.poll(() => [controller.value(), controller.editing()]).toEqual(["Tea", false]);
});

const preview = () => document.querySelector<HTMLElement>("[data-testid=preview]");

test("the focus goes back to the preview without a new edit, and a later focus starts one", async () => {
  const edits: boolean[] = [];
  using page = shown(() => (
    <>
      <Editable
        aria-label="Drink"
        defaultEditing
        defaultValue="Tea"
        onEditingChange={(editing) => edits.push(editing)}
      >
        <Editable.Preview data-testid="preview" />
        <Editable.Input />
      </Editable>
      <button type="button" data-testid="after">
        After
      </button>
    </>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement === preview()).toBe(true);
  expect(edits).toEqual([false]);
  preview()?.dispatchEvent(new FocusEvent("blur"));
  preview()?.dispatchEvent(new FocusEvent("focus"));
  flush();
  expect(edits, "the window was left and came back").toEqual([false]);
  page.get("after").focus();
  preview()?.focus();
  await expect.poll(() => document.activeElement === field()).toBe(true);
  expect(edits).toEqual([false, true]);
});

test.each(["disabled", "readOnly"] as const)(
  "an edit that ends while the Editable is %s gives the focus to the first part that takes it",
  async (lock) => {
    const [locked, setLocked] = createSignal(false);
    let controller!: ReturnType<typeof createEditable>;
    const Page = () => {
      controller = createEditable({ defaultEditing: true, defaultValue: "Tea", [lock]: locked });
      return (
        <Editable aria-label="Drink" controller={controller}>
          <Editable.Preview data-testid="preview" />
          <Editable.Input />
          <button type="button" data-testid="first">
            First
          </button>
        </Editable>
      );
    };
    using page = shown(() => <Page />);
    await expect.poll(() => document.activeElement === field()).toBe(true);
    setLocked(true);
    flush();
    controller.cancel();
    await expect.poll(() => document.activeElement).toBe(page.get("first"));
  },
);

test("after an app refused to end an edit that the focus had left, the next end gives the focus back", async () => {
  const [editing, setEditing] = createSignal(true);
  const asked = vi.fn();
  using page = shown(() => (
    <>
      <Editable aria-label="Drink" defaultValue="Tea" editing={editing()} onEditingChange={asked}>
        <Editable.Preview data-testid="preview" />
        <Editable.Input />
      </Editable>
      <button type="button" data-testid="after">
        After
      </button>
    </>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  page.get("after").focus();
  await expect.poll(() => asked.mock.calls).toEqual([[false]]);
  field()?.focus();
  setEditing(false);
  await expect.poll(() => document.activeElement === preview()).toBe(true);
});
