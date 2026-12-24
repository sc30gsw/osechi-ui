import { expect } from "vite-plus/test";
import { inputOf, inTheNextTask, sizes } from "#/spec/checkbox-readings.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const cities = ["tyo", "osa", "kyo"];

const group = (props: Props = {}, items: Props = {}): Fixture =>
  unbuilt(
    "CheckboxGroup",
    { label: "Cities", ...props },
    cities.map((value) => unbuilt("Checkbox", { label: value.toUpperCase(), value, ...items })),
  );

const withCard = (props: Props, card: Props = {}): Fixture =>
  unbuilt("CheckboxGroup", { label: "Cities", ...props }, [
    unbuilt("Checkbox", { label: "Tokyo", value: "tyo" }),
    unbuilt("CheckboxCard", { value: "osa", ...card }, "Osaka"),
  ]);

const boxesIn = (root: Element) => [
  ...root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
];

const boxOf = (root: Element, value: string) =>
  boxesIn(root).find((box) => box.value === value) as HTMLInputElement;

const tickedIn = (root: Element) =>
  boxesIn(root)
    .filter((box) => box.checked)
    .map((box) => box.value);

const disabledIn = (root: Element) =>
  boxesIn(root)
    .filter((box) => box.disabled)
    .map((box) => box.value);

const hiddenIn = (root: Element) => root.querySelector('input[type="hidden"]') as HTMLInputElement;

const itemsIn = (root: Element) => root.querySelector('[role="group"]') as HTMLElement;

const cardIn = ({ at }: Pick<Rendered, "at">) => at({ of: "CheckboxCard", part: "root" });

const heard: unknown[] = [];

const hears = { onChange: (value: unknown) => heard.push(value) };

async function press(element: HTMLElement) {
  element.click();
  await inTheNextTask();
}

type Body = Omit<MemberEntry, "id" | "about" | "status">;

const entry = (name: string, body: Body): MemberEntry => ({
  about: "every part",
  status: "holds",
  id: `Checkbox.group.${name}`,
  ...body,
  says: `Checkbox.Group: ${body.says}`,
});

const suite = memberSuite({
  component: "CheckboxGroup",
  id: (area) => `Checkbox.group.${area.replace(".", "-")}`,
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
  ({ id }) => id !== "Checkbox.group.root-others" && id !== "Checkbox.group.statics-classes",
);

const valueEntries: readonly MemberEntry[] = [
  entry("value-own", {
    says: "from defaultValue on, a press adds the box's value at the end or takes it out, and onChange gets the list",
    fixture: group({ defaultValue: ["osa"], ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      expect(tickedIn(root), "defaultValue").toEqual(["osa"]);
      await press(boxOf(root, "tyo"));
      expect(tickedIn(root), "one more").toEqual(["tyo", "osa"]);
      await press(boxOf(root, "osa"));
      expect(tickedIn(root), "one less").toEqual(["tyo"]);
      expect(heard, "onChange").toEqual([["osa", "tyo"], ["tyo"]]);
    },
  }),
  entry("value-held", {
    says: "a press asks onChange for a list, and the boxes and the hidden input show the value the app gives, before and after it follows",
    fixture: group({ value: ["osa"], name: "cities", ...hears }),
    assert: async ({ root, update }) => {
      heard.length = 0;
      const shown = () => [tickedIn(root), hiddenIn(root).value];
      await press(boxOf(root, "tyo"));
      expect(heard, "onChange").toEqual([["osa", "tyo"]]);
      expect(shown(), "not followed").toEqual([["osa"], "osa"]);
      update({ value: ["osa", "tyo"] });
      expect(shown(), "followed").toEqual([["tyo", "osa"], "osa,tyo"]);
    },
  }),
  entry("value-numbers", {
    says: "the value of a Checkbox given a number goes in the list as a number, beside texts",
    fixture: unbuilt("CheckboxGroup", { label: "Rooms", defaultValue: ["all"], ...hears }, [
      unbuilt("Checkbox", { label: "One", value: 1 }),
      unbuilt("Checkbox", { label: "Two", value: "2" }),
    ]),
    assert: async ({ root }) => {
      heard.length = 0;
      await press(boxOf(root, "1"));
      await press(boxOf(root, "2"));
      expect(tickedIn(root), "ticked").toEqual(["1", "2"]);
      await press(boxOf(root, "1"));
      expect(heard, "onChange").toEqual([
        ["all", 1],
        ["all", 1, "2"],
        ["all", "2"],
      ]);
    },
  }),
  entry("max-reached", {
    says: "with maxSelectedValues the boxes that are not ticked are disabled once that many are, and enabled again when one is taken out",
    fixture: group({ maxSelectedValues: 2 }),
    assert: async ({ root }) => {
      expect(disabledIn(root), "none ticked").toEqual([]);
      await press(boxOf(root, "tyo"));
      await press(boxOf(root, "kyo"));
      expect(disabledIn(root), "two ticked").toEqual(["osa"]);
      await press(boxOf(root, "tyo"));
      expect(disabledIn(root), "one ticked").toEqual([]);
    },
  }),
  entry("max-card", {
    says: "a Checkbox.Card in a full group is not disabled: a press leaves the group's value, and calls the card's own onChange",
    fixture: withCard({ maxSelectedValues: 1, defaultValue: ["tyo"], name: "cities" }, hears),
    assert: async (rendered) => {
      heard.length = 0;
      const card = cardIn(rendered);
      expect(card.matches(":disabled"), "disabled").toBe(false);
      await press(card);
      expect(hiddenIn(rendered.root).value, "the group's value").toBe("tyo");
      expect(card.getAttribute("aria-checked"), "the card").toBe("false");
      expect(heard, "the card's onChange").toEqual([true]);
    },
  }),
  entry("disabled-boxes", {
    says: "disabled disables every box, the ticked ones too",
    fixture: group({ disabled: true, defaultValue: ["tyo"] }),
    assert: ({ root, update }) => {
      expect(disabledIn(root), "disabled").toEqual(cities);
      update({ disabled: false });
      expect(disabledIn(root), "enabled").toEqual([]);
    },
  }),
  entry("disabled-card", {
    says: "disabled reaches no Checkbox.Card: the group still takes its press",
    fixture: withCard({ disabled: true, name: "cities" }),
    assert: async (rendered) => {
      await press(cardIn(rendered));
      expect(hiddenIn(rendered.root).value).toBe("osa");
    },
  }),
  entry("read-only-boxes", {
    says: "with readOnly a press calls no onChange of the group and leaves every box as it was",
    fixture: group({ readOnly: true, defaultValue: ["tyo"], ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      await press(boxOf(root, "tyo"));
      await press(boxOf(root, "osa"));
      expect(tickedIn(root), "the boxes").toEqual(["tyo"]);
      expect(heard, "onChange").toEqual([]);
    },
  }),
  entry("read-only-box", {
    says: "a press on a Checkbox with readOnly calls no onChange and leaves it as it was",
    fixture: group({ defaultValue: ["tyo"], ...hears }, { readOnly: true, ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      await press(boxOf(root, "tyo"));
      await press(boxOf(root, "osa"));
      expect(tickedIn(root), "the boxes").toEqual(["tyo"]);
      expect(heard, "onChange").toEqual([]);
    },
  }),
];

const elementEntries: readonly MemberEntry[] = [
  entry("statics-classes", {
    says: "Checkbox.Group.classes maps each part, the success message among them, to its stable class",
    fixture: group({ description: "Helps", success: "Fine", required: true }),
    assert: ({ exports, classOf }) => {
      const { CheckboxGroup } = exports as { CheckboxGroup: { classes: object } };
      const parts = ["root", "label", "required", "description", "error", "success"];
      expect(CheckboxGroup.classes).toEqual(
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
      expect(boxesIn(itemsIn(root)).length, "the children").toBe(cities.length);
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
      await press(boxOf(root, "osa"));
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
    says: "size reaches the label, the messages and the boxes",
    fixture: group({ size: "lg", description: "Helps" }),
    assert: ({ root, at }) => {
      expect(
        ["label", "description"].map((part) => at({ part }).getAttribute("data-size")),
        "the parts",
      ).toEqual(["lg", "lg"]);
      expect(computed(boxOf(root, "tyo"), "width"), "a box").toBe(sizes.lg);
    },
  }),
  entry("label-group", {
    says: "the label is a <div> that names the element with role group, which the messages describe; with no label it has no aria-labelledby",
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
      expect(inputOf(root), "the boxes").not.toBeNull();
    },
  }),
];

export const groupEntries: readonly MemberEntry[] = [...suite, ...valueEntries, ...elementEntries];
