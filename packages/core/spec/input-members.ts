import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type IdOf, type MemberEntry, memberSuite } from "#/spec/system-props.ts";

export const fieldStatuses = { ...layoutStatuses, "static classes": "holds" } as const;

const wrapperParts = ["root", "label", "required", "description", "error"] as const;

type EntryBody = Omit<MemberEntry, "id">;

export const holds = { about: "every part", status: "holds" } as const;

const wrapper = (props: Props = {}, input: Props = {}): Fixture =>
  unbuilt("InputWrapper", props, [unbuilt("Input", { "aria-label": "Mail", ...input })]);

const wrapperSuite = memberSuite({
  component: "InputWrapper",
  id: (area) => `Input.wrapper-${area}`,
  reference: { props: [], parts: wrapperParts, variables: [], exports: [], polymorphic: false },
  fixture: (props) =>
    wrapper({ label: "Mail", description: "Helps", error: "Wrong", required: true, ...props }),
  statuses: fieldStatuses,
}).filter(({ id }) => id !== "Input.wrapper-statics.classes" && id !== "Input.wrapper-root.others");

export function successStylesApi(fixtureOf: (props: Props) => Fixture): EntryBody {
  return {
    ...holds,
    says: "classes, styles and attributes reach the success part",
    fixture: fixtureOf({
      success: "Fine",
      classes: { success: "test-success" },
      styles: { success: { "text-align": "end" } },
      attributes: { success: { title: "Hint" } },
    }),
    assert: ({ at }) => {
      const success = at({ part: "success" });
      expect(success.classList.contains("test-success"), "classes").toBe(true);
      expect(computed(success, "text-align"), "styles").toBe("end");
      expect(success.getAttribute("title"), "attributes").toBe("Hint");
    },
  };
}

const rowsOf = (root: HTMLElement) => {
  const { top } = root.getBoundingClientRect();
  return Array.from(root.children, (child) => {
    const row = child.getBoundingClientRect();
    return { from: row.top - top, height: row.height };
  });
};

export function rowsStayTogether(fixtureOf: (props: Props) => Fixture): EntryBody {
  return {
    ...holds,
    says: "in a row beside a taller one, which stretches the root, the label, the control and the messages keep their places and heights",
    fixture: fixtureOf({ label: "Mail", description: "Helps", error: "Wrong" }),
    assert: ({ root }) => {
      const alone = rowsOf(root);
      root.style.height = "20rem";
      expect(root.getBoundingClientRect().height, "the root").toBe(320);
      expect(rowsOf(root), "the rows").toEqual(alone);
    },
  };
}

const messageProps = ["description", "error"] as const;

const { salmon, olive } = testColours;

const marksOf = (element: Element) => [
  computed(element, "color"),
  element.getAttribute("data-size"),
  element.getAttribute("data-given"),
  element.classList.contains("given"),
];

export function labelIdBesideFor(input: Element): string | null {
  const given = input.getAttribute("aria-labelledby");
  const [label = "", value] = given?.split(" ") ?? [];
  if (value !== `${input.id}-value`) return given;
  const named = document.getElementById(label);
  return named instanceof HTMLLabelElement && named.htmlFor === input.id ? null : label;
}

export function wrapperPartProps(
  id: IdOf,
  fixtureOf: (props: Props) => Fixture,
): readonly MemberEntry[] {
  const input = (root: HTMLElement) =>
    root.querySelector(
      "input, select, textarea, button:not([role='combobox'])",
    ) as HTMLInputElement;
  const given = { c: salmon, size: "lg", "data-given": "given", class: "given" };
  return [
    { ...rowsStayTogether(fixtureOf), id: id("root.stretched") },
    {
      ...holds,
      id: id("part-props.reach"),
      says: "labelProps, descriptionProps, errorProps and successProps give the label and each message its style props, a size of its own, attributes and a class beside the part's own",
      fixture: fixtureOf({
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        size: "xs",
        labelProps: given,
        descriptionProps: given,
        errorProps: given,
      }),
      assert: ({ at, update }) => {
        for (const part of ["label", ...messageProps]) {
          expect(marksOf(at({ part })), part).toEqual([salmon, "lg", "given", true]);
        }
        update({ error: undefined, success: "Fine", successProps: given });
        expect(marksOf(at({ part: "success" })), "success").toEqual([salmon, "lg", "given", true]);
        update({ successProps: { c: olive } });
        expect(marksOf(at({ part: "success" })), "changed").toEqual([olive, "xs", null, false]);
      },
    },
    {
      ...holds,
      id: id("part-props.over-styles-api"),
      says: "what a part's own props give wins over the attributes, the classes and the styles the wrapper gives that part, whose other entries stay",
      fixture: fixtureOf({
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        classes: { label: "listed", description: "listed", error: "listed" },
        ...Object.fromEntries(
          [
            ["attributes", { title: "listed", lang: "en" }],
            ["styles", { color: olive, "text-align": "end" }],
          ].map(([key, value]) => [key, { label: value, description: value, error: value }]),
        ),
        ...Object.fromEntries(
          ["labelProps", "descriptionProps", "errorProps"].map((key) => [
            key,
            { title: "own", class: "given", style: { color: salmon } },
          ]),
        ),
      }),
      assert: ({ at }) => {
        for (const part of ["label", ...messageProps]) {
          const element = at({ part });
          expect(
            [
              element.title,
              element.lang,
              computed(element, "color"),
              computed(element, "text-align"),
              element.classList.contains("listed"),
              element.classList.contains("given"),
            ],
            part,
          ).toEqual(["own", "en", salmon, "end", true, true]);
        }
      },
    },
    {
      ...holds,
      id: id("part-props.wiring"),
      says: "an id given in labelProps, descriptionProps, errorProps or successProps names its part, and the input's aria-labelledby and aria-describedby follow it, while attributes change neither",
      fixture: fixtureOf({
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        labelElement: "div",
        attributes: { label: { id: "listed" }, error: { id: "listed" } },
        labelProps: { id: "the-label" },
        descriptionProps: { id: "the-description" },
      }),
      assert: ({ root, at, update }) => {
        const field = input(root);
        expect(at({ part: "label" }).id, "the label's id").toBe("the-label");
        expect(labelIdBesideFor(field), "labelled by").toBe("the-label");
        expect(at({ part: "error" }).id, "the error's id").toBe(`${field.id}-error`);
        expect(field.getAttribute("aria-describedby"), "described by").toBe(
          `${field.id}-error the-description`,
        );
        update({ errorProps: { id: "the-error" } });
        expect(at({ part: "error" }).id, "the given error id").toBe("the-error");
        expect(field.getAttribute("aria-describedby"), "the error follows").toBe(
          "the-error the-description",
        );
        update({ error: undefined, success: "Fine", successProps: { id: "the-success" } });
        expect(at({ part: "success" }).id, "the given success id").toBe("the-success");
        expect(field.getAttribute("aria-describedby"), "the success follows").toBe(
          "the-success the-description",
        );
      },
    },
    {
      ...holds,
      id: id("part-props.label-wins"),
      says: "labelProps win over what the wrapper gives the label: its for, required, variant and element, and undefined leaves the wrapper's",
      fixture: fixtureOf({
        label: "Mail",
        required: true,
        variant: "filled",
        size: "xs",
        labelProps: { for: undefined, required: undefined, variant: undefined, size: undefined },
      }),
      assert: ({ root, at, all, update }) => {
        const label = () => at({ part: "label" });
        const asterisks = () => all({ part: "required" }).length;
        const marks = () =>
          ["for", "data-variant", "data-size"].map((n) => label().getAttribute(n));
        expect(marks(), "the wrapper's").toEqual([input(root).id, "filled", "xs"]);
        expect(asterisks(), "the wrapper's required").toBe(1);
        update({ labelProps: { for: "other", required: false, variant: "own" } });
        expect(marks(), "given").toEqual(["other", "own", "xs"]);
        expect(asterisks(), "required given").toBe(0);
      },
    },
    {
      ...holds,
      id: id("part-props.label-element"),
      says: "labelProps={{ component }} renders the label as that element with no for, over labelElement, and the input is then labelled by it, and labelProps={{ labelElement }} wins over the wrapper's",
      fixture: fixtureOf({ label: "Mail", labelProps: { component: "h2" } }),
      assert: ({ root, at, update }) => {
        const label = () => at({ part: "label" });
        const labelledBy = () => labelIdBesideFor(input(root));
        expect(label().localName, "the element").toBe("h2");
        expect(label().hasAttribute("for"), "for").toBe(false);
        expect(labelledBy(), "labelled by").toBe(label().id);
        update({ labelElement: "div", labelProps: { component: "label" } });
        expect(label().localName, "over labelElement").toBe("label");
        expect(label().getAttribute("for"), "for a label").toBe(input(root).id);
        expect(labelledBy(), "not labelled by").toBeNull();
        update({ labelElement: "label", labelProps: { labelElement: "div" } });
        expect(label().localName, "labelProps over the wrapper").toBe("div");
        expect(labelledBy(), "labelled by the div").toBe(label().id);
      },
    },
    {
      ...holds,
      id: id("part-props.empty-id"),
      says: "an empty id of the wrapper, or in labelProps, descriptionProps, errorProps or successProps, and an empty for in labelProps count as none, so the input and each part keep the id the wrapper makes and point at each other",
      fixture: fixtureOf({
        id: "",
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        labelElement: "div",
        labelProps: { id: "" },
        descriptionProps: { id: "" },
        errorProps: { id: "" },
        successProps: { id: "" },
      }),
      assert: ({ root, at, update }) => {
        const field = input(root);
        const described = () => field.getAttribute("aria-describedby");
        expect(field.id, "the input's id").not.toBe("");
        expect(at({ part: "label" }).id, "the label's id").toBe(`${field.id}-label`);
        expect(labelIdBesideFor(field), "labelled by").toBe(`${field.id}-label`);
        for (const part of messageProps) {
          expect(at({ part }).id, part).toBe(`${field.id}-${part}`);
        }
        expect(described(), "described by").toBe(`${field.id}-error ${field.id}-description`);
        update({ error: undefined, success: "Fine" });
        expect(at({ part: "success" }).id, "the success's id").toBe(`${field.id}-success`);
        expect(described(), "the success").toBe(`${field.id}-success ${field.id}-description`);
        update({ labelElement: "label", labelProps: { for: "" } });
        expect(at({ part: "label" }).getAttribute("for"), "the label's for").toBe(field.id);
      },
    },
    {
      ...holds,
      id: id("part-props.message-element"),
      says: "component and renderRoot in descriptionProps, errorProps and successProps render that message as another element, which keeps its id, its live region and its place in the input's aria-describedby",
      fixture: fixtureOf({
        description: "Helps",
        error: "Wrong",
        descriptionProps: { component: "div" },
        errorProps: { component: "div" },
      }),
      assert: ({ root, at, update }) => {
        const field = input(root);
        const described = () => field.getAttribute("aria-describedby");
        const names = (...parts: readonly string[]) =>
          parts.map((part) => [at({ part }).localName, at({ part }).id]);
        const { id } = field;
        const description = `${id}-description`;
        expect(names(...messageProps), "component").toEqual([
          ["div", description],
          ["div", `${id}-error`],
        ]);
        expect(at({ part: "error" }).getAttribute("aria-live"), "live").toBe("polite");
        expect(described(), "described by").toBe(`${id}-error ${description}`);
        update({
          error: undefined,
          success: "Fine",
          successProps: { component: "div" },
          descriptionProps: { renderRoot: elementRoot("article") },
        });
        expect(names("description", "success"), "renderRoot").toEqual([
          ["article", description],
          ["div", `${id}-success`],
        ]);
        expect(described(), "still described by").toBe(`${id}-success ${description}`);
      },
    },
    {
      ...holds,
      id: id("part-props.message-variant"),
      says: "the wrapper's variant wins over the one a message's own props give, which shows when the wrapper has none",
      fixture: fixtureOf({
        description: "Helps",
        error: "Wrong",
        variant: "filled",
        descriptionProps: { variant: "own" },
        errorProps: { variant: "own" },
      }),
      assert: ({ at, update }) => {
        const variants = () =>
          messageProps.map((part) => at({ part }).getAttribute("data-variant"));
        expect(variants(), "the wrapper's").toEqual(["filled", "filled"]);
        update({ variant: undefined });
        expect(variants(), "their own").toEqual(["own", "own"]);
      },
    },
  ];
}

const sectionPresses: string[] = [];

const pickerInputNames = [
  "PickerInputBase",
  "DatePickerInput",
  "WeekPickerInput",
  "MonthPickerInput",
  "QuarterPickerInput",
  "YearPickerInput",
] as const;

export type PickerInputName = (typeof pickerInputNames)[number];

export const isPickerInput = (component: string): component is PickerInputName =>
  pickerInputNames.some((name) => name === component);

export function fieldPartProps(
  component:
    | "Autocomplete"
    | "ColorInput"
    | "Cascader"
    | "Input"
    | "InputBase"
    | "JsonInput"
    | "MaskInput"
    | "MultiSelect"
    | "NativeSelect"
    | "NumberInput"
    | "PasswordInput"
    | "PhoneInput"
    | "Select"
    | "TagsInput"
    | "TextInput"
    | "Textarea"
    | "TimeInput"
    | PickerInputName,
  id: IdOf,
): readonly MemberEntry[] {
  const field = (props: Props): Fixture => ({
    component,
    unbuilt: { "aria-label": "Mail", ...props },
  });
  const rooted: Record<string, unknown> = {};
  return [
    {
      ...holds,
      id: id("part-props.sections"),
      says: "leftSectionProps and rightSectionProps give each section its own attributes, handlers, class and style, which join the class and win over the styles of the part",
      fixture: field({
        leftSection: "L",
        rightSection: "R",
        leftSectionPointerEvents: "all",
        classes: { section: "listed" },
        styles: { section: { color: olive, "text-align": "end" } },
        leftSectionProps: {
          title: "left",
          class: "given",
          style: { color: salmon },
          onClick: () => sectionPresses.push("left"),
        },
        rightSectionProps: { "data-given": "given" },
      }),
      assert: ({ all, update }) => {
        const [left, right] = all({ part: "section" }) as [HTMLElement, HTMLElement];
        const looks = (section: HTMLElement) => [
          computed(section, "color"),
          computed(section, "text-align"),
          section.classList.contains("listed"),
          section.classList.contains("given"),
        ];
        expect(looks(left), "the left").toEqual([salmon, "end", true, true]);
        expect(looks(right), "the right").toEqual([olive, "end", true, false]);
        expect([left.title, right.title], "titles").toEqual(["left", ""]);
        expect(right.getAttribute("data-given"), "data-given").toBe("given");
        sectionPresses.length = 0;
        left.click();
        expect(sectionPresses, "the handler").toEqual(["left"]);
        update({ leftSectionProps: { title: "changed", style: "color: green" } });
        expect([left.title, computed(left, "color")], "changed").toEqual([
          "changed",
          "rgb(0, 128, 0)",
        ]);
      },
    },
    {
      ...holds,
      id: id("part-props.sections-order"),
      says: "attributes.section wins over leftSectionProps and rightSectionProps, and neither changes the side a section says it is on",
      fixture: field({
        leftSection: "L",
        rightSection: "R",
        attributes: { section: { title: "listed", "data-position": "middle" } },
        leftSectionProps: { title: "own", lang: "en", "data-position": "middle" },
        rightSectionProps: { title: "own" },
      }),
      assert: ({ all }) => {
        const sections = all({ part: "section" });
        expect(
          sections.map((section) => section.title),
          "titles",
        ).toEqual(["listed", "listed"]);
        expect(sections[0]?.lang, "what attributes leave").toBe("en");
        expect(
          sections.map((section) => section.getAttribute("data-position")),
          "sides",
        ).toEqual(["left", "right"]);
      },
    },
    {
      ...holds,
      id: id("part-props.bottom-section"),
      says: "bottomSectionProps give the bottom section its own attributes, class and style, which join the class and win over the styles of the part, and attributes.bottomSection wins over them",
      fixture: field({
        bottomSection: "B",
        classes: { bottomSection: "listed" },
        styles: { bottomSection: { color: olive, "text-align": "end" } },
        attributes: { bottomSection: { title: "listed" } },
        bottomSectionProps: { title: "own", lang: "en", class: "given", style: { color: salmon } },
      }),
      assert: ({ at }) => {
        const bottom = at({ part: "bottomSection" });
        expect([bottom.title, bottom.lang], "attributes").toEqual(["listed", "en"]);
        expect(
          ["listed", "given"].map((name) => bottom.classList.contains(name)),
          "classes",
        ).toEqual([true, true]);
        expect([computed(bottom, "color"), computed(bottom, "text-align")], "style").toEqual([
          salmon,
          "end",
        ]);
      },
    },
    {
      ...holds,
      id: id("part-props.root"),
      says: "wrapperProps go to the root: its attributes win over attributes.root, its class joins the root's and its style wins over style, and its ref receives the root as rootRef does",
      fixture: field({
        attributes: { root: { title: "listed", lang: "en" } },
        class: "listed",
        style: { color: olive, "text-align": "end" },
        rootRef: (element: unknown) => (rooted["rootRef"] = element),
        wrapperProps: {
          title: "own",
          class: "given",
          style: { color: salmon },
          ref: (element: unknown) => (rooted["ref"] = element),
        },
      }),
      assert: ({ root, at, classOf, update }) => {
        expect([root.title, root.lang], "attributes").toEqual(["own", "en"]);
        expect(
          [classOf({ part: "root" }), "listed", "given"].map((name) =>
            root.classList.contains(name),
          ),
          "classes",
        ).toEqual([true, true, true]);
        expect([computed(root, "color"), computed(root, "text-align")], "style").toEqual([
          salmon,
          "end",
        ]);
        expect(rooted, "refs").toEqual({ rootRef: root, ref: root });
        expect(at({ part: "input" }).title, "not on the input").toBe("");
        update({ wrapperProps: undefined });
        expect([root.title, computed(root, "color")], "taken away").toEqual(["listed", olive]);
      },
    },
  ];
}

const wrapperEntries: readonly MemberEntry[] = [
  ...wrapperPartProps((area) => `Input.wrapper-${area}`, wrapper),
  {
    ...holds,
    id: "Input.wrapper-root.others",
    says: "an attribute the wrapper does not read, such as data-given or title, lands on its root",
    fixture: wrapper({ "data-given": "given", title: "Hint" }),
    assert: ({ root }) => {
      expect([root.getAttribute("data-given"), root.title]).toEqual(["given", "Hint"]);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-id.input",
    says: "id on Input.Wrapper names the input over the Input's own id, the label's for and the messages' ids follow it, and the wrapper's root has no id, with labelElement div too",
    fixture: wrapper({ id: "mail", label: "Mail", description: "Helps" }, { id: "own" }),
    assert: ({ root, at, update }) => {
      const field = root.querySelector("input");
      expect(field?.id, "the input").toBe("mail");
      expect(at({ part: "label" }).getAttribute("for"), "for").toBe("mail");
      expect(field?.getAttribute("aria-describedby"), "described by").toBe("mail-description");
      expect(at({ part: "description" }).id, "the description").toBe("mail-description");
      expect(root.hasAttribute("id"), "the root").toBe(false);
      update({ labelElement: "div" });
      expect(root.hasAttribute("id"), "the root, with a div label").toBe(false);
      update({ id: "post" });
      expect([field?.id, at({ part: "label" }).id], "another id").toEqual(["post", "post-label"]);
      update({ id: undefined });
      expect(field?.id, "with none the Input's own").toBe("own");
    },
  },
  {
    ...holds,
    id: "Input.wrapper-block.children",
    says: "withBlockChildren puts the content, and what inputContainer puts around it, in one block as far from the messages as an Input is, with its own class, style and attributes; without it the wrapper lays out each element of the content itself",
    fixture: unbuilt(
      "InputWrapper",
      {
        label: "Sizes",
        description: "Pick one",
        error: "Pick a size",
        classes: { childrenWrapper: "listed" },
        styles: { childrenWrapper: { color: olive } },
        attributes: { childrenWrapper: { title: "Hint" } },
      },
      [unbuilt("Button", {}, "Small"), unbuilt("Button", {}, "Large")],
    ),
    assert: ({ root, at, all, update }) => {
      const buttons = [...root.querySelectorAll("button")];
      const tops = () => buttons.map((button) => button.getBoundingClientRect().top);
      const gaps = (content: Element) => [
        content.getBoundingClientRect().top -
          at({ part: "description" }).getBoundingClientRect().bottom,
        at({ part: "error" }).getBoundingClientRect().top - content.getBoundingClientRect().bottom,
      ];
      expect(all({ part: "childrenWrapper" }), "without it").toEqual([]);
      expect(tops()[1], "one below the other").toBeGreaterThan(tops()[0]);
      update({ withBlockChildren: true });
      const block = at({ part: "childrenWrapper" });
      expect([...block.children], "the same buttons").toEqual(buttons);
      expect(tops()[1], "side by side").toBe(tops()[0]);
      expect(block.classList.contains("listed"), "classes").toBe(true);
      expect(computed(block, "color"), "styles").toBe(olive);
      expect(block.getAttribute("title"), "attributes").toBe("Hint");
      expect(gaps(block), "the space above and below").toEqual([4, 4]);
      update({ inputContainer: () => "In a frame" });
      expect(block.textContent, "what inputContainer returns").toBe("In a frame");
      update({ inputContainer: undefined, withBlockChildren: false });
      expect(buttons[0].parentElement, "taken away").toBe(root);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-block.width",
    says: "the block of withBlockChildren is never wider than the wrapper, so content that scrolls sideways goes on scrolling",
    fixture: unbuilt("InputWrapper", { label: "Sizes", w: 200, withBlockChildren: true }, [
      unbuilt("Box", { "data-scrolls": true, style: { "overflow-x": "auto" } }, [
        unbuilt("Box", { w: 600 }, "Small"),
      ]),
    ]),
    assert: ({ root, at }) => {
      const scroller = root.querySelector("[data-scrolls]");
      expect(at({ part: "childrenWrapper" }).getBoundingClientRect().width, "the block").toBe(200);
      expect(scroller?.clientWidth, "the content that scrolls").toBe(200);
      expect(scroller?.scrollWidth, "what it holds").toBe(600);
    },
  },
  { ...successStylesApi(wrapper), id: "Input.wrapper-success.styles-api" },
  {
    ...holds,
    id: "Input.wrapper-statics.classes",
    says: "InputWrapper.classes maps each part to its stable class, success and childrenWrapper among them",
    fixture: wrapper(),
    assert: ({ exports, classOf }) => {
      expect(Reflect.get(Object(exports["InputWrapper"]), "classes"), "static classes").toEqual(
        Object.fromEntries(
          [...wrapperParts, "success", "childrenWrapper"].map((part) => [part, classOf({ part })]),
        ),
      );
    },
  },
  {
    ...holds,
    id: "Input.wrapper-success.place",
    says: "the success message renders where inputWrapperOrder places the error, and nowhere when the order leaves the error out, the input then described by no success",
    fixture: wrapper({ label: "Mail", success: "Fine" }),
    assert: ({ root, at, all, update }) => {
      const input = () => root.querySelector("input");
      expect(root.lastElementChild, "after the input").toBe(at({ part: "success" }));
      expect(at({ part: "success" }).textContent, "the message").toBe("Fine");
      expect(input()?.getAttribute("aria-describedby"), "described by it").toBe(
        at({ part: "success" }).id,
      );
      update({ inputWrapperOrder: ["error", "input", "label"] });
      expect(root.firstElementChild, "in the error's place").toBe(at({ part: "success" }));
      update({ inputWrapperOrder: ["label", "input"] });
      expect(all({ part: "success" }), "with no place for the error").toEqual([]);
      expect(input()?.hasAttribute("aria-describedby"), "not described").toBe(false);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-success.under-error",
    says: "an error, error={true} among them, takes the place of the success message, its data-success and its id in aria-describedby",
    fixture: wrapper({ error: "Wrong", success: "Fine" }),
    assert: ({ root, all, at, update }) => {
      const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
      expect(all({ part: "success" }), "no success beside an error").toEqual([]);
      expect(describedBy(), "described by the error alone").toBe(at({ part: "error" }).id);
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      expect(root.hasAttribute("data-success"), "no data-success").toBe(false);
      update({ error: true });
      expect(all({ part: "success" }), "no success beside error={true}").toEqual([]);
      update({ error: undefined });
      expect(at({ part: "success" }).textContent, "the success with no error").toBe("Fine");
      expect(root.hasAttribute("data-error"), "no data-error").toBe(false);
      expect(root.hasAttribute("data-success"), "data-success").toBe(true);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-messages.boolean",
    says: "error={true} and success={true} set data-error and data-success, and render no message and no id in aria-describedby",
    fixture: wrapper({ error: true }),
    assert: ({ root, all, update }) => {
      const nothing = (part: string) => {
        expect(all({ part }), `no ${part} message`).toEqual([]);
        expect(root.querySelector("input")?.hasAttribute("aria-describedby"), part).toBe(false);
      };
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      nothing("error");
      update({ error: undefined, success: true });
      expect(root.hasAttribute("data-success"), "data-success").toBe(true);
      nothing("success");
    },
  },
  {
    ...holds,
    id: "Input.wrapper-described-by.omitted",
    says: "a description or an error that inputWrapperOrder leaves out is not in the input's aria-describedby",
    fixture: wrapper({
      description: "Helps",
      error: "Wrong",
      inputWrapperOrder: ["input", "error"],
    }),
    assert: ({ root, at, update }) => {
      const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
      expect(describedBy(), "no description").toBe(at({ part: "error" }).id);
      update({ inputWrapperOrder: ["description", "input"] });
      expect(describedBy(), "no error").toBe(at({ part: "description" }).id);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-order.default",
    says: "with no inputWrapperOrder the label, the description, the input and the error render in that order",
    fixture: wrapper({ label: "Mail", description: "Helps", error: "Wrong" }),
    assert: ({ root, at }) => {
      expect([...root.children], "the order").toEqual([
        at({ part: "label" }),
        at({ part: "description" }),
        at({ of: "Input", part: "root" }),
        at({ part: "error" }),
      ]);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-variant.members",
    says: "the wrapper's variant and size reach its label, description, error and success as data-variant and data-size",
    fixture: wrapper({
      label: "Mail",
      description: "Helps",
      error: "Wrong",
      variant: "spec",
      size: "lg",
    }),
    assert: ({ at, update }) => {
      const marks = (part: string) =>
        ["data-variant", "data-size"].map((name) => at({ part }).getAttribute(name));
      for (const part of ["label", "description", "error"]) {
        expect(marks(part), part).toEqual(["spec", "lg"]);
      }
      update({ error: undefined, success: "Fine" });
      expect(marks("success"), "success").toEqual(["spec", "lg"]);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-children.input",
    says: "the wrapper renders its children in the input's place",
    fixture: wrapper({ label: "Mail" }),
    assert: ({ root, at }) => {
      expect(at({ of: "Input", part: "root" }).parentElement, "the child's parent").toBe(root);
    },
  },
];

const labelSuite = memberSuite({
  component: "InputLabel",
  id: (area) => `Input.label-${area}`,
  reference: {
    props: ["labelElement"],
    parts: ["root", "required"],
    variables: ["--input-label-size"],
    exports: [],
  },
  fixture: (props) => unbuilt("InputLabel", { required: true, ...props }, "Mail"),
  statuses: fieldStatuses,
});

const pressed = (root: HTMLElement, detail: number) => {
  const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true, detail });
  root.dispatchEvent(press);
  return press.defaultPrevented;
};

let presses = 0;

const themedLabel = (defaultProps: object) =>
  fixture("OsechiProvider", { theme: { components: { InputLabel: { defaultProps } } } }, [
    unbuilt("InputLabel", {}, "Mail"),
  ]);

const labelEntries: readonly MemberEntry[] = [
  {
    ...holds,
    id: "Input.label-required.asterisk",
    says: "required renders an asterisk hidden from assistive technology after the children, in the colour of --input-asterisk-color when it is set, and sets data-required",
    fixture: unbuilt("InputLabel", { required: true }, "Mail"),
    assert: ({ root, at, all, update }) => {
      expect(root.hasAttribute("data-required"), "data-required").toBe(true);
      expect(at({ part: "required" }).textContent, "the asterisk").toBe("*");
      expect(at({ part: "required" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(root.lastElementChild, "after the children").toBe(at({ part: "required" }));
      update({ style: { "--input-asterisk-color": "rgb(1, 2, 3)" } });
      expect(computed(at({ part: "required" }), "color"), "its colour").toBe("rgb(1, 2, 3)");
      update({ required: false });
      expect(root.hasAttribute("data-required"), "no data-required").toBe(false);
      expect(all({ part: "required" }), "no asterisk").toEqual([]);
      expect(root.textContent, "the children").toBe("Mail");
    },
  },
  {
    ...holds,
    id: "Input.label-element.for",
    says: "the root is a label with the for it is given",
    fixture: fixture("InputLabel", { for: "target" }, "Mail"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("label");
      expect(root.getAttribute("for"), "for").toBe("target");
    },
  },
  {
    ...holds,
    id: "Input.label-element.div",
    says: 'component="div" makes the root a div, which takes no for',
    fixture: unbuilt("InputLabel", { component: "div", for: "target" }, "Mail"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("div");
      expect(root.hasAttribute("for"), "no for on a div").toBe(false);
    },
  },
  {
    ...holds,
    id: "Input.label-element.prop",
    says: 'labelElement="div" makes the root a div, which takes no for',
    fixture: unbuilt("InputLabel", { labelElement: "div", for: "target" }, "Mail"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("div");
      expect(root.hasAttribute("for"), "no for on a div").toBe(false);
    },
  },
  {
    ...holds,
    id: "Input.label-element.component-wins",
    says: "component wins over labelElement",
    fixture: unbuilt(
      "InputLabel",
      { component: "label", labelElement: "div", for: "target" },
      "Mail",
    ),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("label");
      expect(root.getAttribute("for"), "for").toBe("target");
    },
  },
  {
    ...holds,
    id: "Input.label-element.theme",
    says: "a theme's labelElement picks the element",
    fixture: themedLabel({ labelElement: "div" }),
    assert: ({ at }) => {
      expect(at({ of: "InputLabel", part: "root" }).localName, "the element").toBe("div");
    },
  },
  {
    ...holds,
    id: "Input.label-element.theme-component",
    says: "a theme's component wins over its labelElement",
    fixture: themedLabel({ component: "h2", labelElement: "div" }),
    assert: ({ at }) => {
      expect(at({ of: "InputLabel", part: "root" }).localName, "the element").toBe("h2");
    },
  },
  {
    ...holds,
    id: "Input.label-events.double-press",
    says: "a second press of the mouse on the label selects no text, one press keeps its default, and onMouseDown is called for both",
    fixture: unbuilt("InputLabel", { onMouseDown: () => (presses += 1) }, "Mail"),
    assert: ({ root }) => {
      presses = 0;
      expect(pressed(root, 1), "one press").toBe(false);
      expect(pressed(root, 2), "a second press").toBe(true);
      expect(presses, "onMouseDown calls").toBe(2);
    },
  },
  {
    ...holds,
    id: "Input.label-size.variable",
    says: "size sets --input-label-size on the root, a step to the scale's font size and a length as it is",
    fixture: unbuilt("InputLabel", { size: "20px" }, "Mail"),
    assert: ({ root, update }) => {
      expect(computed(root, "font-size"), "a length").toBe("20px");
      update({ size: "xs" });
      const small = Number.parseFloat(computed(root, "font-size"));
      update({ size: "xl" });
      expect(Number.parseFloat(computed(root, "font-size")), "a larger step").toBeGreaterThan(
        small,
      );
    },
  },
];

const messages = [
  ["description", "InputDescription", "--input-description-size"],
  ["error", "InputError", "--input-error-size"],
  ["success", "InputSuccess", "--input-success-size"],
] as const satisfies readonly (readonly [string, string, `--${string}`])[];

const messageEntries = messages.flatMap(([area, component, variable]): readonly MemberEntry[] => [
  ...memberSuite({
    component,
    id: (name) => `Input.${area}-${name}`,
    reference: {
      props: [],
      parts: ["root"],
      variables: [variable],
      exports: [],
    } as const satisfies Reference,
    fixture: (props) => unbuilt(component, props, "Text"),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: `Input.${area}-size.variable`,
    says: `size sets ${variable} on the root, 2px under the length or the step's font size, and with no size the root is 2px under the sm step`,
    fixture: unbuilt(component, { size: "20px" }, "Text"),
    assert: ({ root, update }) => {
      expect(computed(root, "font-size"), "a length").toBe("18px");
      update({ size: "sm" });
      const small = computed(root, "font-size");
      update({ size: undefined });
      expect(computed(root, "font-size"), "with no size").toBe(small);
    },
  },
  {
    ...holds,
    id: `Input.${area}-children.text`,
    says: `${component} renders a paragraph around its children`,
    fixture: fixture(component, {}, "Text"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("p");
      expect(root.textContent, "children").toBe("Text");
    },
  },
]);

const errorLive: MemberEntry = {
  ...holds,
  id: "Input.error-live.region",
  says: "the error is a polite live region read as a whole, and an aria-live the consumer gives wins",
  fixture: fixture("InputError", {}, "Wrong"),
  assert: ({ root, update }) => {
    expect(root.getAttribute("aria-live"), "aria-live").toBe("polite");
    expect(root.getAttribute("aria-atomic"), "aria-atomic").toBe("true");
    update({ "aria-live": "assertive" });
    expect(root.getAttribute("aria-live"), "the consumer's").toBe("assertive");
  },
  decision: "Q102",
};

const placeholderEntries: readonly MemberEntry[] = [
  ...memberSuite({
    component: "InputPlaceholder",
    id: (area) => `Input.placeholder-${area}`,
    reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
    fixture: (props) => unbuilt("InputPlaceholder", { error: true, ...props }, "Pick one"),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: "Input.placeholder-error.data",
    says: "the root is a span around the children, with data-error when error is true",
    fixture: fixture("InputPlaceholder", { error: true }, "Pick one"),
    assert: ({ root, update }) => {
      expect(root.localName, "the element").toBe("span");
      expect(root.textContent, "children").toBe("Pick one");
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      update({ error: false });
      expect(root.hasAttribute("data-error"), "error={false}").toBe(false);
    },
  },
];

const clearButtonEntries: readonly MemberEntry[] = [
  ...memberSuite({
    component: "InputClearButton",
    id: (area) => `Input.clear-button-${area}`,
    reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
    fixture: (props) => unbuilt("InputClearButton", { "aria-label": "Clear", ...props }),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: "Input.clear-button.input-size",
    says: "in an Input's section a button with no size takes the Input's, and one with a size keeps it",
    fixture: unbuilt("Input", { "aria-label": "Search", size: "lg" }),
    assert: ({ exports, at, update }) => {
      const clearButton = exports["InputClearButton"] as (props: Props) => unknown;
      const button = (props: Props) => () => clearButton({ "aria-label": "Clear", ...props });
      const size = () => at({ of: "InputClearButton", part: "root" }).getAttribute("data-size");
      update({ rightSection: button({}) });
      expect(size(), "with no size").toBe("lg");
      update({ rightSection: button({ size: "xs" }) });
      expect(size(), "with a size").toBe("xs");
    },
  },
  {
    ...holds,
    id: "Input.clear-button.pointer",
    says: "the button takes the pointer itself, with or without its look, so that it works in a section that lets the pointer through",
    fixture: unbuilt("InputClearButton", { "aria-label": "Clear" }),
    assert: ({ root, update }) => {
      expect(computed(root, "pointer-events"), "pointer-events").toBe("all");
      update({ unstyled: true });
      expect(computed(root, "pointer-events"), "unstyled").toBe("all");
    },
  },
];

export const inputMemberEntries: readonly MemberEntry[] = [
  ...wrapperSuite,
  ...wrapperEntries,
  ...labelSuite,
  ...labelEntries,
  ...messageEntries,
  errorLive,
  ...placeholderEntries,
  ...clearButtonEntries,
];
