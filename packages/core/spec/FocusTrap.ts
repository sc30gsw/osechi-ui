import { expect, vi } from "vite-plus/test";
import { button, fixture, givesBackItsEntry, modal } from "#/spec/fixtures.ts";
import type { FunctionSpec, Node, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: ["children", "active", "innerRef"],
  parts: [],
  variables: [],
  exports: ["FocusTrap", "FocusTrap.InitialFocus", "FocusTrapInitialFocus"],
  factory: false,
} as const satisfies Reference;

const innerRef = vi.fn();
const inactiveRef = vi.fn();
const renderedRef = vi.fn();
const severalRef = vi.fn();
const startRef = vi.fn();
const textRef = vi.fn();

type TrapProps = { active?: boolean; innerRef?: (element: HTMLElement) => void };

const two = [button({}, "First"), button({}, "Second")];

const trapped = (props: TrapProps = {}, children: Node<"Button">[] = two) =>
  fixture("FocusTrap", props, [fixture("Box", {}, children)]);

const secondFocusedByAnEffect = [
  button({}, "First"),
  fixture("FocusTrap", { active: false, innerRef: (element: HTMLElement) => element.focus() }, [
    button({}, "Second"),
  ]),
];

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const focused = () => document.activeElement?.textContent;

function pressTab(shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  document.activeElement?.dispatchEvent(event);
  return event;
}

function buttonAfter({ container }: Rendered): HTMLButtonElement {
  const outside = document.createElement("button");
  outside.textContent = "Outside";
  container.append(outside);
  return outside;
}

async function staysOffUntilActive(rendered: Rendered): Promise<void> {
  const outside = buttonAfter(rendered);
  outside.focus();
  await nextTask();
  expect(document.activeElement, "the focused element with active unset").toBe(outside);
  rendered.update({ active: true });
  await nextTask();
  expect(focused(), "the focused button with active given").toBe("First");
}

export const focusTrapSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "FocusTrap.statics.extend-with-props",
      says: "FocusTrap.extend gives back the entry it is given, and FocusTrap.withProps gives a FocusTrap whose unset props are the ones it fixes, the caller's winning",
      about: "export FocusTrap",
      fixture: { ...trapped(), withProps: { active: false } },
      assert: async (rendered) => {
        givesBackItsEntry(rendered.exports, "FocusTrap");
        await staysOffUntilActive(rendered);
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "FocusTrap.theme.defaults",
      says: "a theme's defaultProps of FocusTrap fill the props a FocusTrap is given none of, and its own win",
      about: "export FocusTrap",
      fixture: {
        ...trapped(),
        provider: {
          props: { theme: { components: { FocusTrap: { defaultProps: { active: false } } } } },
        },
      },
      assert: staysOffUntilActive,
      status: "holds",
      decision: "Q505",
    },
    {
      id: "FocusTrap.child.no-own-element",
      says: "a FocusTrap renders its child element as it is, with no element of its own",
      about: "prop children",
      fixture: trapped(),
      assert: ({ root, container }) => {
        expect(root.tagName, "the root element").toBe("DIV");
        expect(container.firstElementChild, "the first element in the container").toBe(root);
        expect(container.children, "the elements in the container").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "FocusTrap.child.rendered-element",
      says: "a FocusTrap holds focus in the element its child renders, also when that child takes no ref",
      about: "prop children",
      fixture: fixture("FocusTrap", { innerRef: renderedRef }, [
        fixture("OptionalPortal", { withinPortal: false }, [fixture("Box", {}, two)]),
      ]),
      assert: async ({ root }) => {
        await nextTask();
        expect(renderedRef.mock.calls, "what innerRef got").toEqual([[root]]);
        expect(focused(), "the focused button").toBe("First");
      },
      status: "holds",
    },
    {
      id: "FocusTrap.child.not-one-element",
      says: "a FocusTrap given text or several elements renders them, holds no focus and calls no innerRef",
      about: "prop children",
      fixture: fixture("Box", {}, [
        fixture("FocusTrap", { innerRef: severalRef }, two),
        fixture("FocusTrap", { innerRef: textRef }, "Text"),
      ]),
      assert: async (rendered) => {
        const outside = buttonAfter(rendered);
        outside.focus();
        await nextTask();
        expect(rendered.root.textContent, "what is rendered").toBe("FirstSecondText");
        expect(document.activeElement, "the focused element").toBe(outside);
        expect(severalRef, "innerRef beside several elements").not.toHaveBeenCalled();
        expect(textRef, "innerRef beside text").not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      id: "FocusTrap.active.default",
      says: "a FocusTrap given no active moves focus to the first tab stop of its element",
      about: "prop active",
      fixture: trapped(),
      assert: async () => {
        await nextTask();
        expect(focused(), "the focused button").toBe("First");
      },
      status: "holds",
    },
    {
      id: "FocusTrap.active.lets-leave",
      says: "an active FocusTrap leaves focus on an element outside it that a script or a click puts it on, with Tab the browser's there",
      about: "prop active",
      fixture: trapped({ active: true }),
      assert: async (rendered) => {
        const outside = buttonAfter(rendered);
        await nextTask();
        outside.focus();
        await nextTask();
        expect(document.activeElement, "the focused element").toBe(outside);
        expect(pressTab().defaultPrevented, "whether Tab outside is prevented").toBe(false);
      },
      status: "holds",
      decision: "Q497",
    },
    {
      id: "FocusTrap.active.holds-tab",
      says: "an active FocusTrap with focus inside keeps Tab and Shift+Tab among the stops of its element and wraps at both ends",
      about: "prop active",
      fixture: trapped({ active: true }),
      assert: async (rendered) => {
        buttonAfter(rendered);
        await nextTask();
        const seen = [false, false, true, true].map((shiftKey) => {
          pressTab(shiftKey);
          return focused();
        });
        expect(seen, "the focused button after each key").toEqual([
          "Second",
          "First",
          "Second",
          "First",
        ]);
      },
      status: "holds",
      decision: "Q497",
    },
    {
      id: "FocusTrap.active.off",
      says: "a FocusTrap with active false leaves focus where it is",
      about: "prop active",
      fixture: trapped({ active: false }),
      assert: async (rendered) => {
        const outside = buttonAfter(rendered);
        outside.focus();
        await nextTask();
        expect(document.activeElement, "the focused element").toBe(outside);
      },
      status: "holds",
    },
    {
      id: "FocusTrap.active.follows",
      says: "a FocusTrap takes focus when active turns on and lets it go when active turns off",
      about: "prop active",
      fixture: trapped({ active: false }),
      assert: async (rendered) => {
        const outside = buttonAfter(rendered);
        outside.focus();
        rendered.update({ active: true });
        await nextTask();
        expect(focused(), "the focused button once on").toBe("First");
        rendered.update({ active: false });
        outside.focus();
        expect(document.activeElement, "the focused element once off").toBe(outside);
      },
      status: "holds",
    },
    {
      id: "FocusTrap.initial.marked",
      says: "a FocusTrap gives its first focus to the element marked data-autofocus",
      about: "prop children",
      fixture: trapped({}, [button({}, "First"), button({ "data-autofocus": "" }, "Marked")]),
      assert: async () => {
        await nextTask();
        expect(focused(), "the focused button").toBe("Marked");
      },
      status: "holds",
    },
    {
      id: "FocusTrap.initial.marked-itself",
      says: "a FocusTrap gives its first focus to its own element when that is marked data-autofocus and can take focus",
      about: "prop children",
      fixture: fixture("FocusTrap", {}, [
        fixture("Box", { tabindex: -1, "data-autofocus": "" }, two),
      ]),
      assert: async ({ root }) => {
        await nextTask();
        expect(document.activeElement, "the focused element").toBe(root);
      },
      status: "holds",
      decision: "Q444",
    },
    {
      id: "FocusTrap.initial.moved-by-its-child",
      says: "a FocusTrap leaves focus on the element inside that an effect of its child focused at mount",
      about: "prop children",
      fixture: fixture("FocusTrap", {}, [fixture("Box", {}, secondFocusedByAnEffect)]),
      assert: async () => {
        await nextTask();
        expect(focused(), "the focused button").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "FocusTrap.initial.moved-by-a-new-child",
      says: "a FocusTrap leaves focus on the element inside that an effect of the child that replaced the last one focused",
      about: "prop children",
      fixture: fixture("Box", {}, [
        fixture("FocusTrap", {}, [fixture("Box", {}, secondFocusedByAnEffect)]),
      ]),
      assert: async ({ update, root }) => {
        const before = root.firstElementChild;
        await nextTask();
        update({ component: "section" }, 2);
        await nextTask();
        expect(root.firstElementChild, "the new child").not.toBe(before);
        expect(focused(), "the focused button").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "FocusTrap.initial.hidden-element",
      says: "FocusTrap.InitialFocus renders a visually hidden span that takes the first focus and is no tab stop",
      about: "export FocusTrap.InitialFocus",
      fixture: fixture("FocusTrap", {}, [
        fixture("Box", {}, [
          button({}, "First"),
          fixture("FocusTrap.InitialFocus", { id: "start" }),
        ]),
      ]),
      assert: async ({ root }) => {
        await nextTask();
        const start = root.querySelector<HTMLElement>("#start");
        expect(document.activeElement, "the focused element").toBe(start);
        expect(start?.localName, "its element").toBe("span");
        expect(start?.tabIndex, "its tabindex").toBe(-1);
        expect(start?.getBoundingClientRect().width, "its width").toBe(1);
        pressTab();
        pressTab(true);
        expect(focused(), "the focused button after Tab and Shift+Tab").toBe("First");
      },
      status: "holds",
      decision: "Q498",
    },
    {
      id: "FocusTrap.initial.hidden-element-in-modal",
      says: "FocusTrap.InitialFocus in a Modal takes the first focus",
      about: "export FocusTrap.InitialFocus",
      fixture: {
        ...modal({ opened: false }),
        children: [fixture("FocusTrap.InitialFocus", { id: "modal-start" }), button({}, "First")],
      },
      assert: async ({ update }) => {
        update({ opened: true });
        await vi.waitFor(() =>
          expect(document.activeElement?.id, "the focused element").toBe("modal-start"),
        );
      },
      status: "holds",
      decision: "Q498",
    },
    {
      id: "FocusTrap.initial.hidden-element-props",
      says: "FocusTrapInitialFocus puts its text, class, attributes and ref on the span, and a tabindex of the caller's wins",
      about: "export FocusTrapInitialFocus",
      fixture: fixture(
        "FocusTrapInitialFocus",
        {
          id: "given",
          class: "spec-consumer",
          tabindex: 0,
          ref: (element: HTMLElement) => startRef(element),
        },
        "Filters",
      ),
      assert: ({ root }) => {
        expect(root.textContent, "its text").toBe("Filters");
        expect(root.id, "its id").toBe("given");
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.tabIndex, "its tabindex").toBe(0);
        expect(root.hasAttribute("data-autofocus"), "data-autofocus").toBe(true);
        expect(startRef.mock.calls, "what ref got").toEqual([[root]]);
      },
      status: "holds",
      decision: "Q498",
    },
    {
      id: "FocusTrap.inner-ref.element",
      says: "a FocusTrap gives the element it holds focus in to innerRef, once",
      about: "prop innerRef",
      fixture: trapped({ innerRef }),
      assert: async ({ root }) => {
        await nextTask();
        expect(innerRef.mock.calls, "what innerRef got").toEqual([[root]]);
      },
      status: "holds",
    },
    {
      id: "FocusTrap.inner-ref.inactive",
      says: "a FocusTrap with active false gives its element to innerRef too",
      about: "prop innerRef",
      fixture: trapped({ active: false, innerRef: inactiveRef }),
      assert: ({ root }) => {
        expect(inactiveRef.mock.calls, "what innerRef got").toEqual([[root]]);
      },
      status: "holds",
    },
  ],
};
