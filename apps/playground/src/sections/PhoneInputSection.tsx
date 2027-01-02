import { Box, PhoneInput, type PhoneInputCountryData, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  noCountryName,
  officePortal,
  phoneInputSectionId,
  phoneNames,
  phonePortal,
  searchName,
} from "#/src/sections/phone-input-setups.ts";

const inThePortal = (id: string) => ({
  portalProps: { id, class: phonePortal, reuseTargetNode: false },
});

const flags = import.meta.glob<string>("../flags/*.svg", {
  eager: true,
  import: "default",
  query: "?url",
});

const flagOf = (country: PhoneInputCountryData | null) => (
  <img src={flags[`../flags/${country?.iso2 ?? "xx"}.svg`]} alt="" width="20" height="20" />
);

const localNames: Readonly<Record<string, string>> = { ca: "Kanada", de: "Deutschland", us: "USA" };

const localNameOf = ({ iso2, name }: PhoneInputCountryData) => localNames[iso2] ?? name;

export function PhoneInputSection() {
  const [mobile, setMobile] = createSignal("");
  const [country, setCountry] = createSignal("no country");
  const [officeOpened, setOfficeOpened] = createSignal(false);
  const [office, setOffice] = createSignal("");
  const [held, setHeld] = createSignal("+12025551234");
  const [national, setNational] = createSignal("");
  return (
    <Box component="section" id={phoneInputSectionId} aria-label="PhoneInput">
      <Stack>
        <PhoneInput
          label={phoneNames.mobile}
          description={
            mobile() === "" ? "No number yet" : `The number is ${mobile()} in ${country()}`
          }
          comboboxProps={inThePortal(phonePortal)}
          rootRef={refOf("PhoneInput")}
          nothingFoundMessage="No such country"
          preferredCountries={["jp", "us"]}
          searchPlaceholder={searchName}
          selectCountryLabel={noCountryName}
          autocomplete="tel"
          maxDropdownHeight={300}
          scrollBehavior="auto"
          withChevron
          onChange={(next) => setMobile(next)}
          onCountryChange={({ name }) => setCountry(name)}
        />
        <PhoneInput
          label={phoneNames.office}
          description={office() === "" ? "An x starts an extension" : `Call ${office()}`}
          defaultCountry="us"
          onlyCountries={["us", "ca", "gb", "de"]}
          comboboxProps={inThePortal(officePortal)}
          renderFlag={flagOf}
          searchable={false}
          dropdownOpened={officeOpened()}
          onDropdownOpen={() => setOfficeOpened(true)}
          onDropdownClose={() => setOfficeOpened(false)}
          withExtension
          onChange={(_value, { formattedValue }) => setOffice(formattedValue)}
        />
        <PhoneInput
          label={phoneNames.held}
          description={`The app holds ${held()}`}
          excludeCountries={["ca"]}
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
          nationalPrefixBehavior="strip"
          onChange={(next) => setNational(next)}
        />
        <PhoneInput
          label={phoneNames.local}
          onlyCountries={["ca", "de", "us"]}
          getCountryLabel={localNameOf}
          renderCountryOption={(shown) => `${localNameOf(shown)} (+${shown.dialCode})`}
          resolveCountry={() => "ca"}
          withCountryAutoDetect
        />
        <PhoneInput label={phoneNames.disabled} defaultValue="+442079460000" disabled />
      </Stack>
    </Box>
  );
}

placeOnPage(PhoneInputSection, 133.8);
