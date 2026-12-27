import {
  Box,
  Button,
  type ButtonProps,
  createTheme,
  OsechiProvider,
  Stack,
  TextInput,
} from "@osechi/core";
import { createSignal } from "solid-js";
import {
  themeDefaultsNames,
  themeDefaultsSection,
  themeDefaultsValues,
} from "#/src/sections/theme-defaults-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const themeWithDefaultVariant = (variant: ButtonProps["variant"]) =>
  createTheme({
    components: {
      Button: {
        defaultProps: { variant, size: themeDefaultsValues.size },
        classes: { root: themeDefaultsValues.rootClass },
      },
    },
  });

const firstTheme = themeWithDefaultVariant(themeDefaultsValues.variant);
const switchedTheme = themeWithDefaultVariant(themeDefaultsValues.switchedVariant);

const colouredTheme = createTheme({
  components: { Button: { styles: { root: { color: themeDefaultsValues.themeColour } } } },
});

const LinkButton = Button.withProps({
  component: "a",
  href: themeDefaultsValues.linkHref,
  size: themeDefaultsValues.linkSize,
});

export function ThemeDefaultsSection() {
  const [switched, setSwitched] = createSignal(false);
  const variant = () =>
    switched() ? themeDefaultsValues.switchedVariant : themeDefaultsValues.variant;

  return (
    <Box
      component="section"
      id={themeDefaultsValues.linkHref.slice(1)}
      aria-label={themeDefaultsSection}
    >
      <p>
        Theme: Button variant {variant()}, size {themeDefaultsValues.size}, classes.root{" "}
        {themeDefaultsValues.rootClass}. Link withProps: size {themeDefaultsValues.linkSize}, href{" "}
        {themeDefaultsValues.linkHref}. Own props: variant {themeDefaultsValues.ownVariant}, size{" "}
        {themeDefaultsValues.ownSize}.
      </p>
      <Button
        aria-pressed={switched() ? "true" : "false"}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setSwitched((current) => !current)}
      >
        {themeDefaultsNames.switchVariant}
      </Button>
      <OsechiProvider theme={switched() ? switchedTheme : firstTheme} withCssVariables={false}>
        <Button>{themeDefaultsNames.fromTheme}</Button>
        <Button variant={themeDefaultsValues.ownVariant} size={themeDefaultsValues.ownSize}>
          {themeDefaultsNames.ownProps}
        </Button>
        <LinkButton>{themeDefaultsNames.link}</LinkButton>
        <Stack>
          <TextInput aria-label={themeDefaultsNames.keptInput} />
        </Stack>
      </OsechiProvider>
      <OsechiProvider theme={colouredTheme} withCssVariables={false}>
        <Button>{themeDefaultsNames.themeColour}</Button>
        <Button c={themeDefaultsValues.ownColour}>{themeDefaultsNames.ownColour}</Button>
      </OsechiProvider>
    </Box>
  );
}

placeOnPage(ThemeDefaultsSection, 340);
