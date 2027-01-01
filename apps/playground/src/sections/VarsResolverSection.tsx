import { Button, Group, useTheme } from "@osechi/core";
import { createSignal } from "solid-js";
import {
  varsResolverSectionId,
  varsResolverSwitches,
  varsResolverTestIds,
} from "#/src/sections/vars-resolver-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function VarsResolverSection() {
  const theme = useTheme();
  const [large, setLarge] = createSignal(false);
  const [green, setGreen] = createSignal(false);
  const given = () =>
    ({
      size: large() ? "xl" : "sm",
      radius: "sm",
      color: green() ? "green" : "red",
      variant: "light",
    }) as const;
  return (
    <section id={varsResolverSectionId} aria-label="Variables of a component">
      <h2>Variables of a component</h2>
      <button type="button" onClick={() => setLarge((on) => !on)}>
        {varsResolverSwitches.large}
      </button>{" "}
      <button type="button" onClick={() => setGreen((on) => !on)}>
        {varsResolverSwitches.color}
      </button>
      <Group mt="md">
        <Button {...given()} data-testid={varsResolverTestIds.button}>
          Order the beans
        </Button>
        <a
          href={`#${varsResolverSectionId}`}
          data-testid={varsResolverTestIds.link}
          style={{
            ...Button.varsResolver(theme(), given(), undefined).root,
            display: "inline-flex",
            "align-items": "center",
            "box-sizing": "border-box",
            height: "var(--button-height)",
            "padding-inline": "var(--button-padding-x)",
            "font-size": "var(--button-fz)",
            "border-radius": "var(--button-radius)",
            border: "2px dashed var(--button-color)",
            "background-color": "var(--button-bg)",
            color: "var(--button-color)",
          }}
        >
          Read the recipe
        </a>
      </Group>
    </section>
  );
}

placeOnPage(VarsResolverSection, 224);
