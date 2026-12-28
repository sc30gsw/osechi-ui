import { Box, Progress } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Fill 80%",
  "Indeterminate",
  "Count the files",
  "Shine",
  "Animated",
  "Large",
  "Small corners",
  "Green",
  "White text",
  "Slow",
  "Stand up",
  "Right to left",
] as const;

type Toggle = (typeof toggles)[number];

export function ProgressSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const orientation = () => (has("Stand up") ? "vertical" : "horizontal");
  const height = () => (has("Stand up") ? 240 : undefined);
  return (
    <section id="progress" aria-label="Progress">
      <h2>Progress</h2>
      <Box
        dir={has("Right to left") ? "rtl" : "ltr"}
        display={has("Stand up") ? "flex" : "grid"}
        mih="6rem"
        style={{ gap: "1.5rem" }}
      >
        <Progress
          ref={refOf("Progress")}
          data-testid="progress-upload"
          aria-label="Upload"
          aria-valuetext={has("Count the files") ? "2 of 5 files" : undefined}
          value={has("Fill 80%") ? 80 : 40}
          indeterminate={has("Indeterminate")}
          shine={has("Shine")}
          animated={has("Animated")}
          size={has("Large") ? "xl" : undefined}
          radius={has("Small corners") ? "xs" : undefined}
          color={has("Green") ? "green" : undefined}
          transitionDuration={has("Slow") ? 800 : undefined}
          orientation={orientation()}
          h={height()}
        />
        <Progress.Root
          ref={refOf("ProgressRoot")}
          data-testid="progress-storage"
          size={24}
          autoContrast={!has("White text")}
          orientation={orientation()}
          h={height()}
        >
          <Progress.Section ref={refOf("ProgressSection")} value={35} aria-label="Documents">
            <Progress.Label ref={refOf("ProgressLabel")}>Documents</Progress.Label>
          </Progress.Section>
          <Progress.Section value={30} color="yellow" aria-label="Photos">
            <Progress.Label data-testid="progress-photos">Photos</Progress.Label>
          </Progress.Section>
        </Progress.Root>
      </Box>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ProgressSection, 67);
