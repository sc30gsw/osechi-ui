import { expect } from "vite-plus/test";
import { exportedFunction, fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: ["settings", "children"],
  parts: [],
  variables: [],
  exports: ["DatesProvider", "useDatesContext", "DATES_PROVIDER_DEFAULT_SETTINGS"],
  factory: false,
  polymorphic: false,
} as const satisfies Reference;

type Settings = PropsOf<"DatesProvider">["settings"];

type Context = Required<Settings> & {
  readonly getLocale: (given?: string) => string;
  readonly getFirstDayOfWeek: (given?: number) => number;
  readonly getWeekendDays: (given?: readonly number[]) => readonly number[];
  readonly getLabelSeparator: (given?: string) => string;
};

const defaults = {
  locale: "en",
  firstDayOfWeek: 1,
  weekendDays: [0, 6],
  labelSeparator: "–",
  consistentWeeks: true,
  submitButtonLabel: "Save",
};

const given = {
  locale: "ru",
  firstDayOfWeek: 0,
  weekendDays: [1, 2],
  labelSeparator: "to",
  consistentWeeks: false,
  submitButtonLabel: "Apply",
} as const satisfies Settings;

const providing = (settings: Settings) =>
  fixture("DatesProvider", { settings }, [fixture("Box", {}, "Content")]);

const outside = fixture("Box", {}, [fixture("Box", {}, "Content")]);

const contextIn = ({ exports, inside }: Rendered) =>
  inside(exportedFunction(exports, "useDatesContext")) as Context;

function settingsIn(rendered: Rendered): Settings {
  const {
    locale,
    firstDayOfWeek,
    weekendDays,
    labelSeparator,
    consistentWeeks,
    submitButtonLabel,
  } = contextIn(rendered);
  return {
    locale,
    firstDayOfWeek,
    weekendDays,
    labelSeparator,
    consistentWeeks,
    submitButtonLabel,
  };
}

const written = { count: 0 };

export const datesProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "DatesProvider.exports.provider",
      says: "the library exports DatesProvider",
      about: "export DatesProvider",
      fixture: outside,
      assert: ({ exports }) => {
        expect(typeof exports.DatesProvider, "DatesProvider").toBe("function");
      },
      status: "holds",
    },
    {
      id: "DatesProvider.exports.defaults",
      says: "DATES_PROVIDER_DEFAULT_SETTINGS holds the default of each setting",
      about: "export DATES_PROVIDER_DEFAULT_SETTINGS",
      fixture: outside,
      assert: ({ exports }) => {
        expect(exports.DATES_PROVIDER_DEFAULT_SETTINGS, "the defaults").toEqual(defaults);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.children.no-element",
      says: "a DatesProvider renders its children as they are, with no element of its own",
      about: "prop children",
      fixture: providing({}),
      assert: ({ root, container }) => {
        expect(root.textContent, "the root's text").toBe("Content");
        expect(container.firstElementChild, "the first element in the container").toBe(root);
        expect(container.childElementCount, "the elements in the container").toBe(1);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.context.outside",
      says: "outside a DatesProvider useDatesContext gives the default settings",
      about: "export useDatesContext",
      fixture: outside,
      assert: (rendered) => {
        expect(settingsIn(rendered), "the settings").toEqual(defaults);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.settings.given",
      says: "useDatesContext gives the settings the provider is given",
      about: "prop settings",
      fixture: providing(given),
      assert: (rendered) => {
        expect(settingsIn(rendered), "the settings").toEqual(given);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.settings.left-out",
      says: "a setting that is left out or undefined takes its default",
      about: "prop settings",
      fixture: providing({ locale: "ru", weekendDays: undefined }),
      assert: (rendered) => {
        expect(settingsIn(rendered), "the settings").toEqual({ ...defaults, locale: "ru" });
      },
      status: "holds",
    },
    {
      id: "DatesProvider.settings.live",
      says: "a context that is read once follows each later change of the settings",
      about: "prop settings",
      fixture: providing({ locale: "ru" }),
      assert: (rendered) => {
        const context = contextIn(rendered);
        rendered.update({ settings: given });
        expect(context.firstDayOfWeek, "firstDayOfWeek").toBe(0);
        expect(context.getLabelSeparator(), "getLabelSeparator").toBe("to");
        rendered.update({ settings: {} });
        expect(context.locale, "locale taken back").toBe("en");
        expect(context.getWeekendDays(), "getWeekendDays taken back").toEqual([0, 6]);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.settings.apart",
      says: "a change of one setting does not write again what reads only the others",
      about: "prop settings",
      fixture: fixture("DatesProvider", { settings: { locale: "ru" } }, [
        fixture("WeekdaysRow", {
          weekdayFormat: (date) => {
            written.count += 1;
            return date;
          },
        }),
      ]),
      assert: ({ update }) => {
        written.count = 0;
        update({ settings: { locale: "ru", labelSeparator: "to" } });
        expect(written.count, "names written for another separator").toBe(0);
        update({ settings: { locale: "ru", labelSeparator: "to", firstDayOfWeek: 0 } });
        expect(written.count, "names written for another first day").toBe(7);
      },
      status: "holds",
    },
    {
      id: "DatesProvider.nested.nearest",
      says: "a provider inside another starts from the defaults and takes nothing from the outer one",
      about: "prop settings",
      fixture: fixture("DatesProvider", { settings: given }, [providing({ firstDayOfWeek: 6 })]),
      assert: (rendered) => {
        expect(settingsIn(rendered), "the settings").toEqual({ ...defaults, firstDayOfWeek: 6 });
      },
      status: "holds",
    },
    {
      id: "DatesProvider.context.setting",
      says: "each get function with no argument gives the setting of the provider",
      about: "export useDatesContext",
      fixture: providing(given),
      assert: (rendered) => {
        const context = contextIn(rendered);
        expect(context.getLocale(), "getLocale").toBe("ru");
        expect(context.getFirstDayOfWeek(), "getFirstDayOfWeek").toBe(0);
        expect(context.getWeekendDays(), "getWeekendDays").toEqual([1, 2]);
        expect(context.getLabelSeparator(), "getLabelSeparator").toBe("to");
        expect(context.getLocale(""), "getLocale of an empty string").toBe("ru");
      },
      status: "holds",
    },
    {
      id: "DatesProvider.context.argument",
      says: "each get function gives its argument over the setting, a Sunday, no weekend and an empty separator too",
      about: "export useDatesContext",
      fixture: providing({ ...given, firstDayOfWeek: 3 }),
      assert: (rendered) => {
        const context = contextIn(rendered);
        expect(context.getLocale("en"), "getLocale").toBe("en");
        expect(context.getFirstDayOfWeek(0), "getFirstDayOfWeek").toBe(0);
        expect(context.getWeekendDays([]), "getWeekendDays").toEqual([]);
        expect(context.getLabelSeparator(""), "getLabelSeparator").toBe("");
      },
      status: "holds",
    },
  ],
};
