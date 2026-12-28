import {
  Box,
  Button,
  type OsechiColorScheme,
  type OsechiColorSchemeManager,
  createComputedColorScheme,
  createColorScheme,
  OsechiProvider,
  TextInput,
} from "@osechi/core";
import { pageColorSchemeManager } from "#/src/page-color-scheme.ts";
import { createSignal } from "solid-js";
import {
  colorSchemeId,
  colorSchemeSection,
  forcedSection,
  memorySection,
  schemeButtons,
  schemeTexts,
} from "#/src/sections/color-scheme-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

function ChosenScheme(props: { label: string }) {
  const { colorScheme } = createColorScheme();
  return (
    <p>
      {props.label}: <output aria-label={props.label}>{colorScheme()}</output>
    </p>
  );
}

function ForcedControls() {
  const { setColorScheme, toggleColorScheme, clearColorScheme } = createColorScheme();
  return (
    <>
      <Button onClick={() => setColorScheme("light")}>{schemeButtons.forcedLight}</Button>
      <Button onClick={toggleColorScheme}>{schemeButtons.forcedToggle}</Button>
      <Button onClick={clearColorScheme}>{schemeButtons.forcedClear}</Button>
    </>
  );
}

function ForcedScheme() {
  let section: HTMLElement | undefined;
  return (
    <section aria-label={forcedSection} ref={(node: HTMLElement) => (section = node)}>
      <OsechiProvider
        forceColorScheme="dark"
        colorSchemeManager={pageColorSchemeManager()}
        getRootElement={() => section}
      >
        <ChosenScheme label={schemeTexts.forcedChosen} />
        <ForcedControls />
        <Box lightHidden display="flex">
          {schemeTexts.forcedShownInDark}
        </Box>
        <Box darkHidden display="flex">
          {schemeTexts.forcedShownInLight}
        </Box>
        <TextInput aria-label={schemeTexts.forcedInput} />
      </OsechiProvider>
    </section>
  );
}

function MemoryControls(props: { held: () => OsechiColorScheme | undefined }) {
  const { colorScheme, setColorScheme, clearColorScheme } = createColorScheme();
  return (
    <>
      <Button onClick={() => setColorScheme("dark")}>{schemeButtons.memoryDark}</Button>
      <Button onClick={clearColorScheme}>{schemeButtons.memoryClear}</Button>
      <p>
        {schemeTexts.memoryChosen}:{" "}
        <output aria-label={schemeTexts.memoryChosen}>{colorScheme()}</output>
      </p>
      <p>
        {schemeTexts.memoryHeld}:{" "}
        <output aria-label={schemeTexts.memoryHeld}>
          {props.held() ?? schemeTexts.memoryNothing}
        </output>
      </p>
    </>
  );
}

function MemoryScheme() {
  const [held, setHeld] = createSignal<OsechiColorScheme>();
  const manager: OsechiColorSchemeManager = {
    get: (defaultValue) => held() ?? defaultValue,
    set: setHeld,
    clear: () => setHeld(undefined),
    subscribe: () => undefined,
    unsubscribe: () => undefined,
  };
  let section: HTMLElement | undefined;
  return (
    <section aria-label={memorySection} ref={(node: HTMLElement) => (section = node)}>
      <OsechiProvider colorSchemeManager={manager} getRootElement={() => section}>
        <MemoryControls held={held} />
        <Box lightHidden display="flex">
          {schemeTexts.memoryShownInDark}
        </Box>
      </OsechiProvider>
    </section>
  );
}

export function ColorSchemeSection() {
  const { setColorScheme, toggleColorScheme, clearColorScheme } = createColorScheme();
  const computedScheme = createComputedColorScheme();
  return (
    <section id={colorSchemeId} aria-label={colorSchemeSection}>
      <Button onClick={() => setColorScheme("light")}>{schemeButtons.light}</Button>
      <Button onClick={() => setColorScheme("dark")}>{schemeButtons.dark}</Button>
      <Button onClick={() => setColorScheme("auto")}>{schemeButtons.auto}</Button>
      <Button onClick={toggleColorScheme}>{schemeButtons.toggle}</Button>
      <Button onClick={clearColorScheme}>{schemeButtons.clear}</Button>
      <ChosenScheme label={schemeTexts.chosen} />
      <p>
        {schemeTexts.computed}:{" "}
        <output aria-label={schemeTexts.computed}>{computedScheme()}</output>
      </p>
      <Box lightHidden>{schemeTexts.shownInDark}</Box>
      <Box darkHidden>{schemeTexts.shownInLight}</Box>
      <Box lightHidden darkHidden>
        {schemeTexts.hiddenInBoth}
      </Box>
      <Box lightHidden style={{ display: "flex" }}>
        {schemeTexts.flexShownInDark}
      </Box>
      <TextInput aria-label={schemeTexts.pageInput} />
      <ForcedScheme />
      <MemoryScheme />
    </section>
  );
}

placeOnPage(ColorSchemeSection, 370);
