import { Button, Group } from "@osechi/core";
import { createWindowScroll } from "@osechi/primitives";
import { LongPage } from "#/src/hook-examples/LongPage.tsx";
import { Readout } from "#/src/Readout.tsx";

export function WindowScrollExample() {
  const [position, scrollTo] = createWindowScroll();

  return (
    <LongPage>
      <Group>
        <Button onClick={() => scrollTo({ y: position().y + 500 })}>Down 500 pixels</Button>
        <Button onClick={() => scrollTo({ y: 0 })}>To the top</Button>
      </Group>
      <Readout label="Across" value={Math.round(position().x)} />
      <Readout label="Down" value={Math.round(position().y)} />
    </LongPage>
  );
}
