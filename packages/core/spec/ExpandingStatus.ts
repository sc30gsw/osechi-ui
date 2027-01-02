import { expect } from "vite-plus/test";
import { atRest, computed, fixture, unbuilt, pixelsInRem, soon } from "#/spec/fixtures.ts";
import type {
  Children,
  ComponentName,
  ContractId,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { memberSuite, onMember, outsideItsRoot, rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "children",
    "opened",
    "defaultOpened",
    "onOpenedChange",
    "closeOnClickOutside",
    "closeOnEscape",
    "transitionDuration",
    "position",
    "size",
    "radius",
    "color",
    "autoContrast",
  ],
  parts: ["root", "surface", "target", "summary", "details"],
  variables: [
    "--expanding-status-duration",
    "--expanding-status-height",
    "--expanding-status-radius",
  ],
  exports: ["ExpandingStatusTarget", "ExpandingStatusDetails"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;
type Given = Partial<PropsOf<"ExpandingStatus">>;

const inside = (target: Props = {}, details: Props = {}): Children => [
  unbuilt("ExpandingStatusTarget", target, "Call 0:12"),
  unbuilt("ExpandingStatusDetails", details, "Calling the front desk"),
];

const status = (props: Given = {}): Node<"ExpandingStatus"> =>
  fixture("ExpandingStatus", props, inside());

const untyped = (props: Props): Node<"ExpandingStatus"> =>
  unbuilt("ExpandingStatus", props, inside());

const {
  "mod over the component's data attributes": _behaviourWrites,
  renderRoot: _polymorphic,
  ...statuses
} = { ...layoutStatuses, "static classes": "holds" } as const;

const { vars: _noVariable, "static varsResolver": _noResolver, ...memberStatuses } = statuses;

const memberReference = {
  props: [],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const;

const members: readonly ComponentName[] = ["ExpandingStatusTarget", "ExpandingStatusDetails"];

const memberEntries = [
  {
    name: "ExpandingStatusTarget" as const,
    member: "Target",
    parts: ["root", "summary"],
    shown: (props: Props) => unbuilt("ExpandingStatus", {}, inside(props)),
  },
  {
    name: "ExpandingStatusDetails" as const,
    member: "Details",
    parts: ["root"],
    shown: (props: Props) =>
      unbuilt("ExpandingStatus", { defaultOpened: true }, inside(undefined, props)),
  },
].flatMap(({ name, member, parts, shown }) => {
  const id = (area: string) =>
    `ExpandingStatus.${member.toLowerCase()}.${area.replace(".", "-")}` as ContractId;
  return [
    ...memberSuite({
      component: name,
      reference: { ...memberReference, parts } satisfies Reference,
      fixture: shown,
      statuses: memberStatuses,
      id,
    }).map((entry) => onMember(name, members, entry)),
    outsideItsRoot(name, `ExpandingStatus.${member}`, "ExpandingStatus", id("outside.root")),
  ];
});

const targetOf = ({ at }: Rendered) => at({ part: "target" });
const surfaceOf = ({ at }: Rendered) => at({ part: "surface" });
const expanded = (rendered: Rendered) => targetOf(rendered).getAttribute("aria-expanded");
const becomes = (rendered: Rendered, state: "true" | "false") =>
  soon(() => expect(expanded(rendered)).toBe(state));

const changes: boolean[] = [];
const onOpenedChange = (opened: boolean) => void changes.push(opened);

const pressOn = (element: Element) => {
  for (const type of ["pointerdown", "pointerup"]) {
    element.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true }));
  }
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
};

const escapeOn = (element: Element) =>
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );

const own: readonly Entry[] = [
  {
    id: "ExpandingStatus.opened.default",
    says: "it starts closed, and defaultOpened starts it open",
    about: "prop defaultOpened",
    fixture: status(),
    assert: (rendered) => {
      expect(expanded(rendered)).toBe("false");
      const open = rendered.beside(status({ defaultOpened: true }));
      const [, second] = rendered.container.querySelectorAll(".osechi-ExpandingStatus-target");
      expect(second?.getAttribute("aria-expanded")).toBe("true");
      open.unmount();
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.opened.press",
    says: "a press of the target opens it and the next one closes it, and onOpenedChange hears both",
    about: "prop onOpenedChange",
    fixture: status({ onOpenedChange }),
    assert: async (rendered) => {
      changes.length = 0;
      targetOf(rendered).click();
      await becomes(rendered, "true");
      targetOf(rendered).click();
      await becomes(rendered, "false");
      expect(changes).toEqual([true, false]);
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.opened.controlled",
    says: "with opened given it asks the app and changes only when opened does",
    about: "prop opened",
    fixture: status({ opened: false, onOpenedChange }),
    assert: async (rendered) => {
      changes.length = 0;
      targetOf(rendered).click();
      expect(changes).toEqual([true]);
      expect(expanded(rendered)).toBe("false");
      rendered.update({ opened: true });
      await becomes(rendered, "true");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.close.outside",
    says: "a press outside closes the card, unless closeOnClickOutside is false",
    about: "prop closeOnClickOutside",
    fixture: status({ closeOnClickOutside: false, defaultOpened: true }),
    assert: async (rendered) => {
      pressOn(document.body);
      expect(expanded(rendered)).toBe("true");
      rendered.update({ closeOnClickOutside: true });
      pressOn(document.body);
      await becomes(rendered, "false");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.close.escape",
    says: "Escape closes the card, unless closeOnEscape is false",
    about: "prop closeOnEscape",
    fixture: status({ closeOnEscape: false, defaultOpened: true }),
    assert: async (rendered) => {
      escapeOn(targetOf(rendered));
      expect(expanded(rendered)).toBe("true");
      rendered.update({ closeOnEscape: true });
      escapeOn(targetOf(rendered));
      await becomes(rendered, "false");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.close.card",
    says: "a press of the card beside its controls closes it",
    about: "part details",
    fixture: status({ defaultOpened: true }),
    assert: async (rendered) => {
      pressOn(rendered.at({ part: "details" }));
      await becomes(rendered, "false");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.region.named",
    says: "the card is a region that the target names and controls, and takes no focus while it is closed",
    about: "part target",
    fixture: status(),
    assert: async (rendered) => {
      const details = rendered.at({ part: "details" });
      const target = targetOf(rendered);
      expect(target.localName).toBe("button");
      expect(details.inert).toBe(true);
      expect(details.role).toBe("region");
      expect(details.getAttribute("aria-labelledby")).toBe(target.id);
      expect(target.getAttribute("aria-controls")).toBe(details.id);
      target.click();
      await becomes(rendered, "true");
      await soon(() => expect(details.inert).toBe(false));
      await atRest();
      expect(await rendered.axe()).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.children.summary",
    says: "the short content stands in the summary and the card's in the details",
    about: "prop children",
    fixture: status(),
    assert: ({ at }) => {
      expect(at({ part: "summary" }).textContent).toBe("Call 0:12");
      expect(at({ part: "details" }).textContent).toBe("Calling the front desk");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.size.height",
    says: "size sets the height of the closed status, a key of the control heights or a length",
    about: "prop size",
    fixture: status({ size: 50 }),
    assert: (rendered) => {
      expect(computed(rendered.root, "--expanding-status-height")).toBe(pixelsInRem(50));
      expect(rendered.at({ part: "summary" }).getBoundingClientRect().height).toBe(50);
      rendered.update({ size: "xl" });
      expect(rendered.root.dataset.size).toBe("xl");
      expect(rendered.at({ part: "summary" }).getBoundingClientRect().height).toBeGreaterThan(50);
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.position.edges",
    says: "position fixes it at the top or the bottom of the screen, and static leaves it in the page",
    about: "prop position",
    fixture: status(),
    assert: ({ root, update }) => {
      expect(computed(root, "position")).toBe("relative");
      for (const position of ["top", "bottom"]) {
        update({ position });
        expect(computed(root, "position"), position).toBe("fixed");
        expect(root.dataset.position).toBe(position);
      }
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.radius.card",
    says: "radius sets the corners of the card",
    about: "prop radius",
    fixture: status({ defaultOpened: true, radius: 6 }),
    assert: async (rendered) => {
      expect(computed(rendered.root, "--expanding-status-radius")).toBe(pixelsInRem(6));
      await soon(() =>
        expect(getComputedStyle(surfaceOf(rendered)).borderTopLeftRadius).toBe("6px"),
      );
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.color.text",
    says: "color paints the background with a text that meets its contrast, and autoContrast false makes the text white",
    about: "prop color",
    fixture: status({ color: "#ffe066" }),
    assert: (rendered) => {
      const text = () => getComputedStyle(surfaceOf(rendered)).color;
      const contrasting = text();
      rendered.update({ autoContrast: false });
      expect(text()).not.toBe(contrasting);
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.color.auto-contrast",
    says: "autoContrast is on unless it is given",
    about: "prop autoContrast",
    fixture: status({ color: "#ffe066", autoContrast: true }),
    assert: (rendered) => {
      const text = getComputedStyle(surfaceOf(rendered)).color;
      rendered.update({ autoContrast: undefined });
      expect(getComputedStyle(surfaceOf(rendered)).color).toBe(text);
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.motion.duration",
    says: "transitionDuration is the time of each movement",
    about: "prop transitionDuration",
    fixture: status({ transitionDuration: 450 }),
    assert: ({ root }) => {
      expect(computed(root, "--expanding-status-duration")).toBe("450ms");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.motion.reduced",
    says: "with reduced motion the short content fades in the theme's fast duration, however long transitionDuration is",
    about: "prop transitionDuration",
    fixture: status({ transitionDuration: 2000 }),
    media: { reducedMotion: true },
    assert: async (rendered) => {
      const { at } = rendered;
      const summary = at({ part: "summary" });
      await soon(() => expect(surfaceOf(rendered).hasAttribute("data-measured")).toBe(true));
      at({ part: "target" }).click();
      await soon(() => expect(summary.getAttribute("data-summary")).toBe("fades"));
      expect(computed(summary, "transition-duration")).toBe("0.1s");
    },
    status: "holds",
  },
  {
    id: "ExpandingStatus.surface.forced-colors",
    says: "with forced colours, which drop its shadow, the surface has a line as its edge, and the focus ring around that while its target has the focus",
    about: "part surface",
    fixture: status(),
    media: { forcedColors: true },
    assert: (rendered) => {
      const surface = surfaceOf(rendered);
      const { borderTopStyle, borderTopWidth, content } = getComputedStyle(surface, "::after");
      expect([content, borderTopStyle, borderTopWidth], "the edge").toEqual(['""', "solid", "1px"]);
      expect(computed(surface, "outline-style"), "without the focus").toBe("none");
      rendered.at({ part: "target" }).focus({ focusVisible: true });
      expect(computed(surface, "outline-style"), "with the focus").toBe("solid");
    },
    status: "holds",
  },
  ...(
    [
      ["duration", "transitionDuration", 450, "450ms"],
      ["height", "size", 50, pixelsInRem(50)],
      ["radius", "radius", 6, pixelsInRem(6)],
    ] as const
  ).map(([name, prop, value, written]): Entry => ({
    id: `ExpandingStatus.variables.${name}`,
    says: `${prop} writes --expanding-status-${name} on the root`,
    about: `variable --expanding-status-${name}`,
    fixture: status({ [prop]: value }),
    assert: ({ root }) => {
      expect(computed(root, `--expanding-status-${name}`)).toBe(written);
    },
    status: "holds",
  })),
  ...(["Target", "Details"] as const).map((member): Entry => ({
    id: `ExpandingStatus.exports.${member.toLowerCase()}`,
    says: `ExpandingStatus.${member} is exported under its own name too`,
    about: `export ExpandingStatus${member}`,
    fixture: status(),
    assert: ({ exports }) => {
      const { ExpandingStatus } = exports as Record<string, Record<string, unknown>>;
      expect(exports[`ExpandingStatus${member}`]).toBe(ExpandingStatus?.[member]);
    },
    status: "holds",
  })),
];

export const expandingStatusSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "ExpandingStatus", reference, fixture: untyped, statuses }),
    ...rootPromises<typeof reference>("ExpandingStatus", untyped),
    ...own,
    ...memberEntries,
  ],
};
