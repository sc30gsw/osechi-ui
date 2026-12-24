import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, Fixture, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type IdOf, type MemberEntry, memberSuite, named } from "#/spec/system-props.ts";

export const fieldStatuses = { ...layoutStatuses, "static classes": "holds" } as const;

const wrapperParts = ["root", "label", "required", "description", "error"] as const;

type EntryBody = Omit<MemberEntry, "id">;

const holds = { about: "every part", status: "holds" } as const;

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

function successStylesApi(fixtureOf: (props: Props) => Fixture): EntryBody {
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

const messageProps = ["description", "error"] as const;

const { salmon, olive } = testColours;

const marksOf = (element: Element) => [
  computed(element, "color"),
  element.getAttribute("data-size"),
  element.getAttribute("data-given"),
  element.classList.contains("given"),
];

function wrapperPartProps(id: IdOf, fixtureOf: (props: Props) => Fixture): readonly MemberEntry[] {
  const input = (root: HTMLElement) =>
    root.querySelector("input, select, textarea") as HTMLInputElement;
  const given = { c: salmon, size: "lg", "data-given": "given", class: "given" };
  return [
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
        expect(field.getAttribute("aria-labelledby"), "labelled by").toBe("the-label");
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
      says: "labelProps={{ component }} renders the label as that element with no for, over labelElement, and the input is then labelled by it",
      fixture: fixtureOf({ label: "Mail", labelProps: { component: "h2" } }),
      assert: ({ root, at, update }) => {
        const label = () => at({ part: "label" });
        const labelledBy = () => input(root).getAttribute("aria-labelledby");
        expect(label().localName, "the element").toBe("h2");
        expect(label().hasAttribute("for"), "for").toBe(false);
        expect(labelledBy(), "labelled by").toBe(label().id);
        update({ labelElement: "div", labelProps: { component: "label" } });
        expect(label().localName, "over labelElement").toBe("label");
        expect(label().getAttribute("for"), "for a label").toBe(input(root).id);
        expect(labelledBy(), "not labelled by").toBeNull();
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
        expect(field.getAttribute("aria-labelledby"), "labelled by").toBe(`${field.id}-label`);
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

export function fieldPartProps(
  component: "Input" | "InputBase" | "TextInput" | "NativeSelect" | "Textarea",
  id: IdOf,
): readonly MemberEntry[] {
  const field = (props: Props) => unbuilt(component, { "aria-label": "Mail", ...props });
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
      const field = root.querySelector("input, select, textarea");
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
  { ...successStylesApi(wrapper), id: "Input.wrapper-success.styles-api" },
  {
    ...holds,
    id: "Input.wrapper-statics.classes",
    says: "InputWrapper.classes maps each part to its stable class, success among them",
    fixture: wrapper(),
    assert: ({ exports, classOf }) => {
      expect(Reflect.get(Object(exports["InputWrapper"]), "classes"), "static classes").toEqual(
        Object.fromEntries([...wrapperParts, "success"].map((part) => [part, classOf({ part })])),
      );
    },
  },
  {
    ...holds,
    id: "Input.wrapper-success.place",
    says: "the success message renders where inputWrapperOrder places the error, and nowhere when the order leaves the error out, the input then described by no success",
    fixture: wrapper({ label: "Mail", success: "Fine" }),
    assert: ({ root, at, all, update }) => {
      const input = () => root.querySelector("input, select, textarea");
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
      const describedBy = () =>
        root.querySelector("input, select, textarea")?.getAttribute("aria-describedby");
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
        expect(
          root.querySelector("input, select, textarea")?.hasAttribute("aria-describedby"),
          part,
        ).toBe(false);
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
      const describedBy = () =>
        root.querySelector("input, select, textarea")?.getAttribute("aria-describedby");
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
    props: [],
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

const labelEntries: readonly MemberEntry[] = [
  {
    ...holds,
    id: "Input.label-required.asterisk",
    says: "required renders an asterisk hidden from assistive technology after the children, and sets data-required",
    fixture: unbuilt("InputLabel", { required: true }, "Mail"),
    assert: ({ root, at, all, update }) => {
      expect(root.hasAttribute("data-required"), "data-required").toBe(true);
      expect(at({ part: "required" }).textContent, "the asterisk").toBe("*");
      expect(at({ part: "required" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(root.lastElementChild, "after the children").toBe(at({ part: "required" }));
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

const fieldParts = [
  "root",
  "label",
  "required",
  "description",
  "wrapper",
  "input",
  "section",
  "bottomSection",
  "error",
] as const;

const boxed = (child: unknown) => {
  const box = document.createElement("div");
  box.setAttribute("data-container", "");
  box.append(...[child].flat().filter((node): node is Node => node instanceof Node));
  return box;
};

const focusEvents: string[] = [];

let fieldRoot: unknown;

export function fieldEntries(
  component: "TextInput" | "InputBase" | "NativeSelect" | "Textarea",
  id: IdOf,
  control = "input",
): readonly MemberEntry[] {
  const themed = (components: Partial<Record<ComponentName, object>>, props = {}) => ({
    ...unbuilt(component, { label: "Name", ...props }),
    provider: { unbuilt: { theme: { components } } },
  });
  const defaults = (defaultProps: object) => ({ defaultProps });
  const suite = memberSuite({
    component,
    id,
    control,
    reference: { props: [], parts: fieldParts, variables: [], exports: [], polymorphic: false },
    fixture: (props) =>
      unbuilt(component, {
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        leftSection: "L",
        bottomSection: "B",
        ...props,
      }),
    statuses: fieldStatuses,
  }).filter((entry) => entry.id !== id("statics.classes"));
  const entries: readonly MemberEntry[] = [
    ...wrapperPartProps(id, (props) => unbuilt(component, { "aria-label": "Mail", ...props })),
    ...fieldPartProps(component, id),
    {
      ...holds,
      id: id("part-props.root-id"),
      says: "an id in wrapperProps names the input, as an id on Input.Wrapper does, and the root has none",
      fixture: unbuilt(component, { label: "Name", id: "own", wrapperProps: { id: "wrapped" } }),
      assert: ({ root, at }) => {
        expect(at({ part: "input" }).id, "the input").toBe("wrapped");
        expect(at({ part: "label" }).getAttribute("for"), "for").toBe("wrapped");
        expect(root.hasAttribute("id"), "the root").toBe(false);
      },
    },
    {
      ...successStylesApi((props) => unbuilt(component, { label: "Name", ...props })),
      id: id("success.styles-api"),
    },
    {
      ...holds,
      id: id("statics.classes"),
      says: `${component}.classes maps each part to its stable class, success among them`,
      fixture: unbuilt(component, { label: "Name" }),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
          Object.fromEntries([...fieldParts, "success"].map((part) => [part, classOf({ part })])),
        );
      },
    },
    {
      ...holds,
      id: id("field.props"),
      says: "every prop of the Input reaches the Input it renders: the sections and their widths, the loader, disabled, pointer, radius, inputSize and the look of an error and a success",
      fixture: unbuilt(component, {
        label: "Name",
        leftSection: "L",
        leftSectionWidth: 50,
        leftSectionPointerEvents: "all",
        rightSection: "R",
        rightSectionWidth: 40,
        rightSectionPointerEvents: "auto",
        inputSize: "12",
        radius: 3,
        pointer: true,
      }),
      assert: ({ root, at, all, update }) => {
        const input = at({ part: "input" });
        const [left, right] = all({ part: "section" });
        expect(
          [left, right].map((section) => [
            section?.textContent,
            section?.offsetWidth,
            section === undefined ? "" : computed(section, "pointer-events"),
          ]),
          "the sections",
        ).toEqual([
          ["L", 50, "all"],
          ["R", 40, "auto"],
        ]);
        expect(input.getAttribute("size"), "inputSize").toBe("12");
        expect(computed(input, "border-top-left-radius"), "radius").toBe("3px");
        expect(computed(input, "cursor"), "pointer").toBe("pointer");
        update({ loading: true, loadingPosition: "left", loaderProps: { "data-given": "given" } });
        const [loader] = all({ of: "Loader", part: "root" });
        expect(loader?.parentElement, "the loader").toBe(all({ part: "section" })[0]);
        expect(loader?.getAttribute("data-given"), "loaderProps").toBe("given");
        update({ disabled: true });
        expect(input.hasAttribute("disabled"), "disabled").toBe(true);
        update({ error: "Wrong" });
        expect(
          [root, input].map((each) => each.hasAttribute("data-error")),
          "error",
        ).toEqual([true, true]);
        update({ withErrorStyles: false });
        expect(
          [root, input].map((each) => each.hasAttribute("data-error")),
          "withErrorStyles={false} keeps the mark of the root alone",
        ).toEqual([true, false]);
        update({ error: undefined, success: "Fine" });
        expect(input.hasAttribute("data-success"), "success").toBe(true);
        update({ withSuccessStyles: false });
        expect(input.hasAttribute("data-success"), "no success look").toBe(false);
      },
    },
    {
      ...holds,
      id: id("variant.data-given"),
      says: "the root carries data-variant only for a variant it is given, and the input the default one with none",
      fixture: unbuilt(component, { label: "Name" }),
      assert: ({ root, at, update }) => {
        expect(root.hasAttribute("data-variant"), "none on the root").toBe(false);
        expect(at({ part: "input" }).getAttribute("data-variant"), "the input's").toBe("default");
        update({ variant: "filled" });
        for (const part of ["root", "label", "input"]) {
          expect(at({ part }).getAttribute("data-variant"), part).toBe("filled");
        }
      },
    },
    {
      ...holds,
      id: id("root.root-ref"),
      says: "rootRef receives the root of the field",
      fixture: unbuilt(component, {
        label: "Name",
        rootRef: (element: unknown) => (fieldRoot = element),
      }),
      assert: ({ root }) => {
        expect(fieldRoot, "the element rootRef receives").toBe(root);
      },
      decision: "Q97",
    },
    {
      ...holds,
      id: id("with-aria.off"),
      says: "withAria={false} writes no aria attribute on the input, which keeps its id for the label, and stays disabled and required",
      fixture: unbuilt(component, {
        id: "name",
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        disabled: true,
        withAria: false,
      }),
      assert: ({ at }) => {
        const input = at({ part: "input" });
        expect(
          input.getAttributeNames().filter((name) => name.startsWith("aria-")),
          "aria attributes",
        ).toEqual([]);
        expect(input.id, "id").toBe("name");
        expect(at({ part: "label" }).getAttribute("for"), "the label's for").toBe("name");
        expect(input.hasAttribute("disabled"), "disabled").toBe(true);
        expect(input.hasAttribute("required"), "required").toBe(true);
      },
    },
    {
      ...holds,
      id: id("sections.pointer-events-default"),
      says: "a section lets the pointer through to the input when its pointer events prop is not given",
      fixture: unbuilt(component, { label: "Name", leftSection: "L", rightSection: "R" }),
      assert: ({ all }) => {
        expect(
          all({ part: "section" }).map((section) => computed(section, "pointer-events")),
          "pointer-events",
        ).toEqual(["none", "none"]);
      },
    },
    {
      ...holds,
      id: id("direction.input"),
      says: "dir reaches the Input, whose sections and text turn with it, and not the root of the field",
      fixture: unbuilt(component, { label: "Name", leftSection: "L", size: "36px", dir: "rtl" }),
      assert: ({ root, at }) => {
        expect(root.hasAttribute("dir"), "dir on the root").toBe(false);
        expect(at({ part: "wrapper" }).getAttribute("dir"), "dir on the Input").toBe("rtl");
        const section = at({ part: "section" }).getBoundingClientRect();
        expect(section.right, "the left section at the start").toBeCloseTo(
          at({ part: "wrapper" }).getBoundingClientRect().right,
          1,
        );
        expect(computed(at({ part: "input" }), "padding-right"), "the space for it").toBe("36px");
      },
    },
    {
      ...holds,
      id: id("error.live"),
      says: "the error is a polite live region read as a whole",
      fixture: unbuilt(component, { label: "Name", error: "Wrong" }),
      assert: ({ at }) => {
        expect(at({ part: "error" }).getAttribute("aria-live"), "aria-live").toBe("polite");
        expect(at({ part: "error" }).getAttribute("aria-atomic"), "aria-atomic").toBe("true");
      },
      decision: "Q102",
    },
    {
      ...holds,
      id: id("container.input"),
      says: "inputContainer wraps the Input alone",
      fixture: unbuilt(component, { label: "Name", inputContainer: boxed }),
      assert: ({ root, at }) => {
        const box = root.querySelector("[data-container]");
        expect([...(box?.children ?? [])], "in the container").toEqual([at({ part: "wrapper" })]);
      },
    },
    {
      ...holds,
      id: id("events.focus"),
      says: "onFocus and onBlur are called as the input takes and loses focus",
      fixture: unbuilt(component, {
        label: "Name",
        onFocus: () => focusEvents.push("focus"),
        onBlur: () => focusEvents.push("blur"),
      }),
      assert: ({ at }) => {
        focusEvents.length = 0;
        at({ part: "input" }).focus();
        at({ part: "input" }).blur();
        expect(focusEvents, "calls").toEqual(["focus", "blur"]);
      },
    },
    {
      ...holds,
      id: id("accessibility.axe"),
      says: "axe finds no violation in a field with a label, a description and an error",
      fixture: unbuilt(component, { label: "Name", description: "Helps", error: "Wrong" }),
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
    },
    {
      ...holds,
      id: id("theme.input-defaults"),
      says: "a theme's defaultProps for Input reach the field",
      fixture: themed({ Input: defaults({ size: "lg", radius: 3 }) }),
      assert: ({ root, at }) => {
        expect(root.getAttribute("data-size"), "the size on the root").toBe("lg");
        expect(at({ part: "wrapper" }).getAttribute("data-size"), "the Input's size").toBe("lg");
        expect(computed(at({ part: "input" }), "border-top-left-radius"), "radius").toBe("3px");
      },
    },
    {
      ...holds,
      id: id("theme.wrapper-defaults"),
      says: "a theme's defaultProps for InputWrapper reach the field, over the ones for Input",
      fixture: themed({
        InputWrapper: defaults({ withAsterisk: true, size: "xl" }),
        Input: defaults({ size: "lg" }),
      }),
      assert: ({ root, at }) => {
        expect(at({ part: "required" }).textContent, "withAsterisk").toBe("*");
        expect(root.getAttribute("data-size"), "size").toBe("xl");
      },
    },
    {
      ...holds,
      id: id("theme.own-over-family"),
      says: `a theme's defaultProps for ${component} win over the ones for Input and InputWrapper, and the caller's prop wins over all`,
      fixture: themed({
        [component]: defaults({ size: "xs" }),
        InputWrapper: defaults({ size: "xl" }),
        Input: defaults({ size: "lg" }),
      }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), `${component}'s default`).toBe("xs");
        update({ size: "md" });
        expect(root.getAttribute("data-size"), "the caller's").toBe("md");
      },
    },
  ];
  return [...suite, ...entries.map((entry) => named(component, entry))];
}
