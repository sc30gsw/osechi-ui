import { expect } from "vite-plus/test";
import { computed, soon, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { rowsStayTogether } from "#/spec/input-members.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "data",
    "multiple",
    "value",
    "defaultValue",
    "onChange",
    "allowDeselect",
    "maxValues",
    "searchable",
    "searchValue",
    "defaultSearchValue",
    "onSearchChange",
    "searchPlaceholder",
    "filter",
    "nothingFoundMessage",
    "withCheckIcon",
    "checkIconPosition",
    "withAlignedLabels",
    "renderOption",
    "maxHeight",
    "size",
    "disabled",
    "readOnly",
    "name",
    "form",
    "hiddenInputValuesDivider",
    "hiddenInputProps",
    "id",
    "aria-label",
    "label",
    "description",
    "error",
    "success",
    "required",
    "withAsterisk",
    "labelElement",
    "labelProps",
    "descriptionProps",
    "errorProps",
    "successProps",
    "inputContainer",
    "inputWrapperOrder",
    "wrapperProps",
  ],
  parts: [
    "root",
    "label",
    "required",
    "description",
    "error",
    "success",
    "search",
    "options",
    "option",
    "empty",
    "group",
    "groupLabel",
  ],
  variables: ["--listbox-max-height", "--listbox-option-fz", "--listbox-option-padding"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;
type Found = Pick<Rendered, "root">;

const cities = ["Tokyo", "Osaka", "Kyoto"];

const grouped = [
  { group: "East", items: ["Tokyo", { value: "sap", label: "Sapporo", disabled: true }] },
  { group: "West", items: ["Osaka", "Kyoto"] },
];

const heard: unknown[] = [];
const hears =
  (name: string) =>
  (...told: readonly unknown[]) =>
    void heard.push([name, ...told]);

const list = (props: Props = {}): Fixture =>
  unbuilt("Listbox", { label: "City", data: cities, onChange: hears("change"), ...props });

const optionsIn = ({ root }: Found) => [...root.querySelectorAll<HTMLElement>('[role="option"]')];
const labelsIn = (found: Found) => optionsIn(found).map(({ textContent }) => textContent);
const chosenIn = (found: Found) =>
  optionsIn(found)
    .filter((option) => option.getAttribute("aria-selected") === "true")
    .map(({ textContent }) => textContent);
const disabledIn = (found: Found) =>
  optionsIn(found)
    .filter((option) => option.getAttribute("aria-disabled") === "true")
    .map(({ textContent }) => textContent);
const optionIn = (found: Found, label: string) => {
  const option = optionsIn(found).find(({ textContent }) => textContent === label);
  if (option === undefined) throw new Error(`No option reads ${label}.`);
  return option;
};
const boxIn = ({ root }: Found) => root.querySelector('[role="listbox"]') as HTMLElement;
const searchIn = ({ root }: Found) =>
  root.querySelector('input[type="search"]') as HTMLInputElement;
const hiddenIn = ({ root }: Found) =>
  root.querySelector('input[type="hidden"]') as HTMLInputElement;
const focused = () => document.activeElement?.textContent;

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

async function press(found: Found, ...labels: readonly string[]) {
  for (const label of labels) {
    optionIn(found, label).click();
    await nextTask();
  }
}

async function keys(...pressed: readonly (string | KeyboardEventInit)[]) {
  for (const key of pressed) {
    const given = typeof key === "string" ? { key } : key;
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...given }),
    );
    await nextTask();
  }
}

async function write(found: Found, text: string) {
  const field = searchIn(found);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  await nextTask();
}

const entry = <About extends Entry["about"]>(
  about: About,
  name: string,
  says: string,
  fixture: Fixture,
  assert: (rendered: Rendered) => void | Promise<void>,
): Entry => ({
  id: `Listbox.${about.split(" ")[1]?.replace(/^-+/, "")}.${name}` as Entry["id"],
  says,
  about,
  fixture,
  assert: (rendered) => {
    heard.length = 0;
    return assert(rendered);
  },
  status: "holds",
});

const choices: readonly Entry[] = [
  entry(
    "prop data",
    "groups",
    "the options show in the order given, those of a group under its name",
    list({ data: grouped }),
    (found) => {
      expect(labelsIn(found)).toEqual(["Tokyo", "Sapporo", "Osaka", "Kyoto"]);
      expect(disabledIn(found)).toEqual(["Sapporo"]);
      const groups = [...found.root.querySelectorAll('[role="group"]')].map((group) => [
        document.getElementById(group.getAttribute("aria-labelledby") ?? "")?.textContent,
        group.querySelectorAll('[role="option"]').length,
      ]);
      expect(groups).toEqual([
        ["East", 2],
        ["West", 2],
      ]);
    },
  ),
  entry(
    "prop data",
    "disabled-item",
    "a press on a disabled option chooses nothing, and the arrow keys pass over it",
    list({ data: grouped }),
    async (found) => {
      await press(found, "Sapporo");
      expect(heard).toEqual([]);
      optionIn(found, "Tokyo").focus();
      await keys("ArrowDown");
      expect(focused()).toBe("Osaka");
    },
  ),
  entry(
    "prop data",
    "changed",
    "new data shows at once, and a value it lacks is kept",
    list({ defaultValue: "Osaka", name: "city" }),
    (found) => {
      found.update({ data: ["Nara"] });
      expect([labelsIn(found), chosenIn(found)]).toEqual([["Nara"], []]);
      expect(hiddenIn(found).value).toBe("Osaka");
      found.update({ data: cities });
      expect(chosenIn(found)).toEqual(["Osaka"]);
    },
  ),
  entry(
    "prop data",
    "values-of-two-types",
    "a number and the same number as text are two options",
    list({
      data: [
        { value: 1, label: "One" },
        { value: "1", label: "First" },
      ],
    }),
    async (found) => {
      await press(found, "First");
      expect(chosenIn(found)).toEqual(["First"]);
      await press(found, "One");
      expect(chosenIn(found)).toEqual(["One"]);
      expect(heard).toEqual([
        ["change", "1"],
        ["change", 1],
      ]);
    },
  ),
  entry(
    "prop data",
    "typed-key-taken",
    "a text that reads as the key of a number is an option of its own",
    list({
      data: [
        { value: "2", label: "Two" },
        { value: "number:2", label: "Text" },
        { value: 2, label: "Number" },
      ],
    }),
    async (found) => {
      await press(found, "Text");
      expect(chosenIn(found)).toEqual(["Text"]);
      expect(heard).toEqual([["change", "number:2"]]);
    },
  ),
  entry(
    "prop data",
    "empty-group",
    "a group with no option is not shown, and one with an empty name has no heading",
    list({
      data: [
        { group: "East", items: [] },
        { group: "", items: ["Osaka"] },
      ],
    }),
    (found) => {
      const groups = [...found.root.querySelectorAll('[role="group"]')];
      expect(groups.map((group) => group.hasAttribute("aria-labelledby"))).toEqual([false]);
      expect(found.all({ part: "groupLabel" }).length).toBe(0);
    },
  ),
  entry(
    "prop defaultValue",
    "own",
    "from defaultValue on, a press moves the choice and onChange hears its value",
    list({ defaultValue: "Osaka" }),
    async (found) => {
      expect(chosenIn(found)).toEqual(["Osaka"]);
      await press(found, "Kyoto");
      expect(chosenIn(found)).toEqual(["Kyoto"]);
      expect(heard).toEqual([["change", "Kyoto"]]);
    },
  ),
  entry(
    "prop value",
    "held",
    "a press asks onChange, and the options show the value the app gives, null among them",
    list({ value: "Osaka" }),
    async (found) => {
      await press(found, "Tokyo");
      expect(heard).toEqual([["change", "Tokyo"]]);
      expect(chosenIn(found), "not followed").toEqual(["Osaka"]);
      found.update({ value: "Tokyo" });
      expect(chosenIn(found), "followed").toEqual(["Tokyo"]);
      found.update({ value: null });
      expect(chosenIn(found), "null").toEqual([]);
    },
  ),
  entry(
    "prop onChange",
    "multiple",
    "with multiple, onChange hears the list of values, a new one at its end",
    list({ multiple: true, defaultValue: ["Kyoto"] }),
    async (found) => {
      await press(found, "Tokyo", "Kyoto");
      expect(heard).toEqual([
        ["change", ["Kyoto", "Tokyo"]],
        ["change", ["Tokyo"]],
      ]);
    },
  ),
  entry(
    "prop multiple",
    "keys",
    "with multiple, Space and Enter flip an option, Shift with an arrow adds the next one, and Ctrl with A takes all and then none",
    list({ multiple: true }),
    async (found) => {
      expect(boxIn(found).getAttribute("aria-multiselectable")).toBe("true");
      optionIn(found, "Tokyo").focus();
      await keys(" ");
      expect(chosenIn(found)).toEqual(["Tokyo"]);
      await keys({ key: "ArrowDown", shiftKey: true });
      expect(chosenIn(found)).toEqual(["Tokyo", "Osaka"]);
      await keys("Enter");
      expect(chosenIn(found)).toEqual(["Tokyo"]);
      await keys({ key: "a", ctrlKey: true });
      expect(chosenIn(found)).toEqual(cities);
      await keys({ key: "a", ctrlKey: true });
      expect(chosenIn(found)).toEqual([]);
    },
  ),
  entry(
    "part options",
    "keys",
    "the list is one Tab stop: the arrow keys, Home, End and the first letter move the focus and choose nothing, and Enter chooses",
    list({ defaultValue: "Osaka" }),
    async (found) => {
      await soon(() =>
        expect(optionsIn(found).map(({ tabIndex }) => tabIndex)).toEqual([-1, 0, -1]),
      );
      optionIn(found, "Osaka").focus();
      await keys("ArrowDown");
      expect(focused()).toBe("Kyoto");
      await keys("ArrowDown");
      expect(focused(), "around the end").toBe("Tokyo");
      await keys("End");
      expect(focused()).toBe("Kyoto");
      await keys("Home");
      expect(focused()).toBe("Tokyo");
      await keys("k");
      expect(focused(), "by its letter").toBe("Kyoto");
      expect(heard).toEqual([]);
      await keys("Enter");
      expect(heard).toEqual([["change", "Kyoto"]]);
    },
  ),
  entry(
    "prop allowDeselect",
    "off",
    "a press on the chosen option leaves nothing chosen, and changes nothing with allowDeselect off",
    list({ defaultValue: "Osaka", allowDeselect: false }),
    async (found) => {
      await press(found, "Osaka");
      expect([chosenIn(found), heard]).toEqual([["Osaka"], []]);
      found.update({ allowDeselect: true });
      await press(found, "Osaka");
      expect([chosenIn(found), heard]).toEqual([[], [["change", null]]]);
    },
  ),
  entry(
    "prop maxValues",
    "full",
    "once full, the options left are disabled, and a smaller choice frees them",
    list({ multiple: true, maxValues: 2, defaultValue: ["Tokyo"] }),
    async (found) => {
      await press(found, "Kyoto");
      expect(disabledIn(found)).toEqual(["Osaka"]);
      await press(found, "Osaka");
      expect(chosenIn(found)).toEqual(["Tokyo", "Kyoto"]);
      await press(found, "Tokyo");
      expect(disabledIn(found)).toEqual([]);
    },
  ),
  entry(
    "prop maxValues",
    "take-all",
    "Ctrl with A takes no more than maxValues",
    list({ multiple: true, maxValues: 2 }),
    async (found) => {
      optionIn(found, "Tokyo").focus();
      await keys({ key: "a", ctrlKey: true });
      expect(chosenIn(found)).toEqual(["Tokyo", "Osaka"]);
    },
  ),
  entry(
    "prop disabled",
    "still",
    "disabled takes every option out of reach, and the hidden input with them",
    list({ disabled: true, defaultValue: "Osaka", name: "city", searchable: true }),
    async (found) => {
      await press(found, "Tokyo");
      expect([chosenIn(found), heard]).toEqual([["Osaka"], []]);
      expect(disabledIn(found)).toEqual(cities);
      expect(boxIn(found).getAttribute("aria-disabled")).toBe("true");
      expect(optionsIn(found).some(({ tabIndex }) => tabIndex === 0)).toBe(false);
      expect([hiddenIn(found).disabled, searchIn(found).disabled]).toEqual([true, true]);
    },
  ),
  entry(
    "prop readOnly",
    "still",
    "readOnly keeps the choice, while the focus still moves",
    list({ readOnly: true, defaultValue: "Osaka" }),
    async (found) => {
      await press(found, "Tokyo");
      expect([chosenIn(found), heard]).toEqual([["Osaka"], []]);
      expect(boxIn(found).getAttribute("aria-readonly")).toBe("true");
      await keys("End");
      expect(focused()).toBe("Kyoto");
    },
  ),
];

const searches: readonly Entry[] = [
  entry(
    "prop searchable",
    "filters",
    "the text leaves the options whose label has it, whatever its case, with their groups",
    list({ data: grouped, searchable: true }),
    async (found) => {
      await write(found, "KYO");
      expect(labelsIn(found)).toEqual(["Tokyo", "Kyoto"]);
      await write(found, "osa");
      expect(labelsIn(found)).toEqual(["Osaka"]);
      expect(found.root.querySelectorAll('[role="group"]').length).toBe(1);
    },
  ),
  entry(
    "prop searchable",
    "keeps-the-hidden",
    "a chosen option that the text hides stays chosen when another is pressed",
    list({ multiple: true, searchable: true, defaultValue: ["Osaka"] }),
    async (found) => {
      await write(found, "kyo");
      await press(found, "Kyoto");
      expect(heard).toEqual([["change", ["Osaka", "Kyoto"]]]);
      await write(found, "");
      expect(chosenIn(found)).toEqual(["Osaka", "Kyoto"]);
    },
  ),
  entry(
    "prop searchable",
    "to-the-options",
    "ArrowDown and Enter in the search field take the focus to the options, and choose nothing",
    list({ searchable: true }),
    async (found) => {
      await write(found, "kyo");
      await keys("ArrowDown");
      expect(focused()).toBe("Tokyo");
      searchIn(found).focus();
      await keys("Enter");
      expect(focused()).toBe("Tokyo");
      expect(heard).toEqual([]);
    },
  ),
  entry(
    "prop defaultSearchValue",
    "own",
    "the search starts with defaultSearchValue",
    list({ searchable: true, defaultSearchValue: "osa" }),
    (found) => {
      expect([searchIn(found).value, labelsIn(found)]).toEqual(["osa", ["Osaka"]]);
    },
  ),
  entry(
    "prop searchValue",
    "held",
    "the app holds the text of the search",
    list({ searchable: true, searchValue: "osa" }),
    async (found) => {
      await write(found, "kyo");
      await soon(() => expect(searchIn(found).value).toBe("osa"));
      expect(labelsIn(found)).toEqual(["Osaka"]);
      found.update({ searchValue: "kyo" });
      expect(labelsIn(found)).toEqual(["Tokyo", "Kyoto"]);
    },
  ),
  entry(
    "prop onSearchChange",
    "told",
    "onSearchChange hears each text",
    list({ searchable: true, onSearchChange: hears("search") }),
    async (found) => {
      await write(found, "k");
      await write(found, "");
      expect(heard).toEqual([
        ["search", "k"],
        ["search", ""],
      ]);
    },
  ),
  entry(
    "prop searchPlaceholder",
    "name",
    "searchPlaceholder is the placeholder and the name of the search field",
    list({ searchable: true }),
    (found) => {
      const names = () => [searchIn(found).placeholder, searchIn(found).getAttribute("aria-label")];
      expect(names()).toEqual(["Search", "Search"]);
      found.update({ searchPlaceholder: "Find a city" });
      expect(names()).toEqual(["Find a city", "Find a city"]);
    },
  ),
  entry(
    "part search",
    "field",
    "the search field stands above the list and takes no part in the label",
    list({ searchable: true }),
    (found) => {
      const field = found.at({ part: "search" });
      expect(field.compareDocumentPosition(boxIn(found))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(searchIn(found).id).not.toBe(boxIn(found).id);
    },
  ),
  entry(
    "prop filter",
    "own",
    "filter chooses the options from all of them and the text",
    list({
      searchable: true,
      filter: ({ options, search }: { options: readonly { value: string }[]; search: string }) =>
        options.filter(({ value }) => value.startsWith(search)),
    }),
    async (found) => {
      await write(found, "K");
      expect(labelsIn(found)).toEqual(["Kyoto"]);
    },
  ),
  entry(
    "prop filter",
    "gives-a-new-option",
    "an option that filter alone gives is chosen by a press, in place of the one before",
    list({
      searchable: true,
      defaultValue: "Osaka",
      filter: ({ search }: { search: string }) => [{ value: search, label: `Add ${search}` }],
    }),
    async (found) => {
      await write(found, "Nara");
      await press(found, "Add Nara");
      expect(heard).toEqual([["change", "Nara"]]);
    },
  ),
  entry(
    "part search",
    "unstyled",
    "unstyled takes the look of the search field too",
    list({ searchable: true, unstyled: true }),
    (found) => {
      expect(computed(searchIn(found), "box-shadow")).toBe("none");
    },
  ),
  entry(
    "prop nothingFoundMessage",
    "empty",
    "the message shows beside the list while it has no option",
    list({ searchable: true, nothingFoundMessage: "No city" }),
    async (found) => {
      expect(found.all({ part: "empty" }).length).toBe(0);
      await write(found, "x");
      expect(found.at({ part: "empty" }).textContent).toBe("No city");
      expect(boxIn(found).contains(found.at({ part: "empty" }))).toBe(false);
    },
  ),
];

const ticks = (found: Found) => optionsIn(found).map((option) => option.querySelector("svg"));

const looks: readonly Entry[] = [
  entry(
    "prop withCheckIcon",
    "tick",
    "the chosen options have a tick, unless withCheckIcon is off",
    list({ defaultValue: "Osaka" }),
    (found) => {
      expect(ticks(found).map(Boolean)).toEqual([false, true, false]);
      found.update({ withCheckIcon: false });
      expect(ticks(found).some(Boolean)).toBe(false);
    },
  ),
  entry(
    "prop checkIconPosition",
    "side",
    "the tick is before the label, and after it with right",
    list({ defaultValue: "Osaka" }),
    (found) => {
      const comesFirst = () => optionIn(found, "Osaka").firstElementChild?.localName === "svg";
      expect(comesFirst()).toBe(true);
      found.update({ checkIconPosition: "right" });
      expect(comesFirst()).toBe(false);
    },
  ),
  entry(
    "prop withAlignedLabels",
    "aligned",
    "the labels line up, unless withAlignedLabels is off",
    list({ defaultValue: "Osaka" }),
    (found) => {
      const lefts = () =>
        new Set(
          optionsIn(found).map((option) =>
            Math.round(
              [...option.children]
                .find(({ textContent }) => textContent !== "")
                ?.getBoundingClientRect().left ?? 0,
            ),
          ),
        ).size;
      expect(lefts()).toBe(1);
      found.update({ withAlignedLabels: false });
      expect(lefts()).toBe(2);
    },
  ),
  entry(
    "prop renderOption",
    "own",
    "renderOption draws the option, told whether it is chosen and disabled",
    list({
      data: grouped,
      defaultValue: "Osaka",
      renderOption: ({
        option,
        checked,
      }: {
        option: { label: string; disabled?: boolean };
        checked: boolean;
      }) => `${option.label} ${checked} ${option.disabled}`,
    }),
    (found) => {
      expect(labelsIn(found)).toEqual([
        "Tokyo false false",
        "Sapporo false true",
        "Osaka true false",
        "Kyoto false false",
      ]);
    },
  ),
  entry(
    "prop renderOption",
    "kept",
    "a choice draws again only the options it changes",
    list({
      defaultValue: "Osaka",
      renderOption: ({ option }: { option: { label: string } }) => {
        const drawn = document.createElement("b");
        drawn.textContent = option.label;
        return drawn;
      },
    }),
    async (found) => {
      const drawn = optionIn(found, "Kyoto").firstElementChild;
      await press(found, "Tokyo");
      expect(optionIn(found, "Kyoto").firstElementChild).toBe(drawn);
    },
  ),
  entry(
    "prop maxHeight",
    "scrolls",
    "past maxHeight the options scroll, and the chosen one starts in view",
    list({
      data: Array.from({ length: 30 }, (_, at) => `City ${at}`),
      defaultValue: "City 25",
      maxHeight: 120,
    }),
    async (found) => {
      const box = boxIn(found);
      expect(box.offsetHeight).toBe(120);
      await soon(() => {
        const option = optionIn(found, "City 25").getBoundingClientRect();
        expect(option.bottom).toBeLessThanOrEqual(box.getBoundingClientRect().bottom + 1);
      });
    },
  ),
  entry(
    "prop size",
    "parts",
    "size reaches the label, the search field and the options",
    list({ size: "lg", searchable: true }),
    (found) => {
      expect(found.at({ part: "label" }).getAttribute("data-size")).toBe("lg");
      expect(computed(optionIn(found, "Tokyo"), "font-size")).toBe("18px");
      expect(computed(optionIn(found, "Tokyo"), "padding-left")).toBe("16px");
      expect(searchIn(found).offsetHeight).toBeGreaterThan(40);
    },
  ),
  ...(
    [
      ["max-height", "options", "max-height", "77px"],
      ["option-fz", "option", "font-size", "21px"],
      ["option-padding", "option", "padding-top", "13px"],
    ] as const
  ).map(([name, part, property, value]) =>
    entry(
      `variable --listbox-${name}`,
      name,
      `--listbox-${name} is the ${property} of the ${part}`,
      list({ vars: () => ({ root: { [`--listbox-${name}`]: value } }) }),
      ({ all }) => {
        expect(computed(all({ part })[0] as HTMLElement, property)).toBe(value);
      },
    ),
  ),
];

const forms: readonly Entry[] = [
  entry(
    "prop name",
    "sent",
    "a form sends the value under name, and empty text for none",
    list({ name: "city" }),
    async (found) => {
      expect([hiddenIn(found).name, hiddenIn(found).value]).toEqual(["city", ""]);
      await press(found, "Kyoto");
      expect(hiddenIn(found).value).toBe("Kyoto");
    },
  ),
  entry(
    "prop hiddenInputValuesDivider",
    "multiple",
    "with multiple a form sends the values with the divider between them",
    list({ multiple: true, name: "city", defaultValue: ["Kyoto", "Tokyo"] }),
    (found) => {
      expect(hiddenIn(found).value).toBe("Kyoto,Tokyo");
      found.update({ hiddenInputValuesDivider: ";" });
      expect(hiddenIn(found).value).toBe("Kyoto;Tokyo");
    },
  ),
  entry(
    "prop form",
    "outside",
    "form names the form that sends the value",
    list({ form: "trip" }),
    (found) => {
      expect(hiddenIn(found).getAttribute("form")).toBe("trip");
    },
  ),
  entry(
    "prop hiddenInputProps",
    "given",
    "hiddenInputProps go on the hidden input",
    list({ hiddenInputProps: { "data-given": "given" } }),
    (found) => {
      expect(hiddenIn(found).getAttribute("data-given")).toBe("given");
    },
  ),
];

const field: readonly Entry[] = [
  entry(
    "prop label",
    "names",
    "the label is a <div> that names the list, which the messages describe",
    list({ description: "Helps", error: "Wrong" }),
    (found) => {
      const label = found.at({ part: "label" });
      expect(label.localName).toBe("div");
      expect(boxIn(found).getAttribute("aria-labelledby")).toBe(label.id);
      found.update({ label: undefined, "aria-label": "City" });
      expect(boxIn(found).hasAttribute("aria-labelledby")).toBe(false);
    },
  ),
  entry(
    "prop aria-label",
    "names",
    "aria-label names the list and not the root",
    list({ label: undefined, "aria-label": "City" }),
    (found) => {
      expect(boxIn(found).getAttribute("aria-label")).toBe("City");
      expect(found.root.hasAttribute("aria-label")).toBe(false);
    },
  ),
  entry(
    "prop id",
    "list",
    "id names the list, and the ids of the label and the messages follow it",
    list({ id: "city", description: "Helps", error: "Wrong" }),
    (found) => {
      expect([found.root.id, boxIn(found).id]).toEqual(["", "city"]);
      expect(["label", "description", "error"].map((part) => found.at({ part }).id)).toEqual([
        "city-label",
        "city-description",
        "city-error",
      ]);
    },
  ),
  entry(
    "prop description",
    "describes",
    "the description describes the list",
    list({ description: "Helps" }),
    (found) => {
      expect(boxIn(found).getAttribute("aria-describedby")).toBe(
        found.at({ part: "description" }).id,
      );
    },
  ),
  entry(
    "prop error",
    "invalid",
    "an error shows under the list, describes it and marks it invalid",
    list({ error: "Wrong", success: "Fine" }),
    (found) => {
      expect(found.at({ part: "error" }).textContent).toBe("Wrong");
      expect(found.all({ part: "success" }).length).toBe(0);
      expect(boxIn(found).getAttribute("aria-invalid")).toBe("true");
      expect(boxIn(found).getAttribute("aria-describedby")).toBe(found.at({ part: "error" }).id);
    },
  ),
  entry(
    "prop success",
    "message",
    "success shows its message and describes the list",
    list({ success: "Fine" }),
    (found) => {
      expect(found.at({ part: "success" }).textContent).toBe("Fine");
      expect(boxIn(found).hasAttribute("aria-invalid")).toBe(false);
    },
  ),
  entry(
    "prop required",
    "marks",
    "required writes aria-required and the asterisk, and withAsterisk the asterisk alone",
    list({ withAsterisk: true }),
    (found) => {
      const marks = () => [
        boxIn(found).getAttribute("aria-required"),
        found.all({ part: "required" }).length,
      ];
      expect(marks()).toEqual([null, 1]);
      found.update({ withAsterisk: undefined });
      expect(marks()).toEqual([null, 0]);
      found.update({ required: true });
      expect(marks()).toEqual(["true", 1]);
    },
  ),
  entry(
    "prop withAsterisk",
    "off",
    "withAsterisk={false} hides the asterisk of required",
    list({ required: true, withAsterisk: false }),
    (found) => {
      expect(found.all({ part: "required" }).length).toBe(0);
    },
  ),
  entry(
    "prop labelElement",
    "label",
    "labelElement is the element of the label",
    list({ labelElement: "label" }),
    (found) => {
      expect(found.at({ part: "label" }).localName).toBe("label");
    },
  ),
  ...(
    [
      ["labelProps", "label"],
      ["descriptionProps", "description"],
      ["errorProps", "error"],
    ] as const
  ).map(([prop, part]) =>
    entry(
      `prop ${prop}`,
      "given",
      `${prop} go on the ${part}`,
      list({ description: "Helps", error: "Wrong", [prop]: { "data-given": "given" } }),
      (found) => {
        expect(found.at({ part }).getAttribute("data-given")).toBe("given");
      },
    ),
  ),
  entry(
    "prop successProps",
    "given",
    "successProps go on the success message",
    list({ success: "Fine", successProps: { "data-given": "given" } }),
    (found) => {
      expect(found.at({ part: "success" }).getAttribute("data-given")).toBe("given");
    },
  ),
  entry(
    "prop inputContainer",
    "around",
    "inputContainer wraps the search field and the list",
    list({
      searchable: true,
      inputContainer: (children: readonly Node[]) => {
        const box = document.createElement("section");
        box.append(...[children].flat(9).filter((child) => child instanceof Node));
        return box;
      },
    }),
    (found) => {
      const box = found.root.querySelector("section");
      expect([box?.contains(boxIn(found)), box?.contains(searchIn(found))]).toEqual([true, true]);
    },
  ),
  entry(
    "prop inputWrapperOrder",
    "order",
    "inputWrapperOrder orders the label, the list and the messages",
    list({ description: "Helps", inputWrapperOrder: ["input", "description", "label"] }),
    (found) => {
      const tops = [
        boxIn(found),
        found.at({ part: "description" }),
        found.at({ part: "label" }),
      ].map((element) => element.getBoundingClientRect().top);
      expect(tops).toEqual(tops.toSorted((one, other) => one - other));
    },
  ),
  entry(
    "prop wrapperProps",
    "root",
    "wrapperProps go on the root, under what the component itself is given",
    list({ title: "own", wrapperProps: { title: "wrapper", lang: "en" } }),
    ({ root }) => {
      expect([root.title, root.lang]).toEqual(["own", "en"]);
    },
  ),
  entry(
    "part root",
    "stretched",
    rowsStayTogether(list).says,
    rowsStayTogether(list).fixture,
    (found) => rowsStayTogether(list).assert(found),
  ),
  entry(
    "part option",
    "axe",
    "the list has no accessibility violation in any of its states",
    list({ searchable: true, name: "city" }),
    async ({ axe, update }) => {
      const states: readonly Props[] = [
        {},
        { data: grouped },
        { multiple: true, value: ["Osaka"] },
        { multiple: false, value: "Osaka", description: "Helps", error: "Wrong" },
        { disabled: true },
        { disabled: false, readOnly: true },
        { data: [], nothingFoundMessage: "No city" },
      ];
      for (const state of states) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  ),
  entry(
    "part empty",
    "styled",
    "classes and attributes reach the success message and the message of an empty list",
    list({
      data: [],
      nothingFoundMessage: "No city",
      success: "Fine",
      classes: { empty: "given", success: "given" },
      attributes: { empty: { "data-given": "" }, success: { "data-given": "" } },
    }),
    ({ at }) => {
      for (const part of ["empty", "success"]) {
        expect(at({ part }).matches(".given[data-given]"), part).toBe(true);
      }
    },
  ),
  entry(
    "part group",
    "styled",
    "classes and styles reach the group and its name",
    list({
      data: grouped,
      classes: { group: "a-group" },
      styles: { groupLabel: { color: testColours.salmon } },
    }),
    ({ all }) => {
      expect(all({ part: "group" }).every((group) => group.matches(".a-group"))).toBe(true);
      expect(computed(all({ part: "groupLabel" })[0] as HTMLElement, "color")).toBe(
        testColours.salmon,
      );
    },
  ),
];

export const listboxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Listbox",
      reference,
      partsElsewhere: ["success", "empty"],
      fixture: (props) =>
        list({
          data: [{ group: "Japan", items: cities }],
          description: "Helps",
          error: "Wrong",
          required: true,
          searchable: true,
          ...props,
        }),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...choices,
    ...searches,
    ...looks,
    ...forms,
    ...field,
  ],
};
