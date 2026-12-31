import { Box, PhoneInput, type PhoneInputCountryData, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  phoneInputSectionId,
  phoneNames,
  phonePortal,
  searchName,
} from "#/src/sections/phone-input-setups.ts";

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

const flagOf = (country: PhoneInputCountryData | null) =>
  country === null ? undefined : (
    <span aria-hidden="true">
      {String.fromCodePoint(
        ...[0, 1].map((place) => 0x1f1e6 + country.iso2.charCodeAt(place) - 97),
      )}
    </span>
  );

export function PhoneInputSection() {
  const [mobile, setMobile] = createSignal("");
  const [office, setOffice] = createSignal("");
  const [held, setHeld] = createSignal("+12025551234");
  const [national, setNational] = createSignal("");
  return (
    <Box component="section" id={phoneInputSectionId} aria-label="PhoneInput">
      <Stack>
        <PhoneInput
          label={phoneNames.mobile}
          description={mobile() === "" ? "No number yet" : `The number is ${mobile()}`}
          comboboxProps={inThePortal(phonePortal)}
          rootRef={refOf("PhoneInput")}
          nothingFoundMessage="No such country"
          preferredCountries={["jp", "us"]}
          searchPlaceholder={searchName}
          withChevron
          onChange={(next) => setMobile(next)}
        />
        <PhoneInput
          label={phoneNames.office}
          description={office() === "" ? "An x starts an extension" : `Call ${office()}`}
          defaultCountry="us"
          onlyCountries={["us", "ca", "gb", "de"]}
          renderFlag={flagOf}
          searchable={false}
          withExtension
          onChange={(_value, { formattedValue }) => setOffice(formattedValue)}
        />
        <PhoneInput
          label={phoneNames.held}
          description={`The app holds ${held()}`}
          value={held()}
          onChange={(next) => {
            if (next.length <= 12) setHeld(next);
          }}
        />
        <PhoneInput
          label={phoneNames.national}
          description={national() === "" ? "Without the dial code" : `The app reads ${national()}`}
          defaultCountry="gb"
          international={false}
          valueFormat="national"
          onChange={(next) => setNational(next)}
        />
        <PhoneInput label={phoneNames.disabled} defaultValue="+442079460000" disabled />
      </Stack>
    </Box>
  );
}

placeOnPage(PhoneInputSection, 133.8);
