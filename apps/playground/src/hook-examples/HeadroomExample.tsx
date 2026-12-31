import { Checkbox, Paper, Text } from "@osechi/core";
import { createHeadroom } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { LongPage } from "#/src/hook-examples/LongPage.tsx";
import { Readout } from "#/src/Readout.tsx";

export function HeadroomExample() {
  const [shown, setShown] = createSignal(false);
  const [slowly, setSlowly] = createSignal(false);
  const [calls, setCalls] = createSignal<readonly string[]>([]);
  const record = (name: string) => () => setCalls((current) => [...current, name].slice(-3));
  const { pinned, scrollProgress } = createHeadroom({
    fixedAt: 120,
    scrollDistance: () => (slowly() ? 400 : 100),
    onPin: record("onPin"),
    onFix: record("onFix"),
    onRelease: record("onRelease"),
  });

  return (
    <LongPage>
      <Checkbox
        label="Show the header at the top of the window"
        checked={shown()}
        onChange={(event) => setShown(event.currentTarget.checked)}
      />
      <Checkbox
        label="Hide it over 400 pixels, not 100"
        checked={slowly()}
        onChange={(event) => setSlowly(event.currentTarget.checked)}
      />
      <Text>Scroll the page down, then up.</Text>
      <Readout label="Header" value={pinned() ? "showing" : "hidden"} />
      <Readout label="Percent showing" value={Math.round(scrollProgress() * 100)} />
      <Readout label="Last calls" value={calls().join(", ")} />
      <Show when={shown()}>
        <Paper
          p="md"
          withBorder
          pos="fixed"
          inset="0 0 auto 0"
          style={{ translate: `0 ${(scrollProgress() - 1) * 100}%`, "z-index": 10 }}
        >
          Osechi
        </Paper>
      </Show>
    </LongPage>
  );
}
