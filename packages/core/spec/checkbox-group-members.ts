import { expect } from "vite-plus/test";
import { entryOf, press, sizes } from "#/spec/inline-control-readings.ts";
import { groupOfSeveralEntries } from "#/spec/inline-group-members.ts";
import { unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import type { MemberEntry } from "#/spec/system-props.ts";

const withCard = (props: Props, card: Props = {}): Fixture =>
  unbuilt("CheckboxGroup", { label: "Cities", ...props }, [
    unbuilt("Checkbox", { label: "Tokyo", value: "tyo" }),
    unbuilt("CheckboxCard", { value: "osa", ...card }, "Osaka"),
  ]);

const hiddenIn = (root: Element) => root.querySelector('input[type="hidden"]') as HTMLInputElement;

const cardIn = ({ at }: Pick<Rendered, "at">) => at({ of: "CheckboxCard", part: "root" });

const heard: unknown[] = [];

const hears = { onChange: (value: unknown) => heard.push(value) };

const entry = entryOf("Checkbox", "Group");

export const groupEntries: readonly MemberEntry[] = [
  ...groupOfSeveralEntries({
    component: "Checkbox",
    paintedOf: (input) => input,
    height: sizes.lg,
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
  entry("disabled-card", {
    says: "disabled reaches no Checkbox.Card: the group still takes its press",
    fixture: withCard({ disabled: true, name: "cities" }),
    assert: async (rendered) => {
      await press(cardIn(rendered));
      expect(hiddenIn(rendered.root).value).toBe("osa");
    },
  }),
];
