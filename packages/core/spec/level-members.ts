import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

type LevelName = "MonthLevel" | "YearLevel" | "QuarterLevel" | "DecadeLevel";

type Level = {
  readonly component: LevelName;
  readonly mark: string;
  readonly page: "month" | "year" | "decade";
  readonly format: string;
  readonly labels: {
    readonly plain: string;
    readonly tokens: string;
    readonly called: string;
    readonly japanese: string;
    readonly unreadable: string;
  };
  readonly dates: {
    readonly inside: string;
    readonly before: string;
    readonly after: string;
  };
  readonly table: {
    readonly component: "Month" | "MonthsList" | "QuartersList" | "YearsList";
    readonly part: string;
    readonly cell: string;
    readonly control: string;
    readonly parts: readonly string[];
    readonly props: readonly string[];
    readonly controls: number;
    readonly name: string;
    readonly controlProps: string;
    readonly last: string;
  };
  readonly entries?: readonly FunctionEntry[];
};

type Look = Pick<Rendered, "root" | "at" | "all">;

export const levelPage = "2022-04-11";

const headerParts = [
  "calendarHeader",
  "calendarHeaderControl",
  "calendarHeaderControlIcon",
  "calendarHeaderLevel",
] as const;

const heard: string[] = [];
const hears = (name: string) => () => heard.push(name);

export function levelSpec(level: Level): FunctionSpec {
  const { component, mark, page, format, labels, dates, table } = level;
  const isTop = component === "DecadeLevel";
  const reference = {
    props: [
      page,
      format,
      ...table.props,
      "previousIcon",
      "nextIcon",
      "previousLabel",
      "nextLabel",
      "onPrevious",
      "onNext",
      "previousDisabled",
      "nextDisabled",
      "withPrevious",
      "withNext",
      "headerControlsOrder",
      "levelControlAriaLabel",
      ...(isTop ? [] : ["onLevelClick", "hasNextLevel"]),
      "minDate",
      "maxDate",
      "locale",
      "withCellSpacing",
      "size",
      "fullWidth",
    ],
    parts: ["root", ...headerParts, table.part, ...table.parts],
    variables: [],
    exports: [],
    polymorphic: false,
  } as const satisfies Reference;
  const node = (props: Props = {}): Node<LevelName> =>
    unbuilt(component, {
      [page]: levelPage,
      ...(component === "MonthLevel" ? { withWeekNumbers: true } : {}),
      ...props,
    });
  const narrow = (props: Props) => node({ size: 8, ...props });
  const partOf = ({ at }: Look, part: string) => at({ of: component, part });
  const labelOf = (shown: Look) => partOf(shown, "calendarHeaderLevel").textContent;
  const turnsOf = ({ all }: Look) => all({ of: component, part: "calendarHeaderControl" });
  const disabledTurns = (shown: Look) =>
    turnsOf(shown)
      .filter((turn) => turn.matches(":disabled"))
      .map((turn) => turn.getAttribute("data-direction"));
  const controlsOf = ({ all }: Look) => all({ of: component, part: table.control });
  const ownControl = table.component === "Month" ? "day" : "control";
  const entries: readonly FunctionEntry[] = [
    {
      id: `${component}.root.header-and-table`,
      says: `the root is a div with data-${mark} that holds a CalendarHeader and a ${table.component}`,
      about: "part root",
      fixture: node(),
      assert: ({ root, classOf }) => {
        expect(root.localName, "root tag").toBe("div");
        expect(root.getAttribute(`data-${mark}`), "mark").toBe("");
        expect(
          [...root.children].map(({ localName }) => localName),
          "tags",
        ).toEqual(["div", "table"]);
        const [header, body] = root.children;
        expect(
          header?.classList.contains(classOf({ of: "CalendarHeader", part: "root" })),
          "header",
        ).toBe(true);
        expect(
          body?.classList.contains(classOf({ of: table.component, part: "root" })),
          "table",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      id: `${component}.${page}.shown`,
      says: `${page} is what the header names and the table shows, and another one keeps the elements`,
      about: `prop ${page}`,
      fixture: node(),
      assert: (rendered) => {
        expect(labelOf(rendered), "label").toBe(labels.plain);
        const before = controlsOf(rendered);
        expect(before.length, "controls").toBe(table.controls);
        rendered.update({ [page]: dates.after });
        expect(labelOf(rendered), "label of another").not.toBe(labels.plain);
        const elements = [partOf(rendered, "calendarHeaderLevel"), ...controlsOf(rendered)];
        rendered.update({ [page]: levelPage });
        expect(labelOf(rendered), "label again").toBe(labels.plain);
        expect(
          controlsOf(rendered).every((control) => elements.includes(control)),
          "the same controls",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      id: `${component}.${page}.unreadable`,
      says: `a ${page} that is no date is labelled Invalid Date and calls no ${format}`,
      about: `prop ${page}`,
      fixture: node({ [page]: "no date" }),
      assert: (rendered) => {
        expect(labelOf(rendered), "tokens").toBe(labels.unreadable);
        rendered.update({ [format]: (...given: readonly string[]) => `#${given.join()}` });
        expect(labelOf(rendered), "a function").toBe(labels.unreadable);
      },
      status: "holds",
    },
    {
      id: `${component}.format.label`,
      says: `${format} writes the label of the header from its tokens, or is a function that gives it`,
      about: `prop ${format}`,
      fixture: node({ [format]: "YY/MM" }),
      assert: (rendered) => {
        expect(labelOf(rendered), "tokens").toBe(labels.tokens);
        rendered.update({ [format]: (...given: readonly string[]) => `#${given.join()}` });
        expect(labelOf(rendered), "a function").toBe(labels.called);
      },
      status: "holds",
    },
    {
      id: `${component}.locale.label`,
      says: "the label and the table are in the locale of the DatesProvider, over which locale wins",
      about: "prop locale",
      fixture: fixture("DatesProvider", { settings: { locale: "ru" } }, [
        node({ [format]: "MMMM" }),
      ]),
      assert: (rendered) => {
        expect(labelOf(rendered), "of the provider").toMatch(/^(апрель|январь)/u);
        rendered.update({ locale: "ja" }, 1);
        expect(labelOf(rendered), "its own").toBe(labels.japanese);
        rendered.update({ [table.name]: "MMMM" }, 1);
        expect(partOf(rendered, table.part).textContent, "the table").toMatch(/月/u);
      },
      status: "holds",
    },
    {
      id: `${component}.previous-disabled.min-date`,
      says: `minDate disables the previous button when the ${page} shown holds it or comes before it, and previousDisabled wins both ways`,
      about: "prop previousDisabled",
      fixture: node(),
      assert: (rendered) => {
        expect(disabledTurns(rendered), "no minDate").toEqual([]);
        rendered.update({ minDate: dates.inside });
        expect(disabledTurns(rendered), "inside").toEqual(["previous"]);
        rendered.update({ previousDisabled: false });
        expect(disabledTurns(rendered), "enabled by the app").toEqual([]);
        rendered.update({ minDate: dates.before, previousDisabled: undefined });
        expect(disabledTurns(rendered), "before").toEqual([]);
        rendered.update({ minDate: new Date(`${dates.after}T00:00`) });
        expect(disabledTurns(rendered), "after").toEqual(["previous"]);
        rendered.update({ minDate: null, previousDisabled: true });
        expect(disabledTurns(rendered), "disabled by the app").toEqual(["previous"]);
      },
      status: "holds",
    },
    {
      id: `${component}.next-disabled.max-date`,
      says: `maxDate disables the next button when the ${page} shown holds it or comes after it, and nextDisabled wins both ways`,
      about: "prop nextDisabled",
      fixture: node(),
      assert: (rendered) => {
        rendered.update({ maxDate: dates.inside });
        expect(disabledTurns(rendered), "inside").toEqual(["next"]);
        rendered.update({ nextDisabled: false });
        expect(disabledTurns(rendered), "enabled by the app").toEqual([]);
        rendered.update({ maxDate: dates.after, nextDisabled: undefined });
        expect(disabledTurns(rendered), "after").toEqual([]);
        rendered.update({ maxDate: new Date(`${dates.before}T00:00`) });
        expect(disabledTurns(rendered), "before").toEqual(["next"]);
        rendered.update({ maxDate: null, nextDisabled: true });
        expect(disabledTurns(rendered), "disabled by the app").toEqual(["next"]);
      },
      status: "holds",
    },
    {
      id: `${component}.bounds.table`,
      says: "minDate and maxDate disable the controls of the table outside them",
      about: "prop minDate",
      fixture: node(),
      assert: (rendered) => {
        const disabled = () => controlsOf(rendered).filter((each) => each.matches(":disabled"));
        expect(disabled().length, "no bounds").toBe(0);
        rendered.update({ minDate: dates.after });
        expect(disabled()[0], "minDate").toBe(controlsOf(rendered)[0]);
        rendered.update({ minDate: null, maxDate: dates.before });
        expect(disabled().at(-1), "maxDate").toBe(controlsOf(rendered).at(-1));
      },
      status: "holds",
    },
    {
      id: `${component}.header.settings`,
      says: "the props of the header reach it: names, icons, handlers, order and which controls are shown",
      about: "prop headerControlsOrder",
      fixture: node({
        previousLabel: "Back",
        nextLabel: "On",
        levelControlAriaLabel: "Up",
        previousIcon: "«",
        nextIcon: "»",
        onPrevious: hears("previous"),
        onNext: hears("next"),
        onLevelClick: hears("level"),
        headerControlsOrder: ["next", "previous", "level"],
      }),
      assert: (rendered) => {
        heard.length = 0;
        const header = partOf(rendered, "calendarHeader");
        const shown = () =>
          [...header.children].map((control) => control.getAttribute("aria-label"));
        expect(shown(), "order and names").toEqual(["On", "Back", "Up"]);
        expect(
          turnsOf(rendered).map(({ textContent }) => textContent),
          "icons",
        ).toEqual(["»", "«"]);
        for (const control of header.children) {
          if (control instanceof HTMLElement) control.click();
        }
        expect(heard, "handlers").toEqual(
          isTop ? ["next", "previous"] : ["next", "previous", "level"],
        );
        rendered.update({ withPrevious: false });
        expect(shown(), "withPrevious").toEqual(["On", "Up"]);
        rendered.update({ withPrevious: true, withNext: false });
        expect(shown(), "withNext").toEqual(["Back", "Up"]);
      },
      status: "holds",
    },
    {
      id: `${component}.header.level`,
      says: isTop
        ? "the label is no button, as there is no level above"
        : "the label is a button, and no longer one with hasNextLevel={false}",
      about: "part calendarHeaderLevel",
      fixture: node(),
      assert: (rendered) => {
        const tag = () => partOf(rendered, "calendarHeaderLevel").localName;
        expect(tag(), "unset").toBe(isTop ? "div" : "button");
        if (isTop) return;
        rendered.update({ hasNextLevel: false });
        expect(tag(), "false").toBe("div");
      },
      status: "holds",
    },
    {
      id: `${component}.size.reaches`,
      says: "size is that of the header and of every control of the table, by name or as a length",
      about: "prop size",
      fixture: node(),
      assert: (rendered) => {
        const heights = () => [
          ...new Set(
            [...turnsOf(rendered), ...controlsOf(rendered)].map((each) => computed(each, "height")),
          ),
        ];
        expect(heights(), "no size").toEqual(["36px"]);
        rendered.update({ size: "lg" });
        expect(heights(), "lg").toEqual(["48px"]);
        expect(rendered.root.getAttribute("data-size"), "data-size").toBe("lg");
        rendered.update({ size: 40 });
        expect(heights(), "a number").toEqual(["40px"]);
      },
      status: "holds",
    },
    {
      id: `${component}.full-width.reaches`,
      says: "fullWidth makes the header and the table as wide as the parent",
      about: "prop fullWidth",
      fixture: node({ fullWidth: true }),
      assert: (rendered) => {
        rendered.container.style.width = "700px";
        const widths = () =>
          ["calendarHeader", table.part].map(
            (part) => partOf(rendered, part).getBoundingClientRect().width,
          );
        expect(widths(), "true").toEqual([700, 700]);
        rendered.update({ fullWidth: false });
        expect(Math.max(...widths()), "false").toBeLessThan(400);
      },
      status: "holds",
    },
    {
      id: `${component}.with-cell-spacing.reaches`,
      says: "the cells keep half a pixel around each control, and withCellSpacing={false} takes it off",
      about: "prop withCellSpacing",
      fixture: node(),
      assert: (rendered) => {
        const spacing = () => computed(partOf(rendered, table.cell), "padding-top");
        expect(spacing(), "unset").toBe("0.5px");
        rendered.update({ withCellSpacing: false });
        expect(spacing(), "false").toBe("0px");
      },
      status: "holds",
    },
    {
      id: `${component}.parts.reach`,
      says: "classes, styles and attributes name the parts of the header and of the table, and each has the stable class of this component",
      about: "every part",
      fixture: node({
        classes: { calendarHeaderLevel: "mine-level", [table.control]: "mine-control" },
        styles: { [table.part]: { "outline-color": "rgb(1, 2, 3)" } },
        attributes: { calendarHeaderControl: { "data-mine": "turn" } },
      }),
      assert: (rendered) => {
        const { root, all } = rendered;
        for (const part of reference.parts) {
          expect(all({ of: component, part }).length, part).toBeGreaterThan(0);
        }
        expect(root.querySelector(".mine-level"), "a class of the header").toBe(
          partOf(rendered, "calendarHeaderLevel"),
        );
        expect(root.querySelectorAll(".mine-control").length, "a class of the table").toBe(
          table.controls,
        );
        expect(computed(partOf(rendered, table.part), "outline-color"), "a style").toBe(
          "rgb(1, 2, 3)",
        );
        expect(root.querySelectorAll("[data-mine=turn]").length, "an attribute").toBe(2);
      },
      status: "holds",
    },
    {
      id: `${component}.theme.parts`,
      says: "a theme gives classes to the parts of the header and of the table through this component",
      about: "every part",
      fixture: {
        ...node(),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [component]: {
                  classes: { calendarHeaderLevel: "themed-level", [table.control]: "themed" },
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.querySelectorAll(".themed-level").length, "header").toBe(1);
        expect(root.querySelectorAll(".themed").length, "table").toBe(table.controls);
      },
      status: "holds",
    },
    {
      id: `${component}.theme.table`,
      says: `what a theme gives ${table.component} by default reaches its controls here too, beside what the level is given`,
      about: "every part",
      fixture: {
        ...node({
          classes: { [table.control]: "mine-control" },
          attributes: { [table.control]: { "data-mine": "level" } },
        }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [table.component]: {
                  defaultProps: {
                    unstyled: true,
                    classes: { [ownControl]: "by-default" },
                    attributes: { [ownControl]: { "data-default": "table" } },
                  },
                },
              },
            },
          },
        },
      },
      assert: (rendered) => {
        const reached = rendered.root.querySelectorAll(
          ".by-default.mine-control[data-default=table][data-mine=level]",
        );
        expect(reached.length, "classes and attributes").toBe(table.controls);
        expect(computed(partOf(rendered, table.control), "height"), "unstyled").not.toBe("36px");
        expect(computed(partOf(rendered, "calendarHeaderControl"), "height"), "header").toBe(
          "36px",
        );
        rendered.update({ unstyled: false });
        expect(computed(partOf(rendered, table.control), "height"), "unstyled off").toBe("36px");
      },
      status: "holds",
    },
    {
      id: `${component}.unstyled.reaches`,
      says: "unstyled drops the look of the header and of the table, and keeps the stable classes",
      about: "every part",
      fixture: node({ unstyled: true }),
      assert: (rendered) => {
        for (const part of ["calendarHeaderControl", table.control]) {
          expect(computed(partOf(rendered, part), "height"), part).not.toBe("36px");
        }
        const [arrow] = rendered.root.getElementsByTagName("svg");
        expect(arrow?.getBoundingClientRect().width, "arrow").toBe(16);
        rendered.update({ unstyled: false });
        for (const part of ["calendarHeaderControl", table.control]) {
          expect(computed(partOf(rendered, part), "height"), part).toBe("36px");
        }
      },
      status: "holds",
    },
    {
      id: `${component}.control-props.reaches`,
      says: `${table.controlProps} gives the controls of the table their props`,
      about: `prop ${table.controlProps}`,
      fixture: node({ [table.controlProps]: (date: string) => ({ "data-date": date }) }),
      assert: (rendered) => {
        expect(controlsOf(rendered).at(-1)?.dataset.date).toBe(table.last);
      },
      status: "holds",
    },
    {
      id: `${component}.accessibility.axe`,
      says: "it has no accessibility violation, with a disabled turn too",
      about: "every part",
      fixture: node({ minDate: dates.inside, ...still }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
    ...(level.entries ?? []),
  ];
  return {
    reference,
    entries: [
      ...sharedSuite<Reference>({
        component,
        reference,
        fixture: node,
        statuses: {
          parts: "holds",
          mod: "holds",
          "mod over the component's data attributes": "holds",
          variant: "holds",
          size: "holds",
          vars: "holds",
          attributes: "holds",
          "classes as a function": "holds",
          "styles as a function": "holds",
          "style as a list": "holds",
          "style as a function": "holds",
          renderRoot: "holds",
          "static classes": "holds",
          "static varsResolver": "holds",
          "extend and withProps": "holds",
          "theme defaults": "holds",
          "theme classes": "holds",
          "theme styles": "holds",
        },
      }),
      ...rootPromises<Reference>(component, narrow),
      ...entries,
    ],
  };
}
