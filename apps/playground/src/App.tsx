import "temporal-polyfill/global";
import { createTheme, DirectionProvider, OsechiProvider } from "@osechi/core";
import { AgentFields } from "@osechi/core/agent";
import { createEffect, For } from "solid-js";
import { DiagnosticProbe } from "#/src/diagnostic-probe.tsx";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { pageParameterValues } from "#/src/page-parameter.ts";
import {
  inPageOrder,
  type SectionModule,
  sectionParameter,
  sectionsNamed,
} from "#/src/section-order.ts";
import { pageColorScheme, pageColorSchemeManager } from "#/src/page-color-scheme.ts";
import {
  themedByTheProvider,
  themedFontFamily,
  themedSpacing,
} from "#/src/sections/theme-setups.ts";
import { styleNonce } from "#/src/style-nonce.ts";
import "#/src/app.css";
import "@osechi/core/styles.css";
import "@osechi/animated/styles.css";
import "@osechi/carousel/styles.css";
import "@osechi/data-grid/styles.css";
import "@osechi/dates/styles.css";
import "@osechi/dropzone/styles.css";

const sectionModules = import.meta.glob<SectionModule>("./sections/*Section.tsx", { eager: true });
const playgroundTheme = createTheme({ spacing: themedSpacing, fontFamily: themedFontFamily });

export default function App() {
  const sections = inPageOrder(
    sectionsNamed(sectionModules, pageParameterValues(sectionParameter)),
  );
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
          <AgentFields>
            <For each={sections}>{(Section) => <Section />}</For>
          </AgentFields>
          <DiagnosticProbe />
        </main>
      </DirectionProvider>
    </OsechiProvider>
  );
}
