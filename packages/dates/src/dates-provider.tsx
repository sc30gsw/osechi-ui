import type { JSX } from "@solidjs/web";
import { createContext, createMemo, useContext } from "solid-js";
import type { DayOfWeek } from "#/src/types.ts";

type DatesSettings = {
  /** A BCP 47 language tag, such as `en` or `pt-BR`. An underscore is read as a hyphen. */
  locale: string;
  firstDayOfWeek: DayOfWeek;
  weekendDays: readonly DayOfWeek[];
  /** What stands between the two dates of a range. */
  labelSeparator: string;
  /** What the button says that takes the dates picked in a modal. */
  submitButtonLabel: string;
  /** Shows six weeks for every month, so that each is as tall as the others. `false` shows only the weeks that hold a day of the month. */
  consistentWeeks: boolean;
};

export type DatesProviderSettings = Partial<DatesSettings>;

export type DatesProviderProps = {
  /** The settings of the date components below. One left out takes its default, even inside another provider. */
  settings: DatesProviderSettings;
  children?: JSX.Element;
};

type DatesContext = Readonly<DatesSettings> & {
  /** The given locale, or that of the provider for none or `""`. */
  readonly getLocale: (given?: string) => string;
  readonly getFirstDayOfWeek: (given?: DayOfWeek) => DayOfWeek;
  readonly getWeekendDays: (given?: readonly DayOfWeek[]) => readonly DayOfWeek[];
  readonly getLabelSeparator: (given?: string) => string;
  readonly getSubmitButtonLabel: (given?: string) => string;
};

export const DATES_PROVIDER_DEFAULT_SETTINGS = {
  locale: "en",
  firstDayOfWeek: 1,
  weekendDays: [0, 6],
  labelSeparator: "–",
  submitButtonLabel: "Save",
  consistentWeeks: true,
} as const satisfies DatesSettings;

const defaults: DatesSettings = DATES_PROVIDER_DEFAULT_SETTINGS;

type GivenSettings = {
  readonly [Name in keyof DatesSettings]?: () => DatesProviderSettings[Name];
};

function contextOf(given: GivenSettings): DatesContext {
  const context: DatesContext = {
    get locale() {
      return given.locale?.() ?? defaults.locale;
    },
    get firstDayOfWeek() {
      return given.firstDayOfWeek?.() ?? defaults.firstDayOfWeek;
    },
    get weekendDays() {
      return given.weekendDays?.() ?? defaults.weekendDays;
    },
    get labelSeparator() {
      return given.labelSeparator?.() ?? defaults.labelSeparator;
    },
    get submitButtonLabel() {
      return given.submitButtonLabel?.() ?? defaults.submitButtonLabel;
    },
    get consistentWeeks() {
      return given.consistentWeeks?.() ?? defaults.consistentWeeks;
    },
    getLocale: (given) => given || context.locale,
    getFirstDayOfWeek: (given) => given ?? context.firstDayOfWeek,
    getWeekendDays: (given) => given ?? context.weekendDays,
    getLabelSeparator: (given) => given ?? context.labelSeparator,
    getSubmitButtonLabel: (given) => given ?? context.submitButtonLabel,
  };
  return context;
}

const SettingsContext = createContext(contextOf({}));

/** Gives the date components below it their settings, and renders no element of its own. */
export function DatesProvider(props: DatesProviderProps): JSX.Element {
  const context = contextOf({
    locale: createMemo(() => props.settings.locale),
    firstDayOfWeek: createMemo(() => props.settings.firstDayOfWeek),
    weekendDays: createMemo(() => props.settings.weekendDays),
    labelSeparator: createMemo(() => props.settings.labelSeparator),
    submitButtonLabel: createMemo(() => props.settings.submitButtonLabel),
    consistentWeeks: createMemo(() => props.settings.consistentWeeks),
  });
  return <SettingsContext value={context}>{props.children}</SettingsContext>;
}

/**
 * Reads the settings of the nearest `DatesProvider`, or the defaults outside one. Each is read live, so read it in JSX or a memo and do not destructure it.
 */
export function useDatesContext(): DatesContext {
  return useContext(SettingsContext);
}
