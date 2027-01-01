import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const phoneInput = (props: PropsOf<"PhoneInput"> = {}) =>
  fixture("PhoneInput", { "aria-label": "Phone", defaultCountry: "us", ...props });

const opened = phoneInput({
  dropdownOpened: true,
  onlyCountries: ["us", "jp"],
  preferredCountries: ["us"],
  comboboxProps: { withinPortal: false },
});

const input = { at: { part: "input" } } as const;
const button = { at: { part: "countryButton" } } as const;
const code = { at: { part: "countryButtonCode" } } as const;
const dialCode = { at: { part: "optionDialCode" } } as const;
const divider = { at: { part: "divider" } } as const;

export const phoneInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(phoneInput(), "background-color", visualReference[scheme].surface, undefined, {
      ...input,
      scheme,
    }),
    looks(phoneInput(), "color", visualReference[scheme].foreground, undefined, {
      ...button,
      scheme,
    }),
    looks(
      phoneInput(),
      "background-color",
      mix(visualReference[scheme].foreground, 6, "transparent"),
      undefined,
      { ...button, scheme },
    ),
    looks(
      phoneInput(),
      "background-color",
      mix(visualReference[scheme].foreground, 12, "transparent"),
      undefined,
      { ...button, scheme, state: "hover" },
    ),
    looks(
      opened,
      "color",
      mix(visualReference[scheme].foreground, 25, visualReference[scheme].muted),
      undefined,
      { ...dialCode, scheme },
    ),
  ]),
  looks(phoneInput(), "height", "40px", undefined, input),
  looks(phoneInput(), "padding-inline-start", "42px", undefined, input),
  looks(phoneInput({ size: "md" }), "padding-inline-start", "50px", undefined, input),
  looks(phoneInput({ size: "lg" }), "padding-inline-start", "54px", undefined, input),
  looks(phoneInput({ size: "xl" }), "padding-inline-start", "58px", undefined, input),
  looks(phoneInput({ withChevron: true }), "padding-inline-start", "58px", undefined, input),
  looks(phoneInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, input),
  looks(phoneInput({ error: "Wrong" }), "outline-width", "1px", undefined, input),
  looks(phoneInput(), "cursor", "pointer", undefined, button),
  looks(phoneInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, button),
  looks(phoneInput(), "font-weight", "500", undefined, code),
  looks(opened, "font-size", "12px", undefined, dialCode),
  looks(opened, "border-top-width", "1px", undefined, divider),
];
