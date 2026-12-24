import { Box, Card } from "@osechi/core";
import { Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Photo",
  "Notice",
  "Lines",
  "Inner padding",
  "Wide padding",
  "Row",
  "Shadow",
  "Border",
] as const;

type Toggle = (typeof toggles)[number];

export function CardSection() {
  const { has, flip } = createToggles<Toggle>(["Photo"]);
  return (
    <section id="card" aria-label="Card">
      <h2>Card</h2>
      <Card
        ref={refOf("Card")}
        data-testid="card-live"
        orientation={has("Row") ? "horizontal" : "vertical"}
        padding={has("Wide padding") ? "xl" : "md"}
        shadow={has("Shadow") ? "md" : undefined}
        withBorder={has("Border")}
        maw="32rem"
        my="lg"
      >
        <Show when={has("Notice")}>
          <Card.Section
            data-testid="card-notice"
            withBorder={has("Lines")}
            inheritPadding={has("Inner padding")}
          >
            New this week
          </Card.Section>
        </Show>
        <Show when={has("Photo")}>
          <Card.Section
            component="a"
            href="#card"
            data-testid="card-photo"
            withBorder={has("Lines")}
            inheritPadding={has("Inner padding")}
          >
            <Box bg="#115e59" c="white" mih="6rem" p="sm">
              Uji tea fields
            </Box>
          </Card.Section>
        </Show>
        <Box data-testid="card-text" py="md" px={has("Row") ? "md" : undefined}>
          A half-day walk through the fields, with tea at the end.
        </Box>
        <Card.Section
          data-testid="card-footer"
          withBorder={has("Lines")}
          inheritPadding={has("Inner padding")}
        >
          3,000 yen
        </Card.Section>
      </Card>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CardSection, 64);
