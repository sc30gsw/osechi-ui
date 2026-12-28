import { Text } from "@osechi/core";
import { createScrollDirection } from "@osechi/primitives";
import { LongPage } from "#/src/hook-examples/LongPage.tsx";
import { Readout } from "#/src/Readout.tsx";

export function ScrollDirectionExample() {
  const direction = createScrollDirection();

  return (
    <LongPage>
      <Text>Scroll the page down, then up.</Text>
      <Readout label="Last scroll" value={direction()} />
    </LongPage>
  );
}
