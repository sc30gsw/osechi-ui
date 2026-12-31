import { type JSX, render } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  flush,
  Loading,
  onCleanup,
  untrack,
  useContext,
} from "solid-js";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { OsechiProvider, type OsechiProviderProps } from "@osechi/core";
import { drawnUntil } from "../../core/drawn-until.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import {
  closeAllModals,
  type ContextModalProps,
  createModals,
  modals,
  type ModalsContextValue,
  ModalsProvider,
  type ModalsProviderProps,
} from "#/src/index.ts";

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../../core/dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const disposers: (() => void)[] = [];
const atOnce = { transitionProps: { duration: 0 } };
let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  flush();
  expect(gate.finishDescribed()).toEqual([]);
});

function provide(
  props: ModalsProviderProps = {},
  provider: Omit<OsechiProviderProps, "children"> = {},
): ModalsContextValue {
  return provideOnly({ ...props, modalProps: { ...atOnce, ...props.modalProps } }, provider);
}

function provideOnly(
  props: ModalsProviderProps,
  provider: Omit<OsechiProviderProps, "children"> = {},
): ModalsContextValue {
  const host = document.createElement("div");
  document.body.append(host);
  const held: { context?: ModalsContextValue } = {};
  const Reader = () => {
    held.context = createModals();
    return <p>The app</p>;
  };
  const dispose = render(
    () => (
      <OsechiProvider {...provider}>
        <ModalsProvider {...props}>
          <Reader />
        </ModalsProvider>
      </OsechiProvider>
    ),
    host,
  );
  disposers.push(() => {
    dispose();
    host.remove();
  });
  flush();
  if (held.context === undefined) throw new Error("the provider rendered no child");
  return held.context;
}

async function settle(): Promise<void> {
  await Promise.resolve();
  flush();
}

const dialogs = () => [...document.querySelectorAll<HTMLElement>("[role=dialog]:not([hidden])")];
const dialog = () => {
  const [open, ...others] = dialogs();
  if (open === undefined || others.length > 0) throw new Error(`${dialogs().length} dialogs`);
  return open;
};
const heading = () => dialog().querySelector("h2")?.textContent;
const buttonNamed = (name: string) => {
  const found = [...dialog().querySelectorAll("button")].find(
    (button) => button.textContent === name,
  );
  if (found === undefined) throw new Error(`no button named ${name}`);
  return found;
};
const closed = () => vi.waitFor(() => expect(dialogs()).toEqual([]));

describe("ModalsProvider", () => {
  test("opens a content modal with its label and its content, and closes it by its id", async () => {
    const context = provide();
    const onClose = vi.fn();

    const id = context.openModal({ label: "Greeting", children: () => <p>Hello</p>, onClose });
    await settle();
    expect(heading()).toBe("Greeting");
    expect(dialog().textContent).toContain("Hello");
    expect(context.modals.map((modal) => modal.id)).toEqual([id]);

    context.closeModal(id);
    await settle();
    expect(onClose).toHaveBeenCalledOnce();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("keeps the first of two modals opened with one id", async () => {
    const context = provide();
    context.openModal({ modalId: "same", label: "First" });
    context.openModal({ modalId: "same", label: "Second" });
    await settle();
    expect(heading()).toBe("First");
    expect(context.modals).toHaveLength(1);
  });

  test("calls onClose of a modal that closes in the tick that opened it", async () => {
    const context = provide();
    const onClose = vi.fn();
    context.closeModal(context.openModal({ onClose }));
    await settle();
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialogs()).toEqual([]);
  });

  test("shows one dialog, with the modal opened last, and the one under it after that closes", async () => {
    const context = provide();
    const [count, setCount] = createSignal(0);
    context.openModal({ label: "Under", children: () => <p>{count()}</p> });
    const over = context.openModal({ label: "Over", children: "Text" });
    await settle();
    expect(heading()).toBe("Over");
    context.closeModal(over);
    setCount(3);
    await settle();
    expect(heading()).toBe("Under");
    expect(dialog().querySelector("p")?.textContent).toBe("3");
  });

  test("keeps content that loads again as it is while another prop changes", async () => {
    const context = provide();
    const [page, setPage] = createSignal(1);
    const Body = () => {
      const data = createMemo(() => {
        const asked = page();
        return asked === 1 ? Promise.resolve("first") : new Promise<string>(() => undefined);
      });
      return (
        <>
          <p>{data()}</p>
          <input aria-label="Name" />
        </>
      );
    };
    const modalId = context.openModal({ label: "Before", children: () => <Body /> });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("first"));
    const input = dialog().querySelector("input");
    setPage(2);
    await settle();
    context.updateModal({ modalId, label: "After" });
    await settle();
    expect(heading()).toBe("After");
    expect(dialog().querySelector("p")?.textContent).toBe("first");
    expect(dialog().querySelector("input")).toBe(input);
  });

  test("closes while content that loads again in the tick of an update waits", async () => {
    const context = provide();
    const [page, setPage] = createSignal(1);
    const Body = () => {
      const data = createMemo(() =>
        page() === 1 ? Promise.resolve("first") : new Promise<string>(() => undefined),
      );
      return <p>{data()}</p>;
    };
    const modalId = context.openModal({ children: () => <Body /> });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("first"));
    setPage(2);
    context.updateModal({ modalId, label: "Loading" });
    await vi.waitFor(() => expect(heading()).toBe("Loading"));
    context.closeModal(modalId);
    await closed();
    expect(context.modals).toEqual([]);
  });

  test("keeps the last content on the page until the exit transition has run", async () => {
    const heldOpen = { duration: 0, exitDuration: 60_000 };
    const context = provide({ modalProps: { transitionProps: heldOpen } });
    const id = context.openModal({ label: "Leaving", children: "Still here" });
    await drawnUntil(
      () => dialogs().length === 1 && getComputedStyle(dialog()).opacity === "1",
      "the open dialog is still transparent",
    );
    context.closeModal(id);
    await vi.waitFor(() => expect(dialog().getAnimations()).not.toEqual([]));
    expect(dialog().textContent).toContain("Still here");
    for (const animation of document.getAnimations()) animation.finish();
    await closed();
  });

  test("closes all from the top down, and a close asked by onClose calls no handler", async () => {
    const context = provide();
    const calls: string[] = [];
    const opens = (name: string) =>
      context.openModal({
        modalId: name,
        onClose: () => {
          calls.push(name);
          context.closeAll();
        },
      });
    for (const name of ["a", "b", "c"]) opens(name);
    context.closeAll();
    await settle();
    expect(calls).toEqual(["c", "b", "a"]);
    expect(context.modals).toEqual([]);
  });

  test("leaves the modals open when an onClose throws, and closes them at the next close", async () => {
    const context = provide();
    const onClose = vi.fn(() => {
      throw new Error("not yet");
    });
    const id = context.openModal({ onClose });
    expect(() => context.closeModal(id)).toThrow("not yet");
    await settle();
    expect(context.modals).toHaveLength(1);
    onClose.mockImplementation(() => undefined as never);
    context.closeModal(id);
    await settle();
    expect(context.modals).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test("lays a modal's own props over the provider's", async () => {
    const context = provide({ modalProps: { size: "xl", centered: true, label: "Shared" } });
    const root = () => dialog().closest(".osechi-Modal-root");
    context.openModal({ centered: false });
    await settle();
    expect(heading()).toBe("Shared");
    expect(root()?.hasAttribute("data-centered")).toBe(false);
  });

  test("updates an open modal and keeps the content it does not change", async () => {
    const context = provide();
    const made = vi.fn();
    const Body = () => {
      made();
      return <input aria-label="Name" />;
    };
    const modalId = context.openModal({ label: "Before", children: () => <Body /> });
    await settle();
    context.updateModal({ modalId, label: "After" });
    context.updateModal({ modalId: "none", label: "Nobody" });
    await settle();
    expect(heading()).toBe("After");
    expect(made).toHaveBeenCalledOnce();
    context.updateModal({ modalId, children: "New" });
    await settle();
    expect(dialog().textContent).toContain("New");
  });

  test("opens a modal without a label under a provider without modalProps", async () => {
    const context = provideOnly({ labels: { confirm: "Yes", cancel: "No" } });
    context.openConfirmModal({});
    await settle();
    expect(buttonNamed("Yes")).toBeDefined();
    expect(heading()).toBeUndefined();
  });

  test("renders content inside the provider and disposes it with the modal", async () => {
    const disposed = vi.fn();
    const Name = createContext("outside");
    const held: { context?: ModalsContextValue } = {};
    const host = document.createElement("div");
    document.body.append(host);
    const Reader = () => {
      held.context = createModals();
      return undefined;
    };
    const dispose = render(
      () => (
        <Name value="inside">
          <ModalsProvider modalProps={atOnce}>
            <Reader />
          </ModalsProvider>
        </Name>
      ),
      host,
    );
    disposers.push(dispose, () => host.remove());
    const Body = () => {
      onCleanup(disposed);
      return <p>{useContext(Name)}</p>;
    };
    const id = held.context?.openModal({ children: () => <Body /> }) ?? "";
    await settle();
    expect(dialog().querySelector("p")?.textContent).toBe("inside");
    held.context?.closeModal(id);
    await settle();
    await closed();
    await vi.waitFor(() => expect(disposed).toHaveBeenCalledOnce());
  });

  test("renders a label inside the provider and disposes it with the modal", async () => {
    const context = provide();
    const disposed = vi.fn();
    const Head = () => {
      onCleanup(disposed);
      return <b>{createModals().modals.length} open</b>;
    };
    const id = context.openModal({ label: () => <Head /> });
    await settle();
    expect(heading()).toBe("1 open");
    context.closeModal(id);
    await settle();
    await closed();
    await vi.waitFor(() => expect(disposed).toHaveBeenCalledOnce());
  });

  test("closes modals while the content or the label of the top one still waits for its data", async () => {
    const context = provide();
    const Waiting = () => {
      const data = createMemo(() => new Promise<string>(() => undefined));
      return <p>{data()}</p>;
    };
    context.openModal({ label: "Under" });
    context.openModal({ label: "Over", children: () => <Waiting /> });
    await settle();
    expect(heading()).toBe("Over");
    context.closeModal(context.modals.at(-1)?.id ?? "");
    await settle();
    expect(heading()).toBe("Under");
    context.openModal({ label: () => <Waiting />, children: "Text" });
    await settle();
    expect(dialog().textContent).toContain("Text");
    context.updateModal({
      modalId: context.modals.at(-1)?.id ?? "",
      label: "Named",
      children: () => <Waiting />,
    });
    await settle();
    expect(heading()).toBe("Named");
    context.closeAll();
    await settle();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("closes the top modal on its Close button, on Escape and on a press beside it, and calls onClose and not onCancel", async () => {
    const context = provide();
    const ways = {
      button: () => dialog().querySelector<HTMLElement>("[aria-label=Close]")?.click(),
      escape: () => userEvent.keyboard("{Escape}"),
      outside: () => {
        const overlay = document.querySelector("[data-slot=dialog-backdrop]");
        if (overlay === null) throw new Error("no overlay");
        return userEvent.click(overlay, { position: { x: 5, y: 5 } });
      },
    };
    for (const [way, close] of Object.entries(ways)) {
      const calls: string[] = [];
      context.openModal({ modalId: "under", onClose: () => calls.push("under") });
      context.openConfirmModal({
        onCancel: () => void calls.push("cancel"),
        onClose: () => calls.push("over"),
      });
      await settle();
      await close();
      await settle();
      expect(calls, way).toEqual(["over"]);
      expect(context.modals.map((modal) => modal.id)).toEqual(["under"]);
    }
  });

  test("closes nothing for an id that is not open, and closeContextModal closes as closeModal does", async () => {
    const context = provide({ modalProps: { size: "xl" } });
    const onClose = vi.fn();
    const id = context.openModal({ onClose });
    context.closeModal("nobody");
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(context.modals).toHaveLength(1);
    expect(context.modalProps.size).toBe("xl");
    context.closeContextModal(id);
    await settle();
    expect(onClose).toHaveBeenCalledOnce();
    expect(context.modals).toEqual([]);
  });

  test("gives each modal content of its own and keeps the focus in the dialog", async () => {
    const context = provide();
    const Field = () => <input aria-label="Name" />;
    context.openModal({ children: () => <Field /> });
    await settle();
    const input = dialog().querySelector("input");
    if (input === null) throw new Error("no field");
    input.value = "typed";
    input.focus();
    context.openModal({ children: () => <Field /> });
    await settle();
    expect(dialog().querySelector("input")?.value).toBe("");
    await vi.waitFor(() => expect(dialog().contains(document.activeElement)).toBe(true));
  });

  test("gives the id it was given, and makes one for none or an empty one", async () => {
    const context = provide();
    expect(context.openModal({ modalId: "mine" })).toBe("mine");
    const made = [
      context.openModal({}),
      context.openModal({ modalId: "" }),
      context.openConfirmModal({ modalId: "" }),
      modals.open({ modalId: "" }),
    ];
    await settle();
    expect(made).not.toContain("");
    expect(context.modals.map((modal) => modal.id)).toEqual(["mine", ...made]);
  });

  test("lets a modal take the shared label off with a label of undefined", async () => {
    const context = provide({ modalProps: { label: "Shared" } });
    context.openModal({ label: undefined, children: "Text" });
    await settle();
    expect(heading()).toBeUndefined();
    const modalId = context.openModal({ label: "Own" });
    await settle();
    expect(heading()).toBe("Own");
    context.updateModal({ modalId, label: undefined });
    await settle();
    expect(heading()).toBeUndefined();
  });
});

describe("a confirm modal", () => {
  const labels = { confirm: "Yes", cancel: "No" };

  test("takes its button names from the provider, its own labels and its button props, in that order", async () => {
    const context = provide({ labels });
    context.openConfirmModal({});
    await settle();
    expect(buttonNamed("Yes")).toBeDefined();
    context.openConfirmModal({
      labels: { confirm: () => <b>Delete</b>, cancel: "Keep" },
      cancelProps: { children: "Back" },
    });
    await settle();
    expect(buttonNamed("Delete").querySelector("b")).not.toBeNull();
    expect(buttonNamed("Back")).toBeDefined();
  });

  test("runs the button's onClick, the answer's handler and onClose in order, then closes", async () => {
    const context = provide({ labels });
    const calls: string[] = [];
    const log = (name: string) => () => void calls.push(name);
    const open = async () => {
      context.openConfirmModal({
        cancelProps: { onClick: log("cancel click") },
        confirmProps: { onClick: log("confirm click") },
        onCancel: log("cancel"),
        onConfirm: log("confirm"),
        onClose: log("close"),
      });
      await settle();
    };
    await open();
    buttonNamed("Yes").click();
    await settle();
    await open();
    buttonNamed("No").click();
    await settle();
    expect(calls).toEqual(["confirm click", "confirm", "close", "cancel click", "cancel", "close"]);
    expect(context.modals).toEqual([]);
  });

  test("closes at once when its answer makes the app load", async () => {
    const held: { context?: ModalsContextValue } = {};
    const host = document.createElement("div");
    document.body.append(host);
    const [version, setVersion] = createSignal(1);
    const List = () => {
      held.context = createModals();
      const list = createMemo(() =>
        version() === 1 ? Promise.resolve("two files") : new Promise<string>(() => undefined),
      );
      return (
        <Loading>
          <p>{list()}</p>
        </Loading>
      );
    };
    const dispose = render(
      () => (
        <ModalsProvider modalProps={atOnce} labels={labels}>
          <List />
        </ModalsProvider>
      ),
      host,
    );
    disposers.push(dispose, () => host.remove());
    await vi.waitFor(() => expect(host.textContent).toContain("two files"));
    held.context?.openConfirmModal({ onConfirm: () => setVersion(2) });
    await vi.waitFor(() => expect(dialogs()).toHaveLength(1));
    buttonNamed("Yes").click();
    await closed();
    expect(host.textContent).toContain("two files");
  });

  test("stays open with closeOnConfirm and closeOnCancel false", async () => {
    const context = provide({ labels });
    context.openConfirmModal({ closeOnConfirm: false, closeOnCancel: false });
    await settle();
    buttonNamed("Yes").click();
    buttonNamed("No").click();
    await settle();
    expect(context.modals).toHaveLength(1);
  });

  test("calls onCancel for a canceled close only", async () => {
    const context = provide({ labels });
    const onCancel = vi.fn();
    context.closeModal(context.openConfirmModal({ onCancel }));
    expect(onCancel).not.toHaveBeenCalled();
    context.closeModal(context.openConfirmModal({ onCancel }), true);
    expect(onCancel).toHaveBeenCalledOnce();
    await settle();
  });

  test("puts a confirm modal's children above a Group of its two buttons, and hands both their props", async () => {
    const context = provide({ labels });
    context.openConfirmModal({
      children: "Sure?",
      groupProps: { class: "row" },
      confirmProps: { disabled: true, class: "danger" },
    });
    await settle();
    const row = dialog().querySelector<HTMLElement>(".row");
    if (row === null) throw new Error("no row");
    expect(row.previousElementSibling?.textContent).toBe("Sure?");
    expect(buttonNamed("Yes").getBoundingClientRect().right).toBeCloseTo(
      row.getBoundingClientRect().right,
      0,
    );
    expect(getComputedStyle(row).marginTop).toBe("0px");
    expect(getComputedStyle(row).columnGap).toBe("8px");
    expect(
      row.previousElementSibling && getComputedStyle(row.previousElementSibling).marginBottom,
    ).toBe("20px");
    expect([...row.children].map((button) => button.textContent)).toEqual(["No", "Yes"]);
    expect(buttonNamed("Yes").classList).toContain("danger");
    expect(buttonNamed("Yes").disabled).toBe(true);
    context.openConfirmModal({ groupProps: { class: "row" } });
    await settle();
    const alone = dialog().querySelector<HTMLElement>(".row");
    expect(alone?.previousElementSibling).toBeNull();
    expect(alone && parseFloat(getComputedStyle(alone).marginTop)).toBeGreaterThan(0);
  });

  test("answers with button props that have no onClick, and puts none of its own settings on the page", async () => {
    const context = provide({ labels });
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const settings = { cancelProps: { class: "no" }, confirmProps: { class: "yes" } };
    context.openConfirmModal({ ...settings, onConfirm, closeOnConfirm: false, onCancel });
    await settle();
    const root = dialog().closest(".osechi-Modal-root");
    expect(root?.outerHTML).not.toMatch(/props=|closeon|labels=|\[object/i);
    buttonNamed("Yes").click();
    expect(onConfirm).toHaveBeenCalledOnce();
    buttonNamed("No").click();
    expect(onCancel).toHaveBeenCalledOnce();
    await settle();
    expect(context.modals).toEqual([]);
  });

  test("closes for a canceled close without an onCancel", async () => {
    const context = provide({ labels });
    context.closeModal(context.openConfirmModal({}), true);
    await settle();
    expect(context.modals).toEqual([]);
  });

  test("uses a label where a confirm button's children are empty", async () => {
    const context = provide({ labels });
    context.openConfirmModal({ confirmProps: { children: "" }, cancelProps: { children: "" } });
    await settle();
    expect(buttonNamed("Yes")).toBeDefined();
    expect(buttonNamed("No")).toBeDefined();
  });
});

describe("a registered modal", () => {
  function Greeting(props: ContextModalProps<{ name: string; greeting: string }>): JSX.Element {
    return (
      <button type="button" onClick={() => props.context.closeModal(props.id)}>
        {props.innerProps.greeting} {props.innerProps.name}
      </button>
    );
  }

  test("gets its inner props and its updates, and can close itself", async () => {
    const context = provide({ modals: { greeting: Greeting } });
    const modalId = context.openContextModal("greeting", {
      innerProps: { name: "Aya", greeting: "Hello" },
    });
    await settle();
    const button = buttonNamed("Hello Aya");
    context.updateContextModal({ modalId, innerProps: { name: "Ren" } });
    await settle();
    expect(button.textContent).toBe("Hello Ren");
    button.click();
    await settle();
    expect(context.modals).toEqual([]);
  });

  test("takes an update while another modal is over it, and changes nothing for an id that is not open", async () => {
    const context = provide({ modals: { greeting: Greeting } });
    context.openContextModal("greeting", {
      innerProps: { name: "Aya", greeting: "Hello" },
    });
    const over = context.openContextModal("greeting", {
      innerProps: { name: "Mio", greeting: "Hey" },
    });
    context.updateContextModal({ modalId: over, innerProps: { name: "Ren" } });
    context.updateContextModal({ modalId: "none", innerProps: { name: "Nobody" } });
    await settle();
    expect(buttonNamed("Hey Ren")).toBeDefined();
    context.closeModal(over);
    await settle();
    expect(buttonNamed("Hello Aya")).toBeDefined();
  });

  test("follows the signals in its inner props after an update of another one", async () => {
    const context = provide({ modals: { greeting: Greeting } });
    const [name, setName] = createSignal("Aya");
    const modalId = context.openContextModal("greeting", {
      innerProps: {
        get name() {
          return name();
        },
        greeting: "Hello",
      },
    });
    await settle();
    context.updateContextModal({ modalId, innerProps: { greeting: "Bye" } });
    setName("Ren");
    await settle();
    expect(buttonNamed("Bye Ren")).toBeDefined();
  });

  test("closes while an update of its inner props waits for its data, and asks for none when they stay", async () => {
    const asked = vi.fn();
    const User = (props: ContextModalProps<{ id: number }>) => {
      const user = createMemo(() => {
        const id = props.innerProps.id;
        asked(id);
        return id === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined);
      });
      return <p>{user()}</p>;
    };
    const context = provide({ modals: { user: User } });
    const modalId = context.openContextModal("user", {
      label: "User",
      innerProps: { id: 1 },
    });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("Aya"));
    context.updateContextModal({ modalId, label: "Named" });
    await settle();
    expect(heading()).toBe("Named");
    expect(asked.mock.calls).toEqual([[1]]);
    context.updateContextModal({ modalId, innerProps: { id: 2 } });
    await settle();
    context.closeModal(modalId);
    await settle();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("shows the whole of an update while the app loads what the same tick changed", async () => {
    const [version, setVersion] = createSignal(1);
    const Named = (props: ContextModalProps<{ name: string }>) => <p>{props.innerProps.name}</p>;
    const List = () => {
      const list = createMemo(() =>
        version() === 1 ? Promise.resolve("list") : new Promise<string>(() => undefined),
      );
      return <p>{list()}</p>;
    };
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Loading>
          <List />
        </Loading>
      ),
      host,
    );
    disposers.push(dispose, () => host.remove());
    const context = provide({ modals: { named: Named } });
    const modalId = context.openContextModal("named", {
      label: "First",
      innerProps: { name: "Aya" },
    });
    await settle();
    await vi.waitFor(() => expect(host.textContent).toBe("list"));
    setVersion(2);
    context.updateContextModal({ modalId, label: "Second", innerProps: { name: "Ren" } });
    await settle();
    expect(heading()).toBe("Second");
    expect(dialog().textContent).toContain("Ren");
  });

  describe("mounts with the inner props that the same tick gave it last", () => {
    const Draft = (props: ContextModalProps<{ name: string }>) => {
      const [draft] = createSignal(untrack(() => props.innerProps.name));
      return <p>{draft()}</p>;
    };
    const provideDraft = () => provide({ modals: { draft: Draft } });

    test("when it opens and is updated", async () => {
      const context = provideDraft();
      const modalId = context.openContextModal("draft", { innerProps: { name: "old" } });
      context.updateContextModal({ modalId, innerProps: { name: "new" } });
      await settle();
      expect(dialog().textContent).toContain("new");
    });

    test("when the modal over it closes before the update", async () => {
      const context = provideDraft();
      const modalId = context.openContextModal("draft", { innerProps: { name: "old" } });
      const over = context.openModal({ children: "Over" });
      await settle();
      context.closeModal(over);
      context.updateContextModal({ modalId, innerProps: { name: "new" } });
      await settle();
      expect(dialog().textContent).toContain("new");
    });

    for (const under of [false, true]) {
      test(`when an effect of an updated modal ${under ? "closes over" : "opens"} and updates it`, async () => {
        const Step = (props: ContextModalProps<{ step: number }>) => {
          createEffect(
            () => props.innerProps.step,
            (step) => {
              if (step === 1) return;
              if (under) props.context.closeModal(props.id);
              else openDraft();
              context.updateContextModal({ modalId: "draft", innerProps: { name: "new" } });
            },
          );
          return <p>Step</p>;
        };
        const context = provide({ modals: { draft: Draft, step: Step } });
        const openDraft = () =>
          context.openContextModal("draft", { modalId: "draft", innerProps: { name: "old" } });
        if (under) openDraft();
        const modalId = context.openContextModal("step", { innerProps: { step: 1 } });
        await settle();
        context.updateContextModal({ modalId, innerProps: { step: 2 } });
        await vi.waitFor(() => expect(dialog().textContent).toMatch(/old|new/));
        expect(dialog().textContent).toContain("new");
      });
    }

    test("when the modal over it updates it from onClose", async () => {
      const context = provideDraft();
      const modalId = context.openContextModal("draft", { innerProps: { name: "old" } });
      const over = context.openModal({
        children: "Over",
        onClose: () => context.updateContextModal({ modalId, innerProps: { name: "new" } }),
      });
      await settle();
      context.closeModal(over);
      await settle();
      expect(dialog().textContent).toContain("new");
    });
  });

  test("does not hold what the app writes in the tick of an update that makes it load", async () => {
    const [count, setCount] = createSignal(0);
    const User = (props: ContextModalProps<{ id: number }>) => {
      const user = createMemo(() =>
        props.innerProps.id === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined),
      );
      return <p>{user()}</p>;
    };
    const context = provide({ modals: { user: User } });
    const modalId = context.openContextModal("user", { innerProps: { id: 1 } });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("Aya"));
    setCount(5);
    context.updateContextModal({ modalId, innerProps: { id: 2 } });
    await settle();
    expect(count()).toBe(5);
  });

  test("closes while one update that adds its label and changes its inner props waits for data", async () => {
    const User = (props: ContextModalProps<{ id: number }>) => {
      const user = createMemo(() =>
        props.innerProps.id === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined),
      );
      return <p>{user()}</p>;
    };
    const context = provide({ modals: { user: User } });
    const modalId = context.openContextModal("user", { innerProps: { id: 1 } });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("Aya"));
    context.updateContextModal({ modalId, label: "Named", innerProps: { id: 2 } });
    await settle();
    context.closeModal(modalId);
    await settle();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("keeps its content and the focus while an inner prop it does not load by changes", async () => {
    const Profile = (props: ContextModalProps<{ id: number; note: string }>) => {
      const user = createMemo(() => {
        const id = props.innerProps.id;
        return new Promise<string>((resolve) => setTimeout(() => resolve(`user ${id}`), 50));
      });
      return (
        <>
          <p>{user()}</p>
          <input aria-label={props.innerProps.note} />
        </>
      );
    };
    const context = provide({ modals: { profile: Profile } });
    const modalId = context.openContextModal("profile", { innerProps: { id: 1, note: "a" } });
    await settle();
    await vi.waitFor(() => expect(dialog().textContent).toContain("user 1"));
    const input = dialog().querySelector("input");
    input?.focus();
    context.updateContextModal({ modalId, innerProps: { note: "b" } });
    await settle();
    expect(dialog().textContent).toContain("user 1");
    await vi.waitFor(() => expect(input?.getAttribute("aria-label")).toBe("b"));
    expect(document.activeElement).toBe(input);
  });

  test("throws for a name the provider does not register", () => {
    const context = provide();
    expect(() => context.openContextModal("nobody", { innerProps: {} })).toThrow(
      'ModalsProvider registers no modal named "nobody"',
    );
  });
});

describe("the functions outside components", () => {
  test("open, update and close modals of the mounted provider, and nothing after it is gone", async () => {
    const context = provide({ labels: { confirm: "Yes", cancel: "No" } });
    const modalId = modals.open({ label: "One" });
    modals.updateModal({ modalId, label: "Two" });
    await settle();
    expect(heading()).toBe("Two");
    modals.openConfirmModal({ modalId: "confirm" });
    modals.close(modalId);
    await settle();
    expect(context.modals.map((modal) => modal.id)).toEqual(["confirm"]);
    closeAllModals();
    await settle();
    expect(context.modals).toEqual([]);
    for (const dispose of disposers.splice(0)) dispose();
    modals.open({ label: "Nobody hears" });
    await settle();
    expect(dialogs()).toEqual([]);
  });

  test("opens and updates a registered modal from outside components", async () => {
    const context = provide({
      modals: {
        named: (props: ContextModalProps<{ name: string }>) => <p>{props.innerProps.name}</p>,
      },
    });
    const modalId = modals.openContextModal({ modal: "named", innerProps: { name: "Aya" } });
    await settle();
    expect(dialog().textContent).toContain("Aya");
    modals.updateContextModal({ modalId, innerProps: { name: "Ren" } });
    await settle();
    expect(dialog().textContent).toContain("Ren");
    expect(context.modals.map((modal) => modal.id)).toEqual([modalId]);
  });
});

describe("the motion of one modal taking another's place", () => {
  const withMotion = { modalProps: { transitionProps: { duration: 200 } } };
  const opened = (label: string) => ({ label, children: () => <p>{label}</p> });
  const body = () => {
    const found = dialog().querySelector<HTMLElement>("[data-slot=dialog-description]");
    if (found === null) throw new Error("the dialog has no body");
    return found;
  };
  const rewoundStarts = () =>
    body()
      .getAnimations()
      .map((animation) => {
        animation.pause();
        animation.currentTime = 0;
        const { opacity, transform } = getComputedStyle(body());
        return { opacity, x: new DOMMatrix(transform).e };
      });

  test("brings the new modal in from the end side and the one under it back from the start side", async () => {
    const context = provide(withMotion);
    context.openModal(opened("First"));
    await settle();
    expect(rewoundStarts()).toEqual([]);

    const second = context.openModal(opened("Second"));
    await settle();
    expect(rewoundStarts()).toEqual([{ opacity: "0", x: 12 }]);
    for (const animation of body().getAnimations()) animation.finish();

    context.closeModal(second);
    await settle();
    expect(rewoundStarts()).toEqual([{ opacity: "0", x: -12 }]);
  });

  test("brings a new modal in from the end side when it replaces several at once", async () => {
    const context = provide(withMotion);
    context.openModal(opened("First"));
    context.openModal(opened("Second"));
    await settle();
    context.closeAll();
    context.openModal(opened("Third"));
    await settle();
    expect(heading()).toBe("Third");
    expect(rewoundStarts()).toEqual([{ opacity: "0", x: 12 }]);
  });

  test("mirrors the sides where the text runs from right to left", async () => {
    const context = provide({ modalProps: { ...withMotion.modalProps, dir: "rtl" } });
    context.openModal(opened("First"));
    context.openModal(opened("Second"));
    await settle();
    expect(rewoundStarts()).toEqual([]);
    context.openModal(opened("Third"));
    await settle();
    expect(rewoundStarts()).toEqual([{ opacity: "0", x: -12 }]);
  });

  test("moves nothing for an update, for a modal with no transition, or as the last one closes", async () => {
    const context = provide(withMotion);
    const modalId = context.openModal(opened("First"));
    await settle();
    context.updateModal({ modalId, label: "Changed" });
    await settle();
    expect(rewoundStarts()).toEqual([]);
    const transitionProps = { duration: 0, exitDuration: 60_000 };
    const second = context.openModal({ ...opened("Second"), transitionProps });
    await settle();
    expect(heading()).toBe("Second");
    expect(rewoundStarts()).toEqual([]);
    await drawnUntil(
      () => getComputedStyle(dialog()).opacity === "1",
      "the open dialog is still transparent",
    );
    context.closeModal(modalId);
    context.closeModal(second);
    await settle();
    expect(rewoundStarts()).toEqual([]);
    for (const animation of document.getAnimations()) animation.finish();
    await closed();
    context.openModal(opened("Third"));
    await settle();
    expect(rewoundStarts()).toEqual([]);
  });

  test("moves nothing as the top modal and the one below it close at once", async () => {
    const context = provide(withMotion);
    const first = context.openModal(opened("First"));
    const second = context.openModal(opened("Second"));
    await settle();
    context.closeModal(second);
    context.closeModal(first);
    await settle();
    expect([heading(), rewoundStarts()]).toEqual(["First", []]);
  });

  test("shows no horizontal scroll bar while the content moves", async () => {
    const context = provide(withMotion);
    context.openModal(opened("First"));
    await settle();
    context.openModal(opened("Second"));
    await settle();
    expect(rewoundStarts()).toHaveLength(1);
    const scrollable = () => {
      const found: Element[] = [];
      for (let box = body().parentElement; box !== null; box = box.parentElement) {
        const shows = ["auto", "scroll"].includes(getComputedStyle(box).overflowX);
        if (shows && box.scrollWidth > box.clientWidth) found.push(box);
      }
      return found;
    };
    expect(scrollable()).toEqual([]);
    for (const animation of dialog().getAnimations()) animation.currentTime = 150;
    expect(getComputedStyle(dialog()).overflowX).toBe("hidden");
    for (const animation of document.getAnimations()) animation.finish();
    expect(scrollable()).toEqual([]);
    expect(getComputedStyle(dialog()).overflowX).toBe("auto");
  });

  test("moves nothing under reduced motion", async () => {
    const asked = vi.spyOn(window, "matchMedia");
    onTestFinished(() => asked.mockRestore());
    asked.mockImplementation((query) => {
      const list = new EventTarget() as MediaQueryList;
      return Object.assign(list, { matches: query === "(prefers-reduced-motion: reduce)" });
    });
    const context = provide(withMotion);
    context.openModal(opened("First"));
    await settle();
    context.openModal(opened("Second"));
    await settle();
    expect(rewoundStarts()).toEqual([]);
  });

  test("hands the root to the provider's ref while a modal has none of its own", async () => {
    const ref = vi.fn();
    const context = provide({ modalProps: { ref } });
    context.openModal(opened("First"));
    await settle();
    expect(ref).toHaveBeenCalledOnce();
    expect(ref.mock.calls[0]?.[0].contains(dialog())).toBe(true);
  });

  test("calls a ref once while an update or a close leaves it the same", async () => {
    const providerRef = vi.fn();
    const context = provide({ modalProps: { ref: providerRef } });
    await settle();
    const before = providerRef.mock.calls.length;
    context.openModal(opened("First"));
    await settle();
    context.closeAll();
    await closed();
    expect(providerRef).toHaveBeenCalledTimes(before);

    const ref = vi.fn();
    const modalId = context.openModal({ ...opened("Second"), ref });
    await settle();
    context.updateModal({ modalId, label: "Changed" });
    await settle();
    expect(heading()).toBe("Changed");
    expect(ref).toHaveBeenCalledOnce();
  });

  test("keeps the dialog and moves the content when the modals have refs of their own", async () => {
    const context = provide(withMotion);
    const [firstRef, secondRef] = [vi.fn(), vi.fn()];
    context.openModal({ ...opened("First"), ref: firstRef });
    await settle();
    const kept = dialog();
    const second = context.openModal({ ...opened("Second"), ref: secondRef });
    await settle();
    expect(heading()).toBe("Second");
    expect(dialog()).toBe(kept);
    expect(rewoundStarts()).toEqual([{ opacity: "0", x: 12 }]);
    expect(secondRef).toHaveBeenCalledOnce();
    context.closeModal(second);
    await settle();
    expect(heading()).toBe("First");
    expect(dialog()).toBe(kept);
  });

  for (const provider of [{ withStaticClasses: false }, { classNamesPrefix: "app" }]) {
    test(`moves the content under a provider with ${JSON.stringify(provider)}`, async () => {
      const context = provide(withMotion, provider);
      context.openModal(opened("First"));
      await settle();
      context.openModal(opened("Second"));
      await settle();
      expect(rewoundStarts()).toEqual([{ opacity: "0", x: 12 }]);
    });
  }

  test("moves nothing in the test environment", async () => {
    const context = provide(withMotion, { env: "test" });
    context.openModal(opened("First"));
    await settle();
    context.openModal(opened("Second"));
    await settle();
    expect(rewoundStarts()).toEqual([]);
  });

  test("hands the root to the ref of the modal that is open first", async () => {
    const context = provide({ modalProps: { keepMounted: false } });
    const ref = vi.fn();
    context.openModal({ ...opened("First"), ref });
    await settle();
    expect(ref).toHaveBeenCalledOnce();
    expect(ref.mock.calls[0]?.[0].contains(dialog())).toBe(true);
  });
});

test("createModals throws outside a provider", () => {
  createRoot((dispose) => {
    expect(() => createModals()).toThrow("createModals was called outside of ModalsProvider");
    dispose();
  });
});
