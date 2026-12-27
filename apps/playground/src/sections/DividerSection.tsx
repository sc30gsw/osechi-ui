import { Box, Divider, Link } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Label",
  "Label as a link",
  "Label on the left",
  "Label on the right",
  "Dashed",
  "Dotted",
  "Thick",
  "Teal",
  "Upright",
] as const;

type Toggle = (typeof toggles)[number];

export function DividerSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="divider" aria-label="Divider">
      <h2>Divider</h2>
      <Box display={has("Upright") ? "flex" : "block"} maw={480} mb="md">
        <Box p="sm">Sign in with your email</Box>
        <Divider
          ref={refOf("Divider")}
          data-testid="divider-live"
          role={has("Label as a link") ? "presentation" : undefined}
          label={
            has("Label as a link") ? (
              <Link href="#divider">Other ways to sign in</Link>
            ) : has("Label") ? (
              "Or continue with"
            ) : undefined
          }
          labelPosition={
            has("Label on the left") ? "left" : has("Label on the right") ? "right" : undefined
          }
          variant={has("Dashed") ? "dashed" : has("Dotted") ? "dotted" : undefined}
          size={has("Thick") ? "xl" : undefined}
          color={has("Teal") ? "teal" : undefined}
          orientation={has("Upright") ? "vertical" : "horizontal"}
        />
        <Box p="sm">Sign in with a passkey</Box>
      </Box>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(DividerSection, 63);
