import { Box, Progress } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  progressSectionId,
  type ProgressToggle,
  progressToggles,
} from "#/src/sections/progress-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ProgressSection() {
  const { has, flip } = createToggles<ProgressToggle>([]);
  const orientation = () => (has("Vertical") ? "vertical" : "horizontal");
  const height = () => (has("Vertical") ? 240 : undefined);
  return (
    <section id={progressSectionId} aria-label="Progress">
      <h2>Progress</h2>
      <Box
        dir={has("Right to left") ? "rtl" : "ltr"}
        display={has("Vertical") ? "flex" : "grid"}
        mih="6rem"
        style={{ gap: "1.5rem" }}
      >
        <Progress
          ref={refOf("Progress")}
          data-testid="progress-upload"
          aria-label="Upload"
          value={has("Fill 80%") ? 80 : 40}
          striped={has("Striped")}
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
      <ToggleButtons names={progressToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ProgressSection, 67);
