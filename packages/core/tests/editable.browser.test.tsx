import { createEffect, createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createEditable, Editable, Modal, Popover } = library;

const field = () => document.querySelector<HTMLInputElement>("input:not([type=hidden])");

test("an app that refuses a change keeps its text in the field, and one that changes it writes its own", async () => {
  const [text, setText] = createSignal("tea");
  using page = shown(() => (
    <Editable
      aria-label="Drink"
      data-testid="target"
      value={text()}
      onChange={(next) => {
        if (!next.includes("!")) setText(next.toUpperCase());
      }}
    />
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await userEvent.keyboard("milk");
  await expect.poll(() => field()?.value).toBe("MILK");
  await userEvent.keyboard("!");
  await expect.poll(() => field()?.value).toBe("MILK");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => page.get("target").textContent).toBe("MILK");
});

test("Escape in the field cancels the edit and leaves the Modal around it open, and the next one closes it", async () => {
  const closed: string[] = [];
  using page = shown(() => (
    <Modal opened title="Drinks" onClose={() => closed.push("modal")}>
      <Editable aria-label="Drink" data-testid="target" defaultValue="Tea" />
    </Modal>
  ));
  await expect
    .poll(() => document.activeElement?.closest("dialog, [role=dialog]") !== null)
    .toBe(true);
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(field).toBeNull();
  expect(closed).toEqual([]);
  await expect.poll(() => page.get("target").contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(closed).toEqual(["modal"]);
});

test("Escape in the field leaves the Popover around it open", async () => {
  using page = shown(() => (
    <Popover defaultOpened transitionProps={{ duration: 0 }}>
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">
        <Editable aria-label="Drink" data-testid="target" defaultValue="Tea" />
      </Popover.Dropdown>
    </Popover>
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(field).toBeNull();
  expect(page.get("dropdown").checkVisibility()).toBe(true);
});

test("an Editable that leaves the page while it is edited submits nothing, though its controller stays", async () => {
  const [onPage, setOnPage] = createSignal(true);
  const heard: string[] = [];
  const Page = () => {
    const controller: Library.EditableController = createEditable({
      defaultEditing: true,
      defaultValue: "Tea",
      onValueCommit: (value) => heard.push(value),
    });
    return (
      <Show when={onPage()} fallback={<p data-testid="gone">Gone</p>}>
        <Editable aria-label="Drink" controller={controller} />
      </Show>
    );
  };
  using page = shown(() => <Page />);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  setOnPage(false);
  await expect.poll(() => page.find("gone")).not.toBeNull();
  expect(heard).toEqual([]);
});

test("a second controller is shown and driven in place of the first, and the first keeps its edit", async () => {
  const [second, setSecond] = createSignal(false);
  const made: Library.EditableController[] = [];
  const Page = () => {
    made.push(
      createEditable({ defaultEditing: true, defaultValue: "Tea" }),
      createEditable({ defaultValue: "Milk" }),
    );
    return <Editable aria-label="Drink" controller={made[second() ? 1 : 0]} data-testid="target" />;
  };
  using page = shown(() => <Page />);
  await expect.poll(() => field()?.value).toBe("Tea");
  setSecond(true);
  await expect.poll(() => page.get("target").textContent).toBe("Milk");
  expect(made.map((each) => each.editing())).toEqual([true, false]);
});

test.for(["input", "textarea"])(
  "a form reset leaves the text of the edit in the %s",
  async (tag) => {
    using page = shown(() => (
      <form>
        <Editable
          aria-label="Drink"
          data-testid="target"
          defaultValue="Tea"
          multiline={tag === "textarea"}
          name="drink"
          submitMode="none"
        />
        <button type="reset">Reset</button>
      </form>
    ));
    const editor = () => document.querySelector<HTMLTextAreaElement>(`${tag}:not([type=hidden])`);
    await userEvent.click(page.get("target").querySelectorAll("div")[0]);
    await expect.poll(() => document.activeElement === editor()).toBe(true);
    await userEvent.keyboard("Milk");
    document.querySelector<HTMLButtonElement>("button[type=reset]")?.click();
    await new Promise((after) => requestAnimationFrame(after));
    expect(editor()?.value).toBe("Milk");
    expect(new FormData(document.forms[0]).getAll("drink")).toEqual(["Milk"]);
  },
);

test("a field with an onChange of its own still shows the text the app keeps", async () => {
  using page = shown(() => (
    <Editable aria-label="Drink" data-testid="target" value="tea">
      <Editable.Preview />
      <Editable.Input onChange={() => undefined} />
    </Editable>
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("xyz");
  await expect.poll(() => field()?.value).toBe("tea");
});

test("an autosize field follows its text in an engine without field-sizing, each time it is edited", async () => {
  const supports = CSS.supports.bind(CSS);
  vi.spyOn(CSS, "supports").mockImplementation((...query: [string, string?]) =>
    query[0].includes("field-sizing") ? false : supports(...(query as [string])),
  );
  onTestFinished(() => {
    vi.restoreAllMocks();
  });
  using page = shown(() => (
    <Editable
      aria-label="Note"
      autosize
      data-testid="target"
      defaultValue={"a\nb\nc\nd"}
      multiline
    />
  ));
  const area = () => document.querySelector("textarea");
  for (const _time of ["first", "second"]) {
    await userEvent.click(page.get("target").querySelectorAll("div")[0]);
    await expect.poll(() => area()?.style.height).toMatch(/px$/);
    await userEvent.keyboard("{Escape}");
    await expect.poll(area).toBeNull();
  }
});

test.for([
  [undefined, "Tea"],
  ["Water", "Water"],
])(
  "a cancel gives back the text the edit started with, though an effect calls all of it at once, %s set first",
  async ([first, start]) => {
    const [asked, setAsked] = createSignal(false);
    const reverted: string[] = [];
    const Page = () => {
      const controller = createEditable({
        defaultValue: "Tea",
        onValueRevert: (value) => reverted.push(value),
      });
      createEffect(asked, (now) => {
        if (!now) return;
        if (first !== undefined) controller.setValue(first);
        controller.edit();
        controller.setValue("Milk");
        controller.cancel();
      });
      return <p data-testid="target">{controller.value()}</p>;
    };
    using page = shown(() => <Page />);
    setAsked(true);
    await expect.poll(() => reverted).toEqual([start]);
    await expect.poll(() => page.get("target").textContent).toBe(start);
  },
);

test("a controller made where it is given is made once, and its edit starts", async () => {
  let made = 0;
  const make = () => {
    made += 1;
    return createEditable({ defaultValue: "Tea" });
  };
  using page = shown(() => (
    <Editable aria-label="Drink" controller={make()} data-testid="target" />
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => field()?.value).toBe("Tea");
  expect(made).toBe(1);
});

test("once the app has refused a text, a cancel does not give it back, though an effect asked for it and then edited", async () => {
  const [asked, setAsked] = createSignal(false);
  const reverted: string[] = [];
  const made: Library.EditableController[] = [];
  const Page = () => {
    const controller = createEditable({
      value: "Tea",
      onValueRevert: (value) => reverted.push(value),
    });
    made.push(controller);
    createEffect(asked, (now) => {
      if (!now) return;
      controller.setValue("Milk");
      controller.edit();
    });
    return <p data-testid="target">{controller.editing() ? "Edited" : "Shown"}</p>;
  };
  using page = shown(() => <Page />);
  setAsked(true);
  await expect.poll(() => page.get("target").textContent).toBe("Edited");
  made[0].cancel();
  expect(reverted).toEqual(["Tea"]);
});

const preview = () => document.querySelector<HTMLElement>("[class*=Editable-preview]");

test.each(["Enter", " "])(
  "the key %j on the preview starts the edit and does nothing else, such as a scroll",
  (key) => {
    using _page = shown(() => <Editable aria-label="Drink" defaultValue="Tea" />);
    const press = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    preview()?.dispatchEvent(press);
    flush();
    expect(press.defaultPrevented).toBe(true);
    expect(field()?.value).toBe("Tea");
  },
);

test("another key on the preview keeps its default and starts no edit", () => {
  using _page = shown(() => <Editable aria-label="Drink" defaultValue="Tea" />);
  const press = new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true });
  preview()?.dispatchEvent(press);
  flush();
  expect(press.defaultPrevented).toBe(false);
  expect(field()).toBeNull();
});

test("the name of an empty preview with no placeholder is the label alone", () => {
  using _page = shown(() => <Editable aria-label="Drink" />);
  expect(preview()?.getAttribute("aria-label")).toBe("Drink");
});

test.each([
  [undefined, ""],
  [3, null],
])("an autosize textarea with maxRows %s has data-no-overflow %j", (maxRows, mark) => {
  using _page = shown(() => (
    <Editable aria-label="Note" autosize defaultEditing maxRows={maxRows} multiline />
  ));
  expect(document.querySelector("textarea")?.getAttribute("data-no-overflow")).toBe(mark);
});

test.each([
  ["default", /px$/],
  ["test", /^$/],
] as const)(
  "in the environment %s the height of an autosize textarea is %s",
  async (env, height) => {
    const supports = CSS.supports.bind(CSS);
    vi.spyOn(CSS, "supports").mockImplementation((...query: [string, string?]) =>
      query[0].includes("field-sizing") ? false : supports(...(query as [string])),
    );
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    using _page = shown(() => (
      <library.OsechiProvider env={env}>
        <Editable aria-label="Note" autosize defaultEditing defaultValue={"a\nb"} multiline />
      </library.OsechiProvider>
    ));
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    expect(document.querySelector("textarea")?.style.height).toMatch(height);
  },
);

test("each button of an Editable leaves the form around it unsent", async () => {
  const sent: string[] = [];
  using page = shown(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        sent.push("sent");
      }}
    >
      <Editable aria-label="Drink" data-testid="target" defaultValue="Tea">
        <Editable.Preview />
        <Editable.Input />
        <Editable.EditTrigger>Edit</Editable.EditTrigger>
        <Editable.SubmitTrigger>Save</Editable.SubmitTrigger>
        <Editable.CancelTrigger>Cancel</Editable.CancelTrigger>
      </Editable>
    </form>
  ));
  const press = async (name: string) => {
    const button = [...page.get("target").querySelectorAll("button")].find(
      ({ textContent }) => textContent === name,
    );
    if (button === undefined) throw new Error(`no button ${name}`);
    await userEvent.click(button);
  };
  await press("Edit");
  await expect.poll(field).not.toBeNull();
  await press("Cancel");
  await expect.poll(field).toBeNull();
  await press("Edit");
  await expect.poll(field).not.toBeNull();
  await press("Save");
  await expect.poll(field).toBeNull();
  expect(sent).toEqual([]);
});

test("Escape gives the focus back after the app refused to end the edit when the field was left", async () => {
  const [editing, setEditing] = createSignal(true);
  const asked: boolean[] = [];
  using page = shown(() => (
    <>
      <Editable
        aria-label="Drink"
        data-testid="target"
        defaultValue="Tea"
        editing={editing()}
        onEditingChange={(next) => {
          asked.push(next);
          if (asked.length > 1) setEditing(next);
        }}
      />
      <button data-testid="outside" type="button">
        Outside
      </button>
    </>
  ));
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.click(page.get("outside"));
  await expect.poll(() => asked).toEqual([false]);
  field()?.focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(field).toBeNull();
  await expect.poll(() => document.activeElement === preview()).toBe(true);
});

test("a preview that has the focus while the window is left starts no edit when the user comes back", () => {
  using _page = shown(() => (
    <Editable activationMode="focus" aria-label="Drink" defaultEditing defaultValue="Tea" />
  ));
  flush();
  field()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  flush();
  expect(document.activeElement).toBe(preview());
  preview()?.dispatchEvent(new FocusEvent("blur"));
  preview()?.dispatchEvent(new FocusEvent("focus"));
  flush();
  expect(field()).toBeNull();
});

test("a cancel and a save that the app refuses leave the form around the Editable unsent", async () => {
  const sent: string[] = [];
  using page = shown(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        sent.push("sent");
      }}
    >
      <Editable aria-label="Drink" defaultValue="Tea" editing>
        <Editable.Input />
        <Editable.SubmitTrigger data-testid="save">Save</Editable.SubmitTrigger>
        <Editable.CancelTrigger data-testid="cancel">Cancel</Editable.CancelTrigger>
      </Editable>
    </form>
  ));
  await userEvent.click(page.get("save"));
  await userEvent.click(page.get("cancel"));
  expect(field()).not.toBeNull();
  expect(sent).toEqual([]);
});

test("the preview of an Editable named by an aria-label alone has no aria-labelledby", () => {
  using _page = shown(() => <Editable aria-label="Drink" defaultValue="Tea" />);
  expect(preview()?.hasAttribute("aria-labelledby")).toBe(false);
});

test.each([
  [true, "none"],
  [false, "both"],
])("with autosize %s a user can resize the textarea of an Editable: %s", (autosize, resize) => {
  using _page = shown(() => (
    <Editable aria-label="Note" autosize={autosize} defaultEditing multiline />
  ));
  const textarea = document.querySelector("textarea");
  expect(textarea && getComputedStyle(textarea).resize).toBe(resize);
});
