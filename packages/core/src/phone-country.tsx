import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, createSignal, For, Show, untrack } from "solid-js";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import { type ComboboxStore, closeApartFromTheChoice } from "#/src/combobox-store.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import { ComboboxChevron } from "#/src/ComboboxChevron.tsx";
import { ComboboxDropdown } from "#/src/ComboboxDropdown.tsx";
import { ComboboxEmpty } from "#/src/ComboboxEmpty.tsx";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import { ComboboxOptions } from "#/src/ComboboxOptions.tsx";
import { ComboboxSearch } from "#/src/ComboboxSearch.tsx";
import { createComboboxTargetProps } from "#/src/create-combobox-target-props.ts";
import { opensQuickly, ownStyle } from "#/src/option-field.tsx";
import { createMarkOnceChanged, createMarkOnOpening } from "#/src/option-marks.ts";
import {
  besideTheSearch,
  roomForAFinger,
  scrollbarAtTheEdge,
} from "#/src/options-dropdown-look.ts";
import { OptionsScrollArea } from "#/src/options-scroll-area.tsx";
import { compiledClass } from "#/src/part-sources.ts";
import { type PhoneInputCountryData, searchedCountries } from "#/src/phone-countries.ts";
import { usePopover } from "#/src/popover-context.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { scaled } from "#/src/scale.ts";
import type { Style } from "#/src/styles-api.ts";
import { SoleTarget } from "#/src/sole-target.tsx";

type Country = PhoneInputCountryData;

type PartName =
  | "dropdown"
  | "search"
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
            {props.renderFlag ? (
              props.renderFlag(props.country)
            ) : (
              <Globe unstyled={props.unstyled} />
            )}
          </span>
        }
      >
        <span {...props.part("countryButtonCode")}>{code()}</span>
      </Show>
      <Show when={props.withChevron}>
        <ComboboxChevron size={scaled("0.75rem")} unstyled={props.unstyled} />
      </Show>
    </button>
  );
}

function Divider(props: { readonly part: PartLook }) {
  const divider = props.part("divider");
  return <div {...divider} aria-hidden="true" />;
}

type CountriesProps = {
  readonly of: {
    readonly attributes?: ComboboxProps["attributes"];
    readonly comboboxProps?: Omit<ComboboxProps, "children" | "store">;
    readonly getCountryLabel?: (country: Country) => string;
    readonly maxDropdownHeight: string | number;
    readonly nothingFoundMessage?: JSX.Element;
    readonly renderCountryOption?: (country: Country) => JSX.Element;
    readonly renderFlag?: (country: Country | null) => JSX.Element;
    readonly searchPlaceholder: string;
    readonly searchable: boolean;
    readonly selectCountryLabel: string;
    readonly size?: ComboboxProps["size"] | null;
    readonly unstyled?: boolean;
  };
  readonly part: PartLook;
  readonly country: Country | null;
  readonly offered: { readonly preferred: readonly Country[]; readonly others: readonly Country[] };
  readonly readOnly: boolean;
};

type WithCountriesProps = CountriesProps & {
  readonly store: ComboboxStore;
  readonly onPicked: (iso2: string) => void;
  readonly children: JSX.Element;
};

function BesideTheField(props: { readonly children: JSX.Element }) {
  const popover = usePopover("PhoneInput");
  return (
    <SoleTarget
      given={{ ref: [popover.floating.setTargetWithoutTrigger] }}
      refusal="PhoneInput renders one field."
      toTheFieldInside
    >
      {props.children}
    </SoleTarget>
  );
}

export function WithCountries(props: WithCountriesProps) {
  const store = untrack(() => props.store);
  const dropdown = () => props.part("dropdown");
  const search = () => props.part("search");
  return (
    <Combobox
      size={props.of.size ?? undefined}
      classes={{ dropdown: dropdown().class, search: search().class }}
      styles={{ dropdown: ownStyle(dropdown().style), search: ownStyle(search().style) }}
      attributes={props.of.attributes}
      unstyled={props.of.unstyled}
      transitionProps={opensQuickly}
      {...props.of.comboboxProps}
      store={store}
      readOnly={props.readOnly}
      onOptionSubmit={(value, option) => {
        props.onPicked(String(value));
        closeApartFromTheChoice(store);
        props.of.comboboxProps?.onOptionSubmit?.(value, option);
      }}
    >
      <BesideTheField>{props.children}</BesideTheField>
      <CountryDropdown {...props} />
    </Combobox>
  );
}

type Typed = { readonly text: string; readonly byTheUser: boolean };

const nothingTyped: Typed = { text: "", byTheUser: false };

function CountryDropdown(props: CountriesProps) {
  const { store } = useCombobox("PhoneInput");
  const message = children(() => props.of.nothingFoundMessage);
  const [typed, setTyped] = createSignal<Typed>((before = nothingTyped) =>
    store.dropdownOpened() ? nothingTyped : before,
  );
  const search = () => typed().text;
  const found = createMemo(() => ({
    preferred: searchedCountries(props.offered.preferred, search(), props.of.getCountryLabel),
    others: searchedCountries(props.offered.others, search(), props.of.getCountryLabel),
  }));
  createMarkOnOpening({ store, selectsFirstOnOpen: () => false, isSearching: () => false });
  createMarkOnceChanged(() => props.offered, { store, isSearching: () => search() !== "" });
  createEffect(
    typed,
    ({ byTheUser }) => {
      if (byTheUser && store.isDropdownOpened()) store.selectFirstOption();
    },
    { defer: true },
  );
  const options = (list: () => readonly Country[]) => (
    <For each={list()} keyed={({ iso2 }) => iso2}>
      {(country) => (
        <ComboboxOption
          value={country().iso2}
          active={country().iso2 === props.country?.iso2}
          class={roomForAFinger(props.of.unstyled)}
        >
          {props.of.renderCountryOption ? (
            props.of.renderCountryOption(country())
          ) : (
            <span {...props.part("countryOption")}>
              {props.of.renderFlag?.(country())}
              <span {...props.part("optionName")}>{country().name}</span>
              <span {...props.part("optionDialCode")}>+{country().dialCode}</span>
            </span>
          )}
        </ComboboxOption>
      )}
    </For>
  );
  const isEmpty = () => found().preferred.length + found().others.length === 0;
  const isBlank = () => isEmpty() && !props.of.searchable && !rendersSomething(message());
  return (
    <ComboboxDropdown
      hidden={props.readOnly || isBlank()}
      class={props.of.searchable ? besideTheSearch(props.of.unstyled) : undefined}
      onMouseDown={(event) => {
        if (event.target !== untrack(store.searchInput)) event.preventDefault();
      }}
    >
      <Show when={props.of.searchable}>
        <ComboboxSearch
          aria-label={props.of.searchPlaceholder}
          placeholder={props.of.searchPlaceholder}
          value={search()}
          onInput={(event) => setTyped({ text: event.currentTarget.value, byTheUser: true })}
        />
      </Show>
      <OptionsScrollArea
        maxDropdownHeight={props.of.maxDropdownHeight}
        class={scrollbarAtTheEdge(props.of.unstyled)}
      >
        <ComboboxOptions aria-label={props.of.selectCountryLabel}>
          {options(() => found().preferred)}
          <Show when={found().preferred.length > 0}>
            <Divider part={props.part} />
          </Show>
          {options(() => found().others)}
        </ComboboxOptions>
        <Show when={isEmpty() && rendersSomething(message())}>
          <ComboboxEmpty>{message()}</ComboboxEmpty>
        </Show>
      </OptionsScrollArea>
    </ComboboxDropdown>
  );
}
