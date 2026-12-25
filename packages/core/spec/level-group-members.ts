import { expect } from "vite-plus/test";
import { computed, fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Rendered } from "#/spec/format.ts";
import {
  type GroupName,
  headerNames,
  type LevelPage,
  levelPage,
  type MemberNode,
  readsOf,
  specOf,
} from "#/spec/level-members.ts";

type Reached = readonly [key: string, date: string, column?: number];

export type Walk = { readonly from: string; readonly steps: readonly Reached[] };

type Group = LevelPage & {
  readonly component: GroupName;
  readonly pages: {
    readonly labels: readonly [string, string, string];
    readonly dates: readonly [string, string, string];
  };
  readonly keys: {
    readonly inside: Walk;
    readonly mirrored: Walk;
    readonly columns: Walk;
    readonly turns: Walk;
    readonly edge: { readonly from: string; readonly keys: readonly string[] };
    readonly past: Walk & { readonly disabled: readonly string[] };
  };
  readonly entries?: readonly FunctionEntry[];
};

const monthsPerTurn = { month: 1, year: 12, decade: 120 } as const;

export function walkedOn(group: Pick<Group, "component" | "page" | "table">) {
  const { component, page, table } = group;
  const { controlsOf } = readsOf(component, table.control);
  const controlAt = (rendered: Rendered, date: string) =>
    controlsOf(rendered).findLast(
      (control) => control.dataset.date === date && !control.hasAttribute("data-outside"),
    ) ?? controlsOf(rendered).find((control) => control.dataset.date === date);
  const columnsOf = ({ all }: Rendered) => all({ of: component, part: table.part });
  const reachedIn = (rendered: Rendered) => {
    const { activeElement } = document;
    return {
      date: activeElement instanceof HTMLElement ? activeElement.dataset.date : undefined,
      column: columnsOf(rendered).findIndex((column) => column.contains(activeElement)),
    };
  };
  const press = (key: string, held: KeyboardEventInit = {}) =>
    !document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...held }),
    );
  return {
    dated: (disabled: readonly string[] = []): Props => ({
      [table.controlProps]: (date: string) => ({
        "data-date": date,
        ...(disabled.includes(date) ? { disabled: true } : {}),
      }),
    }),
    start: (rendered: Rendered, date: string) => controlAt(rendered, date)?.focus(),
    press,
    reachedIn,
    walk: (rendered: Rendered, { from, steps }: Walk) => {
      controlAt(rendered, from)?.focus();
      expect(reachedIn(rendered).date, "at first").toBe(from);
      for (const [key, date, column = 0] of steps) {
        expect(press(key), `${key} is taken`).toBe(true);
        expect(reachedIn(rendered), `${key} to ${date}`).toEqual({ date, column });
      }
    },
    turnsPages: (rendered: Rendered, place = 0) => {
      const shown = { date: Temporal.PlainDate.from(levelPage) };
      const turnBy = (months: number) => () => {
        shown.date = shown.date.add({ months });
        rendered.update({ [page]: shown.date.toString() }, place);
      };
      rendered.update(
        { onPrevious: turnBy(-monthsPerTurn[page]), onNext: turnBy(monthsPerTurn[page]) },
        place,
      );
    },
  };
}

function entriesOf(group: Group, node: MemberNode): readonly FunctionEntry[] {
  const { component, page, table, pages, keys, dates } = group;
  const { labelOf, disabledTurns } = readsOf(component, table.control);
  const { dated, start, press, reachedIn, walk, turnsPages } = walkedOn(group);
  const levelRoot = component === "MonthLevelGroup" ? "MonthLevel" : component.slice(0, -5);
  const headersOf = ({ all }: Rendered) => all({ of: component, part: "calendarHeader" });
  const labelsOf = ({ all }: Rendered) => all({ of: component, part: "calendarHeaderLevel" });
  return [
    {
      id: `${component}.number-of-columns.pages`,
      says: `the root is a LevelsGroup that shows one ${page} without numberOfColumns, and with it that many from ${page} on, with the previous button on the first and the next button on the last alone`,
      about: "prop numberOfColumns",
      fixture: node(headerNames),
      assert: (rendered) => {
        const { root, classOf } = rendered;
        expect(root.classList.contains(classOf({ of: "LevelsGroup", part: "root" })), "root").toBe(
          true,
        );
        const shown = () => labelsOf(rendered).map(({ textContent }) => textContent);
        const headers = () =>
          headersOf(rendered).map((header) =>
            [...header.children].map(({ ariaLabel }) => ariaLabel).join(),
          );
        expect(shown(), "unset").toEqual(pages.labels.slice(0, 1));
        expect(headers(), "unset").toEqual(["Back,Up,On"]);
        rendered.update({ numberOfColumns: 3 });
        expect(shown(), "3").toEqual(pages.labels);
        expect(headers(), "3").toEqual(["Back,Up", "Up", "Up,On"]);
        expect(root.children.length, "levels").toBe(3);
        rendered.update({ numberOfColumns: 2 });
        expect(headers(), "2").toEqual(["Back,Up", "Up,On"]);
      },
      status: "holds",
    },
    {
      id: `${component}.level-control-aria-label.function`,
      says: `levelControlAriaLabel as a function gets the ${page} of each header as YYYY-MM-DD, and is not called for one that is no date`,
      about: "prop levelControlAriaLabel",
      fixture: node({ numberOfColumns: 3, levelControlAriaLabel: (date: string) => `#${date}` }),
      assert: (rendered) => {
        const given = () => labelsOf(rendered).map(({ ariaLabel }) => ariaLabel);
        expect(given(), "dates").toEqual(pages.dates.map((date) => `#${date}`));
        rendered.update({ [page]: "no date", numberOfColumns: 1 });
        expect(given(), "no date").toEqual([null]);
        rendered.update({ levelControlAriaLabel: "Up", numberOfColumns: 2 });
        expect(given(), "a text").toEqual(["Up", "Up"]);
      },
      status: "holds",
    },
    {
      id: `${component}.next-disabled.last-page`,
      says: `maxDate disables the next button once the last ${page} shown holds it, and not before`,
      about: "prop maxDate",
      fixture: node({ maxDate: dates.after }),
      assert: (rendered) => {
        expect(disabledTurns(rendered), "one page").toEqual([]);
        rendered.update({ numberOfColumns: 2 });
        expect(disabledTurns(rendered), "two pages").toEqual(["next"]);
      },
      status: "holds",
    },
    {
      id: `${component}.full-width.columns`,
      says: "fullWidth shares the width of the parent evenly among the pages, with the md step between them",
      about: "prop fullWidth",
      fixture: node({ fullWidth: true, numberOfColumns: 2 }),
      assert: (rendered) => {
        rendered.container.style.width = "1016px";
        const widths = () =>
          [...rendered.root.children].map((level) => level.getBoundingClientRect().width);
        expect(computed(rendered.root, "column-gap"), "gap").toBe("16px");
        expect(widths(), "true").toEqual([500, 500]);
        rendered.update({ fullWidth: false });
        expect(Math.max(...widths()), "false").toBeLessThan(400);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.inside`,
      says: "the arrow keys move focus on the page shown",
      about: `prop ${page}`,
      fixture: node(dated()),
      assert: (rendered) => {
        walk(rendered, keys.inside);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.mirrored`,
      says: "from right to left, ArrowRight and ArrowLeft change places",
      about: `prop ${page}`,
      fixture: fixture("DirectionProvider", { initialDirection: "rtl", detectDirection: false }, [
        node(dated()),
      ]),
      assert: (rendered) => {
        walk(rendered, keys.mirrored);
      },
      status: "holds",
      decision: "Q113",
    },
    {
      id: `${component}.keys.columns`,
      says: "an arrow key goes on from one page to the page beside it, and back",
      about: "prop numberOfColumns",
      fixture: node({ numberOfColumns: 2, ...dated() }),
      assert: (rendered) => {
        walk(rendered, keys.columns);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.turn`,
      says: "an arrow key at the edge calls onPrevious or onNext, and focus goes on in the page the app then shows",
      about: "prop onPrevious",
      fixture: node(dated()),
      assert: (rendered) => {
        turnsPages(rendered);
        walk(rendered, keys.turns);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.edge`,
      says: "with no onPrevious, or with the previous button disabled, an arrow key at the edge is taken and moves nothing",
      about: "prop previousDisabled",
      fixture: node(dated()),
      assert: (rendered) => {
        const { from } = keys.edge;
        start(rendered, from);
        const stays = (when: string) => {
          for (const key of keys.edge.keys) {
            expect(press(key), `${key} is taken, ${when}`).toBe(true);
            expect(reachedIn(rendered).date, `${key}, ${when}`).toBe(from);
          }
        };
        stays("no onPrevious");
        const before = labelOf(rendered);
        turnsPages(rendered);
        rendered.update({ previousDisabled: true });
        stays("disabled");
        expect(labelOf(rendered), "the page").toBe(before);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.disabled`,
      says: "an arrow key passes over what is disabled",
      about: `prop ${table.controlProps}`,
      fixture: node(dated(keys.past.disabled)),
      assert: (rendered) => {
        walk(rendered, keys.past);
      },
      status: "holds",
    },
    {
      id: `${component}.keys.left-to-the-browser`,
      says: "a key held with Ctrl, Alt or Meta, and any other key, are left to the browser",
      about: `prop ${page}`,
      fixture: node(dated()),
      assert: (rendered) => {
        const { from } = keys.inside;
        start(rendered, from);
        for (const held of ["ctrlKey", "altKey", "metaKey"]) {
          expect(press("ArrowRight", { [held]: true }), held).toBe(false);
        }
        expect(press("Tab"), "Tab").toBe(false);
        expect(reachedIn(rendered).date).toBe(from);
      },
      status: "holds",
    },
    {
      id: `${component}.theme.level`,
      says: `what a theme gives ${levelRoot} by default reaches the levels of the group, and the group's own parts are classed beside them`,
      about: "every part",
      fixture: {
        ...node({ classes: { [table.control]: "mine-control" } }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [levelRoot]: { defaultProps: { classes: { [table.control]: "by-default" } } },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.querySelectorAll(".by-default.mine-control").length).toBe(table.controls);
      },
      status: "holds",
    },
  ];
}

export function levelGroupSpec(group: Group): FunctionSpec {
  return specOf(group, {
    props: ["numberOfColumns"],
    entriesOf: (node) => entriesOf(group, node),
  });
}
