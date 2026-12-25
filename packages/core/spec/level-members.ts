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

export type GroupName = `${LevelName}Group`;

export type LevelPage = {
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
};

type Level<Name extends LevelName | GroupName> = LevelPage & {
  readonly component: Name;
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

export type MemberNode = (props?: Props) => Node<LevelName | GroupName>;

const pressed: string[] = [];
const handlers = {
  onPrevious: () => pressed.push("onPrevious"),
  onLevelClick: () => pressed.push("onLevelClick"),
  onNext: () => pressed.push("onNext"),
};

export const turnNames = { previous: "Back", next: "On" } as const;
export const headerNames = {
  previousLabel: turnNames.previous,
  nextLabel: turnNames.next,
  levelControlAriaLabel: "Up",
};

type Turn = keyof typeof turnNames;

const kebabCase = (name: string) =>
  name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const titleOf = { previous: "Previous", next: "Next" } as const;

export function readsOf(component: LevelName | GroupName, control: string) {
  const partOf = ({ at }: Look, part: string) => at({ of: component, part });
  const turnsOf = ({ all }: Look) => all({ of: component, part: "calendarHeaderControl" });
  const controlsOf = ({ all }: Look) => all({ of: component, part: control });
  const headerOf = (shown: Look) =>
    [...partOf(shown, "calendarHeader").children].filter((each) => each instanceof HTMLElement);
  return {
    partOf,
    turnsOf,
    controlsOf,
    headerOf,
    labelOf: (shown: Look) => partOf(shown, "calendarHeaderLevel").textContent,
    namesOf: (shown: Look) => headerOf(shown).map(({ ariaLabel }) => ariaLabel),
    disabledTurns: (shown: Look) =>
      turnsOf(shown)
        .filter((turn) => turn.matches(":disabled"))
        .map((turn) => turn.getAttribute("data-direction")),
  };
}

export function specOf(
  level: Level<LevelName | GroupName>,
  own: {
    readonly props: readonly string[];
    readonly entriesOf: (node: MemberNode) => readonly FunctionEntry[];
  },
): FunctionSpec {
  const { component, page, format, labels, dates, table } = level;
  const isTop = component.startsWith("DecadeLevel");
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
      "headerControlsOrder",
      "levelControlAriaLabel",
      ...own.props,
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
  const node: MemberNode = (props = {}) =>
    unbuilt(component, {
      [page]: levelPage,
      ...(table.component === "Month" ? { withWeekNumbers: true } : {}),
      ...props,
    });
  const narrow = (props: Props) => node({ size: 8, ...props });
  const { partOf, turnsOf, controlsOf, headerOf, labelOf, namesOf, disabledTurns } = readsOf(
    component,
    table.control,
  );
  const disabledControls = (shown: Look) =>
    controlsOf(shown).filter((control) => control.matches(":disabled"));
  const pressesOfEach = (shown: Look) =>
    headerOf(shown).map((control) => {
      pressed.length = 0;
      control.click();
      return pressed.join();
    });
  const pressEntry = (prop: keyof typeof handlers, says: string): FunctionEntry => ({
    id: `${component}.${kebabCase(prop)}.reaches`,
    says,
    about: `prop ${prop}`,
    fixture: node(handlers),
    assert: (rendered) => {
      expect(pressesOfEach(rendered)).toEqual([
        "onPrevious",
        isTop ? "" : "onLevelClick",
        "onNext",
      ]);
    },
    status: "holds",
  });
  const turnEntries = (turn: Turn): readonly FunctionEntry[] => {
    const name = turnNames[turn];
    const turnOf = (shown: Look) =>
      turnsOf(shown).find((control) => control.getAttribute("data-direction") === turn);
    return [
      {
        id: `${component}.${turn}-label.reaches`,
        says: `${turn}Label names the ${turn} button`,
        about: `prop ${turn}Label`,
        fixture: node({ [`${turn}Label`]: name }),
        assert: (rendered) => {
          expect(turnOf(rendered)?.ariaLabel).toBe(name);
        },
        status: "holds",
      },
      {
        id: `${component}.${turn}-icon.reaches`,
        says: `${turn}Icon takes the place of the arrow of the ${turn} button`,
        about: `prop ${turn}Icon`,
        fixture: node({ [`${turn}Icon`]: "»" }),
        assert: (rendered) => {
          expect(turnsOf(rendered).map(({ textContent }) => textContent)).toEqual(
            turn === "previous" ? ["»", ""] : ["", "»"],
          );
        },
        status: "holds",
      },
      pressEntry(
        `on${titleOf[turn]}`,
        `a press of the ${turn} button calls on${titleOf[turn]}, and no other control of the header does`,
      ),
    ];
  };
  const labelTag = (shown: Look) => partOf(shown, "calendarHeaderLevel").localName;
  const topLabel: FunctionEntry = {
    id: `${component}.header.level`,
    says: "the label is no button, as there is no level above",
    about: "part calendarHeaderLevel",
    fixture: node(),
    assert: (rendered) => {
      expect(labelTag(rendered)).toBe("div");
    },
    status: "holds",
  };
  const levelLabel: FunctionEntry = {
    id: `${component}.header.level`,
    says: "the label is a button, and no longer one with hasNextLevel={false}",
    about: "prop hasNextLevel",
    fixture: node(),
    assert: (rendered) => {
      expect(labelTag(rendered), "unset").toBe("button");
      rendered.update({ hasNextLevel: false });
      expect(labelTag(rendered), "false").toBe("div");
    },
    status: "holds",
  };
  const ownControl = table.component === "Month" ? "day" : "control";
  const entries: readonly FunctionEntry[] = [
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
      id: `${component}.min-date.table`,
      says: "minDate disables the controls of the table before it",
      about: "prop minDate",
      fixture: node({ minDate: dates.after }),
      assert: (rendered) => {
        expect(disabledControls(rendered)[0], "minDate").toBe(controlsOf(rendered)[0]);
        rendered.update({ minDate: null });
        expect(disabledControls(rendered).length, "none").toBe(0);
      },
      status: "holds",
    },
    {
      id: `${component}.max-date.table`,
      says: "maxDate disables the controls of the table after it",
      about: "prop maxDate",
      fixture: node({ maxDate: dates.before }),
      assert: (rendered) => {
        expect(disabledControls(rendered).at(-1), "maxDate").toBe(controlsOf(rendered).at(-1));
        rendered.update({ maxDate: null });
        expect(disabledControls(rendered).length, "none").toBe(0);
      },
      status: "holds",
    },
    {
      id: `${component}.table-format.reaches`,
      says: `${table.name} writes the names in the table`,
      about: `prop ${table.name}`,
      fixture: node({ [table.name]: () => "named" }),
      assert: (rendered) => {
        expect(partOf(rendered, table.part).textContent).toContain("namednamed");
      },
      status: "holds",
    },
    ...(["previous", "next"] as const).flatMap((turn) => turnEntries(turn)),
    {
      id: `${component}.header-controls-order.reaches`,
      says: "headerControlsOrder is the order of the controls of the header",
      about: "prop headerControlsOrder",
      fixture: node({ ...headerNames, headerControlsOrder: ["next", "previous", "level"] }),
      assert: (rendered) => {
        expect(namesOf(rendered), "given").toEqual(["On", "Back", "Up"]);
        rendered.update({ headerControlsOrder: undefined });
        expect(namesOf(rendered), "unset").toEqual(["Back", "Up", "On"]);
      },
      status: "holds",
    },
    {
      id: `${component}.level-control-aria-label.reaches`,
      says: "levelControlAriaLabel names the label of the header",
      about: "prop levelControlAriaLabel",
      fixture: node({ levelControlAriaLabel: "Up" }),
      assert: (rendered) => {
        expect(partOf(rendered, "calendarHeaderLevel").ariaLabel).toBe("Up");
      },
      status: "holds",
    },
    ...(isTop
      ? []
      : [
          pressEntry(
            "onLevelClick",
            "a press of the label calls onLevelClick, and none of an arrow does",
          ),
        ]),
    isTop ? topLabel : levelLabel,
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
    ...own.entriesOf(node),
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

export function levelSpec(level: Level<LevelName> & { readonly mark: string }): FunctionSpec {
  const { component, mark, table } = level;
  const { namesOf } = readsOf(component, table.control);
  const withTurn =
    (node: MemberNode) =>
    (turn: Turn): FunctionEntry => ({
      id: `${component}.with-${turn}.reaches`,
      says: `with${titleOf[turn]}={false} leaves out the ${turn} button`,
      about: `prop with${titleOf[turn]}`,
      fixture: node({ ...headerNames, [`with${titleOf[turn]}`]: false }),
      assert: (rendered) => {
        const every = [turnNames.previous, "Up", turnNames.next];
        expect(namesOf(rendered), "false").toEqual(
          every.filter((name) => name !== turnNames[turn]),
        );
        rendered.update({ [`with${titleOf[turn]}`]: true });
        expect(namesOf(rendered), "true").toEqual(every);
      },
      status: "holds",
    });
  return specOf(level, {
    props: ["withPrevious", "withNext"],
    entriesOf: (node) => [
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
      ...(["previous", "next"] as const).map(withTurn(node)),
    ],
  });
}

type MonthSetting = {
  readonly prop: string;
  readonly says: string;
  readonly value: unknown;
  readonly month?: () => string;
  readonly read: (shown: MonthReads) => unknown;
  readonly unset: unknown;
  readonly given: unknown;
};

type MonthReads = {
  readonly parts: (part: string) => readonly HTMLElement[];
  readonly texts: (part: string) => readonly (string | null)[];
  readonly daysThat: (selector: string) => readonly number[];
};

const pageOfMonths = { MonthLevel: "month", MonthLevelGroup: "month", Calendar: "date" } as const;

type OfMonths = keyof typeof pageOfMonths;

function monthReadsOf({ all }: Look, component: OfMonths): MonthReads {
  const parts = (part: string) => all({ of: component, part });
  return {
    parts,
    texts: (part) => parts(part).map(({ textContent }) => textContent),
    daysThat: (selector) =>
      parts("day").flatMap((day, index) => (day.matches(selector) ? [index] : [])),
  };
}

const monthSettings = [
  {
    prop: "firstDayOfWeek",
    says: "firstDayOfWeek begins each week of the month",
    value: 0,
    read: ({ texts }) => texts("weekday")[0],
    unset: "Mo",
    given: "Su",
  },
  {
    prop: "weekendDays",
    says: "weekendDays marks the weekend of the month",
    value: [1],
    read: ({ daysThat }) => daysThat("[data-weekend]"),
    unset: [5, 6, 12, 13, 19, 20, 26, 27, 33],
    given: [7, 14, 21, 28],
  },
  {
    prop: "excludeDate",
    says: "excludeDate disables the days it gives true for",
    value: (date: string) => date === "2022-04-01",
    read: ({ daysThat }) => daysThat(":disabled"),
    unset: [],
    given: [4],
  },
  {
    prop: "renderDay",
    says: "renderDay writes each day",
    value: (date: string) => date.slice(5),
    read: ({ texts }) => texts("day")[4],
    unset: "1",
    given: "04-01",
  },
  {
    prop: "hideOutsideDates",
    says: "hideOutsideDates hides the days of the months beside",
    value: true,
    read: ({ daysThat }) => daysThat("[data-hidden]"),
    unset: [],
    given: [0, 1, 2, 3, 34],
  },
  {
    prop: "hideWeekdays",
    says: "hideWeekdays leaves out the names of the weekdays",
    value: true,
    read: ({ texts }) => texts("weekday").length,
    unset: 7,
    given: 0,
  },
  {
    prop: "getDayAriaLabel",
    says: "getDayAriaLabel names each day",
    value: (date: string) => `on ${date}`,
    read: ({ parts }) => parts("day")[4]?.ariaLabel,
    unset: "1 April 2022",
    given: "on 2022-04-01",
  },
  {
    prop: "highlightToday",
    says: "highlightToday paints today",
    value: true,
    month: () => Temporal.Now.plainDateISO().toString(),
    read: ({ daysThat }) => daysThat("[data-today][data-highlight-today]").length,
    unset: 0,
    given: 1,
  },
  {
    prop: "withWeekNumbers",
    says: "withWeekNumbers puts the number of each week before it",
    value: true,
    read: ({ texts }) => texts("weekNumber"),
    unset: [],
    given: ["13", "14", "15", "16", "17"],
  },
  {
    prop: "static",
    says: "static renders each day as a div",
    value: true,
    read: ({ parts }) => parts("day")[0]?.localName,
    unset: "button",
    given: "div",
  },
] satisfies readonly MonthSetting[];

export const monthSettingEntries = (component: OfMonths): readonly FunctionEntry[] =>
  monthSettings.map((setting: MonthSetting) => ({
    id: `${component}.${kebabCase(setting.prop)}.reaches`,
    says: setting.says,
    about: `prop ${setting.prop}`,
    fixture: unbuilt(component, { [pageOfMonths[component]]: levelPage }),
    assert: (rendered) => {
      const read = () => setting.read(monthReadsOf(rendered, component));
      if (setting.month !== undefined) {
        rendered.update({ [pageOfMonths[component]]: setting.month() });
      }
      expect(read(), "unset").toEqual(setting.unset);
      rendered.update({ [setting.prop]: setting.value });
      expect(read(), "given").toEqual(setting.given);
    },
    status: "holds",
  }));
