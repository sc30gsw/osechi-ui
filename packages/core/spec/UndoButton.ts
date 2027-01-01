import { expect } from "vite-plus/test";
import { atRest, computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "onAct",
    "onUndo",
    "onSettle",
    "undoLabel",
    "undoDuration",
    "settledLabel",
    "once",
    "children",
    "leftSection",
    "rightSection",
    "size",
    "variant",
    "color",
    "radius",
    "fullWidth",
    "disabled",
    "loading",
    "component",
  ],
  parts: [
    "root",
    "inner",
    "label",
    "loader",
    "section",
    "labels",
    "text",
    "timer",
    "ring",
    "track",
    "arc",
    "seconds",
  ],
  variables: ["--undo-duration"],
  exports: [],
} as const satisfies Reference;

const undoButton = (props: Props = {}) =>
  unbuilt(
    "UndoButton",
    { onAct: () => {}, onUndo: () => {}, undoLabel: "Undo", ...props },
    "Archive",
  );

const phaseOf = (root: HTMLElement) => root.getAttribute("data-phase");

const nextTask = () => new Promise<void>((done) => setTimeout(done));

async function pressed(root: HTMLElement): Promise<void> {
  root.click();
  await nextTask();
}

const pressedUntilUndone = (root: HTMLElement) =>
  expect
    .poll(() => {
      root.click();
      return phaseOf(root);
    })
    .toBe("idle");

const reaches = (root: HTMLElement, phase: string) =>
  expect.poll(() => phaseOf(root), { timeout: 3000 }).toBe(phase);

const shownText = ({ all }: Rendered) =>
  all({ part: "text" })
    .filter((text) => !text.hasAttribute("aria-hidden"))
    .map((text) => text.firstChild?.textContent);

function recorded(props: Props = {}) {
  const calls: string[] = [];
  const handler = (name: string) => () => calls.push(name);
  return {
    fixture: undoButton({
      onAct: handler("onAct"),
      onUndo: handler("onUndo"),
      onSettle: handler("onSettle"),
      ...props,
    }),
    taken: () => calls.splice(0),
  };
}

const acts = recorded();
const undoes = recorded();
const settles = recorded({ undoDuration: 50 });
const leaves = recorded();
const twice = recorded();
const waits = recorded({ undoDuration: Infinity });
const spent = recorded({ once: true, settledLabel: "Archived", undoDuration: 50 });
const off = recorded({ disabled: true });
const busy = recorded({ loading: true });

export const undoButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "UndoButton",
      reference,
      fixture: (props) => undoButton({ loading: true, leftSection: "$", ...props }),
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        renderRoot: "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("UndoButton", undoButton),
    {
      id: "UndoButton.act.at-once",
      says: 'a press calls onAct at once, writes data-phase="undoable" and shows undoLabel',
      about: "prop onAct",
      fixture: acts.fixture,
      assert: async (rendered) => {
        const { root } = rendered;
        acts.taken();
        expect(phaseOf(root), "at first").toBe("idle");
        expect(shownText(rendered), "at first").toEqual(["Archive"]);
        root.click();
        expect(acts.taken(), "calls of the press").toEqual(["onAct"]);
        await nextTask();
        expect(phaseOf(root), "after the press").toBe("undoable");
        expect(shownText(rendered), "after the press").toEqual(["Undo"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.undo.press",
      says: "a press within the time calls onUndo, and the button is as it was",
      about: "prop onUndo",
      fixture: undoes.fixture,
      assert: async (rendered) => {
        const { root } = rendered;
        undoes.taken();
        await pressed(root);
        await pressedUntilUndone(root);
        expect(undoes.taken()).toEqual(["onAct", "onUndo"]);
        expect(phaseOf(root)).toBe("idle");
        expect(shownText(rendered)).toEqual(["Archive"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.undo.double-click",
      says: "the second press of a double click undoes nothing",
      about: "prop onUndo",
      fixture: twice.fixture,
      assert: async ({ root }) => {
        twice.taken();
        await pressed(root);
        await pressed(root);
        expect(twice.taken()).toEqual(["onAct"]);
        expect(phaseOf(root)).toBe("undoable");
      },
      status: "holds",
    },
    {
      id: "UndoButton.settle.time",
      says: "onSettle is called once the time is up, and the button can act again",
      about: "prop onSettle",
      fixture: settles.fixture,
      assert: async ({ root }) => {
        settles.taken();
        await pressed(root);
        await reaches(root, "settled");
        expect(settles.taken()).toEqual(["onAct", "onSettle"]);
        await reaches(root, "idle");
        expect(settles.taken(), "once the label has been read").toEqual([]);
        await pressed(root);
        expect(settles.taken(), "the next press").toEqual(["onAct"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.settle.leaves",
      says: "a button that leaves the page within the time calls onSettle as it goes",
      about: "prop onSettle",
      fixture: leaves.fixture,
      assert: async ({ root, leave }) => {
        leaves.taken();
        await pressed(root);
        leave();
        expect(leaves.taken()).toEqual(["onAct", "onSettle"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.undo-label.name",
      says: "the button is named by the label it shows, and the ring and the seconds stay out of its name",
      about: "prop undoLabel",
      fixture: undoButton({ undoLabel: "Put back" }),
      assert: async ({ root, at, all }) => {
        const hidden = () =>
          all({ part: "text" }).map((text) => text.getAttribute("aria-hidden") === "true");
        expect(hidden(), "at first").toEqual([false, true]);
        await pressed(root);
        expect(hidden(), "after a press").toEqual([true, false]);
        expect(all({ part: "text" })[1]?.textContent).toMatch(/^Put back/u);
        expect(at({ part: "timer" }).getAttribute("aria-hidden"), "the timer").toBe("true");
        expect(at({ part: "labels" }).getAttribute("aria-live"), "a change is read out").toBe(
          "polite",
        );
      },
      status: "holds",
    },
    {
      id: "UndoButton.undo-duration.variable",
      says: "undoDuration is 6000 milliseconds unless given, and --undo-duration holds it while the ring empties",
      about: "variable --undo-duration",
      fixture: undoButton(),
      assert: async ({ root, at, update }) => {
        const length = () => computed(root, "--undo-duration");
        expect(at({ part: "seconds" }).textContent, "unset").toBe("6");
        update({ undoDuration: 3000 });
        expect(at({ part: "seconds" }).textContent, "given").toBe("3");
        expect(length(), "before a press").toBe("");
        await pressed(root);
        expect(length(), "after a press").toBe("3000ms");
        expect(computed(at({ part: "arc" }), "animation-duration")).toBe("3s");
        expect(at({ part: "arc" }).hasAttribute("data-running"), "the ring").toBe(true);
      },
      status: "holds",
    },
    {
      id: "UndoButton.undo-duration.infinity",
      says: "with undoDuration={Infinity} the button waits for the press with no end and shows no ring",
      about: "prop undoDuration",
      fixture: waits.fixture,
      assert: async ({ root, all }) => {
        waits.taken();
        await pressed(root);
        expect(all({ part: "timer" })).toEqual([]);
        await atRest();
        expect(phaseOf(root)).toBe("undoable");
        await pressedUntilUndone(root);
        expect(waits.taken()).toEqual(["onAct", "onUndo"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.settled-label.shown",
      says: "settledLabel is what the button says once the time is up, and the children are when there is none",
      about: "prop settledLabel",
      fixture: undoButton({ settledLabel: "Archived", undoDuration: 50 }),
      assert: async (rendered) => {
        const { root, update } = rendered;
        await pressed(root);
        await reaches(root, "settled");
        expect(shownText(rendered), "given").toEqual(["Archived"]);
        update({ settledLabel: undefined });
        expect(shownText(rendered), "none").toEqual(["Archive"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.once.spent",
      says: "with once the button stays settled, looks disabled, says so with aria-disabled, keeps the focus and calls nothing",
      about: "prop once",
      fixture: spent.fixture,
      assert: async (rendered) => {
        const { root } = rendered;
        spent.taken();
        root.focus();
        await pressed(root);
        await reaches(root, "settled");
        spent.taken();
        expect(root.getAttribute("aria-disabled")).toBe("true");
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(document.activeElement, "the focus").toBe(root);
        await pressed(root);
        await atRest();
        expect(spent.taken(), "a further press").toEqual([]);
        expect(shownText(rendered)).toEqual(["Archived"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.children.width",
      says: "the button is as wide before the press as after it",
      about: "prop children",
      fixture: undoButton({ undoLabel: "Take the message back", ...still }),
      assert: async ({ root }) => {
        const width = computed(root, "width");
        await pressed(root);
        expect(computed(root, "width")).toBe(width);
      },
      status: "holds",
    },
    {
      id: "UndoButton.sections.shown",
      says: "leftSection and rightSection stand beside every label",
      about: "prop leftSection",
      fixture: undoButton({ leftSection: "L", rightSection: "R" }),
      assert: async ({ root, all }) => {
        const sections = () => all({ part: "section" }).map(({ textContent }) => textContent);
        expect(sections(), "at first").toEqual(["L", "R"]);
        await pressed(root);
        expect(sections(), "after a press").toEqual(["L", "R"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.right-section.alone",
      says: "rightSection is drawn without a leftSection",
      about: "prop rightSection",
      fixture: undoButton({ rightSection: "R" }),
      assert: ({ all }) => {
        expect(all({ part: "section" }).map(({ textContent }) => textContent)).toEqual(["R"]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.size.height",
      says: "size, radius and fullWidth do to it what they do to a Button",
      about: "prop size",
      fixture: undoButton(),
      assert: ({ root, update, beside }) => {
        const button = beside({ component: "Button", unbuilt: {}, children: "Archive" });
        const other = root.parentElement?.parentElement?.querySelector<HTMLElement>(
          ".osechi-Button-root:not(.osechi-UndoButton-root)",
        );
        if (!other) throw new Error("no Button stands beside it");
        for (const props of [{ size: "xs" }, { size: "xl" }, { radius: "xl" }]) {
          update(props);
          button.update(props);
          for (const property of ["height", "font-size", "border-top-left-radius"]) {
            expect(computed(root, property), `${JSON.stringify(props)} ${property}`).toBe(
              computed(other, property),
            );
          }
        }
      },
      status: "holds",
    },
    {
      id: "UndoButton.radius.length",
      says: "a radius in pixels is the radius of the root",
      about: "prop radius",
      fixture: undoButton({ radius: 7 }),
      assert: ({ root }) => {
        expect(computed(root, "border-top-left-radius")).toBe("7px");
      },
      status: "holds",
    },
    {
      id: "UndoButton.full-width.box",
      says: "fullWidth fills the width of its parent",
      about: "prop fullWidth",
      fixture: undoButton({ fullWidth: true }),
      assert: ({ root, container }) => {
        container.style.width = "400px";
        expect(computed(root, "width")).toBe("400px");
      },
      status: "holds",
    },
    {
      id: "UndoButton.colour.kept",
      says: "color and variant paint it in every phase",
      about: "prop color",
      fixture: undoButton({ color: "rgb(128, 128, 0)", ...still }),
      assert: async ({ root }) => {
        expect(computed(root, "background-color"), "at first").toBe("rgb(128, 128, 0)");
        await pressed(root);
        expect(computed(root, "background-color"), "after a press").toBe("rgb(128, 128, 0)");
      },
      status: "holds",
    },
    {
      id: "UndoButton.variant.transparent",
      says: 'variant="transparent" paints no background',
      about: "prop variant",
      fixture: undoButton({ variant: "transparent", ...still }),
      assert: ({ root }) => {
        expect(computed(root, "background-color")).toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "UndoButton.disabled.native",
      says: "a disabled button has the disabled attribute and calls nothing",
      about: "prop disabled",
      fixture: off.fixture,
      assert: async ({ root }) => {
        off.taken();
        await pressed(root);
        expect(root.hasAttribute("disabled")).toBe(true);
        expect(off.taken()).toEqual([]);
        expect(phaseOf(root)).toBe("idle");
      },
      status: "holds",
    },
    {
      id: "UndoButton.loading.press",
      says: "a loading button calls nothing",
      about: "prop loading",
      fixture: busy.fixture,
      assert: async ({ root }) => {
        busy.taken();
        await pressed(root);
        expect(busy.taken()).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.component.link",
      says: "component makes the root another element, and a press that undoes does not follow its link",
      about: "prop component",
      fixture: undoButton({ component: "a", href: "#sent" }),
      assert: async ({ root }) => {
        expect(root.localName).toBe("a");
        const followed: boolean[] = [];
        const watched = (event: Event) => {
          followed.push(!event.defaultPrevented);
          event.preventDefault();
        };
        window.addEventListener("click", watched);
        try {
          await pressed(root);
          await pressedUntilUndone(root);
        } finally {
          window.removeEventListener("click", watched);
        }
        expect(followed[0], "the press that acts").toBe(true);
        expect(followed.slice(1), "every press after it").not.toContain(true);
      },
      status: "holds",
    },
    {
      id: "UndoButton.root.element",
      says: 'the root is a native button with type="button"',
      about: "part root",
      fixture: undoButton(),
      assert: ({ root }) => {
        expect(root.localName).toBe("button");
        expect(root.getAttribute("type")).toBe("button");
      },
      status: "holds",
    },
    {
      id: "UndoButton.unstyled.one-label",
      says: "unstyled drops the look and still shows one label at a time",
      about: "every part",
      fixture: undoButton({ unstyled: true, settledLabel: "Archived" }),
      assert: async ({ root, all }) => {
        const drawn = () =>
          all({ part: "text" }).map((text) => computed(text, "display") !== "none");
        expect(drawn(), "at first").toEqual([true, false, false]);
        await pressed(root);
        expect(drawn(), "after a press").toEqual([false, true, false]);
      },
      status: "holds",
    },
    {
      id: "UndoButton.accessibility.axe",
      says: "a button has no accessibility violation before a press, within the time and once it is spent",
      about: "every part",
      fixture: undoButton({ once: true, settledLabel: "Archived", undoDuration: 900, ...still }),
      assert: async ({ root, axe }) => {
        expect(await axe(), "before a press").toEqual([]);
        await pressed(root);
        await atRest();
        expect(await axe(), "within the time").toEqual([]);
        await reaches(root, "settled");
        await atRest();
        expect(await axe(), "spent").toEqual([]);
      },
      status: "holds",
    },
  ],
};
