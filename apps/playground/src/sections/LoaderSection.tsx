import { Group, Loader } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";

export function LoaderSection() {
  return (
    <section id="loader" aria-label="Loader">
      <h2>Loader</h2>
      <Group gap="md">
        <Loader ref={refOf("Loader")} data-testid="loader-oval" />
        <Loader
          type="bars"
          color="teal"
          size="lg"
          data-testid="loader-bars"
          aria-label="Bars loader"
        />
        <Loader
          type="dots"
          color="orange"
          size="sm"
          data-testid="loader-dots"
          aria-label="Dots loader"
        />
      </Group>
    </section>
  );
}

LoaderSection.pageOrder = 60;
