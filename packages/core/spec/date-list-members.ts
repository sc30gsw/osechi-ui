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

type DateListName = "MonthsList" | "QuartersList" | "YearsList";

type DateList = {
  readonly component: DateListName;
  readonly page: "year" | "decade";
  readonly format: string;
  readonly controlProps: string;
  readonly columns: readonly number[];
  readonly starts: readonly string[];
  readonly labels: readonly string[];
  readonly inside: { readonly date: string; readonly at: number };
};

const shown = "2022-04-11";
const later = "2031-08-20";

type Look = Pick<Rendered, "root">;

const controlsOf = ({ root }: Look) => [...root.querySelectorAll("button")];
const labelsOf = (list: Look) => controlsOf(list).map(({ textContent }) => textContent);
const indexesOf = (list: Look, holds: (control: HTMLButtonElement) => boolean) =>
  controlsOf(list).flatMap((control, at) => (holds(control) ? [at] : []));
const disabledIn = (list: Look) => indexesOf(list, ({ disabled }) => disabled);
const tabStopsIn = (list: Look) => indexesOf(list, ({ tabIndex }) => tabIndex === 0);

const indexes = (from: number, to: number) =>
  Array.from({ length: Math.max(to - from, 0) }, (_, index) => from + index);

const clicks = { count: 0 };

export function dateListSpec(list: DateList): FunctionSpec {
  const { component, page, format, controlProps, columns, starts, labels, inside } = list;
  const last = starts.length;
  const reference = {
    props: [
      page,
      format,
      controlProps,
      "minDate",
      "maxDate",
      "locale",
      "withCellSpacing",
      "fullWidth",
      "size",
      "children",
    ],
    parts: ["root", "row", "cell", "control"],
    variables: [],
    exports: [],
    polymorphic: false,
  } as const satisfies Reference;
  const node = (props: Props = {}): Node<DateListName> =>
    unbuilt(component, { [page]: shown, ...props });
  const narrow = (props: Props) => node({ size: 8, ...props });
  const about = `prop ${controlProps}` as const;
  const entries: readonly FunctionEntry[] = [
    {
      id: `${component}.root.table`,
      says: `the root is a table of rows of ${columns.join(", ")} buttons, each in a cell, labelled ${labels.join(", ")}`,
      about: `prop ${page}`,
      fixture: node(),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("table");
        const rows = [...root.querySelectorAll("tbody > tr")];
        expect(
          rows.map((row) => row.querySelectorAll("td > button").length),
          "buttons of each row",
        ).toEqual(columns);
        expect(labelsOf({ root }), "labels").toEqual(labels);
      },
      status: "holds",
    },
    {
      id: `${component}.${page}.turns`,
      says: `another ${page} writes its labels on the same buttons, and a day of the same ${page} changes nothing`,
      about: `prop ${page}`,
      fixture: node({ [format]: "MMM YYYY" }),
      assert: ({ root, update }) => {
        const before = controlsOf({ root });
        const written = labelsOf({ root });
        expect(written[0], "the first label").toBe(page === "year" ? "Jan 2022" : "Jan 2020");
        update({ [page]: shown.replace("04-11", "12-31") });
        expect(labelsOf({ root }), "labels of the last day").toEqual(written);
        update({ [page]: later });
        expect(labelsOf({ root })[0], "the first label of the later one").toBe(
          page === "year" ? "Jan 2031" : "Jan 2030",
        );
        expect(controlsOf({ root }), "the buttons").toEqual(before);
      },
      status: "holds",
    },
    {
      id: `${component}.${page}.unreadable`,
      says: `a ${page} that is no date labels each button Invalid Date, calls no ${format} and puts none in the tab order`,
      about: `prop ${page}`,
      fixture: node({ [page]: "no date" }),
      assert: ({ root, update }) => {
        expect(labelsOf({ root }), "labels").toEqual(labels.map(() => "Invalid Date"));
        expect(tabStopsIn({ root }), "tab stops").toEqual([]);
        update({ [format]: (date: string) => `#${date}` });
        expect(labelsOf({ root }), "labels of a function").toEqual(
          labels.map(() => "Invalid Date"),
        );
      },
      status: "holds",
    },
    {
      id: `${component}.format.tokens`,
      says: `${format} writes each label from its tokens`,
      about: `prop ${format}`,
      fixture: node({ [format]: "YYYY/MM/DD" }),
      assert: ({ root }) => {
        expect(labelsOf({ root })).toEqual(starts.map((date) => date.replaceAll("-", "/")));
      },
      status: "holds",
    },
    {
      id: `${component}.format.function`,
      says: `${format} given a function calls it with the first day each button stands for, and shows what it gives`,
      about: `prop ${format}`,
      fixture: node({ [format]: (date: string) => `#${date}` }),
      assert: ({ root }) => {
        expect(labelsOf({ root })).toEqual(starts.map((date) => `#${date}`));
      },
      status: "holds",
    },
    {
      id: `${component}.locale.provider`,
      says: "the names in the labels are in the locale of the DatesProvider, and follow it when it changes",
      about: "prop locale",
      fixture: fixture("DatesProvider", { settings: { locale: "ja" } }, [
        node({ [format]: "MMMM" }),
      ]),
      assert: ({ root, update }) => {
        expect(labelsOf({ root })[0], "ja").toBe("1月");
        update({ settings: { locale: "ru" } }, 0);
        expect(labelsOf({ root })[0], "ru").toBe("январь");
      },
      status: "holds",
    },
    {
      id: `${component}.locale.own`,
      says: "locale wins over that of the DatesProvider",
      about: "prop locale",
      fixture: fixture("DatesProvider", { settings: { locale: "ja" } }, [
        node({ [format]: "MMMM", locale: "ru" }),
      ]),
      assert: ({ root }) => {
        expect(labelsOf({ root })[0]).toBe("январь");
      },
      status: "holds",
    },
    {
      id: `${component}.locale.unreadable`,
      says: "a locale that is no language tag, as one half typed, writes English names",
      about: "prop locale",
      fixture: node({ [format]: "MMMM", locale: "e" }),
      assert: ({ root }) => {
        expect(labelsOf({ root })[0]).toBe("January");
      },
      status: "holds",
    },
    {
      id: `${component}.bounds.min`,
      says: "minDate disables each button that ends before it, given as text or as a Date",
      about: "prop minDate",
      fixture: node(),
      assert: ({ root, update }) => {
        expect(disabledIn({ root }), "no minDate").toEqual([]);
        update({ minDate: inside.date });
        expect(disabledIn({ root }), "text").toEqual(indexes(0, inside.at));
        update({ minDate: new Date(`${starts[1]}T00:00`) });
        expect(disabledIn({ root }), "a Date").toEqual([0]);
        update({ minDate: null });
        expect(disabledIn({ root }), "taken back").toEqual([]);
      },
      status: "holds",
    },
    {
      id: `${component}.bounds.max`,
      says: "maxDate disables each button that starts after it, given as text or as a Date",
      about: "prop maxDate",
      fixture: node(),
      assert: ({ root, update }) => {
        update({ maxDate: inside.date });
        expect(disabledIn({ root }), "text").toEqual(indexes(inside.at + 1, last));
        update({ maxDate: new Date(`${starts[1]}T00:00`) });
        expect(disabledIn({ root }), "a Date").toEqual(indexes(2, last));
      },
      status: "holds",
    },
    {
      id: `${component}.control-props.given`,
      says: `${controlProps} gives each button its props from the first day it stands for: its mark, attributes, content and handler, and a class or a style in place of what the list gives that button`,
      about,
      fixture: node({
        classes: { control: "listed" },
        styles: { control: { "word-spacing": "2px" } },
        [controlProps]: (date: string) =>
          date === starts[1]
            ? {
                selected: true,
                "data-start": date,
                class: "given",
                style: { "letter-spacing": "3px" },
                children: "Chosen",
                onClick: () => {
                  clicks.count += 1;
                },
              }
            : {},
      }),
      assert: ({ root }) => {
        const marked = controlsOf({ root }).filter((control) => control.matches("[data-selected]"));
        expect(marked, "selected").toHaveLength(1);
        const [chosen] = marked;
        const [other] = controlsOf({ root });
        expect(chosen?.dataset.start, "the date").toBe(starts[1]);
        expect(chosen?.ariaPressed, "aria-pressed").toBe("true");
        const listed = `.listed.osechi-${component}-control`;
        expect(other?.matches(listed), "class of the list").toBe(true);
        expect(other && computed(other, "word-spacing"), "style of the list").toBe("2px");
        expect(chosen?.matches(".given.osechi-PickerControl-root"), "class").toBe(true);
        expect(chosen?.matches(`.listed, .osechi-${component}-control`), "class replaced").toBe(
          false,
        );
        expect(chosen && computed(chosen, "letter-spacing"), "style").toBe("3px");
        expect(chosen && computed(chosen, "word-spacing"), "style replaced").toBe("0px");
        expect(chosen?.textContent, "content").toBe("Chosen");
        clicks.count = 0;
        chosen?.click();
        expect(clicks.count, "clicks").toBe(1);
      },
      status: "holds",
    },
    {
      id: `${component}.control-props.disabled`,
      says: `disabled from ${controlProps} wins over the bounds both ways, undefined enables too, and the tab order follows it`,
      about,
      fixture: node({
        maxDate: starts[1],
        [controlProps]: (date: string) => {
          if (date === starts[0]) return { disabled: true };
          if (date === starts[2]) return { disabled: false, selected: true };
          return date === starts[3] ? { disabled: undefined } : {};
        },
      }),
      assert: ({ root }) => {
        expect(disabledIn({ root }), "disabled").toEqual([0, ...indexes(4, last)]);
        expect(tabStopsIn({ root }), "tab stops").toEqual([2]);
      },
      status: "holds",
    },
    {
      id: `${component}.tab-order.first`,
      says: "with nothing selected and the current day elsewhere, the first enabled button alone is in the tab order",
      about: `prop ${page}`,
      fixture: node({ [page]: "1990-01-01" }),
      assert: ({ root, update }) => {
        expect(tabStopsIn({ root }), "nothing disabled").toEqual([0]);
        update({ [controlProps]: (date: string) => ({ disabled: date === "1990-01-01" }) });
        expect(tabStopsIn({ root }), "the first is disabled").toEqual([1]);
      },
      status: "holds",
    },
    {
      id: `${component}.tab-order.current`,
      says: `the button that holds the current day is in the tab order, a selected one takes its place, and when all are disabled ${component === "QuartersList" ? "none is" : "it keeps its tab index"}`,
      about,
      fixture: unbuilt(component, {
        get [page]() {
          return Temporal.Now.plainDateISO().toString();
        },
        [format]: "YYYY-MM-DD",
      }),
      assert: ({ root, update }) => {
        const { month, year } = Temporal.Now.plainDateISO();
        const current = {
          MonthsList: month - 1,
          QuartersList: Math.floor((month - 1) / 3),
          YearsList: year % 10,
        }[component];
        expect(tabStopsIn({ root }), "the current one").toEqual([current]);
        const other = (current + 1) % last;
        const chosen = labelsOf({ root })[other];
        update({ [controlProps]: (date: string) => ({ selected: date === chosen }) });
        expect(tabStopsIn({ root }), "the selected one").toEqual([other]);
        update({ [controlProps]: () => ({ disabled: true }) });
        expect(tabStopsIn({ root }), "all are disabled").toEqual(
          component === "QuartersList" ? [] : [current],
        );
      },
      status: "holds",
    },
    {
      id: `${component}.size.controls`,
      says: "size is the size of every button, by name or as a length",
      about: "prop size",
      fixture: node(),
      assert: ({ root, update }) => {
        const heights = () => [
          ...new Set(controlsOf({ root }).map((control) => computed(control, "height"))),
        ];
        expect(heights(), "no size").toEqual(["36px"]);
        update({ size: "lg" });
        expect(heights(), "lg").toEqual(["48px"]);
        expect(root.getAttribute("data-size"), "data-size").toBe("lg");
        update({ size: 40 });
        expect(heights(), "a number").toEqual(["40px"]);
      },
      status: "holds",
    },
    {
      id: `${component}.full-width.box`,
      says: "fullWidth writes data-full-width and fills the parent, each button its cell, and false takes both back",
      about: "prop fullWidth",
      fixture: node({ fullWidth: true }),
      assert: ({ root, container, update }) => {
        container.style.width = "700px";
        expect(root.hasAttribute("data-full-width"), "data-full-width").toBe(true);
        expect(computed(root, "width"), "width").toBe("700px");
        for (const control of controlsOf({ root })) {
          const cell = control.parentElement?.getBoundingClientRect().width ?? 0;
          expect(control.getBoundingClientRect().width, "a button").toBeCloseTo(cell - 1, 1);
        }
        update({ fullWidth: false });
        expect(root.hasAttribute("data-full-width"), "taken back").toBe(false);
        expect(root.getBoundingClientRect().width, "its own width").toBeLessThan(300);
      },
      status: "holds",
    },
    {
      id: `${component}.with-cell-spacing.data`,
      says: "each cell has data-with-spacing, and withCellSpacing={false} takes it off",
      about: "prop withCellSpacing",
      fixture: node(),
      assert: ({ root, update }) => {
        const spaced = () => root.querySelectorAll("td[data-with-spacing='']").length;
        expect(spaced(), "unset").toBe(last);
        update({ withCellSpacing: false });
        expect(spaced(), "false").toBe(0);
      },
      status: "holds",
    },
    {
      id: `${component}.children.own`,
      says: "the list makes its own content, whatever children it is given",
      about: "prop children",
      fixture: node({ children: "Not taken" }),
      assert: ({ root }) => {
        expect(labelsOf({ root }), "labels").toEqual(labels);
        expect(root.textContent, "text").not.toContain("Not taken");
      },
      status: "holds",
    },
    {
      id: `${component}.unstyled.controls`,
      says: "unstyled drops the look of the buttons too, and keeps their type and marks",
      about: "every part",
      fixture: node({ unstyled: true, [controlProps]: () => ({ selected: true }) }),
      assert: ({ root }) => {
        const [first] = controlsOf({ root });
        expect(first && computed(first, "height"), "height").not.toBe("36px");
        expect(first?.type, "type").toBe("button");
        expect(first?.hasAttribute("data-selected"), "data-selected").toBe(true);
      },
      status: "holds",
    },
    {
      id: `${component}.accessibility.axe`,
      says: "a list with a selected and a disabled button has no accessibility violation",
      about: "every part",
      fixture: node({
        maxDate: starts[2],
        [controlProps]: (date: string) => ({ ...still, selected: date === starts[1] }),
      }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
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
