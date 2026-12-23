import { Button, Group, Loader, type LoaderRootProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const shapes = ["oval", "bars", "dots", "text"] as const;
const text = { text: (root: LoaderRootProps) => <strong {...root}>Working on it</strong> };

export function LoaderSection() {
  const [shown, setShown] = createSignal(0);
  const [plain, setPlain] = createSignal(false);
  const [cancels, setCancels] = createSignal(0);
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
      <Group gap="md" mt="md">
        <Button onClick={() => setShown((at) => (at + 1) % shapes.length)}>
          Show the next loader
        </Button>
        <Button onClick={() => setPlain((on) => !on)}>
          {plain() ? "Style the loader" : "Unstyle the loader"}
        </Button>
        <Loader
          type={shapes[shown()]}
          loaders={text}
          unstyled={plain()}
          size="xl"
          data-testid="loader-switched"
          aria-label="Switched loader"
        />
      </Group>
      <Group gap="md" mt="md">
        <Loader data-testid="loader-children" aria-label="Upload">
          <Button onClick={() => setCancels((count) => count + 1)}>
            Cancel the upload ({cancels()})
          </Button>
        </Loader>
      </Group>
    </section>
  );
}

placeOnPage(LoaderSection, 60);
