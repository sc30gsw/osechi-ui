import {
  Alert,
  Box,
  Button,
  Card,
  CloseButton,
  ColorSwatch,
  Group,
  IconButton,
  Link,
  Pill,
  Progress,
  Stack,
  Toggle,
} from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import {
  controlDetails,
  controlDetailsSectionId,
  controlNames,
} from "#/src/sections/control-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ControlDetailsSection() {
  const { has, flip } = createToggles<(typeof controlDetails)[number]>([]);
  const radius = () => (has("Square them") ? 0 : undefined);
  const loaderProps = () => ({ type: has("Load with dots") ? "dots" : "oval" }) as const;
  return (
    <section id={controlDetailsSectionId} aria-label="Details of the controls">
      <h2>Details of the controls</h2>
      <Stack>
        <Button
          w={280}
          justify={has("Spread the button") ? "space-between" : undefined}
          leftSection="¥"
          rightSection="→"
        >
          {controlNames.pay}
        </Button>
        <Group>
          <Button loading loaderProps={loaderProps()}>
            {controlNames.sending}
          </Button>
          <IconButton aria-label={controlNames.like} loading loaderProps={loaderProps()}>
            ♥
          </IconButton>
          <CloseButton
            aria-label={controlNames.close}
            icon={has("Draw a heart to close it") ? <span>♥</span> : undefined}
            radius={radius()}
          />
          <Toggle aria-label={controlNames.bold} radius={radius()}>
            B
          </Toggle>
          <ColorSwatch
            role="img"
            aria-label={controlNames.swatch}
            color="#ffffff"
            withShadow={has("Line the swatch")}
          />
        </Group>
        <Pill.Group
          role="group"
          aria-label={controlNames.pills}
          size={has("Enlarge the pills") ? "xl" : "sm"}
          gap={has("Widen the pills' gaps") ? 32 : undefined}
        >
          <Pill disabled={has("Turn the first pill off")} radius={radius()}>
            One tier
          </Pill>
          <Pill>Two tiers</Pill>
          <Pill size="lg" variant={has("Paint the last pill") ? "contrast" : "default"}>
            Three tiers
          </Pill>
        </Pill.Group>
        <Box w={240}>
          <Link
            href={`#${controlDetailsSectionId}`}
            display="block"
            truncate={has("Cut the link") ? "end" : undefined}
            inline={has("Tighten the link")}
            textWrap={has("Balance the link") ? "balance" : "wrap"}
          >
            {controlNames.link}
          </Link>
        </Box>
        <Alert id={controlNames.noticeId} title={controlNames.notice}>
          We open again in the new year.
        </Alert>
        <Card withBorder radius={radius()}>
          <p>62 of 100 boxes are sold.</p>
          <Progress.Root role="img" aria-label="62 of 100 boxes">
            <Progress.Section value={62} withAria={false} title={controlNames.used} />
            <Progress.Section value={38} withAria={false} color="gray" title={controlNames.free} />
          </Progress.Root>
        </Card>
      </Stack>
      <ToggleButtons names={controlDetails} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ControlDetailsSection, 508);
