import { Button, createTheme, OsechiProvider } from "@osechi/core";
import { createSignal } from "solid-js";
import {
  themeInheritHeading,
  themeInheritId,
  themeInheritNames,
  themeInheritRadius,
  themeInheritScope,
  themeInheritSection,
  themeInheritSwitchScope,
} from "#/src/sections/theme-inherit-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const outerTheme = createTheme({
  primaryColor: "grape",
  defaultRadius: themeInheritRadius,
  components: { Button: { defaultProps: { variant: "outline" } } },
});

export function ThemeInheritSection() {
  const [inherit, setInherit] = createSignal(true);
  return (
    <section id={themeInheritId} aria-label={themeInheritSection}>
      <h2>
        <a href={themeInheritHeading.href}>{themeInheritHeading.link}</a>
      </h2>
      <OsechiProvider theme={outerTheme} cssVariablesSelector={`#${themeInheritId}`}>
        <OsechiProvider inherit={false} cssVariablesSelector={`.${themeInheritSwitchScope}`}>
          <div class={themeInheritSwitchScope}>
            <Button onClick={() => setInherit((now) => !now)}>
              {inherit() ? themeInheritNames.leave : themeInheritNames.follow}
            </Button>
          </div>
        </OsechiProvider>
        <Button>{themeInheritNames.outer}</Button>
        <OsechiProvider inherit={inherit()} cssVariablesSelector={`.${themeInheritScope}`}>
          <div class={themeInheritScope}>
            <Button>{themeInheritNames.inner}</Button>
          </div>
        </OsechiProvider>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeInheritSection, 345);
