import { createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js";
import { afterFormReset } from "#/src/after-form-reset.ts";
import { newestOf } from "#/src/newest-of.ts";
import { offeredCountries, type PhoneInputCountryData } from "#/src/phone-countries.ts";
import {
  editedPhone,
  type NationalPrefixBehavior,
  type Phone,
  type PhoneEdit,
  shownText,
  untouched,
} from "#/src/phone-edit.ts";
import { detectCountry, type ResolveCountry } from "#/src/phone-number.ts";
import {
  detailsOf,
  detectedAgain,
  phoneAtTheStart,
  type PhoneInputChangeDetails,
  phoneOfTheApp,
  valueOf,
  type ValueRules,
  withAnOfferedCountry,
  withCountry,
} from "#/src/phone-value.ts";

type PhoneNumberProps = {
  readonly value?: string | null;
  readonly defaultValue?: string | null;
  readonly onChange?: (rawValue: string, details: PhoneInputChangeDetails) => void;
  readonly valueFormat: "international" | "national";
  readonly defaultCountry?: string;
  readonly preferredCountries?: readonly string[];
  readonly onlyCountries?: readonly string[];
  readonly excludeCountries?: readonly string[];
  readonly onCountryChange?: (country: PhoneInputCountryData) => void;
  readonly resolveCountry?: ResolveCountry;
  readonly international: boolean;
  readonly withExtension: boolean;
  readonly withCountryAutoDetect: boolean;
  readonly nationalPrefixBehavior: NationalPrefixBehavior;
};

type Held = { readonly phone: Phone; readonly rules: ValueRules };

const noPhone: Phone = { ...untouched, number: "", extension: undefined, country: null };

const erasures: Readonly<Record<string, PhoneEdit["erases"]>> = {
  deleteContentBackward: "back",
  deleteContentForward: "ahead",
};

const detectorOf =
  (countries: readonly PhoneInputCountryData[], resolveCountry: ResolveCountry | undefined) =>
  (number: string) =>
    detectCountry(number, countries, resolveCountry);

export function createPhoneNumber(props: PhoneNumberProps) {
  let input: HTMLInputElement | undefined;
  let selected: "nothing" | "a part" | "all" = "nothing";
  let beforeTheEdits: Phone | undefined;
  let told: string | undefined;
  const gone = new AbortController();
  onCleanup(() => gone.abort());

  const offered = createMemo(() => offeredCountries(props));
  const isNational = () => props.valueFormat === "national";
  const rules = createMemo((): ValueRules => {
    const { countries } = offered();
    return {
      countries,
      detect: detectorOf(countries, props.resolveCountry),
      international: props.international,
      national: isNational(),
      withExtension: props.withExtension,
    };
  });
  const given = () => props.value ?? undefined;
  const atTheStart = () =>
    phoneAtTheStart(given() ?? props.defaultValue ?? undefined, props.defaultCountry, rules());
  const [held, setHeld] = createSignal<Held>((before?: Held) => {
    const now = rules();
    const value = given();
    if (before === undefined) return { phone: untrack(atTheStart), rules: now };
    const { phone } = before;
    const isNews = value !== undefined && value !== valueOf(phone, now.national);
    const read = isNews
      ? phoneOfTheApp(value, phone, now)
      : value === undefined || phone.isPicked
        ? phone
        : detectedAgain(phone, before.rules, now);
    return { phone: withAnOfferedCountry(read, now), rules: now };
  });
  const phone = () => held().phone;
  const phoneNow = () => untrack(() => newestOf(phone, () => noPhone)) ?? noPhone;
  const givenNow = () => untrack(() => newestOf(given, () => undefined));
  const hold = (next: Phone) => setHeld({ phone: next, rules: untrack(rules) });

  const textNow = (next: Phone) =>
    shownText(
      next,
      untrack(() => props.international),
    );
  const lengthOf = (next: Phone) => textNow(next).length;
  const show = (next: Phone, caret?: number) => {
    if (input === undefined) return;
    const text = textNow(next);
    if (input.value !== text) input.value = text;
    if (caret !== undefined && input.matches(":focus")) input.setSelectionRange(caret, caret);
  };

  const tellTheCountry = ({ country }: Phone) => {
    const isNews = told !== undefined && country !== null && country.iso2 !== told;
    told = country?.iso2 ?? "";
    if (isNews) untrack(() => props.onCountryChange?.(country));
  };

  const settle = (next: Phone, caret: number) => {
    const from = phoneNow();
    const before = givenNow();
    const national = untrack(isNational);
    beforeTheEdits ??= from;
    hold(next);
    show(next, caret);
    tellTheCountry(next);
    const value = valueOf(next, national);
    if (value !== valueOf(from, national) || next.country !== from.country) {
      const details = detailsOf(
        next,
        untrack(() => props.withExtension),
      );
      untrack(() => props.onChange?.(value, details));
    }
    queueMicrotask(() => {
      const kept = beforeTheEdits;
      beforeTheEdits = undefined;
      const now = givenNow();
      if (gone.signal.aborted || kept === undefined || now === undefined || now !== before) return;
      if (now === valueOf(phoneNow(), national)) return;
      hold(kept);
      show(kept, Math.max(caret - lengthOf(next) + lengthOf(kept), 0));
      tellTheCountry(kept);
    });
  };

  createEffect(phone, tellTheCountry);

  afterFormReset(
    () => input,
    () => input?.form,
    () => {
      const value = givenNow();
      const next = value === undefined ? untrack(atTheStart) : phoneNow();
      hold(next);
      show(next);
    },
  );

  return {
    adopt: (element: HTMLInputElement) => {
      input = element;
    },
    offered,
    country: () => phone().country,
    text: () => shownText(phone(), props.international),
    hearTheSelection: ({ selectionStart, selectionEnd, value }: HTMLInputElement) => {
      const isAll = selectionStart === 0 && selectionEnd === value.length;
      if (isAll) selected = "all";
      else selected = selectionStart === selectionEnd ? "nothing" : "a part";
    },
    edit: (field: HTMLInputElement, event?: InputEvent | CompositionEvent) => {
      const kind = event !== undefined && "inputType" in event ? event.inputType : "";
      const isPaste = kind === "insertFromPaste";
      const next = editedPhone(
        phoneNow(),
        {
          text: field.value,
          caret: field.selectionStart ?? field.value.length,
          erases: selected === "a part" ? undefined : erasures[kind],
          replacesAll: isPaste
            ? selected === "all"
            : kind === "" && event?.type !== "compositionend",
        },
        untrack(() => ({
          ...rules(),
          nationalPrefixBehavior: props.nationalPrefixBehavior,
          withCountryAutoDetect: props.withCountryAutoDetect,
        })),
      );
      selected = "nothing";
      settle(next.phone, next.caret);
    },
    pick: (code: string) => {
      const country = untrack(offered).countries.find(({ iso2 }) => iso2 === code);
      if (country === undefined) return;
      input?.focus();
      const next = withCountry(phoneNow(), country, untrack(isNational));
      const afterTheDialCode = `+${country.dialCode} `.length;
      settle(next, untrack(() => props.international) ? afterTheDialCode : 0);
    },
  };
}
