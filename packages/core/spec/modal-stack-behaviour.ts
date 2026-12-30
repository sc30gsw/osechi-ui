import { expect, vi } from "vite-plus/test";
import { atRest, computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { ContractId, Fixture, Props, Rendered } from "#/spec/format.ts";
import { escape, focused, isOpen, press, scrollLocked } from "#/spec/modal-actions.ts";
import type { ModalEntry } from "#/spec/modal-reference.ts";
import { settled } from "#/spec/shared.ts";

type Stacked = {
  readonly fixture: Fixture;
  readonly show: (rendered: Rendered) => void;
  readonly open: (id: string) => void;
  readonly close: (id: string) => void;
  readonly opened: () => readonly string[];
};

function stackOf(
  ids: readonly string[],
  given: Readonly<Record<string, Props>> = {},
  stackProps: Props = {},
): Stacked {
  let shown: Rendered | undefined;
  let state = new Set<string>();
  const set = (id: string, opened: boolean) => {
    if (opened) state.add(id);
    else state.delete(id);
    shown?.update({ opened }, 2 + ids.indexOf(id));
  };
  const propsOf = (id: string): Props => ({
    label: id,
    "data-modal": id,
    stackId: id,
    opened: false,
    onClose: () => set(id, false),
    ...given[id],
  });
  return {
    fixture: fixture("Box", {}, [
      unbuilt(
        "ModalStack",
        stackProps,
        ids.map((id) => unbuilt("Modal", propsOf(id), `Body ${id}`)),
      ),
    ]),
    show: (rendered) => {
      shown = rendered;
      state = new Set();
    },
    open: (id) => set(id, true),
    close: (id) => set(id, false),
    opened: () => ids.filter((id) => state.has(id)),
  };
}

function partOf({ all }: Rendered, id: string, part: "content" | "overlay"): HTMLElement {
  const found = all({ of: "Modal", part }).find((element) =>
    element.closest(`[data-modal="${id}"]`),
  );
  if (found === undefined) throw new Error(`The Modal ${id} renders no ${part}.`);
  return found;
}

const partsDrawn = (part: "content" | "overlay") => (rendered: Rendered) =>
  ["a", "b", "c"].map((id) => drawn(partOf(rendered, id, part)));

const overlaysDrawn = partsDrawn("overlay");

const contentsDrawn = partsDrawn("content");

type StackCheck = (stack: Stacked, rendered: Rendered) => void | Promise<void>;

function stackEntry(
  entry: Pick<ModalEntry, "id" | "says" | "decision"> & { readonly about?: ModalEntry["about"] },
  check: StackCheck,
  stack: Stacked = stackOf(["a", "b", "c"]),
): ModalEntry {
  return {
    about: "export ModalStack",
    ...entry,
    fixture: stack.fixture,
    assert: (rendered) => {
      stack.show(rendered);
      return check(stack, rendered);
    },
    status: "holds",
  };
}

const drawn = (element: HTMLElement) => isOpen(element) && element.checkVisibility(visible);

const visible = { visibilityProperty: true, opacityProperty: true } as const;

async function openedAll(
  stack: Stacked,
  rendered: Rendered,
  ids: readonly string[],
): Promise<void> {
  for (const id of ids) {
    stack.open(id);
    await vi.waitFor(() =>
      expect(isOpen(partOf(rendered, id, "content")), `${id} open`).toBe(true),
    );
  }
}

export const modalStacks: readonly ModalEntry[] = [
  stackEntry(
    {
      id: "Modal.stack.overlay",
      says: "of the open Modals of a Modal.Stack only the lowest one draws its overlay, and when it closes the one over it draws its own",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["b", "a"]);
      const overlays = () => overlaysDrawn(rendered);
      await vi.waitFor(() => expect(overlays(), "a on top of b").toEqual([false, true, false]));
      stack.close("b");
      await vi.waitFor(() => expect(overlays(), "b closed").toEqual([true, false, false]));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.content",
      says: "a covered Modal's content is inert, has data-behind and stays in sight, and is not inert and has none once it is on top",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      const first = partOf(rendered, "a", "content");
      const second = partOf(rendered, "b", "content");
      const read = (element: HTMLElement) => [
        element.inert,
        element.hasAttribute("data-behind"),
        settled(element, "opacity"),
      ];
      await vi.waitFor(() => expect(read(first), "covered").toEqual([true, true, "1"]));
      await vi.waitFor(() => expect(read(second), "on top").toEqual([false, false, "1"]));
      stack.close("b");
      await vi.waitFor(() => expect(read(first), "on top").toEqual([false, false, "1"]));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.cards",
      says: "a covered Modal is 9 pixels higher than the top one for each Modal over it, and at most as wide and as tall as the top one less 14 pixels for each",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b", "c"]);
      await atRest();
      const boxOf = (id: string) => partOf(rendered, id, "content").getBoundingClientRect();
      const top = boxOf("c");
      for (const [id, depth] of [
        ["b", 1],
        ["a", 2],
      ] as const) {
        const card = boxOf(id);
        expect(top.top - card.top, `the strip of ${id}`).toBeCloseTo(9 * depth, 0);
        expect(card.width, `the width of ${id}`).toBeCloseTo(top.width - 14 * depth, 0);
        expect(card.height, `the height of ${id}`).toBeCloseTo(top.height - 14 * depth, 0);
      }
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.max-depth",
      says: "Modal.Stack: with maxDepth 1 only one covered Modal is in sight",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b", "c"]);
      await vi.waitFor(() =>
        expect(contentsDrawn(rendered), "in sight").toEqual([false, true, true]),
      );
    },
    stackOf(["a", "b", "c"], {}, { maxDepth: 1 }),
  ),
  stackEntry(
    {
      id: "Modal.stack.no-cards",
      says: "Modal.Stack: with withStackTransform={false} only the top Modal is in sight",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b", "c"]);
      await vi.waitFor(() =>
        expect(contentsDrawn(rendered), "in sight").toEqual([false, false, true]),
      );
    },
    stackOf(["a", "b", "c"], {}, { withStackTransform: false }),
  ),
  stackEntry(
    {
      id: "Modal.stack.unnamed",
      says: "a Modal without a stackId is in the Modal.Stack around it",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      await vi.waitFor(() =>
        expect(partOf(rendered, "a", "content").inert, "a is covered").toBe(true),
      );
    },
    stackOf(["a", "b"], { a: { stackId: undefined }, b: { stackId: undefined } }),
  ),
  stackEntry(
    {
      id: "Modal.stack.overlay-at-once",
      says: "the overlay of a Modal in a stack takes no transition while others are open, unless overlayProps gives it transitionProps, and fades when it is alone",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a"]);
      const first = partOf(rendered, "a", "overlay");
      expect(computed(first, "transition-duration"), "a alone").toBe("0.15s");
      await openedAll(stack, rendered, ["b"]);
      const second = partOf(rendered, "b", "overlay");
      expect(computed(first, "transition-duration"), "a").toBe("0s");
      expect(computed(second, "transition-duration"), "b").toBe("0.05s");
    },
    stackOf(["a", "b"], { b: { overlayProps: { transitionProps: { duration: 50 } } } }),
  ),
  ...(
    [
      ["a", "b"],
      ["b", "a"],
    ] as const
  ).map(([under, top]) =>
    stackEntry(
      {
        id: `Modal.stack.escape-${under}-${top}`,
        says: `with ${under} then ${top} opened in a stack, one Escape closes ${top} alone and a second closes ${under}`,
        about: "prop closeOnEscape",
      },
      async (stack, rendered) => {
        await openedAll(stack, rendered, [under, top]);
        escape();
        await vi.waitFor(() => expect(stack.opened(), "after one Escape").toEqual([under]));
        const content = partOf(rendered, top, "content");
        await vi.waitFor(() => expect(isOpen(content), `${top} shown`).toBe(false));
        escape();
        await vi.waitFor(() => expect(stack.opened(), "after two").toEqual([]));
      },
    ),
  ),
  stackEntry(
    {
      id: "Modal.stack.escape-heard",
      says: "an Escape that closes a Modal still reaches a keydown listener of the page",
      about: "prop closeOnEscape",
      decision: "Q525",
    },
    async (stack, rendered) => {
      const heard = vi.fn();
      await openedAll(stack, rendered, ["a", "b"]);
      document.body.addEventListener("keydown", heard);
      try {
        escape();
        await vi.waitFor(() => expect(stack.opened(), "after the Escape").toEqual(["a"]));
        expect(heard, "the page's listener").toHaveBeenCalledTimes(1);
      } finally {
        document.body.removeEventListener("keydown", heard);
      }
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.press",
      says: "a press outside the top Modal of a stack closes that one alone",
      about: "prop closeOnClickOutside",
      decision: "Q497",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      press(partOf(rendered, "b", "overlay"));
      await vi.waitFor(() => expect(stack.opened(), "after the press").toEqual(["a"]));
      await atRest();
      expect(stack.opened(), "later").toEqual(["a"]);
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.focus",
      says: "focus is in the top Modal of a stack, and goes to the Modal under it when the top one closes",
      about: "prop trapFocus",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      const first = partOf(rendered, "a", "content");
      const second = partOf(rendered, "b", "content");
      await vi.waitFor(() => expect(second.contains(focused()), "in b").toBe(true));
      stack.close("b");
      await vi.waitFor(() => expect(first.contains(focused()), "in a").toBe(true));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.scroll",
      says: "the page stays locked while any Modal of a stack is open, and scrolls again once the last one has closed",
      about: "prop lockScroll",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      await vi.waitFor(() => expect(scrollLocked(), "two open").toBe(true));
      stack.close("b");
      await atRest();
      expect(scrollLocked(), "one open").toBe(true);
      stack.close("a");
      await vi.waitFor(() => expect(scrollLocked(), "none open").toBe(false));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.closed-under",
      says: "a Modal of a stack that closes under the top one leaves the top one on top",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b", "c"]);
      stack.close("b");
      await vi.waitFor(() =>
        expect(isOpen(partOf(rendered, "b", "content")), "b shown").toBe(false),
      );
      await vi.waitFor(() =>
        expect(overlaysDrawn(rendered), "overlays").toEqual([true, false, false]),
      );
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.close-on-escape",
      says: "a Modal of a stack given closeOnEscape={false} stays open on Escape, and so does the one under it",
      about: "prop closeOnEscape",
      decision: "Q525",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      escape();
      await atRest();
      expect(stack.opened(), "after the Escape").toEqual(["a", "b"]);
    },
    stackOf(["a", "b"], { b: { closeOnEscape: false } }),
  ),
  {
    id: "Modal.stack.no-element",
    says: "Modal.Stack renders its children and no element of its own",
    about: "export ModalStack",
    fixture: fixture("Box", {}, [unbuilt("ModalStack", {}, "Children")]),
    assert: ({ root }) => {
      expect(root.childElementCount, "elements").toBe(0);
      expect(root.textContent, "its children").toBe("Children");
    },
    status: "holds",
  },
];

type Stack = {
  readonly state: Record<string, boolean>;
  readonly open: (id: string) => void;
  readonly close: (id: string) => void;
  readonly toggle: (id: string) => void;
  readonly closeAll: () => void;
  readonly register: (id: string) => {
    readonly opened: boolean;
    readonly onClose: () => void;
    readonly stackId: string;
  };
};

function stackEntries(
  each: readonly {
    readonly id: ContractId;
    readonly says: string;
    readonly check: (stack: Stack, changed: (change: () => void) => void) => void;
  }[],
): ModalEntry[] {
  return each.map(({ id, says, check }) => ({
    id,
    says: `createModalsStack: ${says}`,
    about: "export createModalsStack",
    fixture: fixture("Box", {}),
    assert: ({ exports, update }) => {
      const stack: Stack = Reflect.apply(Object(exports["createModalsStack"]), undefined, [
        ["a", "b"],
      ]);
      check(stack, (change) => {
        change();
        update({});
      });
    },
    status: "holds",
  }));
}

export const modalStackApi = stackEntries([
  {
    id: "Modal.api.state",
    says: "state holds one key per id, each false at first",
    check: ({ state }) => expect({ ...state }).toEqual({ a: false, b: false }),
  },
  {
    id: "Modal.api.open-close",
    says: "open and close set the state of the Modal they name and of no other",
    check: ({ state, open, close }, changed) => {
      changed(() => open("a"));
      expect({ ...state }, "opened").toEqual({ a: true, b: false });
      changed(() => open("b"));
      changed(() => close("a"));
      expect({ ...state }, "closed").toEqual({ a: false, b: true });
    },
  },
  {
    id: "Modal.api.toggle",
    says: "toggle turns the state of the Modal it names over",
    check: ({ state, toggle }, changed) => {
      changed(() => toggle("b"));
      expect({ ...state }, "once").toEqual({ a: false, b: true });
      changed(() => toggle("b"));
      expect({ ...state }, "twice").toEqual({ a: false, b: false });
    },
  },
  {
    id: "Modal.api.close-all",
    says: "closeAll closes every Modal",
    check: ({ state, open, closeAll }, changed) => {
      changed(() => open("a"));
      changed(() => open("b"));
      changed(closeAll);
      expect({ ...state }).toEqual({ a: false, b: false });
    },
  },
  {
    id: "Modal.api.register",
    says: "register gives the opened, onClose and stackId of the Modal it names, and its onClose closes that Modal",
    check: ({ state, open, register }, changed) => {
      const registered = register("a");
      expect(registered.stackId, "stackId").toBe("a");
      expect(registered.opened, "opened at first").toBe(false);
      changed(() => open("a"));
      expect(registered.opened, "opened").toBe(true);
      changed(registered.onClose);
      expect({ ...state }, "after onClose").toEqual({ a: false, b: false });
    },
  },
]);
