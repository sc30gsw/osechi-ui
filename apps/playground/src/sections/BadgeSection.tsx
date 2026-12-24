import { Badge, Group } from "@osechi/core";
import { For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Large",
  "Yellow colour",
  "White text",
  "Light",
  "Dot",
  "Gradient",
  "Small radius",
  "Left section",
  "Right section",
  "Full width",
  "Circle",
] as const;

type Toggle = (typeof toggles)[number];

const looks = ["Gradient", "Dot", "Light"] as const;
const variantOf = { Gradient: "gradient", Dot: "dot", Light: "light" } as const;

const variants = [
  "filled",
  "light",
  "outline",
  "dot",
  "default",
  "white",
  "transparent",
  "gradient",
] as const;

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export function BadgeSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const variant = () => {
    const look = looks.find(has);
    return look === undefined ? "filled" : variantOf[look];
  };
  return (
    <section id="badge" aria-label="Badge">
      <h2>Badge</h2>
      <div data-testid="badge-block" style={{ width: "20rem", padding: "1rem 0" }}>
        <Badge
          ref={refOf("Badge")}
          data-testid="badge-live"
          size={has("Large") ? "xl" : undefined}
          color={has("Yellow colour") ? "yellow" : undefined}
          autoContrast={!has("White text")}
          variant={variant()}
          gradient={{ from: "grape", to: "violet", deg: 90 }}
          radius={has("Small radius") ? "sm" : undefined}
          leftSection={has("Left section") ? "★" : undefined}
          rightSection={has("Right section") ? "3" : undefined}
          fullWidth={has("Full width")}
          circle={has("Circle")}
        >
          {has("Circle") ? "7" : "In review"}
        </Badge>
      </div>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Group data-testid="badge-variants">
        <For each={variants}>{(name) => <Badge variant={name}>{name}</Badge>}</For>
      </Group>
      <Group data-testid="badge-sizes">
        <For each={sizes}>{(size) => <Badge size={size}>{size}</Badge>}</For>
      </Group>
      <Badge component="a" href="#badge" variant="light" size="lg">
        Badge as a link
      </Badge>
    </section>
  );
}

placeOnPage(BadgeSection, 64);
