import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import { ComboboxChevron } from "#/src/ComboboxChevron.tsx";
import { ComboboxDropdown } from "#/src/ComboboxDropdown.tsx";
import { ComboboxEmpty } from "#/src/ComboboxEmpty.tsx";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import { ComboboxOptions } from "#/src/ComboboxOptions.tsx";
import { ComboboxSearch } from "#/src/ComboboxSearch.tsx";
import { createComboboxTargetProps } from "#/src/create-combobox-target-props.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { type PhoneInputCountryData, searchedCountries } from "#/src/phone-countries.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { Style } from "#/src/styles-api.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";

type Country = PhoneInputCountryData;

type PartName =
  | "countryButton"
  | "countryButtonFlag"
  | "countryButtonCode"
  | "countryOption"
  | "optionName"
  | "optionDialCode"
  | "divider";

type PartLook = (name: PartName) => {
  readonly class: JSX.ClassValue;
  readonly style: Style | undefined;
};

const styles = stylex.create({
  globe: {
    height: "1.25em",
    width: "1.25em",
  },
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
  },
  option: {
    minHeight: {
      default: null,
      "@media (pointer: coarse)": "2.5rem",
    },
  },
});

type CountryButtonProps = {
  readonly part: PartLook;
  readonly country: Country | null;
  readonly disabled: boolean;
  readonly label: string;
  readonly renderFlag: ((country: Country | null) => JSX.Element) | undefined;
  readonly unstyled: boolean | undefined;
  readonly withChevron: boolean;
};

function Globe(props: { readonly unstyled: boolean | undefined }) {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.globe)}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.25"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M2.4 6h11.2M2.4 10h11.2M8 2c-3 3.5-3 8.5 0 12M8 2c3 3.5 3 8.5 0 12" />
    </svg>
  );
}

export function PhoneCountryButton(props: CountryButtonProps) {
  const { store } = useCombobox("PhoneInput");
  const target = createComboboxTargetProps<HTMLButtonElement>({
    targetType: "button",
    withAriaAttributes: true,
    withExpandedAttribute: true,
    withKeyboardNavigation: true,
    onClick: () => store.toggleDropdown("mouse"),
  });
  const code = () => (props.renderFlag ? undefined : props.country?.iso2.toUpperCase());
  return (
    <button
      {...props.part("countryButton")}
      {...buttonAttributes({}, "button")}
      {...target}
      ref={(element) => store.targetRef(element)}
      disabled={props.disabled}
      aria-label={props.label}
    >
      <Show
        when={code()}
        fallback={
          <span {...props.part("countryButtonFlag")}>
            {props.renderFlag?.(props.country) ?? <Globe unstyled={props.unstyled} />}
          </span>
        }
      >
        <span {...props.part("countryButtonCode")}>{code()}</span>
      </Show>
      <Show when={props.withChevron}>
        <ComboboxChevron size="0.75rem" unstyled={props.unstyled} />
      </Show>
    </button>
  );
}

type CountryDropdownProps = {
  readonly part: PartLook;
  readonly country: Country | null;
  readonly preferred: readonly Country[];
  readonly others: readonly Country[];
  readonly getCountryLabel: ((country: Country) => string) | undefined;
  readonly hidden: boolean;
  readonly label: string;
  readonly maxDropdownHeight: string | number;
  readonly nothingFoundMessage: JSX.Element;
  readonly renderCountryOption: ((country: Country) => JSX.Element) | undefined;
  readonly renderFlag: ((country: Country | null) => JSX.Element) | undefined;
  readonly searchable: boolean;
  readonly searchPlaceholder: string;
  readonly unstyled: boolean | undefined;
};

export function PhoneCountryDropdown(props: CountryDropdownProps) {
  const combobox = useCombobox("PhoneInput");
  const { store } = combobox;
  const message = children(() => props.nothingFoundMessage);
  const [search, setSearch] = createSignal<string>((before = "") =>
    store.dropdownOpened() ? before : "",
  );
  const found = createMemo(() => ({
    preferred: searchedCountries(props.preferred, search(), props.getCountryLabel),
    others: searchedCountries(props.others, search(), props.getCountryLabel),
  }));
  createEffect(store.dropdownOpened, (opened) => {
    if (opened) {
      store.updateSelectedOptionIndex("active", { scrollIntoView: true, skipIfPending: true });
      return undefined;
    }
    const resetting = setTimeout(() => store.resetSelectedOption());
    return () => clearTimeout(resetting);
  });
  createEffect(
    search,
    () => {
      if (store.isDropdownOpened()) store.selectFirstOption();
    },
    { defer: true },
  );
  const options = (list: () => readonly Country[]) => (
    <For each={list()} keyed={({ iso2 }) => iso2}>
      {(country) => (
        <ComboboxOption
          value={country().iso2}
          active={country().iso2 === props.country?.iso2}
          class={props.unstyled ? undefined : compiledClass(styles.option)}
        >
          {props.renderCountryOption?.(country()) ?? (
            <span {...props.part("countryOption")}>
              {props.renderFlag?.(country())}
              <span {...props.part("optionName")}>{country().name}</span>
              <span {...props.part("optionDialCode")}>+{country().dialCode}</span>
            </span>
          )}
        </ComboboxOption>
      )}
    </For>
  );
  return (
    <ComboboxDropdown hidden={props.hidden}>
      <Show when={props.searchable}>
        <ComboboxSearch
          aria-label={props.searchPlaceholder}
          placeholder={props.searchPlaceholder}
          value={search()}
          onInput={(event) => setSearch(event.currentTarget.value)}
        />
      </Show>
      <ScrollArea.Autosize
        mah={
          combobox.floatingHeight() === "viewport"
            ? "var(--combobox-floating-options-max-height)"
            : props.maxDropdownHeight
        }
        type="scroll"
        scrollbarSize="var(--combobox-padding)"
        offsetScrollbars="y"
        class={props.unstyled ? undefined : compiledClass(styles.area)}
      >
        <ComboboxOptions aria-label={props.label}>
          {options(() => found().preferred)}
          <Show when={found().preferred.length > 0}>
            <div {...props.part("divider")} aria-hidden="true" />
          </Show>
          {options(() => found().others)}
        </ComboboxOptions>
        <Show when={found().preferred.length + found().others.length === 0}>
          <Show when={rendersSomething(message())}>
            <ComboboxEmpty>{message()}</ComboboxEmpty>
          </Show>
        </Show>
      </ScrollArea.Autosize>
    </ComboboxDropdown>
  );
}
