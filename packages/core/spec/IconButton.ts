import { expect } from "vite-plus/test";
import { computed, computedAs, iconButton, iconButtonIcon } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import {
  groupEntriesOf,
  leafEntriesOf,
  namedLengths,
  variableOf,
  viewportWidths,
} from "#/spec/button-members.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const iconButtonReference = {
  props: [
    "component",
    "size",
    "color",
    "variant",
    "radius",
    "gradient",
    "disabled",
    "data-disabled",
    "loading",
    "loaderProps",
    "autoContrast",
    "children",
  ],
  parts: ["root", "loader", "icon"],
  variables: [
    "--ai-radius",
    "--ai-size",
    "--ai-bg",
    "--ai-hover",
    "--ai-hover-color",
    "--ai-color",
    "--ai-bd",
  ],
  exports: ["IconButton", "IconButton.Group", "IconButton.GroupSection"],
} as const satisfies Reference;

type IconButtonEntry = FunctionEntry<typeof iconButtonReference>;

const inputLengths = Object.fromEntries(
  Object.entries(namedLengths).map(([size, { wide }]) => [`input-${size}`, wide] as const),
);

function squareOf(root: HTMLElement) {
  return [computed(root, "width"), computed(root, "height")];
}

const shared = sharedSuite({
  component: "IconButton",
  reference: iconButtonReference,
  fixture: (props) => iconButton({ loading: true, ...props }),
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

const sizeEntries: IconButtonEntry[] = [
  {
    id: "IconButton.size.variable",
    says: 'size="lg" sets --ai-size on the root, to a length the default size does not give it',
    about: "variable --ai-size",
    fixture: iconButton({ size: "lg" }),
    assert: ({ root, update }) => {
      const given = variableOf(root, "--ai-size");
      expect(given, "--ai-size is set").not.toBe("");
      update({ size: undefined });
      expect(variableOf(root, "--ai-size"), "--ai-size follows the size").not.toBe(given);
    },
    status: "holds",
  },
  {
    id: "IconButton.vars.over-size",
    says: 'vars sets --ai-size on the root over the length size="lg" gives it',
    about: "variable --ai-size",
    fixture: iconButton({ size: "lg", vars: () => ({ root: { "--ai-size": "3.25rem" } }) }),
    assert: ({ root }) => {
      expect(squareOf(root), "the width and the height").toEqual(["52px", "52px"]);
    },
    status: "holds",
  },
  {
    id: "IconButton.size.named",
    says: 'size="lg" writes data-size="lg" on the root, "input-sm" data-size="input-sm", and no size writes none',
    about: "prop size",
    fixture: iconButton({ size: "lg" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("data-size"), "lg").toBe("lg");
      update({ size: "input-sm" });
      expect(root.getAttribute("data-size"), "input-sm").toBe("input-sm");
      update({ size: undefined });
      expect(root.hasAttribute("data-size"), "no size").toBe(false);
    },
    status: "holds",
  },
  {
    id: "IconButton.size.scale",
    says: "each size from xs to xl gives the root the control scale's height as its width and its height, each input size those of the step it is named after, and no size gives it sm's",
    about: "prop size",
    fixture: iconButton({}),
    assert: async ({ root, update, atWidth }) => {
      for (const viewport of ["narrow", "wide"] as const) {
        const width = viewportWidths[viewport];
        await atWidth(width, () => {
          update({ size: undefined });
          const [unset] = namedLengths.sm[viewport];
          expect(squareOf(root), `no size at ${width}px`).toEqual([unset, unset]);
          for (const [size, lengths] of Object.entries(namedLengths)) {
            const [height] = lengths[viewport];
            for (const given of [size, `input-${size}`]) {
              update({ size: given });
              expect(squareOf(root), `${given} at ${width}px`).toEqual([height, height]);
            }
          }
        });
      }
    },
    status: "holds",
  },
  {
    id: "IconButton.size.length",
    says: "a size of 40 or 2.5rem gives the root that width and height, its border counted, in a flex row or column with less room too",
    about: "prop size",
    fixture: iconButton({ size: 40, variant: "outline" }),
    assert: ({ root, container, update }) => {
      expect(squareOf(root), "a number of pixels").toEqual(["40px", "40px"]);
      update({ size: "2.5rem" });
      expect(squareOf(root), "a CSS length").toEqual(["40px", "40px"]);
      for (const direction of ["row", "column"]) {
        container.style.cssText = `display: flex; flex-direction: ${direction}; width: 30px; height: 30px`;
        expect(squareOf(root), `in a ${direction} of 30 pixels`).toEqual(["40px", "40px"]);
      }
    },
    status: "holds",
  },
  {
    id: "IconButton.size.unstyled",
    says: "unstyled drops the look and keeps the size's variable, for an input size as for a named one",
    about: "prop size",
    fixture: iconButton({ unstyled: true, size: "lg" }),
    assert: async ({ root, update, atWidth }) => {
      await atWidth(viewportWidths.wide, () => {
        const [height] = namedLengths.lg.wide;
        for (const size of ["lg", "input-lg"]) {
          update({ size });
          expect(computedAs("width", variableOf(root, "--ai-size")), size).toBe(height);
          expect(computed(root, "height"), "the look").not.toBe(height);
        }
      });
    },
    status: "holds",
  },
  {
    id: "IconButton.size.smallest",
    says: "a size of 12, or of fit-content around a child of 8 pixels, leaves the root 24 pixels wide and high, the smallest target",
    about: "prop size",
    fixture: iconButton({ size: 12 }),
    assert: ({ root, at, update }) => {
      expect(squareOf(root), "a number of pixels").toEqual(["24px", "24px"]);
      const child = document.createElement("span");
      child.style.cssText = "width: 8px; height: 8px";
      at({ part: "icon" }).replaceChildren(child);
      update({ size: "fit-content" });
      expect(squareOf(root), "fit-content").toEqual(["24px", "24px"]);
    },
    status: "holds",
  },
  {
    id: "IconButton.size.link",
    says: 'as component="a" the root is as wide and as high as its size, its border counted',
    about: "prop size",
    fixture: iconButton({ component: "a", size: 40, variant: "outline" }),
    assert: ({ root }) => {
      expect([root.offsetWidth, root.offsetHeight], "the width and the height").toEqual([40, 40]);
    },
    status: "holds",
  },
];

const iconEntries: IconButtonEntry[] = [
  {
    id: "IconButton.root.children",
    says: "children render inside the icon part, which is inside the root and fills it",
    about: "prop children",
    fixture: iconButton({ size: 40 }),
    assert: ({ root, at }) => {
      const icon = at({ part: "icon" });
      expect(icon.parentElement, "the icon part's parent").toBe(root);
      expect(icon.textContent, "the icon part").toBe(iconButtonIcon);
      expect([icon.offsetWidth, icon.offsetHeight], "the icon part's size").toEqual([
        root.clientWidth,
        root.clientHeight,
      ]);
    },
    status: "holds",
  },
  {
    id: "IconButton.loading.data",
    says: "loading writes data-loading on the root and the icon and hides the icon, and false undoes both",
    about: "part icon",
    fixture: iconButton({ loading: true }),
    assert: ({ root, at, update }) => {
      expect(root.hasAttribute("data-loading"), "data-loading").toBe(true);
      expect(at({ part: "icon" }).hasAttribute("data-loading"), "the icon's data-loading").toBe(
        true,
      );
      expect(computed(at({ part: "icon" }), "opacity"), "the icon is hidden").toBe("0");
      update({ loading: false });
      expect(root.hasAttribute("data-loading"), "data-loading after false").toBe(false);
      expect(computed(at({ part: "icon" }), "opacity"), "the icon is shown").toBe("1");
    },
    status: "holds",
  },
  {
    id: "IconButton.loading.given-busy",
    says: "an IconButton that is not loading keeps the aria-busy it is given",
    about: "prop loading",
    fixture: iconButton({ "aria-busy": "true" }),
    assert: ({ root }) => {
      expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
      expect(root.hasAttribute("aria-disabled"), "aria-disabled").toBe(false);
    },
    status: "holds",
  },
  {
    id: "IconButton.loading.size",
    says: "a loading IconButton keeps the width and the height it has when it is not loading",
    about: "prop loading",
    fixture: iconButton({ loading: true }),
    assert: ({ root, update }) => {
      const loading = squareOf(root);
      update({ loading: false });
      expect(squareOf(root), "the width and the height").toEqual(loading);
    },
    status: "holds",
  },
];

export const iconButtonSpec: FunctionSpec<typeof iconButtonReference> = {
  reference: iconButtonReference,
  entries: [
    ...shared,
    ...rootPromises<typeof iconButtonReference>("IconButton", iconButton),
    {
      id: "IconButton.unstyled.keeps",
      says: "unstyled drops the look of every part and keeps their stable classes, the type and the data attributes",
      about: "every part",
      fixture: iconButton({ unstyled: true, size: "lg", ...still }),
      assert: ({ root, parts, container, update }) => {
        const native = document.createElement("button");
        container.append(native);
        const browserLook = computed(native, "background-color");
        native.remove();
        expect(computed(root, "background-color"), "unstyled").toBe(browserLook);
        expect(parts(), "parts").toEqual(["icon", "root"]);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
        update({ unstyled: false });
        expect(computed(root, "background-color"), "unstyled={false}").not.toBe(browserLook);
      },
      status: "holds",
    },
    ...leafEntriesOf<typeof iconButtonReference>({
      family: "IconButton",
      about: "export IconButton",
      prefix: "--ai-",
      aboutVariable: (name) => `variable --ai-${name}`,
      member: iconButton,
    }),
    ...iconEntries,
    ...sizeEntries,
    ...groupEntriesOf<typeof iconButtonReference>({
      family: "IconButton",
      about: { group: "export IconButton.Group", section: "export IconButton.GroupSection" },
      borderVariable: "--ai-border-width",
      furtherSizes: inputLengths,
      furtherSizesAre: "input size",
    }),
  ],
};
