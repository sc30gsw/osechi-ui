import { expect } from "vite-plus/test";
import { entryOf, press } from "#/spec/inline-control-readings.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import { rowsStayTogether } from "#/spec/input-members.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const cities = ["tyo", "osa", "kyo"];

const itemsOf = (root: Element) => [
  ...root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
];

const itemOf = (root: Element, value: string) =>
  itemsOf(root).find((item) => item.value === value) as HTMLInputElement;

const chosenIn = (root: Element) =>
  itemsOf(root)
    .filter((item) => item.checked)
    .map((item) => item.value);

const disabledIn = (root: Element) =>
  itemsOf(root)
    .filter((item) => item.disabled)
    .map((item) => item.value);

const hiddenIn = (root: Element) => root.querySelector('input[type="hidden"]') as HTMLInputElement;

const itemsIn = (root: Element) => root.querySelector('[role="group"]') as HTMLElement;

const heard: unknown[] = [];

const hears = { onChange: (value: unknown) => heard.push(value) };

async function aPressChangesNothing({ root }: Pick<Rendered, "root">) {
  heard.length = 0;
  await press(itemOf(root, "tyo"));
  await press(itemOf(root, "osa"));
  expect(chosenIn(root), "the items").toEqual(["tyo"]);
  expect(heard, "onChange").toEqual([]);
}

type GroupOfSeveral = {
  readonly component: "Checkbox" | "Switch";
  readonly paintedOf: (input: Element) => Element;
  readonly height: string;
};

export function groupOfSeveralEntries({
  component,
  paintedOf,
  height,
}: GroupOfSeveral): readonly MemberEntry[] {
  const entry = entryOf(component, "Group");
  const group = (props: Props = {}, items: Props = {}): Fixture =>
    unbuilt(
      `${component}Group`,
      { label: "Cities", ...props },
      cities.map((value) => unbuilt(component, { label: value.toUpperCase(), value, ...items })),
    );

  const suite = memberSuite({
    component: `${component}Group`,
    id: (area) => `${component}.group.${area.replace(".", "-")}`,
    reference: {
      props: [],
      parts: ["root", "label", "required", "description", "error"],
      variables: [],
      exports: [],
      polymorphic: false,
    },
    fixture: (props) =>
      group({ label: "Cities", description: "Helps", error: "Wrong", required: true, ...props }),
    statuses: { ...layoutStatuses, "static classes": "holds" },
  }).filter(
    ({ id }) =>
      id !== `${component}.group.root-others` && id !== `${component}.group.statics-classes`,
  );

  const valueEntries: readonly MemberEntry[] = [
    entry("root-stretched", rowsStayTogether(group)),
    entry("value-own", {
      says: "from defaultValue on, a press adds the item's value at the end or takes it out, and onChange gets the list",
      fixture: group({ defaultValue: ["osa"], ...hears }),
      assert: async ({ root }) => {
        heard.length = 0;
        expect(chosenIn(root), "defaultValue").toEqual(["osa"]);
        await press(itemOf(root, "tyo"));
        expect(chosenIn(root), "one more").toEqual(["tyo", "osa"]);
        await press(itemOf(root, "osa"));
        expect(chosenIn(root), "one less").toEqual(["tyo"]);
        expect(heard, "onChange").toEqual([["osa", "tyo"], ["tyo"]]);
      },
    }),
    entry("value-held", {
      says: "a press asks onChange for a list, and the items and the hidden input show the value the app gives, before and after it follows",
      fixture: group({ value: ["osa"], name: "cities", ...hears }),
      assert: async ({ root, update }) => {
        heard.length = 0;
        const shown = () => [chosenIn(root), hiddenIn(root).value];
        await press(itemOf(root, "tyo"));
        expect(heard, "onChange").toEqual([["osa", "tyo"]]);
        expect(shown(), "not followed").toEqual([["osa"], "osa"]);
        update({ value: ["osa", "tyo"] });
        expect(shown(), "followed").toEqual([["tyo", "osa"], "osa,tyo"]);
      },
    }),
    entry("value-numbers", {
      says: `the value of a ${component} given a number goes in the list as a number, beside texts`,
      fixture: unbuilt(`${component}Group`, { label: "Rooms", defaultValue: ["all"], ...hears }, [
        unbuilt(component, { label: "One", value: 1 }),
        unbuilt(component, { label: "Two", value: "2" }),
      ]),
      assert: async ({ root }) => {
        heard.length = 0;
        await press(itemOf(root, "1"));
        await press(itemOf(root, "2"));
        expect(chosenIn(root), "chosen").toEqual(["1", "2"]);
        await press(itemOf(root, "1"));
        expect(heard, "onChange").toEqual([
          ["all", 1],
          ["all", 1, "2"],
          ["all", "2"],
        ]);
      },
    }),
    entry("max-reached", {
      says: "with maxSelectedValues the items that are not chosen are disabled once that many are, and enabled again when one is taken out",
      fixture: group({ maxSelectedValues: 2 }),
      assert: async ({ root }) => {
        expect(disabledIn(root), "none").toEqual([]);
        await press(itemOf(root, "tyo"));
        await press(itemOf(root, "kyo"));
        expect(disabledIn(root), "two").toEqual(["osa"]);
        await press(itemOf(root, "tyo"));
        expect(disabledIn(root), "one").toEqual([]);
      },
    }),
    entry("disabled-boxes", {
      says: "disabled disables every item, a chosen one too",
      fixture: group({ disabled: true, defaultValue: ["tyo"] }),
      assert: ({ root, update }) => {
        expect(disabledIn(root), "disabled").toEqual(cities);
        update({ disabled: false });
        expect(disabledIn(root), "enabled").toEqual([]);
      },
    }),
    entry("read-only-boxes", {
      says: "with readOnly a press calls no onChange of the group and leaves every item as it was",
      fixture: group({ readOnly: true, defaultValue: ["tyo"], ...hears }),
      assert: aPressChangesNothing,
    }),
    entry("read-only-box", {
      says: `a press on a ${component} with readOnly calls no onChange and leaves it as it was`,
      fixture: group({ defaultValue: ["tyo"], ...hears }, { readOnly: true, ...hears }),
      assert: aPressChangesNothing,
    }),
  ];

  const elementEntries: readonly MemberEntry[] = [
    entry("statics-classes", {
      says: `${component}.Group.classes maps each part, the success message among them, to its stable class`,
      fixture: group({ description: "Helps", success: "Fine", required: true }),
      assert: ({ exports, classOf }) => {
        const Group = (exports as Record<string, { classes: object }>)[`${component}Group`];
        const parts = ["root", "label", "required", "description", "error", "success"];
        expect(Group?.classes).toEqual(
          Object.fromEntries(parts.map((part) => [part, classOf({ part })])),
        );
      },
    }),
    entry("root-others", {
      says: "an attribute the group does not read lands on the root, and id names the element with role group, the label and the messages",
      fixture: group({
        "data-given": "given",
        title: "Hint",
        id: "cities",
        description: "Helps",
        error: "Wrong",
      }),
      assert: ({ root, at }) => {
        expect([root.getAttribute("data-given"), root.title, root.id], "the root").toEqual([
          "given",
          "Hint",
          "",
        ]);
        expect(itemsIn(root).id, "the group").toBe("cities");
        expect(
          ["label", "description", "error"].map((part) => at({ part }).id),
          "the parts",
        ).toEqual(["cities-label", "cities-description", "cities-error"]);
      },
    }),
    entry("root-children", {
      says: "children render in an element with role group inside the root",
      fixture: group(),
      assert: ({ root }) => {
        expect(root.contains(itemsIn(root)), "inside the root").toBe(true);
        expect(itemsOf(itemsIn(root)).length, "the children").toBe(cities.length);
      },
    }),
    entry("hidden-input-value", {
      says: "a hidden input under name holds the values joined by a comma, or by hiddenInputValuesSeparator",
      fixture: group({ name: "cities", defaultValue: ["tyo", "kyo"] }),
      assert: async ({ root, update }) => {
        const field = () => [hiddenIn(root).name, hiddenIn(root).value];
        expect(field(), "a comma").toEqual(["cities", "tyo,kyo"]);
        update({ hiddenInputValuesSeparator: "|" });
        expect(field(), "a separator").toEqual(["cities", "tyo|kyo"]);
        await press(itemOf(root, "osa"));
        expect(field(), "after a press").toEqual(["cities", "tyo|kyo|osa"]);
      },
    }),
    entry("hidden-input-props", {
      says: "hiddenInputProps go on the hidden input, over what the group gives it",
      fixture: group({ name: "cities", hiddenInputProps: { "data-given": "given", name: "own" } }),
      assert: ({ root }) => {
        expect([hiddenIn(root).dataset["given"], hiddenIn(root).name]).toEqual(["given", "own"]);
      },
    }),
    entry("size-boxes", {
      says: "size reaches the label, the messages and the items",
      fixture: group({ size: "lg", description: "Helps" }),
      assert: ({ root, at }) => {
        expect(
          ["label", "description"].map((part) => at({ part }).getAttribute("data-size")),
          "the parts",
        ).toEqual(["lg", "lg"]);
        expect(computed(paintedOf(itemOf(root, "tyo")), "height"), "an item").toBe(height);
      },
    }),
    entry("label-group", {
      says: "the label is a <div> that names the element with role group, which the messages describe; with no label it has no aria-labelledby",
      fixture: group({ description: "Helps", error: "Wrong" }),
      assert: ({ root, at, update }) => {
        const items = itemsIn(root);
        expect(at({ part: "label" }).localName, "the label").toBe("div");
        expect(items.getAttribute("aria-labelledby"), "labelled by").toBe(at({ part: "label" }).id);
        expect(
          items.getAttribute("aria-describedby")?.split(" ").toSorted(),
          "described by",
        ).toEqual([at({ part: "description" }).id, at({ part: "error" }).id].toSorted());
        update({ label: undefined });
        expect(items.hasAttribute("aria-labelledby"), "no label").toBe(false);
      },
    }),
    entry("wrapper-props-root", {
      says: "wrapperProps go on the root, under what the group itself is given, with their class beside its own",
      fixture: group({
        title: "own",
        class: "own",
        wrapperProps: { title: "wrapper", lang: "en", class: "wrapper" },
      }),
      assert: ({ root }) => {
        expect([root.title, root.lang], "attributes").toEqual(["own", "en"]);
        expect(["own", "wrapper"].filter((name) => !root.classList.contains(name))).toEqual([]);
      },
    }),
    entry("accessibility-axe", {
      says: "a group has no accessibility violation with a label, with messages, disabled, or named by nothing",
      fixture: group(),
      assert: async ({ root, axe, update }) => {
        const states: readonly Props[] = [
          {},
          { description: "Helps", error: "Wrong" },
          { disabled: true },
          { label: undefined },
        ];
        for (const state of states) {
          update(state);
          expect(await axe(), JSON.stringify(state)).toEqual([]);
        }
        expect(itemsOf(root).length, "the items").toBe(cities.length);
      },
    }),
  ];

  return [...suite, ...valueEntries, ...elementEntries];
}
