import { expect } from "vite-plus/test";
import {
  computed,
  fixture,
  hidden,
  radiusLengths,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, settled, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "size",
    "withRemoveButton",
    "onRemove",
    "removeButtonProps",
    "radius",
    "disabled",
    "variant",
    "gap",
    "wrap",
  ],
  parts: ["root", "label", "remove"],
  variables: ["--pill-fz", "--pill-height", "--pill-radius", "--pg-gap"],
  exports: ["PillGroup", "Pill.Group"],
  polymorphic: false,
} as const satisfies Reference;

const groupReference = {
  props: ["gap", "size", "disabled", "wrap"],
  parts: ["root"],
  variables: ["--pg-gap"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { salmon } = testColours;
const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;
const statuses = { ...sharedStatuses, "static classes": "holds" } as const;

const labelPart = { part: "label" } as const;
const removePart = { part: "remove" } as const;

const pill = (props: PropsOf<"Pill"> = {}) => fixture("Pill", props, "Solid");
const removable = (props: PropsOf<"Pill"> = {}) => pill({ withRemoveButton: true, ...props });
const unbuiltPill = (props: Props) =>
  unbuilt("Pill", { withRemoveButton: true, ...props }, "Solid");
const groupOf = (props: Props, pills: readonly Props[] = [{}, {}]): Fixture =>
  unbuilt(
    "Pill.Group",
    props,
    pills.map((each, index) => unbuilt("Pill", each, `Pill ${index + 1}`)),
  );

const lengthsBySize = {
  xs: ["18px", "10px"],
  sm: ["22px", "12px"],
  md: ["25px", "14px"],
  lg: ["28px", "16px"],
  xl: ["32px", "18px"],
} as const;

const gapsBySize = { xs: "6px", sm: "8px", md: "10px", lg: "12px", xl: "12px" } as const;

const lengthsOf = (element: Element) => [
  computed(element, "height"),
  computed(element, "font-size"),
];

const pressed = (element: HTMLElement) => {
  const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event;
};

const looksDisabled = (root: HTMLElement) => [
  settled(root, "opacity"),
  computed(root, "cursor"),
  computed(root, "pointer-events"),
];

const disabledLook = ["0.5", "not-allowed", "auto"];

const calls: string[] = [];

const recorded = (name: string) => (event?: unknown) =>
  void calls.push(event === undefined ? name : `${name} with ${(event as Event).type}`);

const inADisabledFieldset = (root: HTMLElement, check: () => void) => {
  const fieldset = document.createElement("fieldset");
  fieldset.disabled = true;
  root.replaceWith(fieldset);
  fieldset.append(root);
  check();
  fieldset.replaceWith(root);
};

const inABoxOf = (root: HTMLElement, width: string, check: () => void) => {
  const box = document.createElement("div");
  box.style.width = width;
  root.replaceWith(box);
  box.append(root);
  check();
  box.replaceWith(root);
};

const lineAt = (root: HTMLElement, side: "::before" | "::after") => {
  const line = getComputedStyle(root, side);
  return line.content === "none"
    ? undefined
    : [line.width, side === "::before" ? line.insetInlineStart : line.insetInlineEnd];
};

const onTheGroup = (entry: Entry): Entry => ({ ...entry, says: `Pill.Group: ${entry.says}` });

const pillEntries: Entry[] = [
  {
    id: "Pill.unstyled.keeps",
    says: "unstyled keeps the stable classes, the data attributes, the variables that props give and the remove button",
    about: "every part",
    fixture: removable({ unstyled: true, size: "lg", radius: 4 }),
    assert: ({ root, at, classOf }) => {
      expect(computed(root, "border-top-left-radius"), "the look").toBe("0px");
      for (const part of reference.parts) {
        expect(at({ part }).classList, part).toContain(classOf({ part }));
      }
      expect(root.dataset, "data attributes").toMatchObject({
        variant: "default",
        size: "lg",
        withRemove: "",
      });
      expect(computed(root, "--pill-radius"), "--pill-radius").not.toBe("");
      expect(at(removePart).localName, "the remove button").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Pill.root.element",
    says: "the root is a span, and its label, a span, holds the children",
    about: "part label",
    fixture: pill(),
    assert: ({ root, at }) => {
      expect([root.localName, at(labelPart).localName]).toEqual(["span", "span"]);
      expect(at(labelPart).textContent, "children").toBe("Solid");
      expect([...root.children], "what the root holds").toEqual([at(labelPart)]);
    },
    status: "holds",
  },
  {
    id: "Pill.accessibility.axe",
    says: "a Pill with a remove button has no accessibility violation",
    about: "every part",
    fixture: removable(),
    assert: async ({ axe, update }) => {
      expect(await axe(), "default").toEqual([]);
      update({ variant: "contrast" });
      expect(await axe(), "contrast").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pill.label.truncates",
    says: "in a box narrower than its text a Pill is as wide as the box and its label ends in an ellipsis on one line",
    about: "part label",
    fixture: fixture("Pill", { withRemoveButton: true }, "A name that is far too long for the box"),
    assert: ({ root, at }) => {
      inABoxOf(root, "100px", () => {
        const label = at(labelPart);
        expect(root.offsetWidth, "the pill").toBe(100);
        expect(label.scrollWidth, "the text").toBeGreaterThan(label.clientWidth);
        expect(computed(label, "text-overflow"), "text-overflow").toBe("ellipsis");
        expect(root.offsetHeight, "one line").toBe(22);
        expect(
          at(removePart).getBoundingClientRect().right,
          "the remove button stays inside",
        ).toBeLessThanOrEqual(root.getBoundingClientRect().right);
      });
    },
    status: "holds",
  },
  {
    id: "Pill.variant.default",
    says: 'with no variant the root has data-variant="default"',
    about: "prop variant",
    fixture: pill(),
    assert: ({ root }) => {
      expect(root.dataset.variant, "data-variant").toBe("default");
    },
    status: "holds",
  },
  {
    id: "Pill.variant.contrast",
    says: 'variant="contrast" writes data-variant="contrast" and changes the background',
    about: "prop variant",
    fixture: pill(),
    assert: ({ root, update }) => {
      const unset = settled(root, "background-color");
      update({ variant: "contrast" });
      expect(root.dataset.variant, "data-variant").toBe("contrast");
      expect(settled(root, "background-color"), "background").not.toBe(unset);
    },
    status: "holds",
  },
  {
    id: "Pill.size.scale",
    says: "each size from xs to xl makes the pill 18, 22, 25, 28 or 32 pixels high with text of 10, 12, 14, 16 or 18 pixels, and no size is sm",
    about: "prop size",
    fixture: pill(),
    assert: ({ root, update }) => {
      for (const [size, lengths] of Object.entries(lengthsBySize)) {
        update({ size });
        expect(lengthsOf(root), size).toEqual(lengths);
        expect(root.dataset.size, "data-size").toBe(size);
      }
      update({ size: undefined });
      expect(lengthsOf(root), "no size").toEqual(lengthsBySize.sm);
      expect(root.dataset.size, "data-size with no size").toBeUndefined();
    },
    status: "holds",
  },
  {
    id: "Pill.size.length",
    says: "a size that is a length is the pill's height and its font size",
    about: "prop size",
    fixture: unbuiltPill({ size: "3rem" }),
    assert: ({ root }) => {
      expect(lengthsOf(root)).toEqual(["48px", "48px"]);
    },
    status: "holds",
  },
  ...(["--pill-fz", "--pill-height"] as const).map((variable): Entry => ({
    id: `Pill.size.variables-${variable.slice("--pill-".length)}`,
    says: `size sets ${variable}: a length it is given, and a step of its own for a named size`,
    about: `variable ${variable}`,
    fixture: unbuiltPill({ size: "3rem" }),
    assert: ({ root, update }) => {
      expect(computed(root, variable), "a length").toBe("3rem");
      update({ size: "xl" });
      const large = computed(root, variable);
      update({ size: "xs" });
      expect(computed(root, variable), "a named size").not.toBe(large);
    },
    status: "holds",
  })),
  {
    id: "Pill.radius.scale",
    says: "each radius from xs to xl, and a number, rounds the pill and its remove button by it, and no radius makes the pill round",
    about: "prop radius",
    fixture: removable(),
    assert: ({ root, at, update }) => {
      const corners = () =>
        [root, at(removePart)].map((element) => computed(element, "border-top-left-radius"));
      const round = corners();
      expect(Number.parseFloat(round[0] ?? ""), "no radius").toBeGreaterThan(1000);
      for (const [radius, length] of Object.entries({ ...radiusLengths, 10: "10px" })) {
        update({ radius: radius === "10" ? 10 : radius });
        expect(corners(), radius).toEqual([length, length]);
      }
      update({ radius: undefined });
      expect(corners(), "no radius again").toEqual(round);
    },
    status: "holds",
  },
  {
    id: "Pill.radius.variable",
    says: "radius sets --pill-radius on the root, which holds none without it",
    about: "variable --pill-radius",
    fixture: pill({ radius: "2rem" }),
    assert: ({ root, update }) => {
      expect(computed(root, "--pill-radius"), "given").toBe("2rem");
      update({ radius: undefined });
      expect(computed(root, "--pill-radius"), "taken away").toBe("");
    },
    status: "holds",
  },
  {
    id: "Pill.remove.shown",
    says: "the remove button and data-with-remove on the root are there only while withRemoveButton is true",
    about: "prop withRemoveButton",
    fixture: pill(),
    assert: ({ root, all, update }) => {
      for (const withRemoveButton of [false, true, false]) {
        update({ withRemoveButton });
        expect(all(removePart).length, "the remove button").toBe(withRemoveButton ? 1 : 0);
        expect(root.hasAttribute("data-with-remove"), "data-with-remove").toBe(withRemoveButton);
      }
    },
    status: "holds",
  },
  {
    id: "Pill.remove.default",
    says: "the remove button is a transparent CloseButton of type button, in the tab order and named Remove",
    about: "part remove",
    fixture: removable(),
    assert: ({ at }) => {
      const remove = at(removePart);
      expect(
        ["type", "data-variant", "aria-label", "aria-hidden"].map((name) =>
          remove.getAttribute(name),
        ),
      ).toEqual(["button", "transparent", "Remove", null]);
      expect(remove.tabIndex, "in the tab order").toBe(0);
      expect(at({ of: "CloseButton", part: "root" }), "the same element").toBe(remove);
    },
    status: "holds",
  },
  {
    id: "Pill.remove.box",
    says: "at each size the remove button is a square as wide as the text is high, inside the pill, and a size in removeButtonProps does not change it",
    about: "part remove",
    fixture: removable(),
    assert: ({ root, at, update }) => {
      for (const [size, [, text]] of Object.entries(lengthsBySize)) {
        update({ size });
        const remove = at(removePart);
        expect([computed(remove, "width"), computed(remove, "height")], size).toEqual([text, text]);
        const icon = remove.querySelector("svg");
        expect(icon === null ? undefined : computed(icon, "width"), `${size} icon`).toBe(text);
        const [outer, inner] = [root, remove].map((element) => element.getBoundingClientRect());
        expect(inner?.right, `${size} right edge`).toBeLessThan(outer?.right ?? 0);
        expect(inner?.top, `${size} top edge`).toBeGreaterThan(outer?.top ?? 0);
      }
      update({ size: undefined, removeButtonProps: { size: "xl" } });
      expect(computed(at(removePart), "width"), "a size in removeButtonProps").toBe("12px");
    },
    status: "holds",
  },
  {
    id: "Pill.remove.press-area",
    says: "at each size a press on the end of the text reaches the text, and the remove button takes presses over 24 by 24 pixels",
    about: "part remove",
    fixture: removable(),
    assert: ({ root, at, update }) => {
      for (const direction of ["ltr", "rtl"]) {
        root.dir = direction;
        for (const size of Object.keys(lengthsBySize)) {
          update({ size });
          root.scrollIntoView({ block: "center", inline: "center" });
          const [label, remove] = [at(labelPart), at(removePart)];
          const text = label.getBoundingClientRect();
          const button = remove.getBoundingClientRect();
          const middle = button.top + button.height / 2;
          const end = direction === "ltr" ? text.right - 1 : text.left + 1;
          expect(document.elementFromPoint(end, middle), `${size} ${direction} text`).toBe(label);
          const area = getComputedStyle(remove, "::after");
          expect(
            [area.width, area.height].map((length) => Math.round(parseFloat(length))),
            `${size} ${direction} press area`,
          ).toEqual([24, 24]);
        }
      }
    },
    status: "holds",
  },
  {
    id: "Pill.remove.props",
    says: "removeButtonProps reach the remove button over what the pill gives it, their class and style join its own, and its icon replaces the default one",
    about: "prop removeButtonProps",
    fixture: removable({
      classes: { remove: "from-classes" },
      styles: { remove: { "outline-color": salmon } },
      removeButtonProps: {
        "aria-label": "Remove Solid",
        "aria-hidden": "true",
        tabindex: -1,
        radius: "sm",
        icon: "x",
        class: "given-remove",
        style: { "text-decoration-color": salmon },
      },
    }),
    assert: ({ at, classOf }) => {
      const remove = at(removePart);
      expect(
        ["aria-label", "aria-hidden", "tabindex"].map((name) => remove.getAttribute(name)),
      ).toEqual(["Remove Solid", "true", "-1"]);
      expect(remove.classList).toContain(classOf(removePart));
      expect(remove.classList).toContain("from-classes");
      expect(remove.classList).toContain("given-remove");
      expect(computed(remove, "outline-color"), "styles.remove").toBe(salmon);
      expect(computed(remove, "text-decoration-color"), "the given style").toBe(salmon);
      expect(computed(remove, "border-top-left-radius"), "radius").toBe("4px");
      expect(remove.textContent, "icon").toBe("x");
      expect(remove.querySelector("svg"), "the default icon").toBeNull();
    },
    status: "holds",
  },
  {
    id: "Pill.remove.on-remove",
    says: "a click on the remove button calls onRemove once with no argument, then the onClick of removeButtonProps with the event, and calls no handler of the root",
    about: "prop onRemove",
    fixture: removable({
      onRemove: recorded("onRemove"),
      onClick: recorded("root"),
      removeButtonProps: { onClick: recorded("onClick") },
    }),
    assert: ({ at }) => {
      calls.length = 0;
      at(removePart).click();
      expect(calls, "calls").toEqual(["onRemove", "onClick with click"]);
      at(labelPart).click();
      expect(calls.slice(2), "a click on the label").toEqual(["root with click"]);
    },
    status: "holds",
  },
  {
    id: "Pill.remove.no-handler",
    says: "with no onRemove a click on the remove button does nothing",
    about: "prop onRemove",
    fixture: removable({ onClick: recorded("root") }),
    assert: ({ at }) => {
      calls.length = 0;
      at(removePart).click();
      expect(calls, "calls").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pill.remove.on-mouse-down",
    says: "a mouse going down on the remove button calls the onMouseDown of removeButtonProps, moves no focus and calls no handler of the root",
    about: "prop removeButtonProps",
    fixture: removable({
      onMouseDown: recorded("root"),
      removeButtonProps: { onMouseDown: recorded("onMouseDown") },
    }),
    assert: ({ at }) => {
      calls.length = 0;
      expect(pressed(at(removePart)).defaultPrevented, "the default").toBe(true);
      expect(calls, "calls").toEqual(["onMouseDown with mousedown"]);
      expect(pressed(at(labelPart)).defaultPrevented, "on the label").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Pill.disabled.mark",
    says: "disabled writes data-disabled, takes data-with-remove away, dims the pill and gives it the not-allowed cursor, and false undoes it",
    about: "prop disabled",
    fixture: removable(),
    assert: ({ root, update }) => {
      const marks = () => [
        root.getAttribute("data-disabled"),
        root.getAttribute("data-with-remove"),
      ];
      expect(marks(), "not disabled").toEqual([null, ""]);
      expect(looksDisabled(root), "not disabled").not.toEqual(disabledLook);
      update({ disabled: true });
      expect(marks(), "disabled").toEqual(["", null]);
      expect(looksDisabled(root), "disabled").toEqual(disabledLook);
      update({ disabled: false });
      expect(marks(), "disabled={false}").toEqual([null, ""]);
      expect(settled(root, "opacity"), "disabled={false}").toBe("1");
    },
    status: "holds",
  },
  {
    id: "Pill.disabled.remove",
    says: "the remove button of a disabled Pill is not shown, and calls no onRemove when a script clicks it, nor when the pill is unstyled",
    about: "prop disabled",
    fixture: removable({ disabled: true, onRemove: recorded("onRemove") }),
    assert: ({ at, update }) => {
      calls.length = 0;
      expect(hidden(at(removePart)), "hidden").toBe(true);
      at(removePart).click();
      update({ unstyled: true });
      at(removePart).click();
      expect(calls, "calls while disabled").toEqual([]);
      update({ unstyled: undefined, disabled: undefined });
      expect(hidden(at(removePart)), "hidden once enabled").toBe(false);
      at(removePart).click();
      expect(calls, "calls once enabled").toEqual(["onRemove"]);
    },
    status: "holds",
  },
  {
    id: "Pill.disabled.other-element",
    says: "a disabled Pill hides its remove button also when removeButtonProps make it another element",
    about: "prop removeButtonProps",
    fixture: unbuiltPill({ disabled: true, removeButtonProps: { component: "a" } }),
    assert: ({ at, update }) => {
      expect(at(removePart).localName, "element").toBe("a");
      expect(hidden(at(removePart)), "disabled").toBe(true);
      update({ disabled: undefined });
      expect(hidden(at(removePart)), "enabled").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Pill.disabled.fieldset",
    says: "in a disabled fieldset, and when removeButtonProps disable the button, the button is not shown and the pill looks disabled",
    about: "prop removeButtonProps",
    fixture: removable(),
    assert: ({ root, at, update }) => {
      inADisabledFieldset(root, () => {
        expect(hidden(at(removePart)), "in a fieldset").toBe(true);
        expect(looksDisabled(root), "in a fieldset").toEqual(disabledLook);
      });
      expect(hidden(at(removePart)), "out of it").toBe(false);
      update({ removeButtonProps: { disabled: true } });
      expect(hidden(at(removePart)), "disabled by its props").toBe(true);
      expect(looksDisabled(root), "disabled by its props").toEqual(disabledLook);
    },
    status: "holds",
  },
  {
    id: "Pill.drag.draggable",
    says: "a draggable Pill shows the grab cursor, even while disabled",
    about: "part root",
    fixture: pill({ draggable: "true" }),
    assert: ({ root, update }) => {
      expect(computed(root, "cursor"), "draggable").toBe("grab");
      update({ disabled: true });
      expect(computed(root, "cursor"), "draggable and disabled").toBe("grab");
      update({ disabled: undefined, draggable: "false" });
      expect(computed(root, "cursor"), "not draggable").toBe("auto");
    },
    status: "holds",
  },
  {
    id: "Pill.drag.dragging",
    says: "mod dragging fades the pill to 0.4 and gives it the grabbing cursor, draggable or not",
    about: "part root",
    fixture: pill({ mod: "dragging" }),
    assert: ({ root, update }) => {
      const look = () => [settled(root, "opacity"), computed(root, "cursor")];
      expect(look(), "dragging").toEqual(["0.4", "grabbing"]);
      update({ draggable: "true" });
      expect(look(), "dragging and draggable").toEqual(["0.4", "grabbing"]);
      update({ mod: undefined });
      expect(look(), "not dragging").toEqual(["1", "grab"]);
    },
    status: "holds",
  },
  {
    id: "Pill.drag.over",
    says: 'mod drag-over "before" or "after" draws a line of 2 pixels, 4 pixels before or after the pill',
    about: "part root",
    fixture: pill(),
    assert: ({ root, update }) => {
      const lines = () => [lineAt(root, "::before"), lineAt(root, "::after")];
      expect(lines(), "neither").toEqual([undefined, undefined]);
      update({ mod: { "drag-over": "before" } });
      expect(lines(), "before").toEqual([["2px", "-4px"], undefined]);
      update({ mod: { "drag-over": "after" } });
      expect(lines(), "after").toEqual([undefined, ["2px", "-4px"]]);
    },
    status: "holds",
  },
];

const gapOf = (root: HTMLElement) => computed(root, "column-gap");

const pillsIn = ({ all }: Pick<Rendered, "all">) => all({ of: "Pill", part: "root" });

const groupEntries: Entry[] = [
  {
    id: "Pill.group.root-children",
    says: "a Pill.Group is a div that holds its children in order, in a row that wraps",
    about: "export Pill.Group",
    fixture: groupOf({}),
    assert: ({ root }) => {
      expect(root.localName, "element").toBe("div");
      expect(
        [...root.children].map((child) => child.textContent),
        "children",
      ).toEqual(["Pill 1", "Pill 2"]);
      expect(["display", "flex-wrap"].map((name) => computed(root, name))).toEqual([
        "flex",
        "wrap",
      ]);
    },
    status: "holds",
  },
  {
    id: "Pill.group.static",
    says: "Pill.Group is the PillGroup the library exports",
    about: "export PillGroup",
    fixture: groupOf({}),
    assert: ({ exports }) => {
      const { Pill, PillGroup } = exports as {
        readonly Pill: { readonly Group: unknown };
        readonly PillGroup: unknown;
      };
      expect(Pill.Group, "Pill.Group").toBe(PillGroup);
    },
    status: "holds",
  },
  {
    id: "Pill.group.axe",
    says: "a Pill.Group of removable pills has no accessibility violation",
    about: "export Pill.Group",
    fixture: groupOf({}, [{ withRemoveButton: true }, { withRemoveButton: true }]),
    assert: async ({ axe }) => {
      expect(await axe()).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pill.group.size-pills",
    says: "the size of a Pill.Group is the size of each pill in it that has none of its own, a named size and a length alike",
    about: "prop size",
    fixture: groupOf({ size: "lg" }, [{}, { size: "xs" }]),
    assert: (rendered) => {
      const sizes = () => pillsIn(rendered).map(lengthsOf);
      expect(sizes(), "lg").toEqual([lengthsBySize.lg, lengthsBySize.xs]);
      expect(pillsIn(rendered).map((each) => each.dataset.size)).toEqual(["lg", "xs"]);
      rendered.update({ size: "3rem" });
      expect(sizes(), "a length").toEqual([["48px", "48px"], lengthsBySize.xs]);
      rendered.update({ size: undefined });
      expect(sizes(), "no size").toEqual([lengthsBySize.sm, lengthsBySize.xs]);
    },
    status: "holds",
  },
  {
    id: "Pill.group.gap-by-size",
    says: "with no gap the gap of a Pill.Group follows its size: 6, 8, 10, 12 or 12 pixels from xs to xl, the length it is given, and 8 with no size",
    about: "variable --pg-gap",
    fixture: groupOf({}),
    assert: ({ root, update }) => {
      expect(gapOf(root), "no size").toBe(gapsBySize.sm);
      for (const [size, gap] of Object.entries({ ...gapsBySize, "2rem": "32px" })) {
        update({ size });
        expect(gapOf(root), size).toBe(gap);
      }
    },
    status: "holds",
  },
  {
    id: "Pill.group.gap-given",
    says: "a gap that is a number of pixels or a length is the gap, whatever the size, 0 included",
    about: "prop gap",
    fixture: groupOf({ gap: 20, size: "xl" }),
    assert: ({ root, update }) => {
      expect([computed(root, "--pg-gap"), gapOf(root)], "20").toEqual([pixelsInRem(20), "20px"]);
      update({ gap: 0 });
      expect(gapOf(root), "0").toBe("0px");
      update({ gap: "3em", size: undefined });
      expect(gapOf(root), "3em").toBe("48px");
      update({ gap: undefined });
      expect(gapOf(root), "taken away").toBe("8px");
    },
    status: "holds",
  },
  {
    id: "Pill.group.gap-named",
    says: "a gap named xs to xl is the gap a group of that size has, whatever its own size",
    about: "prop gap",
    fixture: groupOf({ size: "xs" }),
    assert: ({ root, update }) => {
      for (const [gap, length] of Object.entries(gapsBySize)) {
        update({ gap });
        expect(gapOf(root), gap).toBe(length);
      }
      update({ gap: "xs", size: "xl" });
      expect(gapOf(root), "xs in a group of size xl").toBe(gapsBySize.xs);
    },
    status: "holds",
  },
  {
    id: "Pill.group.wrap",
    says: "with wrap={false} the pills of a narrow Pill.Group stay on one line and shrink with an ellipsis, to 48 pixels at the least, and the group hides the rest and is no wider than its box",
    about: "prop wrap",
    fixture: unbuilt("Pill.Group", { wrap: false }, [
      unbuilt("Pill", {}, "Roasted green tea"),
      unbuilt("Pill", { withRemoveButton: true }, "Salted rice cakes"),
      unbuilt("Pill", {}, "Tea"),
    ]),
    assert: ({ root, all, update }) => {
      const pills = pillsIn({ all });
      const rows = () => new Set(pills.map((each) => each.getBoundingClientRect().top)).size;
      const widths = () => pills.map((each) => Math.round(each.getBoundingClientRect().width));
      const isCut = () => {
        const [label] = all({ of: "Pill", part: "label" });
        return label !== undefined && label.scrollWidth > label.clientWidth;
      };
      inABoxOf(root, "200px", () => {
        expect([rows(), isCut()], "in 200 pixels").toEqual([1, true]);
        expect(root.getBoundingClientRect().width, "the group").toBe(200);
        expect(root.scrollWidth, "all of it is in view").toBe(200);
      });
      inABoxOf(root, "100px", () => {
        expect([rows(), ...widths()], "in 100 pixels").toEqual([1, 48, 48, 48]);
        expect([root.clientWidth, computed(root, "overflow")]).toEqual([100, "hidden"]);
      });
      update({ wrap: undefined });
      inABoxOf(root, "200px", () => {
        expect([rows() > 1, isCut()], "without it, in 200 pixels").toEqual([true, false]);
      });
    },
    status: "holds",
  },
  {
    id: "Pill.group.wrap-press-area",
    says: "with wrap={false} a press 11 pixels above or below the middle of a remove button still reaches it, though the group hides what does not fit",
    about: "prop wrap",
    fixture: unbuilt("Pill.Group", { wrap: false, size: "xs" }, [
      unbuilt("Pill", { withRemoveButton: true }, "Tea"),
    ]),
    assert: ({ at, container }) => {
      container.style.display = "flow-root";
      expect(container.getBoundingClientRect().height, "the room the group takes").toBe(18);
      container.style.paddingBlockStart = "20px";
      const button = at({ of: "Pill", part: "remove" });
      const { left, top, width, height: own } = button.getBoundingClientRect();
      for (const away of [-11, 11]) {
        const reached = document.elementFromPoint(left + width / 2, top + own / 2 + away);
        expect(button.contains(reached), `${away} pixels away`).toBe(true);
      }
    },
    status: "holds",
  },
  {
    id: "Pill.group.wrap-drag-line",
    says: "with wrap={false} the lines before the first pill and after the last one are drawn inside the group",
    about: "prop wrap",
    fixture: unbuilt("Pill.Group", { wrap: false }, [
      unbuilt("Pill", { mod: { "drag-over": "before" } }, "First"),
      unbuilt("Pill", { mod: { "drag-over": "before" } }, "Second"),
      unbuilt("Pill", { mod: { "drag-over": "after" } }, "Last"),
    ]),
    assert: ({ all, update }) => {
      const lines = () => {
        const [first, second, last] = pillsIn({ all });
        if (!first || !second || !last) throw new Error("The group holds fewer than three pills.");
        return [lineAt(first, "::before"), lineAt(second, "::before"), lineAt(last, "::after")];
      };
      expect(lines(), "on one line").toEqual([
        ["2px", "0px"],
        ["2px", "-4px"],
        ["2px", "0px"],
      ]);
      update({ wrap: undefined });
      expect(lines(), "without it").toEqual(Array.from({ length: 3 }, () => ["2px", "-4px"]));
    },
    status: "holds",
  },
  {
    id: "Pill.group.disabled",
    says: "disabled on a Pill.Group disables every pill in it, one given disabled={false} included, and marks no group",
    about: "prop disabled",
    fixture: groupOf({ disabled: true }, [{}, { disabled: false }, { disabled: true }]),
    assert: (rendered) => {
      const marks = () =>
        pillsIn(rendered).map((each) => each.getAttribute("data-disabled") !== null);
      expect(marks(), "disabled").toEqual([true, true, true]);
      expect(rendered.root.hasAttribute("data-disabled"), "the group").toBe(false);
      rendered.update({ disabled: false });
      expect(marks(), "disabled={false}").toEqual([false, false, true]);
    },
    status: "holds",
  },
  {
    id: "Pill.group.disabled-mark",
    says: "a removable pill in a disabled Pill.Group has no data-with-remove, and its button is not shown",
    about: "prop disabled",
    fixture: groupOf({ disabled: true }, [{ withRemoveButton: true }]),
    assert: ({ at }) => {
      const root = at({ of: "Pill", part: "root" });
      expect(root.hasAttribute("data-with-remove"), "data-with-remove").toBe(false);
      expect(hidden(at({ of: "Pill", part: "remove" })), "the button").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Pill.group.unstyled",
    says: "an unstyled Pill.Group is no row, and still gives its pills its size and its disabled",
    about: "every part",
    fixture: groupOf({ unstyled: true, size: "lg", disabled: true }),
    assert: (rendered) => {
      expect(computed(rendered.root, "display"), "display").toBe("block");
      const [first] = pillsIn(rendered);
      expect(first === undefined ? undefined : lengthsOf(first), "size").toEqual(lengthsBySize.lg);
      expect(first?.hasAttribute("data-disabled"), "disabled").toBe(true);
    },
    status: "holds",
  },
];

export const pillSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Pill", reference, fixture: unbuiltPill, statuses }),
    ...rootPromises<typeof reference>("Pill", (props) => unbuiltPill({ size: "xs", ...props })),
    ...pillEntries,
    ...sharedSuite({
      component: "Pill.Group",
      reference: groupReference,
      fixture: (props) => groupOf(props),
      statuses,
    }).map((entry) => onTheGroup({ ...entry, about: "every part" })),
    ...rootPromises<typeof reference>("Pill.Group", (props) => groupOf(props)).map(onTheGroup),
    ...groupEntries,
  ],
};
