import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionSpec, Node, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["size", "locale", "firstDayOfWeek", "weekdayFormat", "cellComponent", "withWeekNumbers"],
  parts: ["root", "weekday"],
  variables: ["--wr-fz", "--wr-spacing"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const english = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const russian = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

const sizes = {
  xs: ["10px", "6px"],
  sm: ["12px", "8px"],
  md: ["14px", "10px"],
  lg: ["16px", "12px"],
  xl: ["18px", "14px"],
} as const;

const row = (props: PropsOf<"WeekdaysRow"> = {}) => fixture("WeekdaysRow", props);

const untypedRow = (props: Props) => unbuilt("WeekdaysRow", props);

const rowThatTakesAWidth = (props: Props) => ({
  ...untypedRow(props),
  withProps: { display: "block" },
});

const provided = (
  settings: PropsOf<"DatesProvider">["settings"],
  props?: PropsOf<"WeekdaysRow">,
): Node<"DatesProvider"> => fixture("DatesProvider", { settings }, [row(props)]);

const inATable = (props?: PropsOf<"WeekdaysRow">) =>
  unbuilt("Box", { component: "table" }, [unbuilt("Box", { component: "thead" }, [row(props)])]);

const cellsOf = ({ all }: Pick<Rendered, "all">) => all({ of: "WeekdaysRow", part: "weekday" });

const namesIn = (rendered: Pick<Rendered, "all">) =>
  cellsOf(rendered).map(({ textContent }) => textContent);

const textAndSpace = ({ at }: Rendered) => {
  const cell = at({ part: "weekday" });
  return [computed(cell, "font-size"), computed(cell, "padding-bottom")];
};

export const weekdaysRowSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "WeekdaysRow",
      reference,
      fixture: untypedRow,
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
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("WeekdaysRow", rowThatTakesAWidth),
    {
      id: "WeekdaysRow.cells.default",
      says: "the root is a tr of seven th, the English weekdays from Monday in two letters",
      about: "every part",
      fixture: row(),
      assert: (rendered) => {
        expect(rendered.root.localName, "root tag").toBe("tr");
        expect(
          cellsOf(rendered).map(({ localName }) => localName),
          "cell tags",
        ).toEqual(english.map(() => "th"));
        expect(namesIn(rendered), "names").toEqual(english);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.locale.names",
      says: "locale gives the names of its language, and an underscore is read as a hyphen",
      about: "prop locale",
      fixture: row({ locale: "ru" }),
      assert: (rendered) => {
        expect(namesIn(rendered), "ru").toEqual(russian);
        rendered.update({ locale: "en_GB" });
        expect(namesIn(rendered), "en_GB").toEqual(english);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.locale.provider",
      says: "the names follow the locale of DatesProvider, and the row's own locale wins",
      about: "prop locale",
      fixture: provided({ locale: "ru" }),
      assert: (rendered) => {
        expect(namesIn(rendered), "the provider's").toEqual(russian);
        rendered.update({ locale: "en" }, 1);
        expect(namesIn(rendered), "the row's own").toEqual(english);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.first-day-of-week.order",
      says: "firstDayOfWeek starts the row at that day, from 0 for Sunday to 6 for Saturday",
      about: "prop firstDayOfWeek",
      fixture: row(),
      assert: (rendered) => {
        for (const firstDayOfWeek of [0, 1, 2, 3, 4, 5, 6]) {
          rendered.update({ firstDayOfWeek });
          const at = (firstDayOfWeek + 6) % 7;
          expect(namesIn(rendered), `from ${firstDayOfWeek}`).toEqual([
            ...english.slice(at),
            ...english.slice(0, at),
          ]);
        }
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.first-day-of-week.provider",
      says: "the row starts at the first day of DatesProvider, and the row's own wins, Sunday too",
      about: "prop firstDayOfWeek",
      fixture: provided({ firstDayOfWeek: 4 }),
      assert: (rendered) => {
        expect(namesIn(rendered).at(0), "the provider's").toBe("Th");
        rendered.update({ firstDayOfWeek: 0 }, 1);
        expect(namesIn(rendered).at(0), "the row's own").toBe("Su");
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.settings.live",
      says: "a change of the settings of DatesProvider rewrites the names in the cells that stand",
      about: "every part",
      fixture: provided({}),
      assert: (rendered) => {
        const before = cellsOf(rendered);
        rendered.update({ settings: { locale: "ru", firstDayOfWeek: 0 } });
        expect(namesIn(rendered), "names").toEqual(["вс", ...russian.slice(0, 6)]);
        const after = cellsOf(rendered);
        expect(
          after.every((cell, index) => cell === before[index]),
          "the same cells",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.weekday-format.tokens",
      says: "weekdayFormat given a string of tokens writes each name with it, in the row's language",
      about: "prop weekdayFormat",
      fixture: row({ weekdayFormat: "dddd" }),
      assert: (rendered) => {
        expect(namesIn(rendered), "dddd").toEqual([
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ]);
        rendered.update({ locale: "ja" });
        expect(namesIn(rendered).at(0), "dddd in Japanese").toBe("月曜日");
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.weekday-format.function",
      says: "weekdayFormat given a function writes what it makes of a date of each weekday",
      about: "prop weekdayFormat",
      fixture: row({
        firstDayOfWeek: 0,
        weekdayFormat: (date) => `day ${Temporal.PlainDate.from(date).dayOfWeek % 7}`,
      }),
      assert: (rendered) => {
        expect(namesIn(rendered), "names").toEqual(
          [0, 1, 2, 3, 4, 5, 6].map((day) => `day ${day}`),
        );
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.cell-component.element",
      says: "cellComponent renders every cell as a td, or as a th of scope col, the one of the week numbers too",
      about: "prop cellComponent",
      fixture: row({ cellComponent: "td", withWeekNumbers: true }),
      assert: (rendered) => {
        const tags = () => new Set(cellsOf(rendered).map(({ localName }) => localName));
        const scopes = () => new Set(cellsOf(rendered).map((cell) => cell.getAttribute("scope")));
        expect(tags(), "td").toEqual(new Set(["td"]));
        expect(scopes(), "scope of a td").toEqual(new Set([null]));
        rendered.update({ cellComponent: "th" });
        expect(tags(), "th").toEqual(new Set(["th"]));
        expect(scopes(), "scope of a th").toEqual(new Set(["col"]));
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.with-week-numbers.cell",
      says: "withWeekNumbers puts a cell with # before the names, and false takes it back",
      about: "prop withWeekNumbers",
      fixture: row({ withWeekNumbers: true }),
      assert: (rendered) => {
        expect(namesIn(rendered), "with").toEqual(["#", ...english]);
        rendered.update({ withWeekNumbers: false });
        expect(namesIn(rendered), "without").toEqual(english);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.size.scale",
      says: "each size from xs to xl sets the text and the space below it, and no size those of sm",
      about: "prop size",
      fixture: row(),
      assert: (rendered) => {
        expect(textAndSpace(rendered), "no size").toEqual(sizes.sm);
        for (const [size, expected] of Object.entries(sizes)) {
          rendered.update({ size });
          expect(textAndSpace(rendered), size).toEqual(expected);
        }
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.size.text",
      says: "a size of a number of pixels or a CSS length reaches the text through --wr-fz",
      about: "variable --wr-fz",
      fixture: row({ size: 20 }),
      assert: (rendered) => {
        expect(computed(rendered.root, "--wr-fz"), "--wr-fz").toBe(pixelsInRem(20));
        rendered.update({ size: "2rem" });
        expect(textAndSpace(rendered).at(0), "text of a length").toBe("32px");
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.size.space",
      says: "a size of a number of pixels or a CSS length reaches the space through --wr-spacing, which is twice as large",
      about: "variable --wr-spacing",
      fixture: row({ size: 20 }),
      assert: (rendered) => {
        expect(computed(rendered.root, "--wr-spacing"), "--wr-spacing").toBe(pixelsInRem(20));
        expect(textAndSpace(rendered).at(1), "space of a number").toBe("10px");
        rendered.update({ size: "2rem" });
        expect(textAndSpace(rendered).at(1), "space of a length").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.unstyled.keeps",
      says: "unstyled drops the look and keeps the names and the stable classes",
      about: "every part",
      fixture: row({ unstyled: true }),
      assert: (rendered) => {
        expect(computed(rendered.at({ part: "weekday" }), "text-transform"), "look").toBe("none");
        expect(namesIn(rendered), "names").toEqual(english);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.accessibility.axe",
      says: "a row in the head of a table has no accessibility violation",
      about: "every part",
      fixture: inATable({ withWeekNumbers: true }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "WeekdaysRow.names.side",
      says: "names in header cells stand in the middle of their column, names in other cells at the start, and both at the side that the row's text takes",
      about: "part weekday",
      fixture: inATable(),
      assert: (rendered) => {
        const sides = () => cellsOf(rendered).map((cell) => computed(cell, "text-align"));
        expect(sides(), "at first").toEqual(english.map(() => "center"));
        rendered.update({ ta: "right" }, 2);
        expect(sides(), "with ta").toEqual(english.map(() => "right"));
        rendered.update({ cellComponent: "td" }, 2);
        expect(sides(), "other cells with ta").toEqual(english.map(() => "right"));
        rendered.update({ ta: undefined }, 2);
        expect(sides(), "other cells").toEqual(english.map(() => "start"));
      },
      status: "holds",
    },
  ],
};
