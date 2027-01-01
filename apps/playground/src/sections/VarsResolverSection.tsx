import { Button, Group, useTheme } from "@osechi/core";
import { createSignal } from "solid-js";
import {
  varsResolverSectionId,
  varsResolverSwitch,
  varsResolverTestIds,
} from "#/src/sections/vars-resolver-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function VarsResolverSection() {
  const theme = useTheme();
  const [large, setLarge] = createSignal(false);
  const size = () => (large() ? "xl" : "sm");
  return (
    <section id={varsResolverSectionId} aria-label="Variables of a component">
      <h2>Variables of a component</h2>
      <button type="button" onClick={() => setLarge((on) => !on)}>
        {varsResolverSwitch}
      </button>
      <Group mt="md">
        <Button size={size()} radius="sm" data-testid={varsResolverTestIds.button}>
          Order the beans
        </Button>
        <a
          href={`#${varsResolverSectionId}`}
          data-testid={varsResolverTestIds.link}
          style={{
            ...Button.varsResolver(theme(), { size: size(), radius: "sm" }, undefined).root,
            display: "inline-flex",
            "align-items": "center",
            "box-sizing": "border-box",
            height: "var(--button-height)",
            "padding-inline": "var(--button-padding-x)",
            "font-size": "var(--button-fz)",
            "border-radius": "var(--button-radius)",
            border: "2px dashed var(--osechi-color-blue-6)",
            color: "var(--osechi-color-text)",
          }}
        >
          Read the recipe
        </a>
      </Group>
    </section>
  );
}

placeOnPage(VarsResolverSection, 224);
