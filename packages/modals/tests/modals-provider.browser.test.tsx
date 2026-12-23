import { type JSX, render } from "@solidjs/web";
import {
  createContext,
  createMemo,
  createRoot,
  createSignal,
  flush,
  onCleanup,
  useContext,
} from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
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

function provide(props: ModalsProviderProps = {}): ModalsContextValue {
  const host = document.createElement("div");
  document.body.append(host);
  const held: { context?: ModalsContextValue } = {};
  const Reader = () => {
    held.context = createModals();
    return <p>The app</p>;
  };
  const dispose = render(
    () => (
      <ModalsProvider {...props} modalProps={{ ...atOnce, ...props.modalProps }}>
        <Reader />
      </ModalsProvider>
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
    flush();
    expect(heading()).toBe("Greeting");
    expect(dialog().textContent).toContain("Hello");
    expect(context.modals.map((modal) => modal.id)).toEqual([id]);

    context.closeModal(id);
    flush();
    expect(onClose).toHaveBeenCalledOnce();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("keeps the first of two modals opened with one id", () => {
    const context = provide();
    context.openModal({ modalId: "same", label: "First" });
    context.openModal({ modalId: "same", label: "Second" });
    flush();
    expect(heading()).toBe("First");
    expect(context.modals).toHaveLength(1);
  });

  test("calls onClose of a modal that closes in the tick that opened it", () => {
    const context = provide();
    const onClose = vi.fn();
    context.closeModal(context.openModal({ onClose }));
    flush();
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialogs()).toEqual([]);
  });

  test("shows one dialog, with the modal opened last, and the one under it after that closes", () => {
    const context = provide();
    const [count, setCount] = createSignal(0);
    context.openModal({ label: "Under", children: () => <p>{count()}</p> });
    const over = context.openModal({ label: "Over", children: "Text" });
    flush();
    expect(heading()).toBe("Over");
    context.closeModal(over);
    setCount(3);
    flush();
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
    flush();
    await vi.waitFor(() => expect(dialog().textContent).toContain("first"));
    const input = dialog().querySelector("input");
    setPage(2);
    flush();
    context.updateModal({ modalId, label: "After" });
    flush();
    expect(heading()).toBe("After");
    expect(dialog().querySelector("p")?.textContent).toBe("first");
    expect(dialog().querySelector("input")).toBe(input);
  });

  test("keeps the last content on the page until the exit transition has run", async () => {
    const context = provide({ modalProps: { transitionProps: { duration: 200 } } });
    const id = context.openModal({ label: "Leaving", children: "Still here" });
    flush();
    context.closeModal(id);
    flush();
    expect(dialog().textContent).toContain("Still here");
    await closed();
  });

  test("closes all from the top down, and a close asked by onClose calls no handler", () => {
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
    flush();
    expect(calls).toEqual(["c", "b", "a"]);
    expect(context.modals).toEqual([]);
  });

  test("leaves the modals open when an onClose throws, and closes them at the next close", () => {
    const context = provide();
    const onClose = vi.fn(() => {
      throw new Error("not yet");
    });
    const id = context.openModal({ onClose });
    expect(() => context.closeModal(id)).toThrow("not yet");
    flush();
    expect(context.modals).toHaveLength(1);
    onClose.mockImplementation(() => undefined as never);
    context.closeModal(id);
    flush();
    expect(context.modals).toEqual([]);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test("lays a modal's own props over the provider's", () => {
    const context = provide({ modalProps: { size: "xl", centered: true, label: "Shared" } });
    const root = () => dialog().closest(".osechi-Modal-root");
    context.openModal({ centered: false });
    flush();
    expect(heading()).toBe("Shared");
    expect(root()?.hasAttribute("data-centered")).toBe(false);
  });

  test("updates an open modal and keeps the content it does not change", () => {
    const context = provide();
    const made = vi.fn();
    const Body = () => {
      made();
      return <input aria-label="Name" />;
    };
    const modalId = context.openModal({ label: "Before", children: () => <Body /> });
    flush();
    context.updateModal({ modalId, label: "After" });
    context.updateModal({ modalId: "none", label: "Nobody" });
    flush();
    expect(heading()).toBe("After");
    expect(made).toHaveBeenCalledOnce();
    context.updateModal({ modalId, children: "New" });
    flush();
    expect(dialog().textContent).toContain("New");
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
    flush();
    expect(dialog().querySelector("p")?.textContent).toBe("inside");
    held.context?.closeModal(id);
    flush();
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
    flush();
    expect(heading()).toBe("1 open");
    context.closeModal(id);
    flush();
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
    flush();
    expect(heading()).toBe("Over");
    context.closeModal(context.modals.at(-1)?.id ?? "");
    flush();
    expect(heading()).toBe("Under");
    context.openModal({ label: () => <Waiting />, children: "Text" });
    flush();
    expect(dialog().textContent).toContain("Text");
    context.updateModal({
      modalId: context.modals.at(-1)?.id ?? "",
      label: "Named",
      children: () => <Waiting />,
    });
    flush();
    expect(heading()).toBe("Named");
    context.closeAll();
    flush();
    expect(context.modals).toEqual([]);
    await closed();
  });
});

describe("a confirm modal", () => {
  const labels = { confirm: "Yes", cancel: "No" };

  test("takes its button names from the provider, its own labels and its button props, in that order", () => {
    const context = provide({ labels });
    context.openConfirmModal({});
    flush();
    expect(buttonNamed("Yes")).toBeDefined();
    context.openConfirmModal({
      labels: { confirm: () => <b>Delete</b>, cancel: "Keep" },
      cancelProps: { children: "Back" },
    });
    flush();
    expect(buttonNamed("Delete").querySelector("b")).not.toBeNull();
    expect(buttonNamed("Back")).toBeDefined();
  });

  test("runs the button's onClick, the answer's handler and onClose in order, then closes", () => {
    const context = provide({ labels });
    const calls: string[] = [];
    const log = (name: string) => () => void calls.push(name);
    const open = () => {
      context.openConfirmModal({
        cancelProps: { onClick: log("cancel click") },
        confirmProps: { onClick: log("confirm click") },
        onCancel: log("cancel"),
        onConfirm: log("confirm"),
        onClose: log("close"),
      });
      flush();
    };
    open();
    buttonNamed("Yes").click();
    flush();
    open();
    buttonNamed("No").click();
    flush();
    expect(calls).toEqual(["confirm click", "confirm", "close", "cancel click", "cancel", "close"]);
    expect(context.modals).toEqual([]);
  });

  test("stays open with closeOnConfirm and closeOnCancel false", () => {
    const context = provide({ labels });
    context.openConfirmModal({ closeOnConfirm: false, closeOnCancel: false });
    flush();
    buttonNamed("Yes").click();
    buttonNamed("No").click();
    flush();
    expect(context.modals).toHaveLength(1);
  });

  test("calls onCancel for a canceled close only", () => {
    const context = provide({ labels });
    const onCancel = vi.fn();
    context.closeModal(context.openConfirmModal({ onCancel }));
    expect(onCancel).not.toHaveBeenCalled();
    context.closeModal(context.openConfirmModal({ onCancel }), true);
    expect(onCancel).toHaveBeenCalledOnce();
    flush();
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

  test("gets its inner props and its updates, and can close itself", () => {
    const context = provide({ modals: { greeting: Greeting } });
    const modalId = context.openContextModal("greeting", {
      innerProps: { name: "Aya", greeting: "Hello" },
    });
    flush();
    const button = buttonNamed("Hello Aya");
    context.updateContextModal({ modalId, innerProps: { name: "Ren" } });
    flush();
    expect(button.textContent).toBe("Hello Ren");
    button.click();
    flush();
    expect(context.modals).toEqual([]);
  });

  test("follows the signals in its inner props after an update of another one", () => {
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
    flush();
    context.updateContextModal({ modalId, innerProps: { greeting: "Bye" } });
    setName("Ren");
    flush();
    expect(buttonNamed("Bye Ren")).toBeDefined();
  });

  test("closes while an update of its inner props waits for its data, and asks for none when they stay", async () => {
    const asked = vi.fn();
    const User = (props: ContextModalProps<{ id: number }>) => {
      const user = createMemo(() => {
        const { id } = props.innerProps;
        asked(id);
        return id === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined);
      });
      return <p>{user()}</p>;
    };
    const context = provide({ modals: { user: User } });
    const modalId = context.openContextModal("user", { innerProps: { id: 1 } });
    flush();
    await vi.waitFor(() => expect(dialog().textContent).toContain("Aya"));
    context.updateContextModal({ modalId, label: "Named" });
    flush();
    expect(heading()).toBe("Named");
    expect(asked.mock.calls).toEqual([[1]]);
    context.updateContextModal({ modalId, innerProps: { id: 2 } });
    flush();
    context.closeModal(modalId);
    flush();
    expect(context.modals).toEqual([]);
    await closed();
  });

  test("throws for a name the provider does not register", () => {
    const context = provide();
    expect(() => context.openContextModal("nobody", { innerProps: {} })).toThrow(
      'ModalsProvider registers no modal named "nobody"',
    );
  });
});

describe("the functions outside components", () => {
  test("open, update and close modals of the mounted provider, and nothing after it is gone", () => {
    const context = provide({ labels: { confirm: "Yes", cancel: "No" } });
    const modalId = modals.open({ label: "One" });
    modals.updateModal({ modalId, label: "Two" });
    flush();
    expect(heading()).toBe("Two");
    modals.openConfirmModal({ modalId: "confirm" });
    modals.close(modalId);
    flush();
    expect(context.modals.map((modal) => modal.id)).toEqual(["confirm"]);
    closeAllModals();
    flush();
    expect(context.modals).toEqual([]);
    for (const dispose of disposers.splice(0)) dispose();
    modals.open({ label: "Nobody hears" });
    flush();
    expect(dialogs()).toEqual([]);
  });
});

test("createModals throws outside a provider", () => {
  createRoot((dispose) => {
    expect(() => createModals()).toThrow("createModals was called outside of ModalsProvider");
    dispose();
  });
});
