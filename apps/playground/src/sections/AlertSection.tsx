import { Alert, Stack } from "@osechi/core";
import { For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Filled",
  "Yellow colour",
  "White text",
  "Small radius",
  "Title",
  "Icon",
  "Close button",
  "Extra small",
  "Extra large",
  "Raise the cross",
  "Dismissed",
] as const;

type Toggle = (typeof toggles)[number];

const variants = ["light", "filled", "outline", "default", "transparent", "white"] as const;

function sizeOf(has: (name: Toggle) => boolean) {
  if (has("Extra large")) return "xl";
  return has("Extra small") ? "xs" : undefined;
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.9 3.2h1.8V6H7.1V4.2Zm0 2.9h1.8v4.7H7.1V7.1Z" />
    </svg>
  );
}

export function AlertSection() {
  const { has, flip } = createToggles<Toggle>(["Title", "Icon", "Close button"]);
  return (
    <section id="alert" aria-label="Alert">
      <h2>Alert</h2>
      <Stack p="md" mb="md" mih="8rem" justify="center">
        <Show when={!has("Dismissed")}>
          <Alert
            ref={refOf("Alert")}
            data-testid="alert-live"
            variant={has("Filled") ? "filled" : undefined}
            color={has("Yellow colour") ? "yellow" : undefined}
            autoContrast={!has("White text")}
            radius={has("Small radius") ? "sm" : undefined}
            title={has("Title") ? "Your order ships today" : undefined}
            icon={has("Icon") ? <InfoIcon /> : undefined}
            size={sizeOf(has)}
            withCloseButton={has("Close button")}
            closeButtonProps={{ variant: has("Raise the cross") ? "subtle" : undefined }}
            closeButtonLabel="Dismiss the message"
            onClose={() => flip("Dismissed")}
          >
            It arrives in Kyoto tomorrow morning.
          </Alert>
        </Show>
      </Stack>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Stack data-testid="alert-variants" p="md">
        <For each={variants}>
          {(name) => (
            <Alert role="note" variant={name} title={name} icon={<InfoIcon />}>
              It arrives in Kyoto tomorrow morning.
            </Alert>
          )}
        </For>
      </Stack>
    </section>
  );
}

placeOnPage(AlertSection, 66);
