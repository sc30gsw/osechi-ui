import { createClickOutside } from "@osechi/primitives";
import { type JSX, Portal } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Button, Paper, Tabs } = library;
const { createBehaviour, definePrimitive, dialog, tabs, tooltip } =
  await import("#/dist/ui-sdk.js");

function show(view: () => JSX.Element) {
  const made = shown(view);
  onTestFinished(() => made[Symbol.dispose]());
}

type DialogProps = { onClick?: (event: MouseEvent) => void };

function DialogOnOurParts(props: DialogProps) {
  const behaviour = createBehaviour(dialog, () => ({}));
  return (
    <>
      <Button
        {...behaviour.slot("trigger", {
          own: () => ({ class: "mine", onClick: (event) => props.onClick?.(event) }),
        })}
      >
        Open
      </Button>
      <Show when={behaviour.present("content")}>
        <Portal>
          <Paper
            p="md"
            {...behaviour.slot("content", { own: () => ({ style: { color: "rgb(1, 2, 3)" } }) })}
          >
            <h2 {...behaviour.slot("title")}>Delete it?</h2>
            <Button {...behaviour.slot("close")}>Keep it</Button>
          </Paper>
        </Portal>
      </Show>
    </>
  );
}

const box = page.getByRole("dialog", { name: "Delete it?" });
const opener = page.getByRole("button", { name: "Open" });

test("a dialog of the SDK on our Button and Paper opens, takes the focus, and gives it back on Escape", async () => {
  show(() => <DialogOnOurParts />);

  await opener.click();

  await expect.element(box).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Keep it" })).toHaveFocus();
  expect(getComputedStyle(box.element()).padding).toBe("16px");
  expect(getComputedStyle(box.element()).color).toBe("rgb(1, 2, 3)");

  await userEvent.keyboard("{Escape}");

  await expect.element(box).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
  await expect.element(opener).toHaveClass("mine", "osechi-Button-root");
});

test("a handler given in own runs before the SDK's, and preventDefault in it stops the SDK's", async () => {
  const heard: string[] = [];
  show(() => (
    <DialogOnOurParts
      onClick={(event) => {
        heard.push("own");
        event.preventDefault();
      }}
    />
  ));

  await opener.click();

  expect(heard).toEqual(["own"]);
  await expect.element(box).not.toBeInTheDocument();
});

test("a class in own that changes while the dialog is open reaches its part, and leaves the dialog open and its focus where it is", async () => {
  const [tone, setTone] = createSignal("calm");
  function Toned() {
    const behaviour = createBehaviour(dialog, () => ({ defaultOpen: true }));
    return (
      <Show when={behaviour.present("content")}>
        <div {...behaviour.slot("content", { own: () => ({ class: tone() }) })}>
          <h2 {...behaviour.slot("title")}>Delete it?</h2>
          <Button {...behaviour.slot("close", { own: () => ({ class: tone() }) })}>Keep it</Button>
        </div>
      </Show>
    );
  }
  show(() => <Toned />);
  const keep = page.getByRole("button", { name: "Keep it" });
  await expect.element(keep).toHaveFocus();

  setTone("loud");
  flush();

  await expect.element(box).toHaveClass("loud");
  await expect.element(keep).toHaveClass("loud");
  await expect.element(keep).toHaveFocus();

  await userEvent.keyboard("{Escape}");
  await expect.element(box).not.toBeInTheDocument();
});

const counter = definePrimitive({
  name: "counter",
  options: { step: "number" },
  state: (_options: { step: number }) => ({ count: 0 }),
  api: (context) => ({
    add: () => context.store.set({ count: context.store.get().count + context.options().step }),
  }),
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ type: "button", "data-count": String(state.count) }),
      press: ({ api }) => api.add(),
    }),
  }),
});

test("a behaviour of the app's own, made with definePrimitive, works on our Button by press and by key", async () => {
  function Counter() {
    const behaviour = createBehaviour(counter, () => ({ step: 2 }));
    return <Button {...behaviour.slot("root")}>Add</Button>;
  }
  show(() => <Counter />);
  const button = page.getByRole("button", { name: "Add" });
  await expect.element(button).toHaveAttribute("data-count", "0");

  await button.click();
  await userEvent.keyboard(" ");

  await expect.element(button).toHaveAttribute("data-count", "4");
});

test("a tooltip of the SDK added to Tabs.Tab describes the tab, which still selects by press and by arrow key", async () => {
  function Hinted(props: { value: string }) {
    const behaviour = createBehaviour(tooltip, () => ({ delay: 0 }));
    return (
      <>
        <Tabs.Tab value={props.value} {...behaviour.slot("trigger")}>
          {props.value}
        </Tabs.Tab>
        <Show when={behaviour.present("content")}>
          <Portal>
            <Paper {...behaviour.slot("content")}>{`About ${props.value}`}</Paper>
          </Portal>
        </Show>
      </>
    );
  }
  show(() => (
    <Tabs defaultValue="one">
      <Tabs.List aria-label="Pages">
        <Hinted value="one" />
        <Hinted value="two" />
      </Tabs.List>
      <Tabs.Panel value="one">First page</Tabs.Panel>
      <Tabs.Panel value="two">Second page</Tabs.Panel>
    </Tabs>
  ));
  const two = page.getByRole("tab", { name: "two" });

  await two.hover();

  await expect.element(page.getByText("About two")).toBeVisible();
  await expect.element(two).toHaveAccessibleDescription("About two");

  await two.click();
  await expect.element(page.getByRole("tabpanel", { name: "two" })).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(page.getByRole("tabpanel", { name: "one" })).toBeVisible();
});

test("props given to slot say which item a part is", async () => {
  function TwoTabs() {
    const behaviour = createBehaviour(tabs, () => ({ defaultValue: "two" }));
    const tab = (value: string) => behaviour.slot("tab", { props: () => ({ value }) });
    return (
      <div {...behaviour.slot("root")}>
        <div {...behaviour.slot("list")}>
          <button {...tab("one")}>One</button>
          <button {...tab("two")}>Two</button>
        </div>
      </div>
    );
  }
  show(() => <TwoTabs />);

  const isSelected = (name: string) =>
    page.getByRole("tab", { name }).element().getAttribute("aria-selected");
  expect([isSelected("One"), isSelected("Two")]).toEqual(["false", "true"]);
});

test("a class in own that changes on our Button leaves the arrow keys of its tabs working, and calls a ref in own once", async () => {
  const [tone, setTone] = createSignal("calm");
  const heard: string[] = [];
  function ToneTabs() {
    const behaviour = createBehaviour(tabs, () => ({ defaultValue: "one" }));
    const tab = (value: string) =>
      behaviour.slot("tab", {
        props: () => ({ value }),
        own: () => ({ class: tone(), ref: () => heard.push(value) }),
      });
    return (
      <div {...behaviour.slot("root")}>
        <div {...behaviour.slot("list")}>
          <Button {...tab("one")}>one</Button>
          <Button {...tab("two")}>two</Button>
          <button {...tab("three")}>three</button>
        </div>
      </div>
    );
  }
  show(() => <ToneTabs />);
  const tab = (name: string) => page.getByRole("tab", { name });
  await tab("one").click();

  setTone("loud");
  flush();
  await expect.element(tab("one")).toHaveClass("loud");
  await userEvent.keyboard("{ArrowRight}");

  await expect.element(tab("two")).toHaveFocus();
  await expect.element(tab("two")).toHaveAttribute("aria-selected", "true");
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(tab("three")).toHaveFocus();
  expect(heard.toSorted()).toEqual(["one", "three", "two"]);
});

test("a class in own that changes on our Button leaves the hint beside it", async () => {
  const [tone, setTone] = createSignal("calm");
  function Hinted() {
    const behaviour = createBehaviour(tooltip, () => ({ delay: 0 }));
    return (
      <div style={{ padding: "120px" }}>
        <Button {...behaviour.slot("trigger", { own: () => ({ class: tone() }) })}>Save</Button>
        <Show when={behaviour.present("content")}>
          <Portal>
            <Paper {...behaviour.slot("content")}>Saves the file</Paper>
          </Portal>
        </Show>
      </div>
    );
  }
  show(() => <Hinted />);
  setTone("loud");
  flush();
  const save = page.getByRole("button", { name: "Save" });

  await save.hover();

  const hint = page.getByText("Saves the file");
  await expect.element(hint).toBeVisible();
  await expect
    .poll(() =>
      Math.abs(
        hint.element().getBoundingClientRect().left - save.element().getBoundingClientRect().left,
      ),
    )
    .toBeLessThan(60);
  expect(hint.element().getBoundingClientRect().top).toBeGreaterThan(40);
});

test("a ref made outside own keeps hearing its element after a value in own changes", async () => {
  const [tone, setTone] = createSignal("calm");
  const heard: string[] = [];
  function Watched() {
    const behaviour = createBehaviour(tabs, () => ({ defaultValue: "one" }));
    const tab = (value: string) => {
      const ref = createClickOutside(() => heard.push(value));
      return () =>
        behaviour.slot("tab", {
          props: () => ({ value }),
          own: () => ({ class: tone(), ref }),
        });
    };
    const [one, two] = [tab("one"), tab("two")];
    return (
      <>
        <div {...behaviour.slot("root")}>
          <div {...behaviour.slot("list")}>
            <Button {...one()}>one</Button>
            <button {...two()}>two</button>
          </div>
        </div>
        <p>Elsewhere</p>
      </>
    );
  }
  show(() => <Watched />);
  const elsewhere = page.getByText("Elsewhere");
  setTone("loud");
  flush();
  await expect.element(page.getByRole("tab", { name: "two" })).toHaveClass("loud");

  await elsewhere.click();

  expect(heard.toSorted()).toEqual(["one", "two"]);
});
