import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { agentField } from "#/src/agent-fields.ts";
import { callHandler } from "#/src/call-handler.ts";
import { closeApartFromTheChoice } from "#/src/combobox-store.ts";
import { ComboboxDropdownTarget } from "#/src/combobox-targets.tsx";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import { createPhoneNumber } from "#/src/create-phone-number.ts";
import { createDropdownStore } from "#/src/dropdown-store.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { giveRef } from "#/src/give-ref.ts";
import { madeInInput } from "#/src/input-context.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  inputFamily,
  type InputBaseOwnProps,
  type InputControlChildren,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { ownStyle } from "#/src/option-field.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PhoneInputCountryData } from "#/src/phone-countries.ts";
import { PhoneCountryButton, PhoneCountryDropdown } from "#/src/phone-country.tsx";
import type { PhoneInputChangeDetails } from "#/src/phone-value.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const finger = "@media (pointer: coarse)";
const innerRadius = "calc(var(--input-radius) - var(--input-border-width, 0.0625rem))";

const styles = stylex.create({
  root: {
    "--phi-section-width": {
      default: "2.625rem",
      '[data-size="md"]': "3.125rem",
      '[data-size="lg"]': "3.375rem",
      '[data-size="xl"]': "3.625rem",
    },
  },
  input: {
    fontVariantNumeric: "tabular-nums",
  },
  countryButton: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default-hover"],
      },
      ":active:not(:disabled)": tokens["--osechi-color-default-hover"],
    },
    borderEndEndRadius: 0,
    borderEndStartRadius: innerRadius,
    borderStartEndRadius: 0,
    borderStartStartRadius: innerRadius,
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: { default: tokens["--osechi-cursor-type"], ":disabled": "not-allowed" },
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--input-fz)",
    gap: "0.25rem",
    height: "calc(100% - 0.125rem)",
    justifyContent: "center",
    marginInlineEnd: "0.25rem",
    marginInlineStart: "0.0625rem",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: "0.25rem",
    position: "relative",
    touchAction: "manipulation",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    whiteSpace: "nowrap",
    width: "100%",
    "::after": {
      content: { default: null, [finger]: '""' },
      insetBlock: "min(0px, (var(--input-height) - 2.625rem) / 2)",
      insetInline: "-0.0625rem -0.25rem",
      position: "absolute",
    },
  },
  countryButtonFlag: {
    alignItems: "center",
    display: "flex",
  },
  countryButtonCode: {
    fontWeight: 500,
  },
  dropdown: {},
  search: {},
  countryOption: {
    alignItems: "center",
    display: "flex",
    flexGrow: 1,
    gap: "0.5rem",
    minWidth: 0,
  },
  optionName: {
    flexGrow: 1,
    minWidth: 0,
  },
  optionDialCode: {
    color: `color-mix(in oklab, ${tokens["--osechi-color-text"]} 25%, ${tokens["--osechi-color-muted"]})`,
    fontSize: tokens["--osechi-font-size-xs"],
    fontVariantNumeric: "tabular-nums",
  },
  divider: {
    borderBlockStartColor: tokens["--osechi-color-separator"],
    borderBlockStartStyle: "solid",
    borderBlockStartWidth: "0.0625rem",
  },
});

export type PhoneInputProps = ElementProps<
  "input",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> &
    InputControlChildren<"input"> & {
      type?: never;
      /** What the browser fills in. */
      autocomplete?: JSX.InputHTMLAttributes<HTMLInputElement>["autocomplete"];
      /** The number in `valueFormat`, such as `"+12025551234"`, with an `x1234` after it for an extension. While it is given, the app keeps it and `onChange` asks for each change. */
      value?: string;
      /** The number at the start, when no `value` is given. A reset of the form brings it back. */
      defaultValue?: string;
      /** Called with the number in `valueFormat` each time the user changes it or its country. */
      onChange?: (rawValue: string, details: PhoneInputChangeDetails) => void;
      /** Whether `value`, `defaultValue` and `onChange` have the dial code. */
      valueFormat?: "international" | "national";
      /** The two letters of the country at the start, such as `"us"`. The dial code of an international value goes before it. */
      defaultCountry?: string;
      /** The countries at the top of the list, above a line, by their two letters. */
      preferredCountries?: readonly string[];
      /** The only countries of the list, by their two letters and in this order. */
      onlyCountries?: readonly string[];
      /** The countries left out of the list, by their two letters. */
      excludeCountries?: readonly string[];
      /** Called when another country is chosen, by the user, by the digits typed or by a new `value`. */
      onCountryChange?: (country: PhoneInputCountryData) => void;
      /** Gives the two letters of the country for a number whose dial code several countries share. Without it, or when it gives none of them, the area code and the priority decide. */
      resolveCountry?: (rawValue: string, countries: PhoneInputCountryData[]) => string | undefined;
      /** Puts a search field above the countries. */
      searchable?: boolean;
      /** Shows the dial code in the field. */
      international?: boolean;
      /** Takes an extension after an `x`, such as `+12025551234x1234`. */
      withExtension?: boolean;
      /** Chooses the country from the digits typed, also while one is chosen. */
      withCountryAutoDetect?: boolean;
      /** What happens to the prefix of a national number, such as the `0` of `07911 123456`: `auto` keeps a digit that could belong to the number, `strip` drops the prefix, and `preserve` keeps it. */
      nationalPrefixBehavior?: "auto" | "strip" | "preserve";
      /** Draws the flag in the button and in each option. It is given `null` while no country is chosen. Without it, the button shows the two letters. */
      renderFlag?: (country: PhoneInputCountryData | null) => JSX.Element;
      /** Draws the content of an option in place of its flag, name and dial code. */
      renderCountryOption?: (country: PhoneInputCountryData) => JSX.Element;
      /** The greatest height of the countries, a number of pixels or any CSS length. */
      maxDropdownHeight?: string | number;
      /** Whether the dropdown is open. While it is given, the app keeps it. */
      dropdownOpened?: boolean;
      /** The props of the `Combobox` around the field and its dropdown. */
      comboboxProps?: Omit<ComboboxProps, "children" | "store">;
      /** Called when the dropdown opens, or is to open while `dropdownOpened` is given. */
      onDropdownOpen?: () => void;
      /** Called when the dropdown closes, or is to close while `dropdownOpened` is given. */
      onDropdownClose?: () => void;
      /** How a selected country is scrolled into view. `instant` unless given. */
      scrollBehavior?: ScrollBehavior;
      /** Shows a chevron in the button. */
      withChevron?: boolean;
      /** Shown in the dropdown while no country has the text searched. */
      nothingFoundMessage?: JSX.Element;
      /** The placeholder and the name of the search field. */
      searchPlaceholder?: string;
      /** The name of the button while no country is chosen, and of the list. */
      selectCountryLabel?: string;
      /** Gives the name of a country in the user's language. It names the button, and the search finds it next to the English name. */
      getCountryLabel?: (country: PhoneInputCountryData) => string;
    },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<PhoneInputProps>(
  "PhoneInput",
  inputFamily,
)({
  autocomplete: "off",
  international: true,
  maxDropdownHeight: 250,
  nationalPrefixBehavior: "auto",
  searchPlaceholder: "Search countries",
  searchable: true,
  selectCountryLabel: "Select country",
  size: "sm",
  valueFormat: "international",
  withChevron: false,
  withCountryAutoDetect: false,
  withExtension: false,
});

export function PhoneInput(rawProps: PhoneInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("PhoneInput", styles, props, {
    keep: [
      "children",
      "comboboxProps",
      "defaultCountry",
      "defaultValue",
      "dropdownOpened",
      "excludeCountries",
      "getCountryLabel",
      "international",
      "maxDropdownHeight",
      "nationalPrefixBehavior",
      "nothingFoundMessage",
      "onChange",
      "onCountryChange",
      "onDropdownClose",
      "onDropdownOpen",
      "onlyCountries",
      "preferredCountries",
      "renderCountryOption",
      "renderFlag",
      "resolveCountry",
      "scrollBehavior",
      "searchPlaceholder",
      "searchable",
      "selectCountryLabel",
      "value",
      "valueFormat",
      "withChevron",
      "withCountryAutoDetect",
      "withExtension",
    ],
    wraps: Object.keys(InputBase.classes),
  });
  const phone = createPhoneNumber(props);
  const store = createDropdownStore({
    dropdownOpened: () => props.dropdownOpened,
    scrollBehavior: () => props.scrollBehavior,
    onDropdownOpen: () => {
      if (props.searchable) store.focusSearchInput();
      props.onDropdownOpen?.();
    },
    onDropdownClose: (eventSource) => {
      if (eventSource === "keyboard") store.focusTarget();
      props.onDropdownClose?.();
    },
  });
  const ownSection = madeInInput({ size: () => props.size }, () =>
    children(() => props.leftSection),
  );
  const withButton = () => !rendersSomething(ownSection());
  const buttonWidth = () =>
    props.withChevron ? "calc(var(--phi-section-width) + 1rem)" : "var(--phi-section-width)";
  const isFixed = () => props.disabled === true || props.readonly === true;
  const labelOf = (country: PhoneInputCountryData | null) =>
    country === null
      ? props.selectCountryLabel
      : (props.getCountryLabel?.(country) ?? country.name);
  const dropdown = () => part("dropdown");
  const search = () => part("search");
  return (
    <Combobox
      size={props.size ?? undefined}
      classes={{ dropdown: dropdown().class, search: search().class }}
      styles={{ dropdown: ownStyle(dropdown().style), search: ownStyle(search().style) }}
      attributes={props.attributes}
      unstyled={props.unstyled}
      {...props.comboboxProps}
      store={store}
      readOnly={isFixed()}
      onOptionSubmit={(value, option) => {
        phone.pick(String(value));
        closeApartFromTheChoice(store);
        props.comboboxProps?.onOptionSubmit?.(value, option);
      }}
    >
      <ComboboxDropdownTarget>
        {(target) => (
          <InputBase
            {...root}
            type="tel"
            value={phone.text()}
            size={props.size}
            variant={props.variant}
            leftSection={
              withButton() ? (
                <PhoneCountryButton
                  part={part}
                  country={phone.country()}
                  disabled={isFixed()}
                  label={labelOf(phone.country())}
                  renderFlag={props.renderFlag}
                  unstyled={props.unstyled}
                  withChevron={props.withChevron}
                />
              ) : (
                ownSection()
              )
            }
            leftSectionPointerEvents={
              props.leftSectionPointerEvents ?? (withButton() ? "all" : undefined)
            }
            leftSectionWidth={props.leftSectionWidth ?? (withButton() ? buttonWidth() : undefined)}
            renderRoot={(given) => {
              const native = given as JSX.InputHTMLAttributes<HTMLInputElement>;
              return agentField(
                "input",
                <input
                  {...native}
                  inputmode={native.inputmode ?? (props.withExtension ? "text" : undefined)}
                />,
                { onFilled: (element) => phone.edit(element) },
              );
            }}
            ref={(element: HTMLInputElement) => {
              phone.adopt(element);
              giveRef(target.ref, element);
              giveRef(props.ref, element);
            }}
            onInput={(event) => {
              callHandler(props.onInput, event);
              if (!event.isComposing) phone.edit(event.currentTarget, event);
            }}
            onCompositionEnd={(event) => {
              callHandler(props.onCompositionEnd, event);
              phone.edit(event.currentTarget, event);
            }}
            onPaste={(event) => {
              callHandler(props.onPaste, event);
              phone.hearPaste(event);
            }}
            onClick={(event) => {
              store.closeDropdown("mouse");
              callHandler(props.onClick, event);
            }}
          />
        )}
      </ComboboxDropdownTarget>
      <PhoneCountryDropdown
        part={part}
        country={phone.country()}
        preferred={phone.offered().preferred}
        others={phone.offered().others}
        getCountryLabel={props.getCountryLabel}
        hidden={isFixed()}
        label={props.selectCountryLabel}
        maxDropdownHeight={props.maxDropdownHeight}
        nothingFoundMessage={props.nothingFoundMessage}
        renderCountryOption={props.renderCountryOption}
        renderFlag={props.renderFlag}
        searchable={props.searchable}
        searchPlaceholder={props.searchPlaceholder}
        unstyled={props.unstyled}
      />
    </Combobox>
  );
}

PhoneInput.classes = {
  ...stableClassesLike("PhoneInput", InputBase.classes),
  countryButton: stableClass("PhoneInput", "countryButton"),
  countryButtonFlag: stableClass("PhoneInput", "countryButtonFlag"),
  countryButtonCode: stableClass("PhoneInput", "countryButtonCode"),
  dropdown: stableClass("PhoneInput", "dropdown"),
  search: stableClass("PhoneInput", "search"),
  countryOption: stableClass("PhoneInput", "countryOption"),
  optionDialCode: stableClass("PhoneInput", "optionDialCode"),
  optionName: stableClass("PhoneInput", "optionName"),
  divider: stableClass("PhoneInput", "divider"),
};
PhoneInput.extend = extend<PhoneInputProps>;
PhoneInput.withProps = withProps(PhoneInput);
