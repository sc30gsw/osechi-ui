import { expect } from "vite-plus/test";
import { computed, drawnUntil, fixture, hidden, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import {
  type MemberEntry,
  memberSuite,
  onMember,
  outsideItsRoot,
  rootPromises,
} from "#/spec/system-props.ts";

const reference = {
  props: [
    "opened",
    "onClose",
    "position",
    "zIndex",
    "withinPortal",
    "portalProps",
    "affixProps",
    "transitionProps",
    "shadow",
    "radius",
    "withBorder",
    "closeOnEscape",
    "announcement",
    "keepMounted",
    "children",
  ],
  parts: ["root", "divider", "closeButton"],
  variables: [],
  exports: ["ActionBarDivider", "ActionBarCloseButton"],
  polymorphic: false,
} as const satisfies Reference;

type ActionBarEntry = FunctionEntry<typeof reference>;

const actionBarMembers = [
  "Box",
  "ActionBarDivider",
  "ActionBarCloseButton",
] as const satisfies readonly ComponentName[];

const actionBarMember = {
  divider: { of: "ActionBarDivider", part: "root" },
  closeButton: { of: "ActionBarCloseButton", part: "root" },
} as const;

const atOnce = { transitionProps: { duration: 0 } } as const;

type Given = {
  readonly [Name in Extract<(typeof actionBarMembers)[number], `ActionBar${string}`>]?: Props;
};

const actionBar = (props: Props = {}, given: Given = {}): Node<"ActionBar"> =>
  unbuilt("ActionBar", { opened: true, withinPortal: false, ...atOnce, ...props }, [
    fixture("Box", {}, "3 selected"),
    unbuilt("ActionBarDivider", given.ActionBarDivider ?? {}),
    unbuilt("ActionBarCloseButton", given.ActionBarCloseButton ?? {}),
  ]);

const { renderRoot: _renderRoot, ...layout } = layoutStatuses;
const statuses = { ...layout, "static classes": "holds" } as const;

const aMember = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const suiteOf = (
  name: "ActionBarDivider" | "ActionBarCloseButton",
  part: "divider" | "close-button",
): MemberEntry[] => {
  const idOf = (area: string) => `ActionBar.${part}-${area}` as ContractId;
  return [
    ...memberSuite({
      component: name,
      id: idOf,
      reference: aMember,
      fixture: (props) => actionBar({}, { [name]: props }),
      statuses,
    }).map((entry) => onMember(name, actionBarMembers, entry)),
    outsideItsRoot(
      name,
      `ActionBar.${name.slice("ActionBar".length)}`,
      "ActionBar",
      idOf("context.outside"),
    ),
  ];
};

const actionBarMemberEntries: readonly MemberEntry[] = [
  ...suiteOf("ActionBarDivider", "divider"),
  ...suiteOf("ActionBarCloseButton", "close-button"),
];

const { salmon } = testColours;

const affix = { of: "Affix", part: "root" } as const;
const bar = { of: "ActionBar", part: "root" } as const;

const holds = (entry: Omit<ActionBarEntry, "status">): ActionBarEntry => ({
  ...entry,
  status: "holds",
});

const calls: string[] = [];

const says = (what: string) => () => void calls.push(what);

const gapsOf = (element: Element) => {
  const { left, bottom, right, width } = element.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    fromTheMiddle: Math.round(Math.abs(left + width / 2 - clientWidth / 2)),
    left: Math.round(left),
    bottom: Math.round(clientHeight - bottom),
    right: Math.round(clientWidth - right),
  };
};

const status = ({ container }: Rendered) => container.querySelector('[role="status"]');

const aTaskLater = () => new Promise((resolve) => setTimeout(resolve));

async function callsAfterEscape(within?: HTMLElement | null): Promise<readonly string[]> {
  calls.length = 0;
  const pressed = { key: "Escape", bubbles: true, cancelable: true };
  (within ?? document.body).dispatchEvent(new KeyboardEvent("keydown", pressed));
  await aTaskLater();
  return [...calls];
}

const listening = { closeOnEscape: true, onClose: says("close") } as const;

const besideTheBar = (...others: NonNullable<Extract<Fixture["children"], readonly unknown[]>>) =>
  unbuilt("Box", {}, [...others, actionBar(listening)]);

const fieldIn = ({ container }: Rendered, name: string) => {
  const found = container.querySelector<HTMLElement>(`[aria-label="${name}"]`);
  if (found === null) throw new Error(`The page holds no field ${name}.`);
  return found;
};

const field = (name: string, props: object = {}) =>
  unbuilt("Box", { component: "input", "aria-label": name, ...props });

const whereItIs: readonly ActionBarEntry[] = [
  holds({
    id: "ActionBar.position.default",
    says: "the bar is as wide as its content, in the middle of the bottom of the viewport, 30px from it",
    about: "prop position",
    fixture: actionBar(),
    assert: ({ root }) => {
      expect(gapsOf(root), "gaps").toMatchObject({ fromTheMiddle: 0, bottom: 30 });
      expect(gapsOf(root).left, "the page beside it").toBeGreaterThan(40);
    },
  }),
  holds({
    id: "ActionBar.position.side",
    says: "a position of one side puts the bar there, and undefined gives the middle back",
    about: "prop position",
    fixture: actionBar({ position: { bottom: 10, left: 20 } }),
    assert: ({ root, update }) => {
      expect(gapsOf(root), "left").toMatchObject({ bottom: 10, left: 20 });
      update({ position: { bottom: 10, right: 20 } });
      expect(gapsOf(root), "right").toMatchObject({ bottom: 10, right: 20 });
      update({ position: undefined });
      expect(gapsOf(root), "neither").toMatchObject({ fromTheMiddle: 0, bottom: 30 });
    },
  }),
  holds({
    id: "ActionBar.z-index.value",
    says: "the bar is at 200, and zIndex moves it, 0 included",
    about: "prop zIndex",
    fixture: actionBar(),
    assert: ({ at, update }) => {
      expect(computed(at(affix), "z-index"), "not given").toBe("200");
      update({ zIndex: 0 });
      expect(computed(at(affix), "z-index"), "0").toBe("0");
      update({ zIndex: 1000 });
      expect(computed(at(affix), "z-index"), "1000").toBe("1000");
    },
  }),
  holds({
    id: "ActionBar.within-portal.default",
    says: "the bar renders in the node that portals share unless withinPortal is false",
    about: "prop withinPortal",
    fixture: fixture("Box", {}, "Stand"),
    assert: ({ beside, container }) => {
      const shared = () =>
        document.querySelector("[data-osechi-shared-portal-node] .osechi-ActionBar-root");
      const { update } = beside(actionBar({ withinPortal: undefined }));
      expect(shared(), "in the portal").not.toBeNull();
      expect(container.contains(shared()), "where it is written").toBe(false);
      update({ withinPortal: false });
      expect(shared(), "in the portal with false").toBeNull();
      expect(container.querySelector(".osechi-ActionBar-root"), "in place").not.toBeNull();
    },
  }),
  holds({
    id: "ActionBar.portal-props.target",
    says: "portalProps reach the portal",
    about: "prop portalProps",
    fixture: fixture("Box", { id: "stand" }, "Stand"),
    assert: ({ root, beside }) => {
      beside(actionBar({ withinPortal: true, portalProps: { target: "#stand" } }));
      expect(root.querySelector(".osechi-ActionBar-root"), "in the target").not.toBeNull();
    },
  }),
  holds({
    id: "ActionBar.affix-props.reach",
    says: "affixProps reach the Affix around the bar beside what the bar gives it",
    about: "prop affixProps",
    fixture: actionBar({
      affixProps: { class: "given", "data-given": "yes", style: { color: salmon } },
    }),
    assert: ({ at, root }) => {
      const around = at(affix);
      expect(around.contains(root), "around the bar").toBe(true);
      expect(around.classList, "class").toContain("given");
      expect(around.dataset.given, "attribute").toBe("yes");
      expect(computed(around, "color"), "style").toBe(salmon);
      expect(computed(around, "pointer-events"), "beside the given style").toBe("none");
    },
  }),
  holds({
    id: "ActionBar.safe-area.default",
    says: "the bar stays clear of the safe area of a phone unless affixProps turns that off",
    about: "prop affixProps",
    fixture: actionBar(),
    assert: ({ at, update }) => {
      expect(at(affix).hasAttribute("data-with-safe-area"), "not given").toBe(true);
      update({ affixProps: { withSafeArea: false } });
      expect(at(affix).hasAttribute("data-with-safe-area"), "off").toBe(false);
    },
  }),
  holds({
    id: "ActionBar.safe-area.theme",
    says: "a theme that turns withSafeArea off for Affix turns it off for the bar, unless affixProps turns it on",
    about: "prop affixProps",
    fixture: unbuilt(
      "OsechiProvider",
      { theme: { components: { Affix: { defaultProps: { withSafeArea: false } } } } },
      [actionBar(), actionBar({ affixProps: { withSafeArea: true } })],
    ),
    assert: ({ all }) => {
      const clear = all(affix).map((around) => around.hasAttribute("data-with-safe-area"));
      expect(clear).toEqual([false, true]);
    },
  }),
  holds({
    id: "ActionBar.width.narrow",
    says: "in a window too narrow for one row, every action of the bar is inside the window, and the bar does not touch its sides",
    about: "prop children",
    fixture: unbuilt(
      "ActionBar",
      { opened: true, withinPortal: false, ...atOnce },
      ["Archive", "Move", "Share", "Copy", "Delete"].map((name) =>
        unbuilt("Box", { component: "button", type: "button", w: 90, h: 36 }, name),
      ),
    ),
    assert: ({ root, atWidth }) =>
      atWidth(320, () => {
        for (const element of [root, ...root.children]) {
          const { left, right } = element.getBoundingClientRect();
          expect(left, `left of ${element.textContent}`).toBeGreaterThanOrEqual(12);
          expect(right, `right of ${element.textContent}`).toBeLessThanOrEqual(308);
        }
      }),
  }),
  holds({
    id: "ActionBar.presses.beside",
    says: "a press beside the bar reaches the page under it, and a press on the bar the bar, with unstyled too",
    about: "part root",
    fixture: actionBar(),
    assert: ({ root, at, update }) => {
      const under = (place: "beside" | "on") => {
        const { left, top, height } = root.getBoundingClientRect();
        return document.elementFromPoint(place === "on" ? left + 3 : left - 20, top + height / 2);
      };
      for (const unstyled of [false, true]) {
        update({ unstyled, style: unstyled ? { position: "fixed", left: "60px" } : undefined });
        expect(at(affix).contains(under("beside")), `beside, unstyled ${unstyled}`).toBe(false);
        expect(at(affix).contains(under("on")), `on it, unstyled ${unstyled}`).toBe(true);
      }
    },
  }),
];

const whetherItIsShown: readonly ActionBarEntry[] = [
  holds({
    id: "ActionBar.opened.absent",
    says: "a closed bar renders nothing of its content",
    about: "prop opened",
    fixture: unbuilt("Box", {}, [actionBar({ opened: false }), actionBar({ opened: undefined })]),
    assert: ({ all, root }) => {
      expect(all(bar), "bars").toEqual([]);
      expect(root.textContent, "content").toBe("");
    },
  }),
  holds({
    id: "ActionBar.keep-mounted.state",
    says: "with keepMounted the closed bar stays in the document with display: none, and opens with the same content in the state it was left in",
    about: "prop keepMounted",
    fixture: unbuilt(
      "ActionBar",
      { opened: true, withinPortal: false, keepMounted: true, ...atOnce },
      [field("Note")],
    ),
    assert: (rendered) => {
      const { root, update } = rendered;
      const note = fieldIn(rendered, "Note") as HTMLInputElement;
      note.value = "typed";
      update({ opened: false });
      expect(hidden(root), "closed").toBe(true);
      expect(note.isConnected, "kept").toBe(true);
      update({ opened: true });
      expect(hidden(root), "open again").toBe(false);
      expect((fieldIn(rendered, "Note") as HTMLInputElement).value, "its state").toBe("typed");
    },
  }),
  holds({
    id: "ActionBar.keep-mounted.closed-first",
    says: "a bar with keepMounted that has never been open is in the document and not shown",
    about: "prop keepMounted",
    fixture: actionBar({ opened: false, keepMounted: true }),
    assert: ({ root }) => {
      expect(hidden(root), "closed").toBe(true);
      expect(root.textContent, "content").toContain("3 selected");
    },
  }),
  holds({
    id: "ActionBar.transition.default",
    says: "the bar scales and fades in and out over 200 milliseconds",
    about: "prop transitionProps",
    fixture: actionBar({ opened: false, keepMounted: true, transitionProps: undefined }),
    assert: async ({ root, update }) => {
      update({ opened: true });
      await drawnUntil(() => root.style.opacity === "1", "the bar is not opaque");
      expect(root.style.transitionProperty, "what moves").toBe("transform, opacity");
      expect(root.style.transitionDuration, "duration").toBe("200ms");
    },
  }),
  holds({
    id: "ActionBar.transition.props",
    says: "transitionProps choose the transition, its duration and its callbacks, which run in order",
    about: "prop transitionProps",
    fixture: actionBar({
      opened: false,
      keepMounted: true,
      transitionProps: {
        transition: "slide-up",
        duration: 40,
        onEnter: says("enter"),
        onEntered: says("entered"),
        onExit: says("exit"),
        onExited: says("exited"),
      },
    }),
    assert: async ({ root, update }) => {
      calls.length = 0;
      update({ opened: true });
      await drawnUntil(() => calls.length === 2, "the bar has not entered");
      expect(root.style.transitionDuration, "duration").toBe("40ms");
      expect(root.style.transform, "transform").toBe("translateY(0px)");
      update({ opened: false });
      await drawnUntil(() => calls.length === 4, "the bar has not left");
      expect(calls, "calls").toEqual(["enter", "entered", "exit", "exited"]);
    },
  }),
  holds({
    id: "ActionBar.transition.reduced-motion",
    says: "under prefers-reduced-motion: reduce the bar is shown with no transition",
    about: "prop transitionProps",
    fixture: actionBar({ transitionProps: undefined }),
    media: { reducedMotion: true },
    assert: ({ root }) => expect(root.style.transitionDuration, "duration").toBe(""),
  }),
];

const howItLooks: readonly ActionBarEntry[] = [
  holds({
    id: "ActionBar.children.row",
    says: "the children are in a row, in the middle of its height",
    about: "prop children",
    fixture: actionBar(),
    assert: ({ root, at }) => {
      expect(computed(root, "display"), "display").toBe("flex");
      const middle = (element: Element) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      };
      for (const child of root.children) {
        expect(middle(child), child.className).toBeCloseTo(middle(root), 0);
      }
      expect(at(actionBarMember.divider).getBoundingClientRect().width, "the line").toBe(1);
    },
  }),
  holds({
    id: "ActionBar.shadow.value",
    says: "shadow takes the place of the bar's own shadow, and none takes it away",
    about: "prop shadow",
    fixture: actionBar(),
    assert: ({ root, update }) => {
      expect(computed(root, "box-shadow"), "not given").not.toBe("none");
      update({ shadow: `0 0 0 3px ${salmon}` });
      expect(computed(root, "box-shadow"), "given").toBe(`${salmon} 0px 0px 0px 3px`);
      update({ shadow: "none" });
      expect(computed(root, "box-shadow"), "none").toBe("none");
    },
  }),
  holds({
    id: "ActionBar.radius.value",
    says: "radius rounds the corners",
    about: "prop radius",
    fixture: actionBar({ radius: 7 }),
    assert: ({ root }) => expect(computed(root, "border-top-left-radius")).toBe("7px"),
  }),
  holds({
    id: "ActionBar.border.value",
    says: "withBorder draws a border of one pixel, and without it there is none",
    about: "prop withBorder",
    fixture: actionBar(),
    assert: ({ root, update }) => {
      expect(computed(root, "border-top-width"), "not given").toBe("0px");
      update({ withBorder: true });
      expect(computed(root, "border-top-width"), "given").toBe("1px");
    },
  }),
  holds({
    id: "ActionBar.unstyled.parts",
    says: "unstyled drops the look of the bar, its divider and its close button and keeps their stable classes",
    about: "every part",
    fixture: actionBar({ unstyled: true }),
    assert: ({ root, at, classOf }) => {
      expect(computed(root, "padding-top"), "the bar").toBe("0px");
      expect(computed(at(actionBarMember.divider), "background-color"), "the divider").toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(at(actionBarMember.closeButton).className, "the close button").not.toMatch(
        /(?:^|\s)(?!osechi)/,
      );
      for (const part of reference.parts) {
        expect(at({ part }).classList, part).toContain(classOf({ part }));
      }
    },
  }),
];

const whatItSays: readonly ActionBarEntry[] = [
  holds({
    id: "ActionBar.role.group",
    says: "the bar is a group, named only by the aria-label given to it, and a given role takes its place",
    about: "part root",
    fixture: actionBar(),
    assert: async ({ root, update, axe }) => {
      expect(root.getAttribute("role"), "role").toBe("group");
      expect(root.hasAttribute("aria-label"), "no name of its own").toBe(false);
      update({ "aria-label": "Selected rows" });
      expect(root.getAttribute("aria-label"), "name").toBe("Selected rows");
      expect(await axe(), "axe").toEqual([]);
      update({ role: "toolbar" });
      expect(root.getAttribute("role"), "a given role").toBe("toolbar");
    },
  }),
  holds({
    id: "ActionBar.announcement.open",
    says: "announcement is in a polite status that is not seen, while the bar is open and as it changes, and the status is there and empty while the bar is closed",
    about: "prop announcement",
    fixture: actionBar({ opened: false, keepMounted: true, announcement: "3 rows selected" }),
    assert: (rendered) => {
      const { update } = rendered;
      const region = status(rendered);
      const said = () => region?.textContent;
      expect(region?.getAttribute("aria-live"), "aria-live").toBe("polite");
      expect(region?.getBoundingClientRect().width, "what is seen of it").toBeLessThanOrEqual(1);
      expect(said(), "closed").toBe("");
      update({ opened: true });
      expect(said(), "open").toBe("3 rows selected");
      update({ announcement: "4 rows selected" });
      expect(said(), "changed").toBe("4 rows selected");
      update({ opened: false });
      expect(said(), "closed again").toBe("");
      update({ announcement: "5 rows selected" });
      expect(said(), "changed while closed").toBe("");
      expect(status(rendered), "the same status throughout").toBe(region);
    },
  }),
  holds({
    id: "ActionBar.announcement.none",
    says: "with no announcement there is no status",
    about: "prop announcement",
    fixture: actionBar(),
    assert: (rendered) => expect(status(rendered)).toBeNull(),
  }),
  holds({
    id: "ActionBar.divider.separator",
    says: "ActionBar.Divider is a vertical separator, whose role and aria-orientation can be given",
    about: "export ActionBarDivider",
    fixture: actionBar(),
    assert: ({ at, update }) => {
      const read = () =>
        ["role", "aria-orientation"].map((name) => at(actionBarMember.divider).getAttribute(name));
      expect(read(), "its own").toEqual(["separator", "vertical"]);
      update({ "aria-orientation": "horizontal" }, 2);
      expect(read(), "a given orientation").toEqual(["separator", "horizontal"]);
      update({ role: "presentation" }, 2);
      expect(at(actionBarMember.divider).getAttribute("role"), "a given role").toBe("presentation");
    },
  }),
  holds({
    id: "ActionBar.statics.members",
    says: "ActionBar.Divider and ActionBar.CloseButton are the exports of those names",
    about: "export ActionBarCloseButton",
    fixture: actionBar(),
    assert: ({ exports }) => {
      for (const name of reference.exports) {
        const found = Reflect.get(Object(exports["ActionBar"]), name.slice("ActionBar".length));
        expect(found, name).toBeTypeOf("function");
        expect(found, name).toBe(exports[name]);
      }
    },
  }),
];

const howItCloses: readonly ActionBarEntry[] = [
  holds({
    id: "ActionBar.close-button.press",
    says: "a press on ActionBar.CloseButton, a button named Close unless named, calls its onClick and then onClose",
    about: "prop onClose",
    fixture: actionBar(
      { onClose: says("close") },
      { ActionBarCloseButton: { onClick: says("click") } },
    ),
    assert: ({ at, update }) => {
      const button = at(actionBarMember.closeButton);
      expect(button.localName, "element").toBe("button");
      expect(button.getAttribute("aria-label"), "name").toBe("Close");
      calls.length = 0;
      button.click();
      expect(calls, "calls").toEqual(["click", "close"]);
      update({ "aria-label": "Clear selection" }, 3);
      expect(button.getAttribute("aria-label"), "a given name").toBe("Clear selection");
    },
  }),
  holds({
    id: "ActionBar.close-button.disabled",
    says: "a disabled ActionBar.CloseButton calls nothing",
    about: "prop onClose",
    fixture: actionBar({ onClose: says("close") }, { ActionBarCloseButton: { disabled: true } }),
    assert: ({ at }) => {
      calls.length = 0;
      at(actionBarMember.closeButton).click();
      expect(calls).toEqual([]);
    },
  }),
  holds({
    id: "ActionBar.escape.closes",
    says: "with closeOnEscape one Escape calls onClose once, wherever the focus is, and only while the bar is open",
    about: "prop closeOnEscape",
    fixture: actionBar(listening),
    assert: async ({ at, update }) => {
      expect(await callsAfterEscape(), "on the page").toEqual(["close"]);
      expect(await callsAfterEscape(at(actionBarMember.closeButton)), "in the bar").toEqual([
        "close",
      ]);
      update({ opened: false, keepMounted: true });
      expect(await callsAfterEscape(), "closed").toEqual([]);
      update({ opened: true });
      expect(await callsAfterEscape(), "open again").toEqual(["close"]);
      update({ closeOnEscape: undefined });
      expect(await callsAfterEscape(), "without closeOnEscape").toEqual([]);
    },
  }),
  holds({
    id: "ActionBar.escape.stopped",
    says: "an Escape that a handler of the pressed element stops or prevents still closes the bar, and one that ends a composition does not",
    about: "prop closeOnEscape",
    fixture: besideTheBar(
      field("Stops", { onKeyDown: (event: Event) => event.stopPropagation() }),
      field("Prevents", { onKeyDown: (event: Event) => event.preventDefault() }),
    ),
    assert: async (rendered) => {
      expect(await callsAfterEscape(fieldIn(rendered, "Stops")), "stopped").toEqual(["close"]);
      expect(await callsAfterEscape(fieldIn(rendered, "Prevents")), "prevented").toEqual(["close"]);
      calls.length = 0;
      const composing = { key: "Escape", bubbles: true, isComposing: true };
      fieldIn(rendered, "Stops").dispatchEvent(new KeyboardEvent("keydown", composing));
      await aTaskLater();
      expect(calls, "composing").toEqual([]);
    },
  }),
  holds({
    id: "ActionBar.escape.kept",
    says: 'an Escape on or inside an element with data-osechi-stop-propagation="true" or aria-modal="true" does not close the bar',
    about: "prop closeOnEscape",
    fixture: besideTheBar(
      field("Keeps", { "data-osechi-stop-propagation": "true" }),
      unbuilt("Box", { "data-osechi-stop-propagation": "true" }, [field("Inside")]),
      unbuilt("Box", { role: "dialog", "aria-modal": "true", "aria-label": "Dialog" }, [
        field("Modal"),
      ]),
    ),
    assert: async (rendered) => {
      for (const name of ["Keeps", "Inside", "Modal"]) {
        expect(await callsAfterEscape(fieldIn(rendered, name)), name).toEqual([]);
      }
    },
  }),
];

export const actionBarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ActionBar",
      reference,
      fixture: actionBar,
      statuses,
    }),
    ...rootPromises<typeof reference>("ActionBar", actionBar),
    ...whereItIs,
    ...whetherItIsShown,
    ...howItLooks,
    ...whatItSays,
    ...howItCloses,
    ...actionBarMemberEntries,
  ],
};
