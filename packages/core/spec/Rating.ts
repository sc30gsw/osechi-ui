import { expect } from "vite-plus/test";
import { computed, fixture, painted, systemColor, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "allowClear",
    "color",
    "count",
    "defaultValue",
    "disabled",
    "emptySymbol",
    "fractions",
    "fullSymbol",
    "getSymbolLabel",
    "highlightSelectedOnly",
    "name",
    "onChange",
    "onHover",
    "readOnly",
    "size",
    "value",
  ],
  parts: ["root", "starSymbol", "input", "label", "symbolBody", "symbolGroup"],
  variables: ["--rating-size", "--rating-color"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const holds = { status: "holds" } as const;

const heard: string[] = [];
const hears = {
  onChange: (value: number) => void heard.push(`change ${value}`),
  onHover: (value: number) => void heard.push(`hover ${value}`),
};

const rating = (props: PropsOf<"Rating"> = {}) =>
  fixture("Rating", { "aria-label": "Tea", ...props });
const withEveryPart = (props: Props) => unbuilt("Rating", { "aria-label": "Tea", ...props });

const part = (name: string) => ({ part: name });

type Shown = Pick<Rendered, "all">;

const radiosOf = ({ all }: Shown) => all(part("input")) as HTMLInputElement[];
const valuesOf = (rendered: Shown) => radiosOf(rendered).map(({ value }) => value);
const chosenIn = (rendered: Shown) => radiosOf(rendered).find(({ checked }) => checked)?.value;
const radioOf = (rendered: Shown, value: number) => {
  const found = radiosOf(rendered).find((radio) => Number(radio.value) === value);
  if (found === undefined) throw new Error(`No radio stands for ${value}.`);
  return found;
};
const filledIn = ({ all }: Shown) =>
  all(part("symbolGroup")).map((star) =>
    [...star.querySelectorAll("[data-filled]")].map(
      (symbol) => getComputedStyle(symbol.parentElement as Element).clipPath,
    ),
  );
const enters = (radio: Element) =>
  radio.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
const settled = () => new Promise((resolve) => setTimeout(resolve));

const whole = ["none"];

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Rating.value.start",
    says: "the rating starts at defaultValue, 0 unless given, with as many stars filled and its radio checked",
    about: "prop defaultValue",
    fixture: rating(),
    assert: (rendered) => {
      expect([chosenIn(rendered), filledIn(rendered)], "none").toEqual(["0", Array(5).fill([])]);
      const { unmount } = rendered.beside(
        fixture("Rating", { "aria-label": "Beside", defaultValue: 3 }),
      );
      const beside = document.querySelector('[aria-label="Beside"]');
      expect(beside?.querySelectorAll("[data-filled]"), "3").toHaveLength(3);
      unmount();
    },
  },
  {
    ...holds,
    id: "Rating.value.follows",
    says: "the rating follows value, shown to the nearest part of a star",
    about: "prop value",
    fixture: rating({ value: 2, fractions: 2 }),
    assert: (rendered) => {
      expect(chosenIn(rendered), "2").toBe("2");
      rendered.update({ value: 3.7 });
      expect(chosenIn(rendered), "3.7").toBe("3.5");
      rendered.update({ value: 0 });
      expect(chosenIn(rendered), "0").toBe("0");
      rendered.update({ value: 9 });
      expect(filledIn(rendered), "past the last star").toEqual(Array(5).fill(whole));
      expect(chosenIn(rendered), "no radio stands for 9").toBeUndefined();
    },
  },
  {
    ...holds,
    id: "Rating.value.asked",
    says: "a press on a radio calls onChange with its rating, also with the one there is",
    about: "prop onChange",
    fixture: rating({ defaultValue: 2, onChange: hears.onChange }),
    assert: (rendered) => {
      heard.length = 0;
      radioOf(rendered, 2).click();
      radioOf(rendered, 4).click();
      radioOf(rendered, 0).click();
      expect(heard).toEqual(["change 2", "change 4", "change 0"]);
    },
  },
  {
    ...holds,
    id: "Rating.value.refused",
    says: "a rating the app does not take is undone after the event",
    about: "prop value",
    fixture: rating({ value: 2 }),
    assert: async (rendered) => {
      radioOf(rendered, 4).click();
      await settled();
      expect([chosenIn(rendered), filledIn(rendered).flat().length]).toEqual(["2", 2]);
    },
  },
  {
    ...holds,
    id: "Rating.value.clear",
    says: "with allowClear a press on the rating there is asks for 0",
    about: "prop allowClear",
    fixture: rating({ defaultValue: 2, allowClear: true, onChange: hears.onChange }),
    assert: (rendered) => {
      heard.length = 0;
      radioOf(rendered, 2).click();
      radioOf(rendered, 3).click();
      expect(heard).toEqual(["change 0", "change 3"]);
    },
  },
  {
    ...holds,
    id: "Rating.value.hover",
    says: "a mouse shows the stars up to it, onHover gets each rating once and -1 when it leaves, and the value stays",
    about: "prop onHover",
    fixture: rating({ defaultValue: 1, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      enters(radioOf(rendered, 3));
      enters(radioOf(rendered, 3));
      await settled();
      expect(filledIn(rendered).flat(), "over the third").toHaveLength(3);
      expect(rendered.all(part("symbolGroup")).map((star) => star.dataset.active)).toEqual([
        undefined,
        undefined,
        "",
        undefined,
        undefined,
      ]);
      rendered.root.dispatchEvent(new PointerEvent("pointerleave"));
      await settled();
      expect(filledIn(rendered).flat(), "gone").toHaveLength(1);
      expect(heard).toEqual(["hover 3", "hover -1"]);
    },
  },
  {
    ...holds,
    id: "Rating.value.form",
    says: "the radios carry name, and share one made by the library when none is given",
    about: "prop name",
    fixture: rating(),
    assert: (rendered) => {
      const names = () => new Set(radiosOf(rendered).map(({ name }) => name));
      const [made] = names();
      expect(names().size, "one name").toBe(1);
      expect(made, "made").not.toBe("");
      rendered.update({ name: "tea" });
      expect([...names()], "given").toEqual(["tea"]);
    },
  },
];

const scaleEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Rating.scale.count",
    says: "count is how many stars there are, 5 unless given, with a radio for each and one for 0",
    about: "prop count",
    fixture: rating(),
    assert: (rendered) => {
      expect(valuesOf(rendered), "no count").toEqual(["0", "1", "2", "3", "4", "5"]);
      rendered.update({ count: 2.9 });
      expect(valuesOf(rendered), "2.9").toEqual(["0", "1", "2"]);
      rendered.update({ count: 0 });
      expect(valuesOf(rendered), "0").toEqual([]);
    },
  },
  {
    ...holds,
    id: "Rating.scale.fractions",
    says: "fractions splits each star into as many ratings, each at its place along the star",
    about: "prop fractions",
    fixture: rating({ count: 2, fractions: 2 }),
    assert: (rendered) => {
      expect(valuesOf(rendered), "halves").toEqual(["0", "0.5", "1", "1.5", "2"]);
      const star = rendered.all(part("symbolGroup"))[1]?.getBoundingClientRect();
      const [start, end] = [1.5, 2].map((value) =>
        radioOf(rendered, value).getBoundingClientRect(),
      );
      expect(start?.left, "the first half").toBeCloseTo(star?.left ?? Number.NaN, 1);
      expect(start?.right, "where the halves meet").toBeCloseTo(end?.left ?? Number.NaN, 1);
      expect(end?.right, "the second half").toBeCloseTo(star?.right ?? Number.NaN, 1);
      rendered.update({ fractions: 3 });
      expect(valuesOf(rendered)[1], "thirds").toBe(String(1 / 3));
      rendered.update({ fractions: 0 });
      expect(valuesOf(rendered), "none is one").toEqual(["0", "1", "2"]);
    },
  },
  {
    ...holds,
    id: "Rating.scale.part-of-a-star",
    says: "a part of a star is filled from its start, which is on the right in a page that reads from there",
    about: "part symbolBody",
    fixture: rating({ value: 1.25, fractions: 4 }),
    assert: (rendered) => {
      const drawn = () => filledIn(rendered).slice(0, 3);
      expect(drawn(), "left to right").toEqual([whole, ["inset(0px 75% 0px 0px)"], []]);
      rendered.update({ dir: "rtl" });
      expect(drawn(), "right to left").toEqual([whole, ["inset(0px 0px 0px 75%)"], []]);
    },
  },
  {
    ...holds,
    id: "Rating.scale.selected-only",
    says: "with highlightSelectedOnly only the star of the rating is filled, or its part",
    about: "prop highlightSelectedOnly",
    fixture: rating({ value: 3, fractions: 2, highlightSelectedOnly: true }),
    assert: (rendered) => {
      const counts = () => filledIn(rendered).map((star) => star.length);
      expect(counts(), "3").toEqual([0, 0, 1, 0, 0]);
      rendered.update({ value: 1.5 });
      expect(counts(), "1.5").toEqual([0, 1, 0, 0, 0]);
      rendered.update({ highlightSelectedOnly: false });
      expect(counts(), "off").toEqual([1, 1, 0, 0, 0]);
    },
  },
];

const texts = ({ all }: Shown) => all(part("symbolGroup")).map((star) => star.textContent);

const symbolEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Rating.symbol.empty",
    says: "emptySymbol stands for each star that is not filled, a function of the star's rating too",
    about: "prop emptySymbol",
    fixture: rating({ value: 1, count: 3, emptySymbol: "-" }),
    assert: (rendered) => {
      expect(texts(rendered), "text").toEqual(["", "-", "-"]);
      rendered.update({ emptySymbol: (value: number) => `${value}?` });
      expect(texts(rendered), "a function").toEqual(["", "2?", "3?"]);
      rendered.update({ emptySymbol: null });
      expect(rendered.all(part("starSymbol")), "none given").toHaveLength(3);
    },
  },
  {
    ...holds,
    id: "Rating.symbol.full",
    says: "fullSymbol stands for each filled star, a function of its rating too, and of the rating there is on the star that holds it",
    about: "prop fullSymbol",
    fixture: rating({ value: 1.5, count: 3, fractions: 2, fullSymbol: "+" }),
    assert: (rendered) => {
      expect(texts(rendered), "text").toEqual(["+", "+", ""]);
      rendered.update({ fullSymbol: (value: number) => `${value}!` });
      expect(texts(rendered), "a function").toEqual(["1!", "1.5!", ""]);
    },
  },
  {
    ...holds,
    id: "Rating.symbol.names",
    says: "each radio is named by its rating, or by what getSymbolLabel makes of it",
    about: "prop getSymbolLabel",
    fixture: rating({ count: 2 }),
    assert: (rendered) => {
      const names = () => radiosOf(rendered).map((radio) => radio.getAttribute("aria-label"));
      expect(names(), "none").toEqual(["0", "1", "2"]);
      rendered.update({ getSymbolLabel: (value: number) => `${value} stars` });
      expect(names(), "given").toEqual(["0 stars", "1 stars", "2 stars"]);
    },
  },
];

const roleOf = (root: Element) =>
  ["role", "aria-label", "aria-disabled"].map((name) => root.getAttribute(name));

const stateEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Rating.state.read-only",
    says: "readOnly makes the rating an image named by its value, with no radio",
    about: "prop readOnly",
    fixture: fixture("Rating", { value: 3.6, fractions: 2, readOnly: true }),
    assert: (rendered) => {
      const { root, update, all } = rendered;
      expect(roleOf(root), "read only").toEqual(["img", "3.5", null]);
      expect(all(part("input"))).toHaveLength(0);
      expect(all(part("label"))[0]?.hasAttribute("data-read-only")).toBe(true);
      update({ getSymbolLabel: (value: number) => `${value} of 5` });
      expect(roleOf(root), "its own name").toEqual(["img", "3.5 of 5", null]);
      update({ "aria-label": "Tea" });
      expect(roleOf(root), "aria-label").toEqual(["img", "Tea", null]);
      update({ readOnly: false });
      expect(roleOf(root), "off").toEqual(["radiogroup", "Tea", null]);
      expect(radiosOf(rendered)).toHaveLength(11);
    },
  },
  {
    ...holds,
    id: "Rating.state.disabled",
    says: "disabled dims the stars, disables each radio and says so of the group",
    about: "prop disabled",
    fixture: rating({ disabled: true, ...hears }),
    assert: (rendered) => {
      heard.length = 0;
      const { root, update } = rendered;
      const states = () => radiosOf(rendered).every(({ disabled }) => disabled);
      expect([roleOf(root), states()], "disabled").toEqual([["radiogroup", "Tea", "true"], true]);
      expect(root.hasAttribute("data-disabled")).toBe(true);
      expect(computed(root, "opacity")).toBe("0.5");
      enters(radioOf(rendered, 3));
      radioOf(rendered, 3).click();
      expect(heard).toEqual([]);
      update({ disabled: false });
      expect([roleOf(root), states()], "enabled").toEqual([["radiogroup", "Tea", null], false]);
      expect(computed(root, "opacity")).toBe("1");
      update({ disabled: true, readOnly: true });
      expect(computed(root, "opacity"), "read only and disabled").toBe("0.5");
    },
  },
  {
    ...holds,
    id: "Rating.state.accessible",
    says: "axe finds nothing at rest, with parts of a star, read only or disabled",
    about: "every part",
    fixture: rating({ defaultValue: 2 }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ fractions: 2 });
      expect(await axe(), "halves").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
      update({ disabled: false, readOnly: true });
      expect(await axe(), "read only").toEqual([]);
    },
  },
];

const fillOf = ({ at }: Pick<Rendered, "at">) => computed(at(part("starSymbol")), "fill");
const widthOf = ({ at }: Pick<Rendered, "at">) => computed(at(part("starSymbol")), "width");

const lookEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Rating.look.color",
    says: "color is the colour of a filled star",
    about: "prop color",
    fixture: rating({ value: 1, color: "salmon" }),
    assert: (rendered) => {
      expect(fillOf(rendered)).toBe(painted(rendered.container, testColours.salmon));
    },
  },
  {
    ...holds,
    id: "Rating.look.sizes",
    says: "size is the width and the height of a star, sm unless given",
    about: "prop size",
    fixture: rating(),
    assert: (rendered) => {
      expect(widthOf(rendered), "no size").toBe("18px");
      const sizes = {
        xs: "14px",
        sm: "18px",
        md: "20px",
        lg: "28px",
        xl: "32px",
        40: "40px",
        "3rem": "48px",
      };
      for (const [size, length] of Object.entries(sizes)) {
        rendered.update({ size: size === "40" ? 40 : size });
        expect(widthOf(rendered), size).toBe(length);
      }
    },
  },
  {
    ...holds,
    id: "Rating.look.pointer-area",
    says: "a star takes a press on at least 24px by 24px at the smallest size",
    about: "part symbolGroup",
    fixture: rating({ size: "xs" }),
    assert: (rendered) => {
      const { width, height } = radioOf(rendered, 1).getBoundingClientRect();
      expect([width, height]).toEqual([24, 24]);
    },
  },
  {
    ...holds,
    id: "Rating.look.forced-colors",
    says: "with forced colours a filled star is solid in the colour of text and an empty one an outline",
    about: "part starSymbol",
    fixture: rating({ value: 1 }),
    media: { forcedColors: true },
    assert: ({ all }) => {
      const [full, empty] = all(part("starSymbol")).map((star) => [
        computed(star, "fill"),
        computed(star, "stroke"),
      ]);
      const text = systemColor("CanvasText");
      expect(full, "filled").toEqual([text, text]);
      expect(empty, "empty").toEqual([systemColor("Canvas"), text]);
    },
  },
  {
    ...holds,
    id: "Rating.variables.size",
    says: "--rating-size on the root is the width of a star",
    about: "variable --rating-size",
    fixture: rating({ style: { "--rating-size": "22px" } }),
    assert: (rendered) => {
      expect(widthOf(rendered)).toBe("22px");
    },
  },
  {
    ...holds,
    id: "Rating.variables.color",
    says: "--rating-color on the root is the colour of a filled star",
    about: "variable --rating-color",
    fixture: rating({ value: 1, style: { "--rating-color": testColours.salmon } }),
    assert: (rendered) => {
      expect(fillOf(rendered)).toBe(testColours.salmon);
    },
  },
];

export const ratingSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Rating",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Rating", withEveryPart),
    ...valueEntries,
    ...scaleEntries,
    ...symbolEntries,
    ...stateEntries,
    ...lookEntries,
  ],
};
