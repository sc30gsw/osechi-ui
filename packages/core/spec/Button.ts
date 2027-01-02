import { expect } from "vite-plus/test";
import {
  button,
  buttonLabel,
  computed,
  computedAs,
  fixture,
  unbuiltButton,
} from "#/spec/fixtures.ts";
import { type FunctionSpec } from "#/spec/format.ts";
import {
  type ButtonEntry,
  buttonReference,
  compactLengths,
  followsTheNamedSizes,
  lengthsOf,
  namedLengths,
  variableOf,
  viewportWidths,
  groupEntriesOf,
  leafEntriesOf,
} from "#/spec/button-members.ts";
import { settled, sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const sizeVariables = ["--button-height", "--button-padding-x", "--button-fz"] as const;

const shared = sharedSuite({
  component: "Button",
  reference: buttonReference,
  fixture: (props) => unbuiltButton({ loading: true, leftSection: "$", ...props }),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "Button 3",
    size: "holds",
    vars: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    renderRoot: "holds",
    "static classes": "holds",
    "static varsResolver": "Button 3",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

const sizeEntries: ButtonEntry[] = [
  ...sizeVariables.map((variable): ButtonEntry => ({
    id: `Button.size.variable-${variable.slice("--button-".length)}`,
    says: `size="lg" sets ${variable} on the root, to a length the default size does not give it`,
    about: `variable ${variable}`,
    fixture: button({ size: "lg" }),
    assert: ({ root, update }) => {
      const given = variableOf(root, variable);
      expect(given, `${variable} is set`).not.toBe("");
      update({ size: undefined });
      expect(variableOf(root, variable), `${variable} follows the size`).not.toBe(given);
    },
    status: "holds",
  })),
  {
    id: "Button.vars.over-size",
    says: 'vars sets --button-height on the root over the length size="lg" gives it',
    about: "variable --button-height",
    fixture: unbuiltButton({
      size: "lg",
      vars: () => ({ root: { "--button-height": "3.25rem" } }),
    }),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-height"), "--button-height from vars").toBe("3.25rem");
    },
    status: "holds",
  },
  {
    id: "Button.size.named",
    says: 'size="lg" writes data-size="lg" on the root',
    about: "prop size",
    fixture: button({ size: "lg" }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("lg");
    },
    status: "holds",
  },
  {
    id: "Button.size.compact-data",
    says: 'size="compact-sm" writes data-size="compact-sm" on the root',
    about: "prop size",
    fixture: button({ size: "compact-sm" }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("compact-sm");
    },
    status: "holds",
  },
  {
    id: "Button.size.scale",
    says: "each size from xs to xl gives the root the control scale's height, padding and font size, xs in the font size of sm, and no size gives it sm's",
    about: "prop size",
    fixture: button(),
    assert: followsTheNamedSizes,
    status: "holds",
  },
  {
    id: "Button.size.compact",
    says: "each compact size gives the root its own lower height and narrower padding, in the font size of the step it is named after, compact-xs in that of sm",
    about: "prop size",
    fixture: button(),
    assert: ({ root, update }) => {
      for (const [size, lengths] of Object.entries(compactLengths)) {
        update({ size });
        expect(lengthsOf(root), size).toEqual(lengths);
      }
    },
    status: "holds",
  },
  {
    id: "Button.size.length",
    says: "a size of 40 or 2.5rem gives the root that height, padding and font size",
    about: "prop size",
    fixture: button({ size: 40 }),
    assert: ({ root, update }) => {
      expect(lengthsOf(root), "a number of pixels").toEqual(["40px", "40px", "40px"]);
      update({ size: "2.5rem" });
      expect(lengthsOf(root), "a CSS length").toEqual(["40px", "40px", "40px"]);
    },
    status: "holds",
  },
  {
    id: "Button.size.unstyled",
    says: "unstyled drops the look and keeps the size's variables, for a compact size as for a named one",
    about: "prop size",
    fixture: fixture("Button", { unstyled: true, size: "lg" }, buttonLabel),
    assert: async ({ root, update, atWidth }) => {
      const variables = () =>
        sizeVariables.map((variable) => computedAs("width", variableOf(root, variable)));
      await atWidth(viewportWidths.wide, () => {
        expect(computed(root, "padding-left"), "the look").not.toBe("20px");
        expect(variables(), "lg").toEqual(namedLengths.lg.wide);
        update({ size: "compact-lg" });
        expect(variables(), "compact-lg").toEqual(compactLengths["compact-lg"]);
      });
    },
    status: "holds",
  },
  {
    id: "Button.size.padding-block",
    says: "a Button has no padding above or below its content, whatever the browser gives a button",
    about: "prop size",
    fixture: button(),
    assert: ({ root }) => {
      expect(["top", "bottom"].map((side) => computed(root, `padding-${side}`))).toEqual([
        "0px",
        "0px",
      ]);
    },
    status: "holds",
  },
  {
    id: "Button.justify.variable",
    says: 'justify="space-between" sets --button-justify on the root',
    about: "prop justify",
    fixture: unbuiltButton({ justify: "space-between" }),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-justify"), "--button-justify").toBe("space-between");
    },
    status: "holds",
  },
  {
    id: "Button.justify.unset",
    says: "with no justify, --button-justify is unset",
    about: "variable --button-justify",
    fixture: button(),
    assert: ({ root }) => {
      expect(variableOf(root, "--button-justify"), "--button-justify is unset").toBe("");
    },
    status: "holds",
  },
];

function opacityIn(root: HTMLElement, part: HTMLElement): number {
  const own = Number(settled(part, "opacity"));
  const { parentElement } = part;
  return part === root || parentElement === null ? own : own * opacityIn(root, parentElement);
}

const rootEntries: ButtonEntry[] = [
  {
    id: "Button.root.children",
    says: "children render inside the label part, inside the inner part, inside the root",
    about: "prop children",
    fixture: button(),
    assert: ({ root, at }) => {
      expect(at({ part: "inner" }).parentElement, "the inner part's parent").toBe(root);
      expect(at({ part: "label" }).parentElement, "the label's parent").toBe(at({ part: "inner" }));
      expect(at({ part: "label" }).textContent, "the label").toBe(buttonLabel);
    },
    status: "holds",
  },
  {
    id: "Button.full-width.data",
    says: "fullWidth writes data-block on the root",
    about: "prop fullWidth",
    fixture: unbuiltButton({ fullWidth: true }),
    assert: ({ root }) => {
      expect(root.hasAttribute("data-block"), "data-block").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.full-width.link",
    says: "a full-width Button on a link is as wide as the block it is in, its padding and border counted",
    about: "prop fullWidth",
    fixture: unbuiltButton({ component: "a", fullWidth: true }),
    assert: ({ root }) => {
      const block = document.createElement("div");
      root.before(block);
      const { offsetWidth } = block;
      block.remove();
      expect(root.offsetWidth, "the width").toBe(offsetWidth);
    },
    status: "holds",
  },
  {
    id: "Button.section.left",
    says: 'leftSection renders a section part with data-position="left" before the label, and writes data-with-left-section',
    about: "prop leftSection",
    fixture: unbuiltButton({ leftSection: "test-left-section" }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" });
      expect(section.getAttribute("data-position"), "data-position").toBe("left");
      expect(section.textContent, "the section").toBe("test-left-section");
      expect(section.nextElementSibling, "after the section").toBe(at({ part: "label" }));
      expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.section.right",
    says: 'rightSection renders a section part with data-position="right" after the label, and writes data-with-right-section',
    about: "prop rightSection",
    fixture: unbuiltButton({ rightSection: "test-right-section" }),
    assert: ({ root, at }) => {
      const section = at({ part: "section" });
      expect(section.getAttribute("data-position"), "data-position").toBe("right");
      expect(section.textContent, "the section").toBe("test-right-section");
      expect(section.previousElementSibling, "before the section").toBe(at({ part: "label" }));
      expect(root.hasAttribute("data-with-right-section"), "data-with-right-section").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Button.section.nothing",
    says: "a section of false, null or an empty string renders no section part, and 0 renders one",
    about: "prop leftSection",
    fixture: unbuiltButton({ leftSection: false, rightSection: "" }),
    assert: ({ root, all, update }) => {
      expect(all({ part: "section" }).length, "false and an empty string").toBe(0);
      expect(root.hasAttribute("data-with-left-section"), "data-with-left-section").toBe(false);
      update({ leftSection: null, rightSection: 0 });
      expect(
        all({ part: "section" }).map((section) => section.textContent),
        "null and 0",
      ).toEqual(["0"]);
      expect(root.hasAttribute("data-with-right-section"), "data-with-right-section").toBe(true);
    },
    status: "holds",
    decision: "Q46",
  },
  {
    id: "Button.loading.data",
    says: "loading writes data-loading on the root and the label, and false removes it",
    about: "prop loading",
    fixture: unbuiltButton({ loading: true }),
    assert: ({ root, at, update }) => {
      expect(root.hasAttribute("data-loading"), "data-loading").toBe(true);
      expect(at({ part: "label" }).hasAttribute("data-loading"), "the label's data-loading").toBe(
        true,
      );
      update({ loading: false });
      expect(root.hasAttribute("data-loading"), "data-loading after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Button.loading.sections",
    says: "loading hides the left section, the label and the right section behind the loader, and false shows them again",
    about: "part section",
    fixture: unbuiltButton({ loading: true, leftSection: "L", rightSection: "R" }),
    assert: ({ root, at, all, update }) => {
      const shown = () =>
        [...all({ part: "section" }), at({ part: "label" })].map((part) => opacityIn(root, part));
      expect(shown(), "while loading").toEqual([0, 0, 0]);
      update({ loading: false });
      expect(shown(), "after false").toEqual([1, 1, 1]);
    },
    status: "holds",
  },
];

export const buttonSpec: FunctionSpec<typeof buttonReference> = {
  reference: buttonReference,
  entries: [
    ...shared,
    ...rootPromises<typeof buttonReference>("Button", unbuiltButton),
    {
      id: "Button.unstyled.keeps",
      says: "unstyled drops the look of every part and keeps their stable classes, the type and the data attributes",
      about: "every part",
      fixture: unbuiltButton({ unstyled: true, size: "lg", leftSection: "$", ...still }),
      assert: ({ root, parts, container, update }) => {
        const native = document.createElement("button");
        container.append(native);
        const browserLook = computed(native, "background-color");
        native.remove();
        expect(computed(root, "background-color"), "unstyled").toBe(browserLook);
        expect(parts(), "parts").toEqual(["inner", "label", "root", "section"]);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
        update({ unstyled: false });
        expect(computed(root, "background-color"), "unstyled={false}").not.toBe(browserLook);
      },
      status: "holds",
    },
    ...leafEntriesOf<typeof buttonReference>({
      family: "Button",
      about: "export Button",
      prefix: "--button-",
      aboutVariable: (name) => `variable --button-${name}`,
      member: unbuiltButton,
    }),
    ...rootEntries,
    ...sizeEntries,
    ...groupEntriesOf<typeof buttonReference>({
      family: "Button",
      about: { group: "export Button.Group", section: "export Button.GroupSection" },
      borderVariable: "--button-border-width",
      furtherSizes: compactLengths,
      furtherSizesAre: "compact size",
    }),
  ],
};
