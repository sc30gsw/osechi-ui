import { Group, Skeleton, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Loading",
  "Animate",
  "Circle",
  "Narrow and tall",
  "Rounded corners",
  "Right to left",
] as const;

type Toggle = (typeof toggles)[number];

export function SkeletonSection() {
  const { has, flip } = createToggles<Toggle>(["Loading", "Animate", "Circle"]);
  return (
    <section id="skeleton" aria-label="Skeleton">
      <h2>Skeleton</h2>
      <Group dir={has("Right to left") ? "rtl" : "ltr"} p="md" bg="surface" bdrs="xl" mb="md">
        <Skeleton
          data-testid="skeleton-avatar"
          height={56}
          width={112}
          circle={has("Circle")}
          visible={has("Loading")}
          animate={has("Animate")}
        />
        <Stack gap="xs" flex={1}>
          <Skeleton visible={has("Loading")} animate={has("Animate")}>
            Hanako Sato
          </Skeleton>
          <Skeleton
            ref={refOf("Skeleton")}
            data-testid="skeleton-message"
            visible={has("Loading")}
            animate={has("Animate")}
            width={has("Narrow and tall") ? "50%" : undefined}
            height={has("Narrow and tall") ? 72 : undefined}
            radius={has("Rounded corners") ? "xl" : undefined}
          >
            Your order ships today. <a href="#skeleton">Track it</a>
          </Skeleton>
        </Stack>
      </Group>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(SkeletonSection, 65);
