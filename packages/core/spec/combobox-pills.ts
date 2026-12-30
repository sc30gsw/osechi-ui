import { expect } from "vite-plus/test";
import { cities, fieldOf, optionField, pillsOf } from "#/spec/combobox-option-field.ts";
import { key, soon } from "#/spec/combobox-reference.ts";
import type { Rendered } from "#/spec/format.ts";
import type { IdOf, MemberEntry } from "#/spec/system-props.ts";

export type FieldOfPills = "MultiSelect" | "TagsInput";

type Entry = MemberEntry<
  | "part inputField"
  | "part pillsList"
  | "prop hiddenInputProps"
  | "prop hiddenInputValuesDivider"
  | "prop maxDisplayedValues"
  | "prop maxDisplayedValuesContent"
  | "prop renderPill"
  | "prop required"
  | "prop withPillsReorder"
  | "prop wrapPills"
>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

export const pillPropsAndParts = {
  props: [
    "maxDisplayedValues",
    "maxDisplayedValuesContent",
    "wrapPills",
    "withPillsReorder",
    "renderPill",
    "hiddenInputProps",
    "hiddenInputValuesDivider",
  ],
  parts: ["pillsList", "pill", "inputField"],
} as const;

export const hiddenOf = ({ container }: Pick<Rendered, "container">) => {
  const input = container.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (input === null) throw new Error("The field holds no hidden input.");
  return input;
};

export const removeButtonsOf = ({ all }: Pick<Rendered, "all">) =>
  all({ of: "Pill", part: "remove" });

export function pillAt({ all }: Pick<Rendered, "all">, place: number): HTMLElement {
  const pill = all({ part: "pill" })[place];
  if (pill === undefined) throw new Error(`There is no pill ${place}.`);
  return pill;
}

export function pillEntries(component: FieldOfPills, id: IdOf): readonly Entry[] {
  const { field } = optionField(component);
  return [
    holds({
      id: id("pill.displayed"),
      says: "at most maxDisplayedValues pills are shown, and one more stands for the rest",
      about: "prop maxDisplayedValues",
      fixture: field({ defaultValue: cities, maxDisplayedValues: 1 }),
      assert: (rendered) => {
        expect(pillsOf(rendered), "one").toEqual(["Tokyo", "+2 more"]);
        rendered.update({ maxDisplayedValues: 3 });
        expect(pillsOf(rendered), "all").toEqual(cities);
      },
    }),
    holds({
      id: id("pill.rest"),
      says: "maxDisplayedValuesContent is what the pill of the rest shows, or a function given their number",
      about: "prop maxDisplayedValuesContent",
      fixture: field({
        defaultValue: cities,
        maxDisplayedValues: 1,
        maxDisplayedValuesContent: "and others",
      }),
      assert: (rendered) => {
        expect(pillsOf(rendered), "a text").toEqual(["Tokyo", "and others"]);
        rendered.update({ maxDisplayedValuesContent: (hidden: number) => `${hidden} others` });
        expect(pillsOf(rendered), "a function").toEqual(["Tokyo", "2 others"]);
      },
    }),
    holds({
      id: id("pill.wrap"),
      says: "the pills go on to the next line, and stay on one with wrapPills={false}",
      about: "prop wrapPills",
      fixture: field({ defaultValue: cities, w: 160 }),
      assert: (rendered) => {
        const height = () => rendered.at({ part: "input" }).offsetHeight;
        const wrapped = height();
        rendered.update({ wrapPills: false });
        expect(height()).toBeLessThan(wrapped);
      },
    }),
    holds({
      id: id("pill.rendered"),
      says: "renderPill is given the option, the value, whether the field is disabled and onRemove, and takes the place of the Pill",
      about: "prop renderPill",
      fixture: field({
        defaultValue: ["Tokyo", "Osaka"],
        renderPill: (given: {
          option: { label: string };
          value: string;
          disabled: boolean;
          onRemove: () => void;
        }) => {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.dataset["given"] = "";
          pill.textContent = `${given.option.label} ${given.value} ${given.disabled}`;
          pill.addEventListener("click", given.onRemove);
          return pill;
        },
      }),
      assert: async (rendered) => {
        const given = () => [...rendered.root.querySelectorAll<HTMLElement>("[data-given]")];
        expect(
          given().map((pill) => pill.textContent),
          "what it is given",
        ).toEqual(["Tokyo Tokyo false", "Osaka Osaka false"]);
        expect(pillsOf(rendered), "no Pill").toEqual([]);
        given()[0]?.click();
        await soon(() => expect(given(), "onRemove").toHaveLength(1));
      },
    }),
    holds({
      id: id("pill.reorder"),
      says: "withPillsReorder makes the pills draggable, and Alt with an arrow key moves one",
      about: "prop withPillsReorder",
      fixture: field({ defaultValue: cities }),
      assert: async (rendered) => {
        expect(pillAt(rendered, 0).draggable, "without").toBe(false);
        rendered.update({ withPillsReorder: true });
        expect(pillAt(rendered, 0).draggable, "with").toBe(true);
        key(pillAt(rendered, 0), "ArrowRight", { altKey: true });
        await soon(() => expect(pillsOf(rendered)).toEqual(["Osaka", "Tokyo", "Kyoto"]));
      },
    }),
    holds({
      id: id("pill.list"),
      says: "the pills and the field are in the list of pills, in the box",
      about: "part pillsList",
      fixture: field({ defaultValue: ["Tokyo"] }),
      assert: (rendered) => {
        const list = rendered.at({ part: "pillsList" });
        expect(rendered.at({ part: "input" }).contains(list), "in the box").toBe(true);
        expect(list.contains(pillAt(rendered, 0)), "the pill").toBe(true);
        expect(list.contains(rendered.at({ part: "inputField" })), "the field").toBe(true);
      },
    }),
    holds({
      id: id("parts.pills"),
      says: "classes, styles and attributes reach the list of pills, each pill and the field in it",
      about: "part inputField",
      fixture: field({
        searchable: true,
        defaultValue: ["Tokyo"],
        classes: { pill: "given" },
        styles: { pillsList: { "row-gap": "9px" } },
        attributes: { inputField: { "data-given": "given" } },
      }),
      assert: (rendered) => {
        expect(pillAt(rendered, 0).classList.contains("given"), "classes").toBe(true);
        expect(rendered.at({ part: "pillsList" }).style.rowGap, "styles").toBe("9px");
        expect(fieldOf(rendered).dataset["given"], "attributes").toBe("given");
      },
    }),
    holds({
      id: id("value.divider"),
      says: "hiddenInputValuesDivider is the text between the values that a form sends",
      about: "prop hiddenInputValuesDivider",
      fixture: field({ defaultValue: ["Tokyo", "Osaka"], hiddenInputValuesDivider: "|" }),
      assert: (rendered) => {
        expect(hiddenOf(rendered).value).toBe("Tokyo|Osaka");
      },
    }),
    holds({
      id: id("value.hidden-input"),
      says: "hiddenInputProps reach the hidden input, whose disabled follows the field's",
      about: "prop hiddenInputProps",
      fixture: field({ hiddenInputProps: { "data-given": "given" }, disabled: true }),
      assert: (rendered) => {
        expect(hiddenOf(rendered).dataset["given"], "a prop").toBe("given");
        expect(hiddenOf(rendered).disabled, "disabled").toBe(true);
      },
    }),
    holds({
      id: id("value.required"),
      says: "required holds for the field only while no value is chosen",
      about: "prop required",
      fixture: field({ required: true }),
      assert: async (rendered) => {
        expect(fieldOf(rendered).required, "with none").toBe(true);
        rendered.update({ value: ["Tokyo"] });
        await soon(() => expect(fieldOf(rendered).required, "with one").toBe(false));
      },
    }),
  ];
}
