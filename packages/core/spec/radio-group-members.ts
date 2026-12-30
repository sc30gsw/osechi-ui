import { expect } from "vite-plus/test";
import { inputOf } from "#/spec/radio-readings.ts";
import { entryOf, press, sizes } from "#/spec/inline-control-readings.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import { rowsStayTogether } from "#/spec/input-members.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const cities = ["tyo", "osa", "kyo"];

const group = (props: Props = {}, items: Props = {}): Fixture =>
  unbuilt(
    "RadioGroup",
    { label: "Cities", ...props },
    cities.map((value) => unbuilt("Radio", { label: value.toUpperCase(), value, ...items })),
  );

const withCard = (props: Props, card: Props = {}): Fixture =>
  unbuilt("RadioGroup", { label: "Cities", ...props }, [
    unbuilt("Radio", { label: "Tokyo", value: "tyo" }),
    unbuilt("RadioCard", { value: "osa", ...card }, "Osaka"),
  ]);

const radiosIn = (root: Element) => [
  ...root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];

const radioOf = (root: Element, value: string) =>
  radiosIn(root).find((radio) => radio.value === value) as HTMLInputElement;

const chosenIn = (root: Element) =>
  radiosIn(root)
    .filter((radio) => radio.checked)
    .map((radio) => radio.value);

const disabledIn = (root: Element) =>
  radiosIn(root)
    .filter((radio) => radio.disabled)
    .map((radio) => radio.value);

const itemsIn = (root: Element) => root.querySelector('[role="radiogroup"]') as HTMLElement;

const cardIn = ({ at }: Pick<Rendered, "at">) => at({ of: "RadioCard", part: "root" });

const heard: unknown[] = [];

const hears = { onChange: (value: unknown) => heard.push(value) };

const entry = entryOf("Radio", "Group");

async function aPressChangesNothing({ root }: Pick<Rendered, "root">) {
  heard.length = 0;
  await press(radioOf(root, "osa"));
  expect(chosenIn(root), "the radios").toEqual(["tyo"]);
  expect(heard, "onChange").toEqual([]);
}

const suite = memberSuite({
  component: "RadioGroup",
  id: (area) => `Radio.group.${area.replace(".", "-")}`,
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
}).filter(({ id }) => id !== "Radio.group.root-others" && id !== "Radio.group.statics-classes");

const valueEntries: readonly MemberEntry[] = [
  entry("root-stretched", rowsStayTogether(group)),
  entry("value-own", {
    says: "from defaultValue on, a press moves the choice to the radio pressed, and onChange gets its value",
    fixture: group({ defaultValue: "osa", ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      expect(chosenIn(root), "defaultValue").toEqual(["osa"]);
      await press(radioOf(root, "tyo"));
      expect(chosenIn(root), "pressed").toEqual(["tyo"]);
      expect(heard, "onChange").toEqual(["tyo"]);
    },
  }),
  entry("value-held", {
    says: "a press asks onChange for a value, and the radios show the value the app gives, before and after it follows",
    fixture: group({ value: "osa", ...hears }),
    assert: async ({ root, update }) => {
      heard.length = 0;
      await press(radioOf(root, "tyo"));
      expect(heard, "onChange").toEqual(["tyo"]);
      expect(chosenIn(root), "not followed").toEqual(["osa"]);
      update({ value: "tyo" });
      expect(chosenIn(root), "followed").toEqual(["tyo"]);
    },
  }),
  entry("value-null", {
    says: "with value={null} no radio is chosen, and a press leaves it so until the app follows",
    fixture: group({ value: "osa", ...hears }),
    assert: async ({ root, update }) => {
      heard.length = 0;
      update({ value: null });
      expect(chosenIn(root), "null").toEqual([]);
      await press(radioOf(root, "tyo"));
      expect([chosenIn(root), heard], "pressed").toEqual([[], ["tyo"]]);
    },
  }),
  entry("value-numbers", {
    says: "a Radio given a number as value asks for the number, and one given text for the text",
    fixture: unbuilt("RadioGroup", { label: "Rooms", defaultValue: 1, ...hears }, [
      unbuilt("Radio", { label: "One", value: 1 }),
      unbuilt("Radio", { label: "Two", value: "2" }),
    ]),
    assert: async ({ root }) => {
      heard.length = 0;
      expect(chosenIn(root), "defaultValue").toEqual(["1"]);
      await press(radioOf(root, "2"));
      await press(radioOf(root, "1"));
      expect(heard, "onChange").toEqual(["2", 1]);
    },
  }),
  entry("name-shared", {
    says: "name is the name of every radio, one of its own wins, and with none the radios share one the library makes",
    fixture: group({ name: "city" }),
    assert: ({ root, update }) => {
      const names = () => radiosIn(root).map(({ name }) => name);
      expect(names(), "given").toEqual(["city", "city", "city"]);
      update({ name: "own" }, 1);
      expect(names(), "its own").toEqual(["own", "city", "city"]);
      update({ name: undefined }, 1);
      update({ name: undefined });
      expect(new Set(names()).size, "one name").toBe(1);
      expect(names()[0], "the library's").not.toBe("");
    },
  }),
  entry("disabled-radios", {
    says: "disabled disables every radio, the chosen one too, and disabled={false} leaves a radio with a disabled of its own disabled",
    fixture: group({ disabled: true, defaultValue: "tyo" }),
    assert: ({ root, update }) => {
      expect(disabledIn(root), "disabled").toEqual(cities);
      update({ disabled: false });
      expect(disabledIn(root), "enabled").toEqual([]);
      update({ disabled: true }, 1);
      expect(disabledIn(root), "its own").toEqual(["tyo"]);
    },
  }),
  entry("disabled-card", {
    says: "disabled reaches no Radio.Card: the group still takes its press",
    fixture: withCard({ disabled: true }),
    assert: async (rendered) => {
      await press(cardIn(rendered));
      expect(cardIn(rendered).getAttribute("aria-checked")).toBe("true");
    },
  }),
  entry("read-only-radios", {
    says: "with readOnly a press calls no onChange of the group and leaves the choice as it was",
    fixture: group({ readOnly: true, defaultValue: "tyo", ...hears }),
    assert: aPressChangesNothing,
  }),
  entry("read-only-radio", {
    says: "a press on a Radio with readOnly calls no onChange and leaves the choice as it was",
    fixture: group({ defaultValue: "tyo", ...hears }, { readOnly: true, ...hears }),
    assert: aPressChangesNothing,
  }),
];

const elementEntries: readonly MemberEntry[] = [
  entry("statics-classes", {
    says: "Radio.Group.classes maps each part, the success message among them, to its stable class",
    fixture: group({ description: "Helps", success: "Fine", required: true }),
    assert: ({ exports, classOf }) => {
      const { RadioGroup } = exports as { RadioGroup: { classes: object } };
      const parts = ["root", "label", "required", "description", "error", "success"];
      expect(RadioGroup.classes).toEqual(
        Object.fromEntries(parts.map((part) => [part, classOf({ part })])),
      );
    },
  }),
  entry("root-others", {
    says: "an attribute the group does not read lands on the root, and id names the element with role radiogroup, the label and the messages",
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
    says: "children render in an element with role radiogroup inside the root",
    fixture: group(),
    assert: ({ root }) => {
      expect(root.contains(itemsIn(root)), "inside the root").toBe(true);
      expect(radiosIn(itemsIn(root)).length, "the children").toBe(cities.length);
    },
  }),
  entry("size-radios", {
    says: "size reaches the label, the messages and the radios",
    fixture: group({ size: "lg", description: "Helps" }),
    assert: ({ root, at }) => {
      expect(
        ["label", "description"].map((part) => at({ part }).getAttribute("data-size")),
        "the parts",
      ).toEqual(["lg", "lg"]);
      expect(computed(radioOf(root, "tyo"), "width"), "a radio").toBe(sizes.lg);
    },
  }),
  entry("label-group", {
    says: "the label is a <div> that names the element with role radiogroup, which the messages describe; with no label it has no aria-labelledby",
    fixture: group({ description: "Helps", error: "Wrong" }),
    assert: ({ root, at, update }) => {
      const items = itemsIn(root);
      expect(at({ part: "label" }).localName, "the label").toBe("div");
      expect(items.getAttribute("aria-labelledby"), "labelled by").toBe(at({ part: "label" }).id);
      expect(items.getAttribute("aria-describedby")?.split(" ").toSorted(), "described by").toEqual(
        [at({ part: "description" }).id, at({ part: "error" }).id].toSorted(),
      );
      update({ label: undefined });
      expect(items.hasAttribute("aria-labelledby"), "no label").toBe(false);
    },
  }),
  entry("invalid-required", {
    says: "an error writes aria-invalid on the element with role radiogroup, required aria-required and readOnly aria-readonly, while withAsterisk alone writes none",
    fixture: group({ withAsterisk: true }),
    assert: ({ root, update }) => {
      const marks = () =>
        ["aria-invalid", "aria-required", "aria-readonly"].map((name) =>
          itemsIn(root).getAttribute(name),
        );
      expect(marks(), "withAsterisk").toEqual([null, null, null]);
      update({ error: true });
      expect(marks(), "an error").toEqual(["true", null, null]);
      update({ error: false, required: true });
      expect(marks(), "required").toEqual([null, "true", null]);
      update({ required: false, readOnly: true });
      expect(marks(), "readOnly").toEqual([null, null, "true"]);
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
      expect(inputOf(root), "the radios").not.toBeNull();
    },
  }),
];

export const groupEntries: readonly MemberEntry[] = [...suite, ...valueEntries, ...elementEntries];
