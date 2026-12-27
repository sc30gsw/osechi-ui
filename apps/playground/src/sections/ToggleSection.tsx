import { Group, Toggle } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Filled", "Auto width", "Disabled", "Refuse changes"] as const;
const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
const colors = ["blue", "green", "red", "yellow"] as const;

export function ToggleSection() {
  const [asked, setAsked] = createSignal("nothing");
  const [muted, setMuted] = createSignal(false);
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  const variant = () => (has("Filled") ? "filled" : "light");

  return (
    <section id="toggle" aria-label="Toggle">
      <h2>Toggle</h2>
      <ToggleButtons names={settings} has={has} flip={flip} />
      <Group>
        <Toggle
          ref={refOf("Toggle")}
          aria-label="Bold"
          variant={variant()}
          autoWidth={has("Auto width")}
          disabled={has("Disabled")}
          onActiveChange={(active) => setAsked(active ? "on" : "off")}
        >
          <strong>B</strong>
        </Toggle>
        <output aria-label="Last asked">{asked()}</output>
        <Toggle
          autoWidth
          active={muted()}
          onActiveChange={(active) => {
            if (!has("Refuse changes")) setMuted(active);
          }}
        >
          Mute
        </Toggle>
        <output aria-label="Sound">{muted() ? "muted" : "playing"}</output>
        <Toggle component="a" role="button" href="#toggle" autoWidth disabled={has("Disabled")}>
          Follow
        </Toggle>
      </Group>
      <Group>
        <For each={sizes}>
          {(size) => (
            <Toggle size={size} defaultActive variant={variant()}>
              {size}
            </Toggle>
          )}
        </For>
        <For each={colors}>
          {(color) => (
            <Toggle color={color} defaultActive autoWidth variant={variant()}>
              {color}
            </Toggle>
          )}
        </For>
      </Group>
    </section>
  );
}

placeOnPage(ToggleSection, 70);
