import { Box, Button, SegmentedControl, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  segmentedControlNames as names,
  segmentedControlSectionId,
  segmentedControlTexts as texts,
} from "#/src/sections/segmented-control-setups.ts";

export function SegmentedControlSection() {
  const [view, setView] = createSignal("Day");
  const [asked, setAsked] = createSignal("nothing");
  const [sent, setSent] = createSignal("nothing");
  return (
    <Box component="section" id={segmentedControlSectionId} aria-label="SegmentedControl">
      <Stack>
        <SegmentedControl
          ref={refOf("SegmentedControl")}
          aria-label={names.view}
          data={["Day", "Week", { value: "Month", label: <b>Month</b> }, "Year"]}
          value={view()}
          onChange={(value) => {
            setAsked(value);
            if (value !== "Year") setView(value);
          }}
        />
        <p>
          {texts.asked}: <output aria-label={texts.asked}>{asked()}</output>.
        </p>
        <SegmentedControl
          aria-label={names.guests}
          autoContrast
          color="orange"
          data={[1, { value: 2, label: "2", disabled: true }, 3, 4]}
          fullWidth
          size="lg"
          withItemsBorders={false}
        />
        <SegmentedControl
          aria-label={names.side}
          data={["Garden", "Street", "Yard"]}
          orientation="vertical"
          radius="md"
          transitionDuration={400}
          transitionTimingFunction="ease-in-out"
        />
        <SegmentedControl
          aria-label={names.season}
          data={["Early spring", "Late spring", "Summer", "Autumn", "Winter"]}
          w={260}
        />
        <SegmentedControl aria-label={names.held} data={["Large", "Small"]} readOnly />
        <SegmentedControl aria-label={names.locked} data={["Ground floor", "Top floor"]} disabled />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const room = new FormData(event.currentTarget).get("bed");
            setSent(typeof room === "string" ? room : "nothing");
          }}
        >
          <SegmentedControl
            aria-label={names.room}
            data={["Single", "Double", "Twin"]}
            defaultValue="Double"
            name="bed"
            size="md"
          />
          <Button type="submit">{texts.send}</Button>
          <Button type="reset" variant="default">
            {texts.back}
          </Button>
          <output aria-label={texts.sent}>{sent()}</output>
        </form>
      </Stack>
    </Box>
  );
}

placeOnPage(SegmentedControlSection, 134.6);
