import {
  Box,
  Button,
  createColorScheme,
  type OsechiColorScheme,
  type OsechiColorSchemeManager,
  OsechiProvider,
} from "@osechi/core";
import { createSignal, onSettled, Show } from "solid-js";
import {
  schemeFadeHeading,
  schemeFadeId,
  schemeFadeNames,
  schemeFadeSection,
  schemeFadeSeconds,
} from "#/src/sections/scheme-fade-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const stopRule = 'style[data-osechi-rules="transition-stop"]';

function Probe(props: { keep: () => boolean }) {
  const { colorScheme, toggleColorScheme } = createColorScheme({ keepTransitions: props.keep });
  return (
    <>
      <Button onClick={toggleColorScheme}>{schemeFadeNames.switch}</Button>
      <p>
        {schemeFadeNames.scheme}:{" "}
        <output aria-label={schemeFadeNames.scheme}>{colorScheme()}</output>
      </p>
    </>
  );
}

export function SchemeFadeSection() {
  const [held, setHeld] = createSignal<OsechiColorScheme>();
  const [keep, setKeep] = createSignal(false);
  const [probed, setProbed] = createSignal(true);
  const [stops, setStops] = createSignal(0);
  const manager: OsechiColorSchemeManager = {
    get: (defaultValue) => held() ?? defaultValue,
    set: setHeld,
    clear: () => setHeld(undefined),
    subscribe: () => undefined,
    unsubscribe: () => undefined,
  };
  let section: HTMLElement | undefined;
  onSettled(() => {
    const watch = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.matches(stopRule)) setStops((count) => count + 1);
        }
      }
    });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  });
  return (
    <section
      id={schemeFadeId}
      aria-label={schemeFadeSection}
      ref={(node: HTMLElement) => (section = node)}
    >
      <h2>
        <a href={schemeFadeHeading.href}>{schemeFadeHeading.link}</a>
      </h2>
      <OsechiProvider colorSchemeManager={manager} getRootElement={() => section}>
        <label>
          <input
            type="checkbox"
            checked={keep()}
            onChange={(event) => setKeep(event.currentTarget.checked)}
          />
          {schemeFadeNames.keep}
        </label>
        <Show when={probed()}>
          <Probe keep={keep} />
        </Show>
        <Button onClick={() => setProbed((now) => !now)}>
          {probed() ? schemeFadeNames.remove : schemeFadeNames.add}
        </Button>
        <Box
          bg="surface"
          p="md"
          aria-label={schemeFadeNames.box}
          style={{ transition: `background-color ${schemeFadeSeconds}s linear` }}
        >
          {schemeFadeNames.box}
        </Box>
      </OsechiProvider>
      <p>
        {schemeFadeNames.stops}: <output aria-label={schemeFadeNames.stops}>{stops()}</output>
      </p>
    </section>
  );
}

placeOnPage(SchemeFadeSection, 140);
