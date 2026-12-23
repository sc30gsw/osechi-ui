import { expect, vi } from "vite-plus/test";
import { compoundModal, computed, fixture, modal, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Children, ContractId, Fixture, Props, Rendered } from "#/spec/format.ts";
import { modalMember as member, type ModalEntry } from "#/spec/modal-reference.ts";
import { settled } from "#/spec/shared.ts";

const { salmon, olive } = testColours;

const plain = (props: Props = {}, children: Children = "Body"): Fixture =>
  unbuilt("Modal", { label: "Dialog", opened: true, ...props }, children);

const box = (element: Element) => element.getBoundingClientRect();

const isOpen = (element: Element | undefined) => element?.matches(":popover-open") === true;

const pause = (duration = 150) => new Promise((done) => setTimeout(done, duration));

function scrollArea(props: { children: unknown; style: Record<string, string> }): HTMLElement {
  const area = document.createElement("section");
  area.dataset.area = "";
  area.style.overflow = "auto";
  area.style.maxHeight = props.style["max-height"];
  area.append(...[props.children].flat(3).filter((child) => child instanceof Node));
  return area;
}

function escape(target: EventTarget = document.activeElement ?? document.body, init = {}): Event {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function press(target: Element): void {
  const { left, top } = target.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    isPrimary: true,
    clientX: left + 2,
    clientY: top + 2,
  };
  target.dispatchEvent(new PointerEvent("pointerdown", at));
  target.dispatchEvent(new PointerEvent("pointerup", at));
  target.dispatchEvent(new MouseEvent("click", at));
}

function behind(text = "Behind", style = "position:fixed;left:0;bottom:0"): HTMLButtonElement {
  const button = document.createElement("button");
  button.textContent = text;
  button.style.cssText = style;
  return button;
}

async function withBehind(
  check: (button: HTMLButtonElement) => Promise<void> | void,
): Promise<void> {
  const button = behind();
  document.body.append(button);
  try {
    await check(button);
  } finally {
    button.remove();
  }
}

const focused = () => document.activeElement;

const scrollLocked = () =>
  [document.documentElement, document.body].some((node) =>
    ["hidden", "clip"].includes(getComputedStyle(node).overflowY),
  );

type Counted = { readonly closes: ReturnType<typeof vi.fn>; readonly fixture: Fixture };

function closing(props: Props = {}, children?: Children): Counted {
  const closes = vi.fn();
  return { closes, fixture: plain({ onClose: closes, ...props }, children) };
}

type Closing = {
  readonly id: ContractId;
  readonly says: string;
  readonly about: ModalEntry["about"];
  readonly given?: Props;
  readonly children?: Children;
  readonly calls: number;
  readonly act: (rendered: Rendered) => void | Promise<void>;
};

function closingEntry({ id, says, about, given = {}, children, calls, act }: Closing): ModalEntry {
  const { closes, fixture: shown } = closing(given, children);
  return {
    id,
    says,
    about,
    fixture: shown,
    assert: async (rendered) => {
      closes.mockClear();
      await vi.waitFor(() => expect(isOpen(rendered.at({ part: "content" })), "open").toBe(true));
      await act(rendered);
      if (calls > 0) await vi.waitFor(() => expect(closes).toHaveBeenCalled());
      else await pause();
      expect(closes, "calls of onClose").toHaveBeenCalledTimes(calls);
    },
    status: "holds",
  };
}

function separateStacks(): ModalEntry {
  const closes = { first: vi.fn(), second: vi.fn() };
  const stackWith = (label: "first" | "second") =>
    unbuilt("ModalStack", {}, [
      unbuilt("Modal", { label, stackId: label, opened: true, onClose: closes[label] }, "Body"),
    ]);
  return {
    id: "Modal.escape.separate-stacks",
    says: "with a Modal open in each of two stacks one Escape closes both",
    about: "prop closeOnEscape",
    fixture: fixture("Box", {}, [stackWith("first"), stackWith("second")]),
    assert: async ({ all }) => {
      const shown = () => all({ of: "Modal", part: "content" }).map(isOpen);
      await vi.waitFor(() => expect(shown(), "open").toEqual([true, true]));
      closes.first.mockClear();
      closes.second.mockClear();
      escape();
      await pause();
      const closed = [closes.first, closes.second].filter(({ mock }) => mock.calls.length === 1);
      expect(closed.length, "closed").toBe(2);
    },
    status: { until: "Modal 4", fails: "closed: expected 1 to be 2" },
    decision: "Q523",
  };
}

const closings: readonly ModalEntry[] = [
  closingEntry({
    id: "Modal.press.outside",
    says: "a press on the overlay calls onClose once, and the Modal stays open until the app closes it",
    about: "prop closeOnClickOutside",
    calls: 1,
    act: ({ at }) => {
      press(at({ part: "overlay" }));
      expect(isOpen(at({ part: "content" })), "open").toBe(true);
    },
  }),
  closingEntry({
    id: "Modal.press.outside-off",
    says: "with closeOnClickOutside={false} a press on the overlay calls nothing",
    about: "prop closeOnClickOutside",
    given: { closeOnClickOutside: false },
    calls: 0,
    act: ({ at }) => press(at({ part: "overlay" })),
  }),
  closingEntry({
    id: "Modal.press.inside",
    says: "a press inside the content calls nothing",
    about: "prop closeOnClickOutside",
    calls: 0,
    act: ({ at }) => {
      press(at({ part: "body" }));
      press(at({ part: "content" }));
    },
  }),
  closingEntry({
    id: "Modal.press.no-overlay",
    says: "with withOverlay={false} a press outside the content still calls onClose once",
    about: "prop withOverlay",
    given: { withOverlay: false },
    calls: 1,
    act: () => press(document.documentElement),
  }),
  closingEntry({
    id: "Modal.press.close-button",
    says: "a press on the Close button calls onClose once",
    about: "prop onClose",
    calls: 1,
    act: ({ at }) => at({ part: "close" }).click(),
  }),
  closingEntry({
    id: "Modal.escape.closes",
    says: "Escape calls onClose once, wherever in the content focus is",
    about: "prop closeOnEscape",
    calls: 1,
    act: () => void escape(),
  }),
  closingEntry({
    id: "Modal.close.prevented",
    says: "an onClick of the app's own on the Close button that prevents the default keeps the Modal open",
    about: "prop closeButtonProps",
    given: { closeButtonProps: { onClick: (event: Event) => event.preventDefault() } },
    calls: 0,
    act: ({ at }) => at({ part: "close" }).click(),
  }),
  separateStacks(),
  closingEntry({
    id: "Modal.escape.off",
    says: "with closeOnEscape={false} Escape calls nothing",
    about: "prop closeOnEscape",
    given: { closeOnEscape: false },
    calls: 0,
    act: () => void escape(),
  }),
  closingEntry({
    id: "Modal.escape.kept",
    says: 'an Escape pressed on an element with data-osechi-stop-propagation="true" calls nothing, and one pressed beside it closes',
    about: "prop closeOnEscape",
    children: [fixture("Button", { "data-osechi-stop-propagation": "true" } as never, "Keeps it")],
    calls: 1,
    act: async ({ at }) => {
      const keeps = at({ of: "Button", part: "root" });
      escape(keeps);
      escape(keeps);
      await pause();
      escape(at({ part: "content" }));
    },
  }),
  closingEntry({
    id: "Modal.escape.composing",
    says: "an Escape that ends a composition calls nothing",
    about: "prop closeOnEscape",
    calls: 0,
    act: () => void escape(undefined, { isComposing: true }),
  }),
  closingEntry({
    id: "Modal.escape.untrapped",
    says: "with trapFocus={false} Escape calls onClose while focus is inside the content and not while it is on the page behind",
    about: "prop trapFocus",
    given: { trapFocus: false },
    calls: 1,
    act: ({ at }) =>
      withBehind(async (button) => {
        button.focus();
        escape(button);
        await pause();
        at({ part: "close" }).focus();
        escape();
      }),
  }),
  closingEntry({
    id: "Modal.close.app",
    says: "the app closing and opening the Modal by opened calls no onClose",
    about: "prop opened",
    calls: 0,
    act: ({ update }) => {
      update({ opened: false });
      update({ opened: true });
    },
  }),
];

type Focusing = {
  readonly id: ContractId;
  readonly says: string;
  readonly first: string;
  readonly children: Children;
};

const button = (text: string, props: Props = {}) => unbuilt("Button", props, text);

const focusing = [
  {
    id: "Modal.focus.first",
    says: "opening moves focus to the first tab stop of the content",
    first: "First",
    children: [button("First"), button("Second")],
  },
  {
    id: "Modal.focus.autofocus",
    says: "opening moves focus to the element marked data-autofocus",
    first: "Marked",
    children: [button("First"), button("Marked", { "data-autofocus": "" })],
  },
  {
    id: "Modal.focus.autofocus-off-tab",
    says: "opening moves focus to the element marked data-autofocus also when its tabindex is -1",
    first: "Marked",
    children: [button("First"), button("Marked", { "data-autofocus": "", tabindex: -1 })],
  },
] satisfies readonly Focusing[];

const focusEntries = focusing.map(({ id, says, first, children }): ModalEntry => ({
  id,
  says,
  about: "prop trapFocus",
  fixture: plain({ opened: false, withCloseButton: false }, children),
  assert: async ({ update }) => {
    update({ opened: true });
    await vi.waitFor(() => expect(focused()?.textContent, "the focused element").toBe(first));
  },
  status: "holds",
}));

type Stacked = {
  readonly fixture: Fixture;
  readonly show: (rendered: Rendered) => void;
  readonly open: (id: string) => void;
  readonly close: (id: string) => void;
  readonly opened: () => readonly string[];
};

function stackOf(ids: readonly string[], given: Readonly<Record<string, Props>> = {}): Stacked {
  let shown: Rendered | undefined;
  let state = new Set<string>();
  const set = (id: string, opened: boolean) => {
    if (opened) state.add(id);
    else state.delete(id);
    shown?.update({ opened }, 2 + ids.indexOf(id));
  };
  const propsOf = (id: string): Props => ({
    label: id,
    stackId: id,
    opened: false,
    onClose: () => set(id, false),
    ...given[id],
  });
  return {
    fixture: fixture("Box", {}, [
      unbuilt(
        "ModalStack",
        {},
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

const contentOf = { of: "Modal", part: "content" } as const;
const overlayOf = { of: "Modal", part: "overlay" } as const;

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

async function openedAll(stack: Stacked, { all }: Rendered, ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    stack.open(id);
    const [index] = [["a", "b", "c"].indexOf(id)];
    await vi.waitFor(() => expect(isOpen(all(contentOf)[index]), `${id} open`).toBe(true));
  }
}

const stacks: readonly ModalEntry[] = [
  stackEntry(
    {
      id: "Modal.stack.overlay",
      says: "of the open Modals of a Modal.Stack only the one opened last draws its overlay, and when it closes the one under it draws its own again",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["b", "a"]);
      const overlays = () => rendered.all(overlayOf).map(drawn);
      await vi.waitFor(() => expect(overlays(), "a on top of b").toEqual([true, false, false]));
      stack.close("a");
      await vi.waitFor(() => expect(overlays(), "a closed").toEqual([false, true, false]));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.content",
      says: "a covered Modal's content has data-hidden, opacity 0 and takes no pointer, and none of the three once it is on top",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      const [first, second] = rendered.all(contentOf);
      const read = (element: HTMLElement) => [
        element.hasAttribute("data-hidden"),
        settled(element, "opacity"),
        settled(element, "pointer-events"),
      ];
      expect(read(first), "covered").toEqual([true, "0", "none"]);
      await vi.waitFor(() => expect(read(second), "on top").toEqual([false, "1", "auto"]));
      stack.close("b");
      await vi.waitFor(() => expect(read(first), "on top").toEqual([false, "1", "auto"]));
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.overlay-at-once",
      says: "the overlay of a Modal in a stack takes no transition, unless overlayProps gives it transitionProps",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      const [first, second] = rendered.all(overlayOf);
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
        const content = rendered.all(contentOf)[["a", "b"].indexOf(top)];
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
      press(rendered.all(overlayOf)[1]);
      await vi.waitFor(() => expect(stack.opened(), "after the press").toEqual(["a"]));
      await pause();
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
      const [first, second] = rendered.all(contentOf);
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
      await pause(300);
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
      await vi.waitFor(() => expect(isOpen(rendered.all(contentOf)[1]), "b shown").toBe(false));
      await vi.waitFor(() =>
        expect(rendered.all(overlayOf).map(drawn), "overlays").toEqual([false, false, true]),
      );
    },
  ),
  stackEntry(
    {
      id: "Modal.stack.close-on-escape",
      says: "a Modal of a stack given closeOnEscape={false} stays open on Escape, and so does the one under it",
      about: "prop closeOnEscape",
    },
    async (stack, rendered) => {
      await openedAll(stack, rendered, ["a", "b"]);
      escape();
      await pause();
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

const api = stackEntries([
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

const given = (props: Props, address: Pick<ModalEntry, "id" | "says" | "about">) => ({
  ...address,
  fixture: plain(props),
  status: "holds" as const,
});

const looks: readonly ModalEntry[] = [
  {
    ...given(
      {
        overlayProps: {
          color: "#ff0000",
          backgroundOpacity: 0.25,
          blur: 4,
          radius: 12,
          center: true,
          zIndex: 7,
        },
      },
      {
        id: "Modal.overlay.look",
        says: "overlayProps takes the look of an Overlay: color, backgroundOpacity, blur, radius, center and zIndex",
        about: "prop overlayProps",
      },
    ),
    assert: ({ at, update }) => {
      const overlay = at({ part: "overlay" });
      expect(overlay.classList, "an Overlay").toContain("osechi-Overlay-root");
      expect(computed(overlay, "background-color"), "colour").toMatch(
        /^(?:rgba\(255, 0, 0, 0\.25\)|color\(srgb 1 0 0 \/ 0\.25\))$/,
      );
      expect(computed(overlay, "backdrop-filter"), "blur").toBe("blur(4px)");
      expect(computed(overlay, "border-top-left-radius"), "radius").toBe("12px");
      expect(overlay.hasAttribute("data-center"), "center").toBe(true);
      expect(computed(overlay, "--overlay-z-index"), "zIndex").toBe("7");
      update({ overlayProps: { gradient: "linear-gradient(red, blue)" } });
      expect(computed(overlay, "background-image"), "gradient").toBe(
        "linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))",
      );
    },
  },
  {
    id: "Modal.overlay.children",
    says: "Modal.Overlay renders its children over the dim layer",
    about: "export ModalOverlay",
    fixture: unbuilt("Modal.Root", { opened: true }, [
      unbuilt("Modal.Overlay", { center: true }, "Loading"),
      fixture("Modal.Content", {}, "Body"),
    ]),
    assert: ({ at }) => {
      expect(at(member.overlay).textContent, "its children").toBe("Loading");
      expect(computed(at(member.overlay), "display"), "centred").toBe("flex");
    },
    status: "holds",
  },
  {
    ...given(
      { overlayProps: { transitionProps: { duration: 400 } } },
      {
        id: "Modal.overlay.transition",
        says: "transitionProps in overlayProps times the overlay alone, and the values it leaves out are the Modal's",
        about: "prop overlayProps",
      },
    ),
    assert: ({ at, update }) => {
      update({ transitionProps: { timingFunction: "linear" } });
      const read = (part: string) => [
        computed(at({ part }), "transition-duration"),
        computed(at({ part }), "transition-timing-function"),
      ];
      expect(read("overlay"), "the overlay").toEqual(["0.4s", "linear"]);
      expect(read("content"), "the content").toEqual(["0.2s", "linear"]);
    },
  },
  {
    id: "Modal.overlay.closed",
    says: "the overlay of a closed Modal that is kept mounted covers nothing",
    about: "prop keepMounted",
    fixture: modal({ keepMounted: true, transitionProps: { duration: 0 } }),
    assert: async ({ at, update }) => {
      const overlay = at({ part: "overlay" });
      expect(document.elementFromPoint(1, 1), "at the page's corner while open").toBe(overlay);
      update({ opened: false });
      await vi.waitFor(() => expect(isOpen(overlay), "shown").toBe(false));
      expect(document.elementFromPoint(1, 1), "once closed").not.toBe(overlay);
    },
    status: "holds",
  },
  {
    id: "Modal.content.own-look",
    says: "radius and shadow given to Modal.Content win over those of Modal.Root, which show again without them",
    about: "export ModalContent",
    fixture: compoundModal({
      root: { radius: 4, shadow: `0 0 0 1px ${olive}` },
      content: { radius: 12, shadow: `0 0 0 3px ${salmon}` },
    }),
    assert: ({ at }) => {
      expect(computed(at(member.content), "border-top-left-radius"), "radius").toBe("12px");
      expect(computed(at(member.content), "box-shadow"), "shadow").toContain("0px 0px 0px 3px");
    },
    status: "holds",
  },
  {
    id: "Modal.content.nested-look",
    says: "a Modal inside a Modal.Content with a radius of its own takes none of it",
    about: "export ModalContent",
    fixture: unbuilt("Modal.Root", { opened: true }, [
      unbuilt("Modal.Content", { radius: 1 }, [
        unbuilt("Modal", { opened: true, label: "Inner", radius: 9 }, "Inner"),
      ]),
    ]),
    assert: ({ at }) => {
      expect(computed(at(contentOf), "border-top-left-radius"), "the inner corner").toBe("9px");
    },
    status: "holds",
  },
  {
    id: "Modal.content.transition",
    says: "transitionProps given to Modal.Content moves the content alone, and the values it leaves out are the Modal.Root's",
    about: "export ModalContent",
    fixture: compoundModal({
      root: { transitionProps: { transition: "fade", duration: 300 } },
      content: { transitionProps: { transition: "scale" } },
    }),
    assert: ({ at }) => {
      const read = (element: HTMLElement) => [
        computed(element, "transition-property"),
        computed(element, "transition-duration"),
      ];
      expect(read(at(member.content)), "the content").toEqual(["transform, opacity", "0.3s"]);
      expect(read(at(member.overlay)), "the overlay").toEqual(["opacity", "0.3s"]);
    },
    status: "holds",
  },
  {
    id: "Modal.radius.scale",
    says: "each key of the radius scale rounds the content by its step, a larger key by no less",
    about: "prop radius",
    fixture: plain(),
    assert: ({ at, update }) => {
      const corners = ["xs", "sm", "md", "lg", "xl"].map((radius) => {
        update({ radius });
        return Number.parseFloat(computed(at({ part: "content" }), "border-top-left-radius"));
      });
      expect(corners, "in order").toEqual(corners.toSorted((one, other) => one - other));
      expect(new Set(corners).size, "steps").toBe(5);
    },
    status: "holds",
  },
  {
    id: "Modal.shadow.scale",
    says: "each key of the shadow scale draws a shadow on the content, and sm to xl each another one",
    about: "prop shadow",
    fixture: plain(),
    assert: ({ at, update }) => {
      const shadows = ["xs", "sm", "md", "lg", "xl"].map((shadow) => {
        update({ shadow });
        return computed(at({ part: "content" }), "box-shadow");
      });
      expect(new Set(shadows.slice(1)).size, "steps").toBe(4);
      expect(shadows, "none").not.toContain("none");
    },
    status: "holds",
  },
  {
    id: "Modal.padding.scale",
    says: "each key of the spacing scale pads the header and the body by its step",
    about: "prop padding",
    fixture: plain(),
    assert: ({ at, update }) => {
      const paddings = ["xs", "sm", "md", "lg", "xl"].map((padding) => {
        update({ padding });
        const body = Number.parseFloat(computed(at({ part: "body" }), "padding-left"));
        expect(computed(at({ part: "header" }), "padding-left"), padding).toBe(`${body}px`);
        return body;
      });
      expect(paddings, "in order").toEqual(paddings.toSorted((one, other) => one - other));
      expect(new Set(paddings).size, "steps").toBe(5);
    },
    status: "holds",
  },
];

const lines = Array.from({ length: 120 }, (_, index) => `Line ${index}`).join(" words ");

const structure: readonly ModalEntry[] = [
  {
    id: "Modal.label.optional",
    says: "a Modal with no label has no Modal.Title, keeps a header for its Close button, and with withCloseButton={false} has no header",
    about: "prop label",
    fixture: plain({ label: undefined, "aria-label": "Dialog" }),
    assert: ({ all, at, update }) => {
      expect(all({ part: "title" }), "titles").toHaveLength(0);
      expect(at({ part: "close" }).closest("header"), "the header").toBe(at({ part: "header" }));
      expect(at({ part: "content" }).hasAttribute("aria-labelledby"), "labelled").toBe(false);
      update({ withCloseButton: false });
      expect(all({ part: "header" }), "headers with neither").toHaveLength(0);
      update({ label: "Named" });
      expect(at({ part: "header" }).textContent, "the header with a label").toBe("Named");
      expect(at({ part: "content" }).getAttribute("aria-labelledby"), "labelled").toBe(
        at({ part: "title" }).id,
      );
      for (const label of [null, false, ""]) {
        update({ label });
        expect(all({ part: "header" }), `headers with ${String(label)}`).toHaveLength(0);
      }
    },
    status: "holds",
  },
  {
    id: "Modal.label.element",
    says: "label takes an element, which the heading holds",
    about: "prop label",
    fixture: plain({
      label: () => Object.assign(document.createElement("em"), { textContent: "Set" }),
    }),
    assert: ({ at }) => {
      expect(at({ part: "title" }).querySelector("em")?.textContent, "the element").toBe("Set");
    },
    status: "holds",
  },
  {
    id: "Modal.header.sticky",
    says: "the header stays at the top of the content while the body scrolls under it",
    about: "part header",
    fixture: plain({ size: 200 }, lines),
    assert: ({ at }) => {
      const content = at({ part: "content" });
      expect(content.scrollHeight, "it overflows").toBeGreaterThan(content.clientHeight);
      const top = box(at({ part: "header" })).top;
      content.scrollTop = 200;
      expect(content.scrollTop, "scrolled").toBe(200);
      expect(box(at({ part: "header" })).top, "the header's top").toBeCloseTo(top, 0);
      expect(computed(at({ part: "header" }), "background-color"), "it hides the body").not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    },
    status: "holds",
  },
  {
    id: "Modal.close.place",
    says: "the Close button stands at the inline end of the header, with a label or without one",
    about: "part close",
    fixture: plain({ padding: 10 }),
    assert: ({ at, update }) => {
      const gap = () => box(at({ part: "header" })).right - box(at({ part: "close" })).right;
      expect(gap(), "with a label").toBeCloseTo(10, 0);
      update({ label: undefined });
      expect(gap(), "without one").toBeCloseTo(10, 0);
    },
    status: "holds",
  },
  {
    id: "Modal.scroll-area.component",
    says: "scrollAreaComponent is a component around what the content holds, given the children and a style whose max-height keeps the whole inside the page, so it scrolls and the content does not",
    about: "prop scrollAreaComponent",
    fixture: plain(
      {
        size: 200,
        yOffset: 40,
        scrollAreaComponent: scrollArea,
      },
      lines,
    ),
    assert: ({ at, update }) => {
      const content = at({ part: "content" });
      const area = content.querySelector<HTMLElement>("[data-area]");
      expect(area?.contains(at({ part: "body" })), "it holds the body").toBe(true);
      expect(area?.scrollHeight, "it scrolls").toBeGreaterThan(area?.clientHeight ?? 0);
      expect(content.scrollHeight, "the content does not").toBe(content.clientHeight);
      expect(window.innerHeight - box(content).bottom, "below").toBeCloseTo(40, 0);
      update({ fullScreen: true });
      expect(content.scrollHeight, "nor on a full screen").toBe(content.clientHeight);
    },
    status: "holds",
  },
  {
    id: "Modal.scroll-area.unstyled",
    says: "the scroll area of an unstyled Modal is no taller than the page",
    about: "prop scrollAreaComponent",
    fixture: plain({ unstyled: true, size: 200, scrollAreaComponent: scrollArea }, lines),
    assert: ({ at }) => {
      const area = at({ part: "content" }).querySelector("[data-area]") as HTMLElement;
      expect(Number.parseFloat(computed(area, "max-height")), "its greatest height").toBeCloseTo(
        window.innerHeight * 0.9 - 2,
        0,
      );
    },
    status: "holds",
  },
  {
    id: "Modal.portal.in-place",
    says: "with withinPortal={false} a Modal renders where it is written",
    about: "prop withinPortal",
    fixture: plain({ withinPortal: false }),
    assert: ({ root, container }) => {
      expect(root.closest("[data-portal]"), "a portal").toBeNull();
      expect(container.contains(root), "in place").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Modal.portal.default",
    says: "a Modal given no withinPortal renders in a portal",
    about: "prop withinPortal",
    fixture: plain(),
    assert: ({ root }) => {
      expect(root.closest("[data-portal]") !== null, "in a portal").toBe(true);
    },
    status: { until: "Modal 3", fails: "in a portal: expected false to be true" },
    decision: "Q522",
  },
  {
    id: "Modal.portal.within",
    says: "withinPortal renders the Modal in the Portal that portalProps describes, out of a hidden parent",
    about: "prop portalProps",
    fixture: fixture("Box", { style: { display: "none" } }, [
      unbuilt("Modal", { label: "Hidden", opened: true }, "Body"),
      unbuilt(
        "Modal",
        {
          label: "Out",
          opened: true,
          withinPortal: true,
          portalProps: { id: "spec-portal", reuseTargetNode: false },
        },
        "Body",
      ),
    ]),
    assert: ({ root, all }) => {
      const portal = document.querySelector("#spec-portal");
      const out = portal?.querySelector<HTMLElement>("[role=dialog]");
      expect(root.contains(out ?? null), "in the hidden parent").toBe(false);
      expect(out?.checkVisibility(), "the Modal in the portal").toBe(true);
      expect(all(contentOf)[0].checkVisibility(), "the Modal in place").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Modal.statics.members",
    says: "Modal.Root, Overlay, Content, Header, Title, CloseButton, Body and Stack are the exports of those names",
    about: "export ModalRoot",
    fixture: plain(),
    assert: ({ exports }) => {
      for (const name of [
        "Root",
        "Overlay",
        "Content",
        "Header",
        "Title",
        "CloseButton",
        "Body",
        "Stack",
      ]) {
        const found = Reflect.get(Object(exports["Modal"]), name);
        expect(found, `Modal.${name}`).toBeTypeOf("function");
        expect(found, `Modal.${name}`).toBe(exports[`Modal${name}`]);
      }
    },
    status: "holds",
  },
  {
    id: "Modal.root.children",
    says: "a Modal's children are in its body, under its header",
    about: "part body",
    fixture: plain(),
    assert: ({ at }) => {
      expect(at({ part: "body" }).textContent, "the body").toBe("Body");
      expect(at({ part: "header" }).nextElementSibling, "under the header").toBe(
        at({ part: "body" }),
      );
    },
    status: "holds",
  },
];

const accessibility: readonly ModalEntry[] = [
  {
    id: "Modal.aria.dialog",
    says: "the content is a dialog with aria-modal, named by its title and described by its body",
    about: "part content",
    fixture: plain(),
    assert: ({ at }) => {
      const content = at({ part: "content" });
      expect(content.getAttribute("role"), "role").toBe("dialog");
      expect(content.getAttribute("aria-modal"), "aria-modal").toBe("true");
      expect(content.getAttribute("aria-labelledby"), "its name").toBe(at({ part: "title" }).id);
      expect(content.getAttribute("aria-describedby"), "its description").toBe(
        at({ part: "body" }).id,
      );
    },
    status: "holds",
  },
  {
    id: "Modal.aria.ids",
    says: "an id given to the Modal is its root's, and its title's and body's ids are that id with -title and -body",
    about: "prop id",
    fixture: plain({ id: "settings" }),
    assert: ({ root, at }) => {
      expect(root.id, "the root's").toBe("settings");
      expect(at({ part: "title" }).id, "the title's").toBe("settings-title");
      expect(at({ part: "body" }).id, "the body's").toBe("settings-body");
      expect(at({ part: "content" }).getAttribute("aria-describedby"), "described by").toBe(
        "settings-body",
      );
    },
    status: "holds",
  },
  {
    id: "Modal.aria.own-ids",
    says: "a Modal.Title and a Modal.Body with ids of their own name and describe the dialog by them",
    about: "export ModalBody",
    fixture: unbuilt("Modal.Root", { opened: true, id: "settings" }, [
      fixture("Modal.Content", {}, [
        unbuilt("Modal.Title", { id: "own-title" }, "Settings"),
        unbuilt("Modal.Body", { id: "own-body" }, "Body"),
      ]),
    ]),
    assert: ({ at }) => {
      const content = at(member.content);
      expect(content.getAttribute("aria-labelledby"), "its name").toBe("own-title");
      expect(content.getAttribute("aria-describedby"), "its description").toBe("own-body");
    },
    status: "holds",
  },
  {
    id: "Modal.aria.describedby-own",
    says: "an aria-describedby a consumer gives Modal.Content describes the dialog over its Modal.Body, and with no Modal.Body and none given the dialog has none",
    about: "export ModalContent",
    fixture: fixture("Box", {}, [
      unbuilt("Modal.Root", { opened: true }, [
        unbuilt("Modal.Content", { "aria-describedby": "elsewhere" }, [
          fixture("Modal.Body", {}, "Body"),
        ]),
      ]),
      unbuilt("Modal.Root", { opened: true }, [fixture("Modal.Content", {}, "Text")]),
    ]),
    assert: ({ all }) => {
      expect(
        all(member.content).map((each) => each.getAttribute("aria-describedby")),
        "given, then none",
      ).toEqual(["elsewhere", null]);
    },
    status: "holds",
  },
  {
    id: "Modal.aria.axe",
    says: "an open Modal, one with no label but an aria-label on its content, and a closed kept one pass axe",
    about: "every part",
    fixture: plain(),
    assert: async ({ axe, update, at }) => {
      settled(at({ part: "content" }), "opacity");
      expect(await axe(), "open").toEqual([]);
      update({ label: undefined, attributes: { content: { "aria-label": "Dialog" } } });
      expect(await axe(), "with no label").toEqual([]);
      update({ opened: false, keepMounted: true });
      await pause(300);
      expect(await axe(), "closed").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Modal.open.first-render",
    says: "a Modal that is open at its first render holds focus, locks the page's scroll and keeps the page behind out of reach",
    about: "prop opened",
    fixture: plain(),
    assert: ({ at }) =>
      withBehind(async (outside) => {
        await vi.waitFor(() =>
          expect(at({ part: "content" }).contains(focused()), "focus inside").toBe(true),
        );
        await vi.waitFor(() => expect(scrollLocked(), "locked").toBe(true));
        outside.focus();
        await pause(50);
        expect(focused(), "focus on the page behind").not.toBe(outside);
      }),
    status: "holds",
  },
  {
    id: "Modal.focus.untrapped",
    says: "with trapFocus={false} the page behind can take focus, and the dialog has no aria-modal",
    about: "prop trapFocus",
    fixture: plain({ trapFocus: false }),
    assert: ({ at }) =>
      withBehind(async (outside) => {
        await pause(50);
        outside.focus();
        expect(focused(), "focus on the page behind").toBe(outside);
        expect(at({ part: "content" }).getAttribute("aria-modal"), "aria-modal").not.toBe("true");
      }),
    status: "holds",
  },
  ...([true, false] as const).map((returnFocus): ModalEntry => ({
    id: `Modal.focus.return-${returnFocus ? "on" : "off"}`,
    says: `with returnFocus={${returnFocus}} closing the Modal ${returnFocus ? "puts focus back on the element that had it before it opened" : "leaves that element without focus"}`,
    about: "prop returnFocus",
    fixture: plain({ opened: false, returnFocus }),
    assert: ({ at, update }) =>
      withBehind(async (opener) => {
        opener.focus();
        update({ opened: true });
        const content = at({ part: "content" });
        await vi.waitFor(() => expect(content.contains(focused()), "inside").toBe(true));
        update({ opened: false });
        await vi.waitFor(() => expect(isOpen(content), "shown").toBe(false));
        await pause(50);
        expect(focused() === opener, "focus on the opener").toBe(returnFocus);
      }),
    status: "holds",
  })),
  {
    id: "Modal.focus.return-untrapped",
    says: "with trapFocus={false} closing the Modal still puts focus back on the element that had it",
    about: "prop returnFocus",
    fixture: plain({ opened: false, trapFocus: false }),
    assert: ({ at, update }) =>
      withBehind(async (opener) => {
        opener.focus();
        update({ opened: true });
        const content = at({ part: "content" });
        await vi.waitFor(() => expect(content.contains(focused()), "inside").toBe(true));
        update({ opened: false });
        await vi.waitFor(() => expect(focused() === opener, "on the opener").toBe(true));
      }),
    status: "holds",
    decision: "Q525",
  },
  {
    id: "Modal.visibility.by-width",
    says: "hiddenFrom hides the Modal at and above its width",
    about: "part root",
    fixture: plain({ hiddenFrom: "xs" }),
    assert: ({ at }) => {
      expect(at({ part: "content" }).checkVisibility(), "shown").toBe(false);
    },
    status: { until: "Modal 5", fails: "shown: expected true to be false" },
    decision: "Q524",
  },
  {
    id: "Modal.scroll.lock",
    says: "the page behind an open Modal is locked, and scrolls again once the Modal has closed",
    about: "prop lockScroll",
    fixture: plain(),
    assert: async ({ update }) => {
      await vi.waitFor(() => expect(scrollLocked(), "open").toBe(true));
      update({ opened: false });
      await vi.waitFor(() => expect(scrollLocked(), "closed").toBe(false));
    },
    status: "holds",
  },
  {
    id: "Modal.scroll.unlocked",
    says: "with lockScroll={false} the page behind an open Modal is not locked",
    about: "prop lockScroll",
    fixture: plain({ lockScroll: false }),
    assert: async () => {
      await pause(300);
      expect(scrollLocked(), "open").toBe(false);
    },
    status: "holds",
  },
  ...([{ lockScroll: false }, { trapFocus: false }] as const).map((given): ModalEntry => ({
    id: `Modal.press.behind-${"lockScroll" in given ? "unlocked" : "untrapped"}`,
    says: `with ${"lockScroll" in given ? "lockScroll" : "trapFocus"}={false} the overlay still covers the page behind, and with withOverlay={false} the page takes the press`,
    about: "prop withOverlay",
    fixture: plain(given),
    assert: ({ at, update }) =>
      withBehind(async (outside) => {
        await pause(50);
        const { left, top, width, height } = box(outside);
        const hit = () => document.elementFromPoint(left + width / 2, top + height / 2);
        expect(hit(), "with the overlay").toBe(at({ part: "overlay" }));
        update({ withOverlay: false });
        expect(hit(), "without it").toBe(outside);
      }),
    status: "holds",
  })),
];

export const modalBehaviour: readonly ModalEntry[] = [
  ...closings,
  ...focusEntries,
  ...stacks,
  ...api,
  ...looks,
  ...structure,
  ...accessibility,
];
