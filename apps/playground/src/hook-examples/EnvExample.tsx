import { Checkbox, createEnv, OsechiProvider, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

function CurrentEnv() {
  const env = createEnv();
  return <Readout label="Current environment" value={env()} />;
}

export function EnvExample() {
  const [testing, setTesting] = createSignal(false);
  let part: HTMLElement | undefined;

  return (
    <Stack gap="sm">
      <Checkbox
        label="Run this part as a test does"
        checked={testing()}
        onChange={(event) => setTesting(event.currentTarget.checked)}
      />
      <div ref={(element) => (part = element)}>
        <OsechiProvider env={testing() ? "test" : "default"} getRootElement={() => part}>
          <CurrentEnv />
        </OsechiProvider>
      </div>
    </Stack>
  );
}
