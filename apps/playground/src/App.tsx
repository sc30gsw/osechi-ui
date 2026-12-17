import { createTheme, DirectionProvider, OsechiProvider } from "@osechi/core";
import { createEffect } from "solid-js";
import { DiagnosticProbe } from "#/src/diagnostic-probe.tsx";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { AccordionSection } from "#/src/sections/AccordionSection.tsx";
import { BoxSection } from "#/src/sections/BoxSection.tsx";
import { ButtonSection } from "#/src/sections/ButtonSection.tsx";
import { CenterSection } from "#/src/sections/CenterSection.tsx";
import { CollapseSection } from "#/src/sections/CollapseSection.tsx";
import { PortalSection } from "#/src/sections/PortalSection.tsx";
import { ColorSchemeSection } from "#/src/sections/ColorSchemeSection.tsx";
import { ColourVariantsSection } from "#/src/sections/ColourVariantsSection.tsx";
import { ContainerSection } from "#/src/sections/ContainerSection.tsx";
import { DirectionSection } from "#/src/sections/DirectionSection.tsx";
import { ChangingPropsSection } from "#/src/sections/ChangingPropsSection.tsx";
import { FlexSection } from "#/src/sections/FlexSection.tsx";
import { GridSection } from "#/src/sections/GridSection.tsx";
import { GroupSection } from "#/src/sections/GroupSection.tsx";
import { LoaderSection } from "#/src/sections/LoaderSection.tsx";
import { ModalPartsSection } from "#/src/sections/ModalPartsSection.tsx";
import { ModalSection } from "#/src/sections/ModalSection.tsx";
import { ModalStackSection } from "#/src/sections/ModalStackSection.tsx";
import { PrimitivesSection } from "#/src/sections/PrimitivesSection.tsx";
import { SizeRadiusMotionSection } from "#/src/sections/SizeRadiusMotionSection.tsx";
import { SimpleGridSection } from "#/src/sections/SimpleGridSection.tsx";
import { SpaceSection } from "#/src/sections/SpaceSection.tsx";
import { StackSection } from "#/src/sections/StackSection.tsx";
import { StylesApiSection } from "#/src/sections/StylesApiSection.tsx";
import { TabsSection } from "#/src/sections/TabsSection.tsx";
import { TabsLooksSection } from "#/src/sections/TabsLooksSection.tsx";
import { TextInputSection } from "#/src/sections/TextInputSection.tsx";
import { InputSection } from "#/src/sections/InputSection.tsx";
import { UnstyledButtonSection } from "#/src/sections/UnstyledButtonSection.tsx";
import { ButtonStatesSection } from "#/src/sections/ButtonStatesSection.tsx";
import { CloseButtonSection } from "#/src/sections/CloseButtonSection.tsx";
import { OverlaySection } from "#/src/sections/OverlaySection.tsx";
import { pageColorScheme, pageColorSchemeManager } from "#/src/page-color-scheme.ts";
import {
  themedByTheProvider,
  themedFontFamily,
  themedSpacing,
} from "#/src/sections/theme-setups.ts";
import { ThemeDefaultsSection } from "#/src/sections/ThemeDefaultsSection.tsx";
import { ThemeSection } from "#/src/sections/ThemeSection.tsx";
import { EnvSection } from "#/src/sections/EnvSection.tsx";
import { ColourFunctionsSection } from "#/src/sections/ColourFunctionsSection.tsx";
import { ThemeColoursSection } from "#/src/sections/ThemeColoursSection.tsx";
import { CssVariablesSection } from "#/src/sections/CssVariablesSection.tsx";
import { SchemeFadeSection } from "#/src/sections/SchemeFadeSection.tsx";
import { styleNonce } from "#/src/style-nonce.ts";
import "#/src/app.css";
import "@osechi/core/styles.css";

const playgroundTheme = createTheme({ spacing: themedSpacing, fontFamily: themedFontFamily });

export default function App() {
  createEffect(
    () => undefined,
    () => document.documentElement.setAttribute(hydratedMark, ""),
  );
  return (
    <OsechiProvider
      theme={playgroundTheme}
      cssVariablesSelector={`[${themedByTheProvider}]`}
      getStyleNonce={styleNonce}
      defaultColorScheme={pageColorScheme}
      colorSchemeManager={pageColorSchemeManager()}
    >
      <DirectionProvider>
        <main>
          <h1>Osechi playground</h1>
          <ButtonSection />
          <ButtonStatesSection />
          <UnstyledButtonSection />
          <CloseButtonSection />
          <OverlaySection />
          <LoaderSection />
          <ChangingPropsSection />
          <AccordionSection />
          <CollapseSection />
          <PortalSection />
          <EnvSection />
          <InputSection />
          <TextInputSection />
          <SchemeFadeSection />
          <CssVariablesSection />
          <ColourFunctionsSection />
          <ThemeColoursSection />
          <ModalSection />
          <ModalPartsSection />
          <ModalStackSection />
          <BoxSection />
          <StylesApiSection />
          <SpaceSection />
          <CenterSection />
          <StackSection />
          <GroupSection />
          <FlexSection />
          <ContainerSection />
          <SimpleGridSection />
          <GridSection />
          <TabsSection />
          <TabsLooksSection />
          <ThemeSection />
          <ThemeDefaultsSection />
          <ColourVariantsSection />
          <SizeRadiusMotionSection />
          <ColorSchemeSection />
          <DirectionSection />
          <PrimitivesSection />
          <DiagnosticProbe />
        </main>
      </DirectionProvider>
    </OsechiProvider>
  );
}
